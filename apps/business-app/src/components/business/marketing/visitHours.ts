// A campaign's visit hours are stored as one line of text ("Tue–Fri, 5–7 PM", "Daily,
// 11:30 AM–10 PM", "Any opening hours") because influencers read them as-is. The campaign
// sheet edits them as days + a time window; these turn one into the other.

/** Days are JS weekdays (0 = Sun … 6 = Sat), shown Monday first. */
export const WEEK = [1, 2, 3, 4, 5, 6, 0] as const;
export const DAY_NAME = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const ANY_HOURS = "Any opening hours";

export type VisitWindow = { days: number[]; from: number; to: number }; // minutes since midnight

/** "Mon–Fri", "Sat–Sun", "Mon, Wed, Fri", "Daily". */
function formatDays(days: number[]) {
  if (days.length === 7) return "Daily";
  const runs: number[][] = [];
  for (const d of WEEK) {
    if (!days.includes(d)) continue;
    const last = runs[runs.length - 1];
    const prev = last?.[last.length - 1];
    if (last && prev !== undefined && WEEK.indexOf(prev as (typeof WEEK)[number]) === WEEK.indexOf(d) - 1) last.push(d);
    else runs.push([d]);
  }
  return runs.map((r) => (r.length === 1 ? DAY_NAME[r[0]] : `${DAY_NAME[r[0]]}–${DAY_NAME[r[r.length - 1]]}`)).join(", ");
}

const clock = (mins: number) => {
  const h24 = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return { text: m ? `${h}:${String(m).padStart(2, "0")}` : `${h}`, mer: h24 < 12 ? "AM" : "PM" };
};

/** "5–7 PM", "10 AM–4 PM", "11:30 AM–10 PM". */
export function formatTimeRange(from: number, to: number) {
  const a = clock(from);
  const b = clock(to);
  return a.mer === b.mer ? `${a.text}–${b.text} ${b.mer}` : `${a.text} ${a.mer}–${b.text} ${b.mer}`;
}

export function formatVisitHours(w: VisitWindow) {
  return `${formatDays(w.days)}, ${formatTimeRange(w.from, w.to)}`;
}

const toMins = (h: string, m: string | undefined, mer: string) => ((Number(h) % 12) + (mer === "PM" ? 12 : 0)) * 60 + Number(m ?? 0);

/** The reverse of `formatVisitHours`; null for "Any opening hours" or text it can't read. */
export function parseVisitHours(text: string): VisitWindow | null {
  const cut = text.lastIndexOf(", ");
  if (cut < 0) return null;
  const time = text.slice(cut + 2).match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?–(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/);
  if (!time) return null;
  const [, h1, m1, mer1, h2, m2, mer2] = time;
  const days = new Set<number>();
  for (const part of text.slice(0, cut).split(", ")) {
    if (part === "Daily") WEEK.forEach((d) => days.add(d));
    else {
      const [a, b] = part.split("–").map((n) => DAY_NAME.indexOf(n));
      if (a < 0 || (b !== undefined && b < 0)) return null;
      const i = WEEK.indexOf(a as (typeof WEEK)[number]);
      const j = b === undefined ? i : WEEK.indexOf(b as (typeof WEEK)[number]);
      for (let k = i; k <= j; k++) days.add(WEEK[k]);
    }
  }
  if (!days.size) return null;
  return { days: [...days], from: toMins(h1, m1, mer1 ?? mer2), to: toMins(h2, m2, mer2) };
}
