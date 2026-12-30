// Small display helpers shared by every admin page.
import type { Tone } from "@/components/ui/Badge";
import type { AuditArea } from "@sparkr/shared";

export function money(n: number, opts: { cents?: boolean } = {}) {
  const cents = opts.cents ?? !Number.isInteger(n);
  return `$${n.toLocaleString("en-US", { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: 2 })}`;
}

export function compact(n: number) {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

export function count(n: number) {
  return n.toLocaleString("en-US");
}

export function initialsOf(name: string) {
  return name
    .replace(/^@/, "")
    .split(/[\s._-]+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

/** "2026-12-19" → "Dec 19, 2026". Anything that isn't an ISO date is shown as is. */
export function fmtDate(iso: string, withYear = true) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", ...(withYear ? { year: "numeric" } : {}) });
}

export function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function nowTime() {
  return new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

export function plural(n: number, word: string, pluralWord = `${word}s`) {
  return `${count(n)} ${n === 1 ? word : pluralWord}`;
}

export function pct(n: number) {
  return `${n}%`;
}

/** Days between today and an ISO date (negative when it's already passed). */
export function daysUntil(iso: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return 0;
  const target = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime();
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round((target - today) / 86_400_000);
}

export const PLATFORM_LABEL: Record<string, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
  rednote: "RedNote",
  facebook: "Facebook",
};

export const CATEGORY_LABEL: Record<string, string> = {
  restaurant: "Restaurant",
  nail_salon: "Nail salon",
  spa: "Spa",
};

/** The audit log's area badges — shared by the Audit Log page and Overview's Recent activity. */
export const AREA_LABEL: Record<AuditArea, { label: string; tone: Tone }> = {
  approvals: { label: "Approvals", tone: "warning" },
  disputes: { label: "Disputes", tone: "danger" },
  content: { label: "Moderation", tone: "danger" },
  people: { label: "People", tone: "info" },
  payments: { label: "Payments", tone: "gold" },
  fees: { label: "Fees", tone: "gold" },
  coupons: { label: "Coupons", tone: "success" },
  featured: { label: "Featured", tone: "success" },
  announcements: { label: "Announcements", tone: "info" },
  features: { label: "Features", tone: "neutral" },
  staff: { label: "Staff", tone: "neutral" },
};
