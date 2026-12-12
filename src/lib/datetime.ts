function tzOffsetMs(ts: number, timeZone: string): number {
  const dtf = new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const p: Record<string, string> = {};
  for (const part of dtf.formatToParts(new Date(ts))) p[part.type] = part.value;
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - ts;
}

export function zonedToUtc(date: string, time: string, timeZone: string): Date {
  const [y, m, d] = (date || "2000-01-01").split("-").map(Number);
  const [hh, mm] = (time || "00:00").split(":").map(Number);
  const guess = Date.UTC(y, (m || 1) - 1, d || 1, hh || 0, mm || 0);
  let tz = timeZone;
  try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); } catch { tz = "UTC"; }
  const off = tzOffsetMs(guess, tz);
  let ts = guess - off;
  const off2 = tzOffsetMs(ts, tz);
  if (off2 !== off) ts = guess - off2;
  return new Date(ts);
}

const wall = (date: string, time = "12:00") => {
  const [y, m, d] = (date || "2000-01-01").split("-").map(Number);
  const [hh, mm] = (time || "12:00").split(":").map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1, hh || 0, mm || 0));
};

export function formatDate(date: string, locale: string, style: "long" | "short" = "long") {
  if (!date) return "";
  try {
    return new Intl.DateTimeFormat(locale, { timeZone: "UTC", weekday: style === "long" ? "long" : undefined, day: "numeric", month: style === "long" ? "long" : "short", year: "numeric" }).format(wall(date));
  } catch { return date; }
}
export const formatDayMonth = (date: string, locale: string) => (date ? new Intl.DateTimeFormat(locale, { timeZone: "UTC", day: "numeric", month: "short" }).format(wall(date)) : "");
export const formatWeekday = (date: string, locale: string) => (date ? new Intl.DateTimeFormat(locale, { timeZone: "UTC", weekday: "long" }).format(wall(date)) : "");
export function dateParts(date: string, locale: string) {
  const d = wall(date);
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...o }).format(d);
  return { day: f({ day: "numeric" }), month: f({ month: "long" }), monthShort: f({ month: "short" }), year: f({ year: "numeric" }), weekday: f({ weekday: "long" }) };
}
export function formatTime(time: string, locale: string, fmt: "12h" | "24h") {
  if (!time) return "";
  return new Intl.DateTimeFormat(locale, { timeZone: "UTC", hour: "numeric", minute: "2-digit", hour12: fmt === "12h" })
    .format(wall("2000-01-01", time))
    .replace(/\s?([AaPp])\.?\s?[Mm]\.?/, (_m, a: string) => ` ${a.toLowerCase()}m`);
}

const compact = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
export type CalEvent = { title: string; date: string; time: string; endTime: string; timezone: string; location: string; details: string };
function range(e: CalEvent) {
  const start = zonedToUtc(e.date, e.time || "10:00", e.timezone);
  let end = zonedToUtc(e.date, e.endTime || "", e.timezone);
  if (!e.endTime || end <= start) end = new Date(start.getTime() + 4 * 3600_000);
  return { start, end };
}
export function googleCalendarUrl(e: CalEvent) {
  const { start, end } = range(e);
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: e.title, dates: `${compact(start)}/${compact(end)}`, details: e.details, location: e.location })}`;
}
export function outlookCalendarUrl(e: CalEvent) {
  const { start, end } = range(e);
  return `https://outlook.live.com/calendar/0/deeplink/compose?${new URLSearchParams({ path: "/calendar/action/compose", rru: "addevent", subject: e.title, startdt: start.toISOString(), enddt: end.toISOString(), location: e.location, body: e.details })}`;
}
const icsEsc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
export function icsContent(e: CalEvent, uid: string) {
  const { start, end } = range(e);
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//invites//EN", "BEGIN:VEVENT", `UID:${uid}@invites`, `DTSTAMP:${compact(new Date())}`, `DTSTART:${compact(start)}`, `DTEND:${compact(end)}`, `SUMMARY:${icsEsc(e.title)}`, `LOCATION:${icsEsc(e.location)}`, `DESCRIPTION:${icsEsc(e.details)}`, "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", `DESCRIPTION:${icsEsc(e.title)}`, "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}
