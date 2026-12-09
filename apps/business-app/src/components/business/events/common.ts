import type { BusinessEvent } from "@sparkr/shared";

// Shared vocabulary for Events & Tickets: where an event is in its life, the countdown, the
// sales state and the money split. Sparkr takes 10% of every ticket sale; influencer
// commission comes out of the business's share.

export const SPARKR_TICKET_FEE = 0.1;

const MONTH = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const isoOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const dayOf = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const minutesOf = (hm?: string) => {
  if (!hm) return undefined;
  const [h, m] = hm.split(":").map(Number);
  return h * 60 + m;
};

/** The parts of the calendar tile on a card: "DEC", "12", "Sat". */
export function dateParts(e: BusinessEvent) {
  const d = dayOf(e.date);
  return { month: MONTH[d.getMonth()], day: String(d.getDate()), weekday: WEEKDAY[d.getDay()] };
}

/** "8 PM", "7:30 PM". */
export function fmtTime(hm: string) {
  const [h, m] = hm.split(":").map(Number);
  return `${h % 12 === 0 ? 12 : h % 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`;
}

export function timeRange(e: BusinessEvent) {
  return e.endTime ? `${fmtTime(e.startTime)} – ${fmtTime(e.endTime)}` : fmtTime(e.startTime);
}

/** Days from today to the event (0 = today, negative = past). */
export function daysUntil(e: BusinessEvent, now = new Date()) {
  return Math.round((dayOf(e.date).getTime() - dayOf(isoOf(now)).getTime()) / 86_400_000);
}

export type EventPhase = "draft" | "upcoming" | "today" | "live" | "past" | "cancelled";

/** Where the event is: a draft, on sale ahead of the day, today, happening now, or over.
 *  Worked out from the date, so a published event moves to Past on its own once it's done. */
export function eventPhase(e: BusinessEvent, now = new Date()): EventPhase {
  if (e.status === "draft") return "draft";
  if (e.status === "cancelled") return "cancelled";
  if (e.status === "past") return "past";
  const days = daysUntil(e, now);
  if (days < 0) return "past";
  if (days > 0) return "upcoming";
  const mins = now.getHours() * 60 + now.getMinutes();
  const start = minutesOf(e.startTime) ?? 0;
  const end = minutesOf(e.endTime) ?? start + 180;
  if (mins >= end) return "past";
  return mins >= start ? "live" : "today";
}

/** The short "when" line beside the status chip: "Today · 8 PM", "Tomorrow", "In 4 days";
 *  for a past event (whose chip already says Ended) how long ago. */
export function countdown(e: BusinessEvent, now = new Date()) {
  const phase = eventPhase(e, now);
  const days = daysUntil(e, now);
  const { month, day } = dateParts(e);
  const date = `${month.charAt(0)}${month.slice(1).toLowerCase()} ${day}`;
  if (phase === "cancelled") return "Cancelled";
  if (phase === "past") {
    const ago = -days;
    return ago <= 0 ? "Earlier today" : ago === 1 ? "Yesterday" : ago < 14 ? `${ago} days ago` : ago < 60 ? `${Math.round(ago / 7)} weeks ago` : date;
  }
  if (phase === "live") return "Happening now";
  if (phase === "today") return `Today · ${fmtTime(e.startTime)}`;
  if (days === 1) return "Tomorrow";
  if (days < 7) return `In ${days} days`;
  if (days < 14) return "Next week";
  return phase === "draft" ? date : `In ${Math.round(days / 7)} weeks`;
}

export type SalesState = "sold_out" | "selling" | "not_on_sale";

export function salesState(e: BusinessEvent): SalesState {
  if (e.status === "draft" || e.status === "cancelled") return "not_on_sale";
  if (e.ticketsTotal > 0 && e.ticketsSold >= e.ticketsTotal) return "sold_out";
  return "selling";
}

export const soldPct = (e: BusinessEvent) => (e.ticketsTotal ? (e.ticketsSold / e.ticketsTotal) * 100 : 0);

/** Gross, Sparkr's 10%, influencer commission and what's left for the business. */
export function moneyOf(e: BusinessEvent, commission = 0) {
  const gross = e.ticketsSold * e.ticketPrice;
  const fee = gross * SPARKR_TICKET_FEE;
  return { gross, fee, commission, net: gross - fee - commission };
}

/** Over, one way or another: a past or cancelled event is a read-only record. */
export const isClosed = (e: BusinessEvent) => {
  const p = eventPhase(e);
  return p === "past" || p === "cancelled";
};
