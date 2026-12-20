"use client";

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

type Props = {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  sub?: ReactNode;
  /** Sits left of the title: an Avatar or logo. */
  lead?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
};

// A detail sheet sliding in from the right (the record behind a table row), so the list
// stays where it was. Esc and the backdrop close it.
export function Drawer({ open, onClose, title, sub, lead, footer, children }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[60] flex justify-end bg-ink/40 backdrop-blur-sm" onClick={onClose}>
      <aside
        role="dialog"
        aria-modal="true"
        className="flex h-full w-full max-w-md flex-col bg-surface shadow-float sm:my-3 sm:mr-3 sm:h-[calc(100%-1.5rem)] sm:rounded-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3 px-6 pb-3 pt-6">
          {lead}
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-bold tracking-tight text-ink">{title}</h2>
            {sub ? <div className="mt-0.5 text-sm text-slate">{sub}</div> : null}
          </div>
          <button type="button" onClick={onClose} className="-mr-2 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate hover:bg-fill hover:text-ink" aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <div className="admin-scroll flex-1 overflow-y-auto px-6 py-3">{children}</div>
        {footer ? <div className="flex flex-wrap items-center justify-end gap-2 px-6 pb-6 pt-3">{footer}</div> : null}
      </aside>
    </div>,
    document.body
  );
}

/** A label / value pair inside a drawer, stacked with hairlines. */
export function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 text-sm">
      <span className="shrink-0 text-slate">{label}</span>
      <span className="min-w-0 text-right font-semibold text-ink">{value}</span>
    </div>
  );
}
