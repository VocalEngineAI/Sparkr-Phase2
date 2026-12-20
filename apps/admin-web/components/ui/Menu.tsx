"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/cn";

export type MenuItem = {
  label: string;
  onSelect: () => void;
  /** Coral text for anything destructive. */
  danger?: boolean;
  disabled?: boolean;
};

type Props = {
  items: MenuItem[];
  /** The trigger; defaults to the "…" button the reference uses at the end of each row. */
  trigger?: ReactNode;
  align?: "left" | "right";
  label?: string;
  className?: string;
};

/** The "…" action menu: a few secondary actions behind one quiet button. */
export function Menu({ items, trigger, align = "right", label = "More actions", className }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className={cn("relative inline-flex", className)}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={trigger ? undefined : label}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        className={trigger ? "inline-flex w-full" : "flex h-9 w-9 items-center justify-center rounded-full text-slate transition-colors hover:bg-fill hover:text-ink"}
      >
        {trigger ?? <MoreHorizontal size={18} />}
      </button>
      {open ? (
        <div role="menu" className={cn("absolute top-full z-40 mt-1.5 min-w-44 rounded-tile bg-surface p-1.5 shadow-float", align === "right" ? "right-0" : "left-0")}>
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={(e) => {
                e.stopPropagation();
                setOpen(false);
                item.onSelect();
              }}
              className={cn(
                "flex h-10 w-full items-center whitespace-nowrap rounded-[10px] px-3 text-left text-sm font-semibold transition-colors disabled:opacity-40",
                item.danger ? "text-coral hover:bg-coral-tint" : "text-ink hover:bg-fill"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
