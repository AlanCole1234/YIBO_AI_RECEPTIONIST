import type { FastifyInstance } from "fastify";
import type { YiboApplication } from "../../bootstrap/index.js";
import { createAdminGuard } from "../admin-guard.js";

export async function registerReadinessRoutes(server: FastifyInstance, app: YiboApplication) {
  server.get("/api/admin/readiness", { preHandler: createAdminGuard(app, "tenant_admin") }, async () => {
    const stored = await app.business.getBusinessConfiguration(app.tenantId);
    if (!stored.ok) return { ready: false, blockers: ["Business configuration is unavailable"], locations: [] };
    const googleStatus = app.googleOAuth
      ? await app.googleOAuth.status(app.tenantId)
      : { configured: false, connected: false };
    const providers = { ...app.providerReadiness,
      telephony: app.telephony.isConnected?.() ?? app.providerReadiness.telephony,
      calendar: app.googleOAuth ? googleStatus.connected : app.providerReadiness.calendar };
    const locations = await Promise.all(stored.value.configuration.locations.map(async (location) => {
      const issues: string[] = [];
      if (!location.active) issues.push("Location is disabled");
      if (!location.calledNumbers.length) issues.push("No phone number mapping");
      if (!location.services.some(({ active }) => active)) issues.push("No active services");
      if (!location.professionals.some(({ active }) => active)) issues.push("No active professionals");
      if (location.services.some(service => service.active && !location.professionals.some(person =>
        person.active && person.serviceIds.includes(service.serviceId)))) {
        issues.push("Assign each active service to a professional");
      }
      const effectiveRoutes = location.professionals.filter(({ active }) => active)
        .map(({ calendarId }) => calendarId?.trim() || location.defaultCalendarId?.trim());
      const effectiveCalendarIds = [...new Set(effectiveRoutes.filter((id): id is string => Boolean(id)))];
      if (!effectiveCalendarIds.length) issues.push("No calendar route");
      else if (effectiveRoutes.some((id) => !id)) issues.push("One or more active professionals have no calendar route");
      if (app.googleOAuth && !googleStatus.connected) issues.push("Google Calendar connection must be renewed");
      else if (app.googleOAuth && effectiveCalendarIds.length) {
        const access = await Promise.all(effectiveCalendarIds
          .map((calendarId) => app.googleOAuth!.verifyCalendarAccess(app.tenantId, calendarId)));
        if (access.includes("api_not_enabled")) issues.push("Google Calendar API is disabled in the OAuth project");
        else if (access.some((status) => status !== "accessible")) issues.push("One or more calendar routes are not accessible");
      }
      if (!location.openingHours.length) issues.push("No business hours");
      return { id: location.id, name: location.name, ready: issues.length === 0, issues };
    }));
    const blockers = Object.entries(providers).filter(([, ready]) => !ready)
      .map(([provider]) => provider === "calendar" && googleStatus.configured
        ? "Google Calendar connection must be renewed"
        : provider === "telephony" && app.providerReadiness.telephony
          ? "Telephony connection is unavailable"
          : `${provider} provider is not configured`);
    return { ready: blockers.length === 0 && locations.every(({ ready }) => ready), blockers, locations,
      providers };
  });
}
