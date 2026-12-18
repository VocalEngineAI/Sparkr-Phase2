import type { ComponentType } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { cn } from "@/lib/cn";
import { Card, CardContent } from "@/components/ui/Card";

type Props = {
  icon: ComponentType<{ size?: number; className?: string }>;
  /** Icon tile tint, always the `/10` pattern: `bg-success/10 text-success`, … */
  iconClassName?: string;
  label: string;
  value: string | number;
  detail?: string;
  /** Percent change; draws the green/red arrow line under the value. */
  trendPct?: number;
  trendLabel?: string;
};

export function StatCard({ icon: Icon, iconClassName = "bg-brand-blue/10 text-brand-blue", label, value, detail, trendPct, trendLabel = "vs last period" }: Props) {
  const up = (trendPct ?? 0) >= 0;
  return (
    <Card>
      <CardContent className="p-[clamp(10px,1vh+5px,16px)]">
        <div className="flex items-center gap-2">
          <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-transform hover:scale-110", iconClassName)}>
            <Icon size={18} />
          </span>
          <span className="text-sm text-secondary">{label}</span>
        </div>
        <p className="admin-stat-value mt-2 font-bold text-primary">{value}</p>
        {trendPct !== undefined ? (
          <p className={cn("mt-1 flex items-center gap-1 text-sm font-medium", up ? "text-success" : "text-danger")}>
            {up ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
            {Math.abs(trendPct)}%<span className="font-normal text-secondary">{trendLabel}</span>
          </p>
        ) : detail ? (
          <p className="mt-1 text-sm text-secondary">{detail}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}
