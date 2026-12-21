// Date, time and code helpers. Dates are "YYYY-MM-DD" strings and times "HH:MM" (24-hour),
// the same shapes the business app uses, read in the device's local time.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Noon on the day, so time zones never tip it into the next or previous date. */
export function parseDay(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}

export function isoDay(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export const todayIso = () => isoDay(new Date());

export function addDays(iso: string, n: number) {
  const d = parseDay(iso);
  d.setDate(d.getDate() + n);
  return isoDay(d);
}

/** Whole days from today to `iso` (negative once it has passed). */
export function daysUntil(iso: string) {
  const ms = parseDay(iso).getTime() - parseDay(todayIso()).getTime();
  return Math.round(ms / 86_400_000);
}

/** Now on a venue's own clock, as "YYYY-MM-DDTHH:MM": compares directly with a booking's date and time. */
export function venueNow(timeZone = "America/New_York") {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date());
  const p = (type: string) => parts.find((x) => x.type === type)?.value ?? "";
  return `${p("year")}-${p("month")}-${p("day")}T${p("hour")}:${p("minute")}`;
}

/** "Dec 18" */
export function shortDate(iso: string) {
  const d = parseDay(iso);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** "Fri, Dec 18" */
export function dayLabel(iso: string) {
  const d = parseDay(iso);
  return `${WEEKDAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** "Today", "Tomorrow" or "Fri, Dec 18". */
export function relDay(iso: string) {
  const n = daysUntil(iso);
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  return dayLabel(iso);
}

/** The date tile's two lines: "DEC" over "18". */
export function dateParts(iso: string) {
  const d = parseDay(iso);
  return { month: MONTHS[d.getMonth()].toUpperCase(), day: String(d.getDate()), weekday: WEEKDAYS[d.getDay()] };
}

/** "19:30" → "7:30 PM" */
export function clock(t: string) {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** Minutes past midnight → "HH:MM". */
export function hhmm(mins: number) {
  return `${String(Math.floor(mins / 60) % 24).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
}

/** "Dec 12": today's date, for things created on the device. */
export function todayShort() {
  return shortDate(todayIso());
}

/** "Feb 26, 2027": the day `days` from today, for validity lines. */
export function longDateFromNow(days: number) {
  return longDate(addDays(todayIso(), days));
}

/** "Feb 26, 2027" */
export function longDate(iso: string) {
  const d = parseDay(iso);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

/** A readable code, e.g. "SPK-T-4F7K2", for vouchers, tickets and confirmations. */
export function makeCode(prefix: string) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 5; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return `${prefix}-${s}`;
}

/** Birthday "1996-12-04" → "Dec 4". */
export function birthdayLabel(iso: string) {
  return iso ? shortDate(iso) : "";
}
