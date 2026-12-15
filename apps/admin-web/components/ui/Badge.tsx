import { cn } from "@/lib/cn";

export type BadgeTone = "success" | "warning" | "danger" | "info" | "neutral";

const TONE_CLASS: Record<BadgeTone, { bg: string; text: string; dot: string }> = {
  success: { bg: "bg-success/10", text: "text-success", dot: "bg-success" },
  warning: { bg: "bg-warning/10", text: "text-warning", dot: "bg-warning" },
  danger: { bg: "bg-danger/10", text: "text-danger", dot: "bg-danger" },
  info: { bg: "bg-brand-blue/10", text: "text-brand-blue", dot: "bg-brand-blue" },
  neutral: { bg: "bg-subtle", text: "text-secondary", dot: "bg-secondary" },
};

export function Badge({ label, tone = "neutral", className }: { label: string; tone?: BadgeTone; className?: string }) {
  const meta = TONE_CLASS[tone];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold", meta.bg, meta.text, className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} aria-hidden="true" />
      {label}
    </span>
  );
}
