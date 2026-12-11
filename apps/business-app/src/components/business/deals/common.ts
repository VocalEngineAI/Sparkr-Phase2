import type { Deal, DealDaily, DealKind, DealStatus } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { compact, money, type IconName } from "@sparkr/ui/components/kit";

// Shared vocabulary for the Happy Hours & Deals screen.
//
// Layout follows the "Happy Hours Deals Dashboard" reference; colours are the app's theme
// tokens (packages/ui/theme.js): blue for actions, peach / coral as accents, green for live,
// white cards floating on the cream page. The keys below keep the role names the components use.

export const D = {
  blue: colors.primaryDeep,
  blueDark: colors.primaryDark,
  blueTint: colors.primaryTint,
  green: colors.green,
  greenBright: colors.green,
  greenTint: colors.greenTint,
  red: colors.coral,
  redTint: colors.coralTint,
  purple: colors.peach,
  purpleTint: colors.peachTint,
  amber: colors.peach,
  ink: colors.text,
  muted: colors.textMuted,
  page: colors.background,
  card: colors.surface,
  line: colors.border,
  chip: colors.muted,
} as const;

/** Cards float on the same soft shadow as the rest of the app. */
export const CARD_SHADOW = shadows.card;

export const KIND: Record<DealKind, { label: string; icon: IconName; description: string }> = {
  happy_hour: { label: "Happy hour", icon: "beer-outline", description: "Repeats on set days and hours, e.g. drinks 4–6 PM." },
  flash: { label: "Flash deal", icon: "flash-outline", description: "Short, urgent offer for a few hours or one day." },
  secret_menu: { label: "Secret menu", icon: "eye-off-outline", description: "Off-menu item only Sparkr members can see." },
  limited_time: { label: "Limited time", icon: "hourglass-outline", description: "Seasonal or dated offer with a start and end." },
};

export const STATUS: Record<DealStatus, { label: string; chip: string; fg: string; bg: string; icon: IconName }> = {
  live: { label: "Live", chip: "LIVE NOW", fg: D.green, bg: D.greenTint, icon: "ellipse" },
  scheduled: { label: "Scheduled", chip: "SCHEDULED", fg: D.purple, bg: D.purpleTint, icon: "time-outline" },
  ended: { label: "Ended", chip: "ENDED", fg: D.muted, bg: D.chip, icon: "checkmark-circle-outline" },
};

export type MetricKey = "views" | "saves" | "redemptions" | "revenue";

export const METRICS: { key: MetricKey; label: string; icon: IconName; color: string }[] = [
  { key: "views", label: "Views", icon: "eye", color: D.blue },
  { key: "redemptions", label: "Redemptions", icon: "ticket", color: D.blue },
  { key: "saves", label: "Saves", icon: "bookmark", color: D.blue },
  { key: "revenue", label: "Revenue", icon: "logo-usd", color: D.blue },
];

export const metricLabel = (key: MetricKey) => METRICS.find((m) => m.key === key)!.label;

export const fmtMetric = (key: MetricKey, n: number) => (key === "revenue" ? money(n) : compact(n));

/** Per-day totals across `deals`, last `days` days, oldest first. */
export function dailySeries(deals: Deal[], days: number): DealDaily[] {
  const len = deals[0]?.history.length ?? 0;
  const from = Math.max(0, len - days);
  const out: DealDaily[] = [];
  for (let i = from; i < len; i++) {
    const row: DealDaily = { date: deals[0].history[i].date, views: 0, saves: 0, redemptions: 0, revenue: 0 };
    for (const d of deals) {
      const h = d.history[i];
      if (!h) continue;
      row.views += h.views;
      row.saves += h.saves;
      row.redemptions += h.redemptions;
      row.revenue += h.revenue;
    }
    out.push(row);
  }
  return out;
}

export const sumSeries = (rows: DealDaily[], key: MetricKey) => rows.reduce((n, r) => n + r[key], 0);

/** Redemptions left before a capped deal closes. Happy-hour limits are per visit, so none. */
export function remainingRedemptions(d: Deal): number | undefined {
  if (!d.redemptionLimit || d.kind === "happy_hour") return undefined;
  return Math.max(0, d.redemptionLimit - d.redemptions);
}

export function ruleLines(d: Deal): string[] {
  return [
    d.minSpend ? `Minimum spend ${money(d.minSpend)}` : null,
    d.redemptionLimit ? (d.kind === "happy_hour" ? `Limit ${d.redemptionLimit} per visit` : `Limit ${d.redemptionLimit} redemptions`) : null,
    d.expires ? `Expires ${d.expires}` : null,
  ].filter((x): x is string => !!x);
}

export const shortDate = (yyyyMmDd: string) => {
  const [y, m, d] = yyyyMmDd.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: "short", day: "numeric" });
};
