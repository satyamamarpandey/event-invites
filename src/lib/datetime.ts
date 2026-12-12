// Time helpers that work for any IANA timezone without extra libraries.

function tzOffsetMs(ts: number, timeZone: string): number {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const p: Record<string, string> = {};
  for (const part of dtf.formatToParts(new Date(ts))) p[part.type] = part.value;
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
  return asUtc - ts;
}

/** Wall-clock date + time in `timeZone` -> real instant. */
export function zonedToUtc(date: string, time: string, timeZone: string): Date {
  const [y, m, d] = (date || "2000-01-01").split("-").map(Number);
  const [hh, mm] = (time || "00:00").split(":").map(Number);
  const guess = Date.UTC(y, (m || 1) - 1, d || 1, hh || 0, mm || 0);
  let tz = timeZone;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
  } catch {
    tz = "UTC";
  }
  const off = tzOffsetMs(guess, tz);
  let ts = guess - off;
  const off2 = tzOffsetMs(ts, tz);
  if (off2 !== off) ts = guess - off2;
  return new Date(ts);
}

function wallDate(date: string, time = "12:00") {
  const [y, m, d] = (date || "2000-01-01").split("-").map(Number);
  const [hh, mm] = (time || "12:00").split(":").map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1, hh || 0, mm || 0));
}

export function formatDate(date: string, locale: string, style: "long" | "short" = "long") {
  if (!date) return "";
  try {
    return new Intl.DateTimeFormat(locale, {
      timeZone: "UTC",
      weekday: style === "long" ? "long" : undefined,
      day: "numeric",
      month: style === "long" ? "long" : "short",
      year: "numeric",
    }).format(wallDate(date));
  } catch {
    return date;
  }
}

export function formatDayMonth(date: string, locale: string) {
  if (!date) return "";
  return new Intl.DateTimeFormat(locale, { timeZone: "UTC", day: "numeric", month: "short" }).format(wallDate(date));
}

export function formatTime(time: string, locale: string, timeFormat: "12h" | "24h") {
  if (!time) return "";
  return new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    hour: "numeric",
    minute: "2-digit",
    hour12: timeFormat === "12h",
  })
    .format(wallDate("2000-01-01", time))
    .replace(/\s?([AaPp])\.?\s?[Mm]\.?/, (_m, a: string) => ` ${a.toLowerCase()}m`);
}

const compact = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

export type CalEvent = {
  title: string;
  date: string;
  time: string;
  endTime: string;
  timezone: string;
  location: string;
  details: string;
};

function eventRange(e: CalEvent) {
  const start = zonedToUtc(e.date, e.time || "10:00", e.timezone);
  let end = zonedToUtc(e.date, e.endTime || "", e.timezone);
  if (!e.endTime || end <= start) end = new Date(start.getTime() + 4 * 3600_000);
  return { start, end };
}

export function googleCalendarUrl(e: CalEvent) {
  const { start, end } = eventRange(e);
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    dates: `${compact(start)}/${compact(end)}`,
    details: e.details,
    location: e.location,
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

export function outlookCalendarUrl(e: CalEvent) {
  const { start, end } = eventRange(e);
  const p = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: e.title,
    startdt: start.toISOString(),
    enddt: end.toISOString(),
    location: e.location,
    body: e.details,
  });
  return `https://outlook.live.com/calendar/0/deeplink/compose?${p.toString()}`;
}

const icsEscape = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

/** .ics file content: works with Apple Calendar, Outlook desktop and most Android calendars. */
export function icsContent(e: CalEvent, uidSeed: string) {
  const { start, end } = eventRange(e);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//wedding-invites//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uidSeed}@wedding-invites`,
    `DTSTAMP:${compact(new Date())}`,
    `DTSTART:${compact(start)}`,
    `DTEND:${compact(end)}`,
    `SUMMARY:${icsEscape(e.title)}`,
    `LOCATION:${icsEscape(e.location)}`,
    `DESCRIPTION:${icsEscape(e.details)}`,
    "BEGIN:VALARM",
    "TRIGGER:-P1D",
    "ACTION:DISPLAY",
    `DESCRIPTION:${icsEscape(e.title)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
