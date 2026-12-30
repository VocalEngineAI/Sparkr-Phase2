import { cn } from "@/lib/cn";

type Props = {
  /** 0–1. */
  value: number;
  tone?: "primary" | "gold" | "coral" | "green" | "white";
  className?: string;
  /** Track for a bar sitting on the brand gradient. */
  onBrand?: boolean;
};

const FILL = { primary: "bg-deep-blue", gold: "bg-gold", coral: "bg-coral", green: "bg-green", white: "bg-white" };

/** A thin rounded track with a brand-coloured fill. */
export function ProgressBar({ value, tone = "primary", onBrand = false, className }: Props) {
  const w = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full", onBrand ? "bg-white/25" : "bg-line", className)} role="progressbar" aria-valuenow={Math.round(w)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn("h-full rounded-full transition-[width]", FILL[tone])} style={{ width: `${w}%` }} />
    </div>
  );
}

/** A horizontal bar row for a simple breakdown chart: label, bar, figure. */
export function BarRow({ label, value, max, display, tone = "primary", labelClassName }: { label: string; value: number; max: number; display: string; tone?: Props["tone"]; labelClassName?: string }) {
  return (
    <div className="flex items-center gap-3 py-2">
      <span className={cn("w-28 shrink-0 truncate text-sm", labelClassName ?? "text-slate")}>{label}</span>
      <ProgressBar value={max ? value / max : 0} tone={tone} className="h-2.5" />
      <span className="w-20 shrink-0 text-right text-sm font-semibold text-ink">{display}</span>
    </div>
  );
}
