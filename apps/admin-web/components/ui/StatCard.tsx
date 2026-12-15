import type { ComponentType } from "react";
import { cn } from "@/lib/cn";
import { Card, CardContent } from "@/components/ui/Card";

type Props = {
  icon: ComponentType<{ size?: number; className?: string }>;
  iconClassName?: string;
  label: string;
  value: string | number;
  detail?: string;
};

export function StatCard({ icon: Icon, iconClassName = "bg-brand-blue/10 text-brand-blue", label, value, detail }: Props) {
  return (
    <Card>
      <CardContent className="p-[clamp(10px,1vh+5px,16px)]">
        <div className="flex items-center gap-2">
          <span className={cn("flex h-9 w-9 items-center justify-center rounded-lg", iconClassName)}>
            <Icon size={18} />
          </span>
          <span className="text-sm text-secondary">{label}</span>
        </div>
        <p className="admin-stat-value mt-2 font-bold text-primary">{value}</p>
        {detail ? <p className="mt-1 text-sm text-secondary">{detail}</p> : null}
      </CardContent>
    </Card>
  );
}
