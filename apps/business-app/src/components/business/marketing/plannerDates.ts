import type { ScheduledSocialPost } from "@sparkr/shared";

// Date and time helpers for the social content planner and composer. Posts are placed by
// `dayOffset` (days from today) with the time inside their `when` label ("Thu · 5:00 PM").

export const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const DAY_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTH_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Times a post can be scheduled at. */
export const TIMES = ["9:00 AM", "11:00 AM", "12:30 PM", "3:30 PM", "5:00 PM", "6:00 PM", "7:30 PM"];

const DAY_MS = 86_400_000;

export function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export function dateAt(offset: number) {
  const d = startOfToday();
  d.setDate(d.getDate() + offset);
  return d;
}

export function offsetOf(date: Date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - startOfToday().getTime()) / DAY_MS);
}

/** "Today", "Tomorrow", "Yesterday" or "Thu, Dec 4". */
export function dayLabel(offset: number) {
  if (offset === 0) return "Today";
  if (offset === 1) return "Tomorrow";
  if (offset === -1) return "Yesterday";
  const d = dateAt(offset);
  return `${DAY[d.getDay()]}, ${MONTH[d.getMonth()]} ${d.getDate()}`;
}

/** "Thu · 5:00 PM" → "5:00 PM". */
export function timeOf(p: ScheduledSocialPost) {
  const t = p.when.split("·")[1]?.trim();
  return t || (p.when === "Just now" ? "Just now" : "Any time");
}

/** Minutes after midnight for "5:00 PM" (-1 when there is no clock time). */
export function minutesOf(time: string) {
  const m = /(\d+):(\d+)\s*(AM|PM)/i.exec(time);
  if (!m) return -1;
  return ((Number(m[1]) % 12) + (m[3].toUpperCase() === "PM" ? 12 : 0)) * 60 + Number(m[2]);
}

export const byTime = (a: ScheduledSocialPost, b: ScheduledSocialPost) => a.dayOffset - b.dayOffset || minutesOf(timeOf(a)) - minutesOf(timeOf(b));

/**
 * When this audience is most active (stand-in for the per-account insight the platforms'
 * APIs give once connected): lunch and dinner on weekdays, late morning and evening at weekends.
 */
export function bestTimes(date: Date) {
  const weekend = date.getDay() === 0 || date.getDay() === 6;
  return weekend ? ["11:00 AM", "7:30 PM"] : ["12:30 PM", "6:00 PM"];
}

/** Best-time slots on a day that are still open (not taken, not already past today). */
export function openBestTimes(offset: number, posts: ScheduledSocialPost[]) {
  if (offset < 0) return [];
  const taken = posts.filter((p) => p.dayOffset === offset).map(timeOf);
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  return bestTimes(dateAt(offset)).filter((t) => !taken.includes(t) && (offset > 0 || minutesOf(t) > nowMin));
}
