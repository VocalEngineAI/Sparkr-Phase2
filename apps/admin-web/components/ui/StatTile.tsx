import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { Card, type CardTone } from "@/components/ui/Card";

type Props = {
  label: string;
  value: ReactNode;
  detail?: string;
  /** Percent change; draws the green / coral arrow line under the value. */
  trendPct?: number;
  tone?: CardTone;
  /** Makes the whole tile a link, with a chevron — the reference's quick-access cards. */
  href?: string;
  className?: string;
};

/** One figure with its label: the hub numbers, and the quick-access tiles when given an href. */
export function StatTile({ label, value, detail, trendPct, tone = "white", href, className }: Props) {
  const onColour = tone === "brand" || tone === "ink";
  const body = (
    <Card tone={tone} className={cn("h-full justify-between gap-5", href && "transition-colors", href && tone === "white" && "hover:bg-fill", href && tone === "tint" && "hover:bg-line/70", className)}>
      <div className="flex items-start justify-between gap-2">
        <p className={cn("text-[11px] font-bold uppercase tracking-[0.14em]", onColour ? "text-white/75" : "text-slate")}>{label}</p>
        {href ? <ChevronRight size={18} className={cn("-mr-1 -mt-0.5 shrink-0", onColour ? "text-white/80" : "text-slate")} /> : null}
      </div>
      <div>
        <p className={cn("admin-stat-value font-bold tracking-tight", onColour ? "text-white" : "text-ink")}>{value}</p>
        {trendPct !== undefined ? (
          <p className={cn("mt-1 flex items-center gap-1 text-sm font-semibold", onColour ? "text-white/85" : trendPct >= 0 ? "text-green" : "text-coral")}>
            {trendPct >= 0 ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}
            {Math.abs(trendPct)}%<span className={cn("font-normal", onColour ? "text-white/70" : "text-slate")}> vs last month</span>
          </p>
        ) : detail ? (
          <p className={cn("mt-1 text-sm", onColour ? "text-white/80" : "text-slate")}>{detail}</p>
        ) : null}
      </div>
    </Card>
  );
  return href ? (
    <Link href={href} className="block h-full rounded-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-blue/40">
      {body}
    </Link>
  ) : (
    body
  );
}
