"use client";

import { cn } from "@/lib/cn";

export type ChipItem<K extends string = string> = { key: K; label: string; count?: number };

/** One-of-a-few pills inside a form: light brand tint, solid brand blue while selected. A page's own filter is `Tabs`. */
export function Chips<K extends string>({ items, value, onChange, className }: { items: ChipItem<K>[]; value: K; onChange: (key: K) => void; className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {items.map((c) => {
        const on = c.key === value;
        return (
          <button
            key={c.key}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(c.key)}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-colors",
              on ? "bg-deep-blue text-white" : "bg-fill text-deep-blue hover:bg-deep-blue-tint"
            )}
          >
            {c.label}
            {c.count !== undefined ? <span className={cn("text-[11px] font-bold", on ? "text-white/80" : "text-deep-blue/70")}>{c.count}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

/** Multi-select pills (the announcement's audiences). */
export function ToggleChips<K extends string>({ items, values, onToggle, className }: { items: ChipItem<K>[]; values: K[]; onToggle: (key: K) => void; className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {items.map((c) => {
        const on = values.includes(c.key);
        return (
          <button
            key={c.key}
            type="button"
            aria-pressed={on}
            onClick={() => onToggle(c.key)}
            className={cn("inline-flex h-9 items-center rounded-full px-3.5 text-[13px] font-semibold transition-colors", on ? "bg-deep-blue text-white" : "bg-fill text-deep-blue hover:bg-deep-blue-tint")}
          >
            {c.label}
          </button>
        );
      })}
    </div>
  );
}
