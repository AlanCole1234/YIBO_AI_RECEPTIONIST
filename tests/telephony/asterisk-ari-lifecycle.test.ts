import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { createServer } from "node:http";
import { WebSocketServer, type WebSocket } from "ws";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AsteriskAriClient } from "../../src/modules/telephony/index.js";

const cleanup: Array<() => Promise<void>> = [];
afterEach(async () => { vi.restoreAllMocks(); for (const close of cleanup.splice(0).reverse()) await close(); });

async function fixture(autoPong = true) {
  const server = new WebSocketServer({ host: "127.0.0.1", port: 0, autoPong });
  await once(server, "listening");
  const peers: WebSocket[] = [];
  const requests: Array<{ url?: string; authorization?: string }> = [];
  server.on("connection", (socket, request) => {
    peers.push(socket); requests.push({ url: request.url, authorization: request.headers.authorization });
  });
  const log = vi.fn();
  const client = new AsteriskAriClient({ baseUrl: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    application: "synthetic-app", username: "synthetic-user", password: "synthetic-password", logger: log });
  cleanup.push(async () => {
    client.close(); for (const socket of server.clients) socket.terminate();
    await new Promise<void>(resolve => server.close(() => resolve()));
  });
  return { client, peers, requests, log };
}

describe("ARI control connection lifecycle", () => {
  it("keeps credentials out of the URL and reconnects after a dropped connection", async () => {
    const { client, peers, requests } = await fixture();
    await client.connect();
    expect(client.isConnected()).toBe(true);
    expect(requests[0]?.url).toBe("/ari/events?app=synthetic-app");
    expect(requests[0]?.authorization).toBe(`Basic ${Buffer.from("synthetic-user:synthetic-password").toString("base64")}`);
    peers[0]!.terminate();
    await vi.waitFor(() => expect(client.isConnected()).toBe(false));
    await vi.waitFor(() => expect(peers).toHaveLength(2), { timeout: 2500 });
    expect(client.isConnected()).toBe(true);
  });

  it.each([true, false])("reconciles only previously owned callers on reconnect (valid inventory %s)", async valid => {
    const { client, peers, log } = await fixture();
    const handler = vi.fn(async (_event: { type: string }) => {});
    client.onEvent(handler);
    const inventory = vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json({
      name: valid ? "synthetic-app" : "other", channel_ids: ["still-here", "unknown-private-id"],
    }));
    await client.connect();
    for (const id of ["gone", "still-here"]) {
      peers[0]!.send(JSON.stringify({ type: "StasisStart", channel: { id, name: "PJSIP/lab" } }));
    }
    await vi.waitFor(() => expect(handler).toHaveBeenCalledTimes(2));
    handler.mockClear(); log.mockClear();
    peers[0]!.terminate();
    await vi.waitFor(() => expect(log).toHaveBeenCalledWith(
      valid ? "telephony.ari.untracked_channel" : "telephony.ari.reconciliation_failed",
      ...(valid ? [] : [{ code: "CONNECTION_FAILED" }]),
    ), { timeout: 2500 });
    expect(inventory).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledTimes(valid ? 1 : 0);
    if (valid) expect(handler).toHaveBeenCalledWith(expect.objectContaining({ type: "CHANNEL_DESTROYED", channelId: "gone" }));
    expect(JSON.stringify(log.mock.calls)).not.toContain("unknown-private-id");
  });

  it("detects a silent peer using ping/pong and reconnects", async () => {
    const realInterval = globalThis.setInterval;
    let heartbeat: (() => void) | undefined;
    vi.spyOn(globalThis, "setInterval").mockImplementation(((callback: () => void, delay?: number) => {
      if (delay === 15_000) heartbeat = callback;
      return realInterval(callback, delay);
    }) as typeof setInterval);
    const { client, peers, log } = await fixture(false);
    await client.connect();
    expect(heartbeat).toBeDefined();
    heartbeat!(); heartbeat!();
    await vi.waitFor(() => expect(peers).toHaveLength(2), { timeout: 2500 });
    expect(log).toHaveBeenCalledWith("telephony.ari.heartbeat_timeout");
    expect(client.isConnected()).toBe(true);
  });

  it("keeps a healthy peer connected across heartbeat intervals", async () => {
    const realInterval = globalThis.setInterval;
    let heartbeat: (() => void) | undefined;
    vi.spyOn(globalThis, "setInterval").mockImplementation(((callback: () => void, delay?: number) => {
      if (delay === 15_000) heartbeat = callback;
      return realInterval(callback, delay);
    }) as typeof setInterval);
    const { client, peers, log } = await fixture();
    await client.connect();
    // An incoming DTMF event sent after each pong proves the client event loop
    // has consumed the pong before the next synthetic interval.
    const event = vi.fn(async () => {}); client.onEvent(event);
    peers[0]!.on("ping", () => peers[0]!.send(JSON.stringify({ type: "ChannelDtmfReceived", digit: "1", channel: { id: "synthetic" } })));
    for (let count = 1; count <= 3; count++) {
      heartbeat!(); await vi.waitFor(() => expect(event).toHaveBeenCalledTimes(count));
    }
    expect(client.isConnected()).toBe(true);
    expect(peers).toHaveLength(1);
    expect(log).not.toHaveBeenCalledWith("telephony.ari.heartbeat_timeout");
  });

  it("cancels pending reconnection on explicit shutdown", async () => {
    const { client, peers, log } = await fixture();
    await client.connect(); peers[0]!.terminate();
    await vi.waitFor(() => expect(log.mock.calls.some(([event]) => event === "telephony.ari.reconnect_scheduled")).toBe(true));
    client.close();
    await new Promise(resolve => setTimeout(resolve, 1200));
    expect(peers).toHaveLength(1);
    expect(client.isConnected()).toBe(false);
  });

  it("does not steal a subscription back from another owner", async () => {
    const { client, peers, log } = await fixture();
    await client.connect();
    peers[0]!.send(JSON.stringify({ type: "ApplicationReplaced", application: "synthetic-app" }));
    await vi.waitFor(() => expect(client.isConnected()).toBe(false));
    expect(log).toHaveBeenCalledWith("telephony.ari.application_replaced");
    await expect(client.connect()).rejects.toThrow("ownership lost");
    expect(log.mock.calls.some(([event]) => event === "telephony.ari.reconnect_scheduled")).toBe(false);
  });

  it("contains handler failures without exposing provider details or losing later events", async () => {
    const { client, peers, log } = await fixture();
    const handler = vi.fn(async () => { throw new Error("synthetic-private-provider-detail"); });
    const other = vi.fn(async () => {});
    client.onEvent(handler); client.onEvent(other);
    await client.connect();
    for (const id of ["one", "two"]) peers[0]!.send(JSON.stringify({ type: "ChannelDestroyed", channel: { id } }));
    await vi.waitFor(() => expect(other).toHaveBeenCalledTimes(2));
    expect(log).toHaveBeenCalledWith("telephony.ari.handler_failed", { code: "RUNTIME_ERROR" });
    expect(JSON.stringify(log.mock.calls)).not.toContain("synthetic-private-provider-detail");
    expect(client.isConnected()).toBe(true);
  });

  it("settles shutdown during a pending handshake without an unhandled socket error", async () => {
    const server = createServer();
    const sockets = new Set<import("node:net").Socket>();
    server.on("connection", socket => { sockets.add(socket); socket.on("close", () => sockets.delete(socket)); });
    server.on("upgrade", () => { /* Deliberately never complete the handshake. */ });
    server.listen(0, "127.0.0.1"); await once(server, "listening");
    const client = new AsteriskAriClient({ baseUrl: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
      application: "synthetic-app", username: "synthetic", password: "synthetic", logger: () => {} });
    cleanup.push(async () => { client.close(); for (const socket of sockets) socket.destroy(); await new Promise<void>(resolve => server.close(() => resolve())); });
    const connecting = client.connect();
    const settled = expect(connecting).rejects.toThrow("Asterisk ARI websocket connection failed");
    client.close();
    await settled;
    expect(client.isConnected()).toBe(false);
  });
});
