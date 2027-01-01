import type { BusinessConfigurationV2 } from "../modules/business/index.js";
import { DEFAULT_BUSINESS_TIMEZONE } from "../modules/scheduling/domain/time.js";

export function starterBusiness(input: Pick<BusinessConfigurationV2, "tenantId" | "businessId" | "region" | "name">, phone: string): BusinessConfigurationV2 {
  return {
    schemaVersion: 2, ...input,
    active: true, professionals: [],
    services: [{ id: "visit", name: "Consultation", description: "", active: true, durationMinutes: 30, bufferMinutes: 0 }],
    locations: [{
      id: "default", name: "Main office", active: true, timezone: DEFAULT_BUSINESS_TIMEZONE, locale: input.region === "US" ? "en-US" : "es-MX",
      address: { line1: "Pending configuration", city: "Pending configuration", countryCode: input.region },
      calledNumbers: [phone], openingHours: [], closures: [], professionals: [],
      services: [{ serviceId: "visit", active: true, price: { amountMinor: 0, currency: input.region === "US" ? "USD" : "MXN" } }],
      policies: { defaultServiceId: "visit", slotIncrementMinutes: 15, minimumLeadTimeMinutes: 0,
        maximumBookingHorizonDays: 90, maximumResults: 20, minimumCancellationNoticeMinutes: 0,
        minimumRescheduleNoticeMinutes: 0, concurrentCapacity: 1 },
    }],
  };
}
