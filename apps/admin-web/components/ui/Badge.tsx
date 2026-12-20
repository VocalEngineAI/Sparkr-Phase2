import { cn } from "@/lib/cn";

export type Tone = "success" | "warning" | "danger" | "info" | "neutral" | "gold";

const PILL: Record<Tone, string> = {
  success: "bg-green-tint text-green",
  warning: "bg-gold-tint text-gold",
  danger: "bg-coral-tint text-coral",
  info: "bg-deep-blue-tint text-deep-blue",
  neutral: "bg-fill text-slate",
  gold: "bg-gold-tint text-gold",
};

const DOT: Record<Tone, string> = {
  success: "bg-green",
  warning: "bg-gold",
  danger: "bg-coral",
  info: "bg-deep-blue",
  neutral: "bg-slate",
  gold: "bg-gold",
};

const TEXT: Record<Tone, string> = {
  success: "text-green",
  warning: "text-gold",
  danger: "text-coral",
  info: "text-deep-blue",
  neutral: "text-slate",
  gold: "text-gold",
};

/** A small tinted pill, for counts, tags and audiences. */
export function Badge({ label, tone = "neutral", className }: { label: string; tone?: Tone; className?: string }) {
  return <span className={cn("inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold", PILL[tone], className)}>{label}</span>;
}

/**
 * Dot + label, with an optional sub-line, for every status: success = live / approved,
 * warning = pending, danger = rejected / suspended / overdue, neutral = ended / off.
 */
export function StatusBadge({ label, tone, sub, className }: { label: string; tone: Tone; sub?: string; className?: string }) {
  return (
    <div className={cn("shrink-0", className)}>
      <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold", TEXT[tone])}>
        <span className={cn("h-2 w-2 rounded-full", DOT[tone])} aria-hidden="true" />
        {label}
      </span>
      {sub ? <p className="mt-0.5 text-xs text-slate">{sub}</p> : null}
    </div>
  );
}
