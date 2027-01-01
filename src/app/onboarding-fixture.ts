import type { BusinessConfigurationV2 } from "../modules/business/index.js";
import { DEFAULT_BUSINESS_TIMEZONE } from "../modules/scheduling/domain/time.js";

// Synthetic, isolated review only. An active workspace requires a number and a default offering.
export const firstBusiness: BusinessConfigurationV2 = {
  schemaVersion: 2, tenantId: "tenant-first-review", businessId: "first-review", region: "US",
  name: "New business", active: true, professionals: [],
  services: [{ id: "visit", name: "Consultation", description: "", active: true, durationMinutes: 30, bufferMinutes: 0 }],
  locations: [{
    id: "default", name: "Main office", active: true, timezone: DEFAULT_BUSINESS_TIMEZONE, locale: "en-US",
    address: { line1: "Pending configuration", city: "Pending configuration", countryCode: "US" },
    calledNumbers: ["+19155550165"], openingHours: [], closures: [], professionals: [],
    services: [{ serviceId: "visit", active: true, price: { amountMinor: 0, currency: "USD" } }],
    policies: { defaultServiceId: "visit", slotIncrementMinutes: 15, minimumLeadTimeMinutes: 0,
      maximumBookingHorizonDays: 90, maximumResults: 20, minimumCancellationNoticeMinutes: 0,
      minimumRescheduleNoticeMinutes: 0, concurrentCapacity: 1 },
  }],
};
