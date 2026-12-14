import type { OpeningHoursRule } from "../../business/index.js";

export interface LocalDateTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

const formatterCache = new Map<string, Intl.DateTimeFormat>();

const formatterFor = (timezone: string): Intl.DateTimeFormat => {
  const existing = formatterCache.get(timezone);
  if (existing) return existing;
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  formatterCache.set(timezone, formatter);
  return formatter;
};

export const localParts = (date: Date, timezone: string): LocalDateTimeParts => {
  const parts = formatterFor(timezone).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value);
  return { year: value("year"), month: value("month"), day: value("day"), hour: value("hour"), minute: value("minute") };
};

export const toUtc = (local: LocalDateTimeParts, timezone: string): Date => {
  // One offset correction is wrong when the guess and the real instant sit on
  // opposite sides of a DST transition (a 7 AM opening can land an hour later).
  // Repeat until the rendered clinic-local time matches, and reject gaps such
  // as the skipped spring-forward hour instead of silently shifting them.
  let utc = Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute);
  const desired = utc;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const rendered = localParts(new Date(utc), timezone);
    const actual = Date.UTC(rendered.year, rendered.month - 1, rendered.day, rendered.hour, rendered.minute);
    if (desired === actual) return new Date(utc);
    utc += desired - actual;
  }
  const rendered = localParts(new Date(utc), timezone);
  const matches = rendered.year === local.year && rendered.month === local.month
    && rendered.day === local.day && rendered.hour === local.hour && rendered.minute === local.minute;
  return matches ? new Date(utc) : new Date(Number.NaN);
};

/**
 * Converts an ISO datetime to an instant without ever consulting the host
 * computer's timezone. A datetime without an offset is clinic-local; a datetime
 * with Z or an explicit offset already identifies an instant.
 */
export const DEFAULT_BUSINESS_TIMEZONE = "America/Denver";

/** All matching instants: zero for a DST gap, two for a repeated hour. */
export function localTimeCandidates(local: LocalDateTimeParts, timezone: string): Date[] {
  const wall = Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute);
  const candidates = new Set<number>();
  for (const hours of [-36, -12, 0, 12, 36]) {
    const probe = wall + hours * 3_600_000;
    const rendered = localParts(new Date(probe), timezone);
    const offset = Date.UTC(rendered.year, rendered.month - 1, rendered.day, rendered.hour, rendered.minute) - probe;
    const instant = wall - offset;
    const check = localParts(new Date(instant), timezone);
    if (Object.keys(local).every(key => local[key as keyof LocalDateTimeParts] === check[key as keyof LocalDateTimeParts])) candidates.add(instant);
  }
  return [...candidates].sort((a, b) => a - b).map(value => new Date(value));
}

export const normalizeDateTimeForTimezone = (value: string, timezone: string): Date | null => {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}:\d{2})?$/);
  if (!match) return null;
  const [, y, mo, d, h, mi, sec, fraction, offset] = match;
  const local = { year: Number(y), month: Number(mo), day: Number(d), hour: Number(h), minute: Number(mi) };
  const date = new Date(Date.UTC(local.year, local.month - 1, local.day));
  if (date.getUTCFullYear() !== local.year || date.getUTCMonth() + 1 !== local.month || date.getUTCDate() !== local.day
    || local.hour > 23 || local.minute > 59 || Number(sec ?? 0) > 59) return null;
  if (offset) {
    const instant = new Date(value);
    return Number.isFinite(instant.valueOf()) ? instant : null;
  }
  try {
    const candidates = localTimeCandidates(local, timezone);
    // Never guess which occurrence a caller means during the fall-back hour.
    if (candidates.length !== 1) return null;
    return new Date(candidates[0]!.valueOf() + Number(sec ?? 0) * 1000 + Number((fraction ?? "").padEnd(3, "0")));
  } catch { return null; }
};

/** Formats an instant as an offset-aware clinic-local datetime for Google Calendar. */
export const dateTimeInTimezone = (value: Date, timezone: string): { dateTime: string; timeZone: string } => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(value);
  const part = (type: Intl.DateTimeFormatPartTypes): number => Number(parts.find((item) => item.type === type)?.value);
  const year = part("year");
  const month = part("month");
  const day = part("day");
  const hour = part("hour");
  const minute = part("minute");
  const second = part("second");
  const offsetMinutes = Math.round((Date.UTC(year, month - 1, day, hour, minute, second) - value.valueOf()) / 60_000);
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const absoluteOffset = Math.abs(offsetMinutes);
  const offset = `${String(Math.floor(absoluteOffset / 60)).padStart(2, "0")}:${String(absoluteOffset % 60).padStart(2, "0")}`;
  return {
    dateTime: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:${String(second).padStart(2, "0")}${sign}${offset}`,
    timeZone: timezone,
  };
};

export const minuteOfDay = (time: string): number => {
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
};

export const rulesForDay = (rules: OpeningHoursRule[], dayOfWeek: number): OpeningHoursRule[] =>
  rules.filter((rule) => rule.dayOfWeek === dayOfWeek);

export const intersects = (start: Date, end: Date, intervals: Array<{ startAt: string; endAt: string }>): boolean =>
  intervals.some((interval) => {
    const intervalStart = new Date(interval.startAt);
    const intervalEnd = new Date(interval.endAt);
    return intervalStart < end && start < intervalEnd;
  });
