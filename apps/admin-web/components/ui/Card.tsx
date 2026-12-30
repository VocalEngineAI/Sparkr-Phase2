import { type HTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export type CardTone = "white" | "tint" | "brand" | "gold" | "coral" | "green" | "ink";

// Flat surfaces with a hairline, no shadows. `tint` is the reference's soft grey card,
// `brand` the one highlighted blue card.
const TONE: Record<CardTone, string> = {
  white: "border border-line bg-surface text-ink",
  tint: "bg-fill text-ink",
  brand: "bg-deep-blue text-white",
  gold: "bg-gold-tint text-ink",
  coral: "bg-coral-tint text-ink",
  green: "bg-green-tint text-ink",
  ink: "bg-ink text-white",
};

type CardProps = HTMLAttributes<HTMLDivElement> & {
  tone?: CardTone;
  /** Turn the inner padding off for tables and row lists that run edge to edge. */
  flush?: boolean;
};

/** The one surface for anything discrete (a stat, a queue item, a table). */
export function Card({ tone = "white", flush = false, className, ...props }: CardProps) {
  return <div className={cn("flex flex-col rounded-card", TONE[tone], !flush && "p-5", className)} {...props} />;
}

/** A card's title row: title on the left, an action / badge on the right. */
export function CardHeader({ title, sub, aside, className }: { title: ReactNode; sub?: ReactNode; aside?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-4 flex flex-wrap items-start justify-between gap-x-4 gap-y-2", className)}>
      <div className="min-w-0">
        <h3 className="text-[15px] font-semibold leading-6 text-ink">{title}</h3>
        {sub ? <p className="mt-0.5 text-sm text-slate">{sub}</p> : null}
      </div>
      {aside ? <div className="flex shrink-0 items-center gap-2">{aside}</div> : null}
    </div>
  );
}

/** Small-caps grey label over a flat group, like the reference's "QUICK ACCESS". */
export function SectionLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("text-[11px] font-bold uppercase tracking-[0.14em] text-slate", className)}>{children}</p>;
}

/** A flat group on the page: label row, then its content. */
export function Section({ label, aside, children, className }: { label: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("flex flex-col gap-3", className)}>
      <div className="flex items-center justify-between gap-3">
        <SectionLabel>{label}</SectionLabel>
        {aside ? <div className="flex items-center gap-2">{aside}</div> : null}
      </div>
      {children}
    </section>
  );
}

/** A figure with its label under it, for a card's numbers row. */
export function Metric({
  label,
  value,
  tone = "ink",
  className,
  labelClassName,
}: {
  label: string;
  value: ReactNode;
  tone?: "ink" | "white" | "primary" | "coral" | "green" | "gold";
  className?: string;
  /** Override the label's default colour (grey, or white/75 on a brand tone). */
  labelClassName?: string;
}) {
  const color = {
    ink: "text-ink",
    white: "text-white",
    primary: "text-deep-blue",
    coral: "text-coral",
    green: "text-green",
    gold: "text-gold",
  }[tone];
  return (
    <div className={cn("min-w-0", className)}>
      <p className={cn("text-xl font-bold leading-7 tracking-tight", color)}>{value}</p>
      <p className={cn("mt-0.5 text-xs", labelClassName ?? (tone === "white" ? "text-white/75" : "text-slate"))}>{label}</p>
    </div>
  );
}

/** A hairline between flat rows. */
export function Rows({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("divide-y divide-line", className)}>{children}</div>;
}
