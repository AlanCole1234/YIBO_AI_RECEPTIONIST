import { describe, expect, it } from "vitest";
import { buildApplication } from "../../src/bootstrap/index.js";
import { createApiServer } from "../../src/api/index.js";
import { firstBusiness } from "../../src/app/onboarding-fixture.js";
import { createAdminTestSession } from "../helpers/admin-session.js";
import { starterForm, completeStarter } from "../../dashboard/src/services/first-business.js";
import { ownerSteps } from "../../dashboard/src/services/owner-setup.js";
import type { GoogleOAuthService } from "../../src/modules/integrations/index.js";

const form = {
  ...starterForm(firstBusiness)!, name: "Sunrise Studio", street: "101 Fictional Lane", city: "El Paso",
  person: "Jordan Sample", service: "Design consultation", price: "65.00", duration: 45,
};

describe("first customer setup", () => {
  it("rejects unusable schedules and leaves the starting workspace intact", () => {
    for (const patch of [{ days: [] }, { end: "08:00" }, { duration: 500 }, { person: " " }, { price: "-1" }]) {
      expect(() => completeStarter(firstBusiness, { ...form, ...patch }, "staff")).toThrow();
    }
    expect(firstBusiness.professionals).toEqual([]);
    const complete = completeStarter(firstBusiness, form, "staff");
    expect(starterForm(complete)).toBeUndefined();
    expect(() => completeStarter(complete, form, "other")).toThrow();
    expect(complete.locations[0]?.calledNumbers).toEqual(firstBusiness.locations[0]?.calledNumbers);
    expect(complete.locations[0]?.policies).toEqual(firstBusiness.locations[0]?.policies);
  });

  it("requires a staffed offering, saves once and checks calendar access separately from sign-in", async () => {
    let connected = false;
    let accessible = false;
    const googleOAuth = {
      status: async () => ({ configured: true, connected }),
      completeAuthorization: async () => {
        connected = true;
        return { tenantId: firstBusiness.tenantId, returnTo: "http://localhost:5173" };
      },
      verifyCalendarAccess: async () => accessible ? "accessible" : "forbidden",
    } as unknown as GoogleOAuthService;
    const app = buildApplication({ tenantId: firstBusiness.tenantId, businesses: [structuredClone(firstBusiness)],
      googleOAuth, environment: { YIBO_RUNTIME: "in-memory" } });
    const server = await createApiServer(app);
    try {
      const admin = await createAdminTestSession(app, server, ["owner"]);
      const get = async (url: string) => {
        const response = await server.inject({ url, headers: admin.readHeaders });
        expect(response.statusCode).toBe(200);
        return response.json();
      };
      const steps = async () => ownerSteps(await get("/api/business"), await get("/api/integrations/google/status"),
        await get("/api/admin/readiness")).map(step => step.done);
      expect(await steps()).toEqual([false, false, false, false]);
      const url = "/api/admin/business-configuration";
      const original = await get(url);
      const configuration = completeStarter(original.configuration, form, "staff");
      const save = () => server.inject({ method: "PUT", url, payload: { configuration },
        headers: { ...admin.mutationHeaders, "if-match": '"1"' } });
      expect((await save()).statusCode).toBe(200);
      expect((await save()).statusCode).toBe(409);
      const saved = await get(url);
      expect(saved.configuration.locations[0].services[0].price.amountMinor).toBe(6500);
      expect(saved.configuration.professionals).toHaveLength(1);
      expect(await steps()).toEqual([true, true, false, false]);
      const callback = await server.inject({ url: "/api/integrations/google/callback?code=synthetic&state=review" });
      expect(callback.statusCode).toBe(302);
      expect(await steps()).toEqual([true, true, false, false]);
      const link = () => server.inject({ method: "PUT", url: "/api/admin/locations/default/calendar",
        headers: { ...admin.mutationHeaders, "if-match": '"2"' }, payload: { calendarId: "review@example.test" } });
      expect((await link()).statusCode).toBe(409);
      expect((await get(url)).configuration.locations[0].defaultCalendarId).toBeUndefined();
      accessible = true;
      expect((await link()).statusCode).toBe(200);
      expect(await steps()).toEqual([true, true, true, false]);
      const current = await get(url);
      current.configuration.locations[0].professionals[0].serviceIds = [];
      const unassign = await server.inject({ method: "PUT", url, payload: { configuration: current.configuration },
        headers: { ...admin.mutationHeaders, "if-match": '"3"' } });
      expect(unassign.statusCode).toBe(200);
      expect((await get("/api/admin/readiness")).locations[0].issues).toContain("Assign each active service to a professional");
      expect((await steps())[1]).toBe(false);
    } finally { await server.close(); }
  });
});
