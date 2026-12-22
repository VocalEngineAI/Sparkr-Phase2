"use client";

import { cn } from "@/lib/cn";

export type TabItem<K extends string = string> = { key: K; label: string; count?: number };

/** Underlined page tabs (the customer app's SlidingTabs): a two-to-six-way split of one page. */
export function Tabs<K extends string>({ items, value, onChange, className }: { items: TabItem<K>[]; value: K; onChange: (key: K) => void; className?: string }) {
  return (
    // overflow-x-auto alone makes the browser force overflow-y to auto too (CSS spec), which
    // can show a stray vertical scrollbar on this bar; overflow-y-hidden keeps it horizontal-only.
    <div role="tablist" className={cn("flex gap-1 overflow-x-auto overflow-y-hidden border-b border-line", className)}>
      {items.map((t) => {
        const active = t.key === value;
        return (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.key)}
            className={cn(
              "relative -mb-px flex h-11 shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 text-sm font-semibold transition-colors",
              active ? "border-deep-blue text-ink" : "border-transparent text-slate hover:text-ink"
            )}
          >
            {t.label}
            {t.count !== undefined ? (
              <span className={cn("rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none", active ? "bg-deep-blue-tint text-deep-blue" : "bg-fill text-slate")}>{t.count}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
