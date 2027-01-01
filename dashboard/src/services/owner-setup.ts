import type { Business, GoogleCalendarStatus, Readiness } from "./api.js";

export function ownerSteps(business: Business, calendar: GoogleCalendarStatus | undefined, status?: Readiness) {
  const locations = status?.locations ?? [];
  const clear = (pattern: RegExp) => locations.length > 0 &&
    locations.every(location => !location.issues.some(issue => pattern.test(issue)));
  const profile = Boolean(business.name.trim() && business.timezone && business.openingHours.length);
  const staff = business.employees.filter(person => person.active).length;
  const calendarReady = Boolean(calendar?.connected && status?.providers.calendar && clear(/calendar/i));
  const phoneReady = Boolean(status?.providers.telephony && status.providers.realtime && clear(/phone number/i));
  return [
    { target: "settings", title: "Business details", done: profile && clear(/disabled|opening hours/i),
      detail: profile ? "Name, hours and time zone" : "Add your name, hours and time zone" },
    { target: "catalog", title: "Services & team",
      done: Boolean(business.services.length && staff && clear(/services|professionals/i)),
      detail: "Choose who offers each service" },
    { target: "calendars", title: "Google Calendar", done: calendarReady,
      detail: !calendar ? "Check connection status" : calendarReady ? "Connected and verified" :
        calendar.connected ? "Check calendars for each location" : calendar.configured ? "Connect your Google account" : "Connection setup needed" },
    { target: "agent", title: "AI receptionist", done: phoneReady,
      detail: phoneReady ? "Review your greeting and test a call" : "Set your greeting and check phone setup" },
  ] as const;
}
