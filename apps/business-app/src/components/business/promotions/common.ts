import type { MemberOffer, MemberPromotion, MemberPromotionKind } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { mix, money, type IconName } from "@sparkr/ui/components/kit";

// Shared vocabulary for Member Promotions (Feature 13): kinds, offer wording, schedules,
// status and the "when" chip. Every member sees the same offers; there are no customer tiers.

export const KIND: Record<MemberPromotionKind, { label: string; short: string; icon: IconName; description: string; gradient: [string, string] }> = {
  daily: {
    label: "Daily offer",
    short: "DAILY",
    icon: "sunny-outline",
    description: "Every day, all day or during set hours.",
    gradient: [colors.primary, colors.deepBlue],
  },
  weekly: {
    label: "Weekly offer",
    short: "WEEKLY",
    icon: "repeat-outline",
    description: "On chosen days each week, e.g. free sake on Tuesdays.",
    gradient: [colors.gold, mix(colors.gold, colors.coral, 0.55)],
  },
  time_specific: {
    label: "Time-specific",
    short: "HOURS",
    icon: "time-outline",
    description: "A set window on set days, e.g. double coins 12–3 PM.",
    gradient: [colors.green, mix(colors.green, colors.deepBlue, 0.5)],
  },
  holiday: {
    label: "Holiday",
    short: "HOLIDAY",
    icon: "gift-outline",
    description: "For a date or a few days: Christmas, New Year, Lunar New Year.",
    gradient: [colors.coral, mix(colors.coral, colors.gold, 0.45)],
  },
  birthday: {
    label: "Birthday treat",
    short: "BIRTHDAY",
    icon: "balloon-outline",
    description: "For each member around their own birthday, from their card.",
    gradient: [colors.cyan, colors.primaryDeep],
  },
};

export const KINDS: MemberPromotionKind[] = ["daily", "weekly", "time_specific", "holiday", "birthday"];

export const OFFER_TYPES: { key: MemberOffer["type"]; label: string }[] = [
  { key: "percent_off", label: "% off" },
  { key: "amount_off", label: "$ off" },
  { key: "free_item", label: "Free item" },
  { key: "bonus_coins", label: "Bonus coins" },
  { key: "coin_multiplier", label: "Extra coins" },
];

/** The big words on the card: "15% OFF", "2× COINS". */
export function offerHeadline(o: MemberOffer) {
  switch (o.type) {
    case "percent_off":
      return `${o.value}% OFF`;
    case "amount_off":
      return `${money(o.value)} OFF`;
    case "free_item":
      return "FREE";
    case "bonus_coins":
      return `+${o.value} COINS`;
    case "coin_multiplier":
      return `${o.value}× COINS`;
  }
}

/** One line saying what the member gets. */
export function offerLine(o: MemberOffer) {
  switch (o.type) {
    case "percent_off":
      return `${o.value}% off the bill`;
    case "amount_off":
      return `${money(o.value)} off the bill`;
    case "free_item":
      return o.item ? `Free ${o.item.charAt(0).toLowerCase()}${o.item.slice(1)}` : "A free item";
    case "bonus_coins":
      return `${o.value} bonus coins (worth ${money(o.value)})`;
    case "coin_multiplier":
      return `${o.value === 2 ? "Double" : o.value === 3 ? "Triple" : `${o.value}×`} coins on the bill`;
  }
}

const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_LONG = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];
const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "17:00" → "5 PM", "11:30" → "11:30 AM". */
export function fmtTime(hm: string) {
  const [h, m] = hm.split(":").map(Number);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`;
}

export function fmtWindow(start?: string, end?: string) {
  return start && end ? `${fmtTime(start)}–${fmtTime(end)}` : "";
}

/** "2026-12-24" → "Dec 24". */
export function fmtDate(iso: string) {
  const [, m, d] = iso.split("-").map(Number);
  return `${MONTH[m - 1]} ${d}`;
}

export function fmtDays(days: number[] = []) {
  const set = [...new Set(days)].sort((a, b) => a - b);
  if (set.length === 7) return "Every day";
  if (set.length === 5 && [1, 2, 3, 4, 5].every((d) => set.includes(d))) return "Weekdays";
  if (set.length === 2 && set.includes(0) && set.includes(6)) return "Weekends";
  if (set.length === 1) return DAY_LONG[set[0]];
  // Monday-first reads naturally.
  return [...set.filter((d) => d !== 0), ...set.filter((d) => d === 0)].map((d) => DAY[d]).join(", ");
}

const BIRTHDAY_WINDOW = { day: "On each member's birthday", week: "During each member's birthday week", month: "All through each member's birthday month" };

/** When it runs, in words. */
export function describeSchedule(p: MemberPromotion) {
  const hours = fmtWindow(p.startTime, p.endTime);
  switch (p.kind) {
    case "daily":
      return hours ? `Every day · ${hours}` : "Every day, all day";
    case "weekly":
    case "time_specific":
      return [fmtDays(p.days), hours].filter(Boolean).join(" · ");
    case "holiday":
      if (!p.startDate) return "";
      return !p.endDate || p.endDate === p.startDate ? fmtDate(p.startDate) : `${fmtDate(p.startDate)} – ${fmtDate(p.endDate)}`;
    case "birthday":
      return BIRTHDAY_WINDOW[p.birthdayWindow ?? "week"];
  }
}

export type PromoStatus = "live" | "upcoming" | "paused" | "ended";

const isoOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Live = switched on and in its run; holiday offers are upcoming before their dates and ended after. */
export function promoStatus(p: MemberPromotion, now = new Date()): PromoStatus {
  const today = isoOf(now);
  if (p.kind === "holiday" && p.endDate && p.endDate < today) return "ended";
  if (!p.active) return "paused";
  if (p.kind === "holiday" && p.startDate && p.startDate > today) return "upcoming";
  return "live";
}

export const STATUS_CHIP: Record<PromoStatus, { label: string; tone: "success" | "accent" | "neutral" }> = {
  live: { label: "LIVE", tone: "success" },
  upcoming: { label: "UPCOMING", tone: "accent" },
  paused: { label: "PAUSED", tone: "neutral" },
  ended: { label: "ENDED", tone: "neutral" },
};

const minutesOf = (hm: string) => {
  const [h, m] = hm.split(":").map(Number);
  return h * 60 + m;
};

/** The chip saying when members can use it next: "On now · until 3 PM", "Next: Tue", "In 16 days". */
export function whenLabel(p: MemberPromotion, now = new Date()): { text: string; now: boolean } {
  const status = promoStatus(p, now);
  if (status === "ended") return { text: `Ended ${fmtDate(p.endDate!)}`, now: false };
  if (p.kind === "birthday") return { text: p.birthdayWindow === "month" ? "Birthday month" : p.birthdayWindow === "day" ? "On the day" : "Birthday week", now: false };
  if (p.kind === "holiday") {
    const today = isoOf(now);
    if (p.startDate && p.startDate > today) {
      const days = Math.round((Date.parse(p.startDate) - Date.parse(today)) / 86_400_000);
      return { text: days === 1 ? "Tomorrow" : `In ${days} days`, now: false };
    }
    return { text: p.endDate && p.endDate !== today ? `Until ${fmtDate(p.endDate)}` : "Today only", now: true };
  }

  const days = p.kind === "daily" ? [0, 1, 2, 3, 4, 5, 6] : p.days ?? [];
  const mins = now.getHours() * 60 + now.getMinutes();
  const start = p.startTime ? minutesOf(p.startTime) : 0;
  const end = p.endTime ? minutesOf(p.endTime) : 24 * 60;
  const today = now.getDay();
  if (days.includes(today)) {
    if (mins >= start && mins < end) return { text: p.endTime ? `On now · until ${fmtTime(p.endTime)}` : "On today", now: true };
    if (mins < start) return { text: `Today from ${fmtTime(p.startTime!)}`, now: false };
  }
  for (let i = 1; i <= 7; i++) {
    const d = (today + i) % 7;
    if (days.includes(d)) return { text: i === 1 ? "Next: tomorrow" : `Next: ${DAY[d]}`, now: false };
  }
  return { text: "No days set", now: false };
}
