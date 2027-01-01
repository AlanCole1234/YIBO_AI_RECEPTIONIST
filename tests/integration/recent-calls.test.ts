import { it, expect } from "vitest";
import { buildApplication } from "../../src/bootstrap/index.js";
import { createApiServer } from "../../src/api/index.js";
import { InMemoryCallRepository } from "../../src/modules/calls/index.js";
import { createAdminTestSession } from "../helpers/admin-session.js";

it("limits call summaries to five tenant-owned outcomes with no caller or provider data", async () => {
  const calls = new InMemoryCallRepository();
  const app = buildApplication({ callRepository: calls });
  const server = await createApiServer(app);
  const url = "/api/admin/recent-calls";
  try {
    for (let i = 0; i < 7; i++) {
      const timestamp = new Date(Date.UTC(2027,0,5,i)).toISOString();
      await calls.create({ tenantId: i === 6 ? "other" : app.tenantId, callId: String(i), locationId: "default",
        createdAt: timestamp, updatedAt: timestamp, from: "+19155550123", to: "+19155550124", state: "COMPLETED" });
    }
    expect((await server.inject({ url })).statusCode).toBe(401);
    const operator = await createAdminTestSession(app, server, ["operator"]);
    expect((await server.inject({ url, headers: operator.readHeaders })).statusCode).toBe(403);
    const owner = await createAdminTestSession(app, server, ["owner"]);
    const result = await server.inject({ url, headers: owner.readHeaders });
    expect(result.statusCode).toBe(200);
    expect(result.headers["cache-control"]).toBe("no-store");
    expect(result.json()).toEqual({ calls: [5,4,3,2,1].map(i => ({
      createdAt: new Date(Date.UTC(2027,0,5,i)).toISOString(), state: "COMPLETED",
    })) });
  } finally { await server.close(); }
});
