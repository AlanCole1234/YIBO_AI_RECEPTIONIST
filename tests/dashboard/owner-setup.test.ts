import { describe, it, expect } from "vitest";
import { ownerSteps } from "../../dashboard/src/services/owner-setup.js";
import type { Business, Readiness } from "../../dashboard/src/services/api.js";

const business: Business = {
  name: "Blue Sky Studio", timezone: "America/Denver", region: "US", locale: "en-US",
  openingHours: [{ dayOfWeek: 1, startTime: "09:00", endTime: "17:00" }],
  employees: [{ id: "staff", displayName: "Alex Test", active: true }],
  services: [{ id: "visit", name: "Consultation", durationMinutes: 30, bufferMinutes: 0, eligibleEmployeeIds: ["staff"] }],
};
const calendar = { configured: true, connected: true };
const ready: Readiness = {
  ready: true, blockers: [], providers: { realtime: true, telephony: true, calendar: true },
  locations: [{ id: "default", name: "Studio", ready: true, issues: [] }],
};

describe("owner setup", () => {
  it("uses saved settings and checked providers instead of counting clicks", () => {
    expect(ownerSteps(business, calendar, ready).every(step => step.done)).toBe(true);
    expect(ownerSteps(business, undefined).some(step => step.done)).toBe(false);
    expect(ownerSteps({ ...business, openingHours: [], employees: [] }, calendar, ready)
      .map(step => step.done)).toEqual([false, false, true, true]);
  });
  it("keeps disconnected phones and inaccessible calendars on the checklist", () => {
    const status = { ...ready, ready: false, providers: { ...ready.providers, telephony: false },
      locations: [...ready.locations, { id: "second", name: "Other", ready: false, issues: ["No calendar route"] }] };
    expect(ownerSteps(business, calendar, status).map(step => step.done)).toEqual([true, true, false, false]);
    expect(ownerSteps(business, { configured: true, connected: false }, ready)[2].done).toBe(false);
  });
});
