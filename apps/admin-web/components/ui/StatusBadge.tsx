import { cn } from "@/lib/cn";

export type StatusTone = "success" | "warning" | "danger" | "neutral";

const TONE: Record<StatusTone, { text: string; dot: string }> = {
  success: { text: "text-success", dot: "bg-success" },
  warning: { text: "text-warning", dot: "bg-warning" },
  danger: { text: "text-danger", dot: "bg-danger" },
  neutral: { text: "text-secondary", dot: "bg-secondary" },
};

/**
 * Dot + label, with an optional sub-label under it. success = live/active,
 * warning = pending, danger = disabled/rejected, neutral = ended/inactive.
 */
export function StatusBadge({ label, tone, sub, className }: { label: string; tone: StatusTone; sub?: string; className?: string }) {
  return (
    <div className={cn("shrink-0", className)}>
      <span className={cn("inline-flex items-center gap-1.5 text-sm font-semibold capitalize", TONE[tone].text)}>
        <span className={cn("h-2 w-2 rounded-full", TONE[tone].dot)} aria-hidden="true" />
        {label}
      </span>
      {sub ? <p className="mt-0.5 text-xs text-secondary">{sub}</p> : null}
    </div>
  );
}
