import { operationalLog } from "../../../../shared/observability/operational-log.js";
import WebSocket from "ws";
import type { AsteriskEvent, AsteriskMediaClient, ConnectableAsteriskClient } from "./asterisk-client.js";

export interface AsteriskAriClientOptions {
  baseUrl: string;
  application: string;
  username: string;
  password: string;
  logger?: (event: string, details?: Record<string, unknown>) => void;
}

/**
 * Thin, provider-bound ARI control client.  Media deliberately remains outside
 * this client so ARI identifiers never leak into scheduling or conversation code.
 */
export class AsteriskAriClient implements ConnectableAsteriskClient, AsteriskMediaClient {
  private readonly handlers: Array<(event: AsteriskEvent) => Promise<void>> = [];
  private readonly externalMediaChannelIds = new Set<string>();
  private readonly callerIds = new Set<string>();
  private previouslyConnected = false;
  private replaced = false;
  private socket?: WebSocket;
  private connecting?: Promise<void>;
  private reconnectTimer?: NodeJS.Timeout;
  private reconnectAttempt = 0;
  private closing = false;
  private readonly baseUrl: URL;
  private readonly log: (event: string, details?: Record<string, unknown>) => void;

  constructor(private readonly options: AsteriskAriClientOptions) {
    this.baseUrl = new URL(options.baseUrl);
    if (!/^https?:$/.test(this.baseUrl.protocol)) throw new Error("ASTERISK_ARI_URL must use http or https");
    if (!options.application.trim() || !options.username.trim() || !options.password.trim()) {
      throw new Error("Asterisk ARI application, username, and password are required");
    }
    this.log = options.logger ?? operationalLog;
  }

  onEvent(handler: (event: AsteriskEvent) => Promise<void>): void { this.handlers.push(handler); }

  async connect(): Promise<void> {
    if (this.replaced) throw new Error("ARI ownership lost; operator review required");
    if (this.socket?.readyState === WebSocket.OPEN) return;
    if (this.connecting) return this.connecting;
    this.closing = false;
    this.connecting = this.openSocket();
    try { await this.connecting; } finally { this.connecting = undefined; }
  }

  isConnected(): boolean { return !this.closing && this.socket?.readyState === WebSocket.OPEN; }

  private async openSocket(): Promise<void> {
    this.log("telephony.ari.websocket_connecting");
    const url = new URL("/ari/events", this.baseUrl);
    url.searchParams.set("app", this.options.application);
    const socket = new WebSocket(url, { headers: {
      authorization: `Basic ${Buffer.from(`${this.options.username}:${this.options.password}`).toString("base64")}`,
    } });
    this.socket = socket;
    let openedOnce = false;
    let awaitingPong = false;
    let heartbeat: NodeJS.Timeout | undefined;
    // Install lifecycle handlers before awaiting the handshake, including a
    // permanent error handler for terminate() during startup/shutdown.
    socket.on("error", () => this.log("telephony.ari.error", { code: "CONNECTION_FAILED" }));
    socket.on("message", (message) => { if (this.socket === socket && !this.closing) this.onMessage(message.toString()); });
    socket.on("pong", () => { awaitingPong = false; });
    socket.on("close", () => {
      clearInterval(heartbeat);
      if (this.socket !== socket) return;
      this.socket = undefined;
      this.log("telephony.ari.disconnected");
      if (openedOnce) this.scheduleReconnect();
    });
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => {
        cleanup(); socket.terminate(); reject(new Error("Asterisk ARI websocket connection timed out"));
      }, 10_000);
      const opened = () => {
        cleanup(); openedOnce = true; this.reconnectAttempt = 0;
        heartbeat = setInterval(() => {
          if (awaitingPong) {
            this.log("telephony.ari.heartbeat_timeout");
            socket.terminate();
            return;
          }
          awaitingPong = true;
          socket.ping();
        }, 15_000);
        heartbeat.unref();
        resolve();
      };
      const failed = () => { cleanup(); reject(new Error("Asterisk ARI websocket connection failed")); };
      const cleanup = () => {
        clearTimeout(timeout); socket.off("open", opened); socket.off("error", failed); socket.off("close", failed);
      };
      socket.once("open", opened);
      socket.once("error", failed);
      socket.once("close", failed);
    });
    if (this.isConnected()) {
      this.log("telephony.ari.connected");
      this.log("telephony.ari.application_subscribed");
      if (this.previouslyConnected) void this.reconcileChannels(socket);
      this.previouslyConnected = true;
    }
  }

  // Asterisk does not replay missed StasisEnd events. Only release local
  // resources for known callers; a snapshot cannot authorize a new call.
  private async reconcileChannels(socket: WebSocket): Promise<void> {
    const prior = [...this.callerIds];
    try {
      const app = await this.requestJson(`/ari/applications/${encodeURIComponent(this.options.application)}`, { method: "GET" });
      if (socket !== this.socket || !this.isConnected()) return;
      if (app.name !== this.options.application || !Array.isArray(app.channel_ids)
        || !app.channel_ids.every(id => typeof id === "string")) throw new Error("Invalid ARI inventory");
      const current = new Set(app.channel_ids);
      if ([...current].some(id => !this.callerIds.has(id) && !this.externalMediaChannelIds.has(id))) {
        this.log("telephony.ari.untracked_channel");
      }
      for (const channelId of prior) {
        if (socket !== this.socket || !this.isConnected()) return;
        if (current.has(channelId) || !this.callerIds.delete(channelId)) continue;
        this.log("telephony.ari.missed_channel_end");
        await this.emit({ type: "CHANNEL_DESTROYED", channelId, occurredAt: new Date().toISOString() });
      }
    } catch {
      this.log("telephony.ari.reconciliation_failed", { code: "CONNECTION_FAILED" });
    }
  }

  close(): void {
    this.closing = true;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = undefined;
    // Gateway.close cleans owned calls before this. Bound control-socket shutdown
    // even if the peer is unreachable or the handshake has not completed.
    this.socket?.terminate();
  }

  private scheduleReconnect(): void {
    if (this.closing || this.reconnectTimer) return;
    const delay = Math.min(30_000, 1_000 * (2 ** this.reconnectAttempt++));
    this.log("telephony.ari.reconnect_scheduled", { durationMs: delay });
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = undefined;
      void this.connect().catch((error) => {
        this.log("telephony.ari.reconnect_failed", { error: safeError(error) });
        this.scheduleReconnect();
      });
    }, delay);
  }
  async answer(channelId: string): Promise<void> { await this.request(`/ari/channels/${encodeURIComponent(channelId)}/answer`, { method: "POST" }); }
  async hangup(channelId: string): Promise<void> {
    try { await this.request(`/ari/channels/${encodeURIComponent(channelId)}`, { method: "DELETE" }); }
    catch (error) { if (!isNotFound(error)) throw error; }
  }
  async transfer(channelId: string, target: { kind: "phone" | "extension"; value: string }): Promise<void> {
    // ARI redirect requires matching channel technologies. Continue the
    // inbound leg in the reviewed internal dialplan instead of redirecting
    // PJSIP to Local. The inbound-only template has no external trunk.
    if (target.kind !== "extension" || !/^2[0-9]{2}$/.test(target.value)) {
      throw new Error("Destination unavailable in the inbound-only dialplan");
    }
    const query = new URLSearchParams({ context: "yibo-internal", extension: target.value, priority: "1" });
    await this.request(`/ari/channels/${encodeURIComponent(channelId)}/continue?${query}`, { method: "POST" });
  }

  async createMixingBridge(): Promise<{ bridgeId: string }> {
    const response = await this.requestJson("/ari/bridges?type=mixing", { method: "POST" });
    const bridgeId = typeof response.id === "string" ? response.id : undefined;
    if (!bridgeId) throw new Error("Asterisk ARI did not return a bridge id");
    return { bridgeId };
  }

  async addChannelsToBridge(bridgeId: string, channelIds: string[]): Promise<void> {
    const channels = channelIds.map(encodeURIComponent).join(",");
    await this.request(`/ari/bridges/${encodeURIComponent(bridgeId)}/addChannel?channel=${channels}`, { method: "POST" });
  }

  async destroyBridge(bridgeId: string): Promise<void> {
    try { await this.request(`/ari/bridges/${encodeURIComponent(bridgeId)}`, { method: "DELETE" }); }
    catch (error) { if (!isNotFound(error)) throw error; }
  }

  async createExternalMedia(input: { host: string; port: number; format: "ulaw"; direction: "both" }): Promise<{ channelId: string }> {
    const query = new URLSearchParams({
      app: this.options.application,
      external_host: `${input.host}:${input.port}`,
      format: input.format,
      direction: input.direction,
      appArgs: "yibo-external-media",
    });
    const response = await this.requestJson(`/ari/channels/externalMedia?${query.toString()}`, { method: "POST" });
    const channelId = typeof response.id === "string" ? response.id : undefined;
    if (!channelId) throw new Error("Asterisk ARI did not return an External Media channel id");
    this.externalMediaChannelIds.add(channelId);
    return { channelId };
  }

  private async request(path: string, init: RequestInit): Promise<void> {
    await this.requestResponse(path, init);
  }

  private async requestJson(path: string, init: RequestInit): Promise<Record<string, unknown>> {
    const response = await this.requestResponse(path, init);
    return await response.json() as Record<string, unknown>;
  }

  private async requestResponse(path: string, init: RequestInit): Promise<Response> {
    const authorization = `Basic ${Buffer.from(`${this.options.username}:${this.options.password}`).toString("base64")}`;
    // Keep the deadline active through response-body consumption as well.
    const response = await fetch(new URL(path, this.baseUrl), { ...init, headers: { authorization }, redirect: "error", signal: AbortSignal.timeout(4_000) });
    if (!response.ok) throw Object.assign(new Error(`Asterisk ARI request failed (${response.status})`), { code: response.status === 404 ? "CHANNEL_NOT_FOUND" : "CONNECTION_UNAVAILABLE", retryable: response.status >= 500 });
    return response;
  }

  private onMessage(raw: string): void {
    let event: unknown;
    try { event = JSON.parse(raw); } catch { return; }
    if (!isRecord(event)) return;
    if (event.type === "ApplicationReplaced" && event.application === this.options.application) {
      // Another owner must not trigger an endless subscription-stealing loop.
      this.replaced = true;
      this.log("telephony.ari.application_replaced");
      this.close();
      return;
    }
    if (!isRecord(event.channel)) return;
    const channel = event.channel;
    const channelId = typeof channel.id === "string" ? channel.id : undefined;
    const occurredAt = typeof event.timestamp === "string" ? event.timestamp : new Date().toISOString();
    if (!channelId) return;
    if (event.type === "StasisStart") {
      const args = Array.isArray(event.args) ? event.args : [];
      const channelName = typeof channel.name === "string" ? channel.name : "unknown";
      const technology = channelTechnology(channelName);
      const externalMedia = this.externalMediaChannelIds.has(channelId)
        || args.includes("yibo-external-media")
        || isExternalMediaChannelName(channelName);
      this.log("telephony.ari.stasis_start", {
        channelId,
        channelName,
        channelTechnology: technology,
        args: safeArgs(args),
        channelType: externalMedia ? "external_media" : "caller",
      });
      if (externalMedia) {
        this.log("telephony.ari.external_media_stasis_ignored", { channelId, channelName, channelTechnology: technology });
        return;
      }
      this.callerIds.add(channelId);
      const caller = channel.caller as Record<string, unknown> | undefined;
      const dialplan = channel.dialplan as Record<string, unknown> | undefined;
      const calledNumber = typeof args[0] === "string" && args[0] !== "yibo-external-media"
        ? args[0]
        : String(dialplan?.exten ?? "unknown");
      const value: AsteriskEvent = { type: "CHANNEL_ENTERED_APPLICATION", channelId, callerNumber: String(caller?.number ?? "unknown"), dialedNumber: calledNumber, occurredAt };
      void this.emit(value);
    } else if (event.type === "StasisEnd" || event.type === "ChannelDestroyed") {
      this.callerIds.delete(channelId);
      this.externalMediaChannelIds.delete(channelId);
      this.log(event.type === "StasisEnd" ? "telephony.ari.stasis_end" : "telephony.ari.channel_destroyed", { channelId });
      void this.emit({ type: "CHANNEL_DESTROYED", channelId, occurredAt });
    } else if (event.type === "ChannelDtmfReceived" && typeof event.digit === "string") {
      void this.emit({ type: "DTMF_RECEIVED", channelId, digit: event.digit, occurredAt });
    }
  }

  private async emit(event: AsteriskEvent): Promise<void> {
    await Promise.all(this.handlers.map(async handler => {
      try { await handler(event); }
      catch { this.log("telephony.ari.handler_failed", { code: "RUNTIME_ERROR" }); }
    }));
  }
}

const safeError = (value: unknown) => (value instanceof Error ? value.message : "Unexpected ARI socket error").replace(/(api_key=|Authorization:).*$/i, "[redacted]").slice(0, 300);
const isNotFound = (value: unknown) => typeof value === "object" && value !== null && (value as { code?: string }).code === "CHANNEL_NOT_FOUND";
const channelTechnology = (name: string): string => name.split("/", 1)[0] || "unknown";
const isExternalMediaChannelName = (name: string): boolean => channelTechnology(name).toLowerCase() === "unicastrtp";
const safeArgs = (args: unknown[]): string[] => args.filter((arg): arg is string => typeof arg === "string").map((arg) => arg.slice(0, 80));

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
