"use client";

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
  children: ReactNode;
};

const SIZE = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl" };

// Centred dialog over a blurred page: Esc and the backdrop close it, and the page behind
// can't scroll while it's open. Create / edit forms carry no explanation inside, only fields.
export function Modal({ open, onClose, title, description, footer, size = "md", children }: Props) {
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
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/40 p-0 backdrop-blur-sm sm:items-center sm:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn("flex max-h-[92vh] w-full flex-col rounded-t-card bg-surface shadow-float sm:rounded-card", SIZE[size])}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 pb-2 pt-6">
          <div className="min-w-0">
            <h2 className="text-xl font-bold tracking-tight text-ink">{title}</h2>
            {description ? <p className="mt-1 text-sm text-slate">{description}</p> : null}
          </div>
          <button type="button" onClick={onClose} className="-mr-2 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate hover:bg-fill hover:text-ink" aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <div className="admin-scroll overflow-y-auto px-6 py-4">{children}</div>
        {footer ? <div className="flex flex-col-reverse gap-2 px-6 pb-6 pt-2 sm:flex-row sm:justify-end">{footer}</div> : null}
      </div>
    </div>,
    document.body
  );
}

/** A yes / no question: one sentence, two buttons. */
export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  body,
  confirmLabel = "Confirm",
  danger = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  body: ReactNode;
  confirmLabel?: string;
  danger?: boolean;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <button type="button" onClick={onClose} className="inline-flex h-11 items-center justify-center rounded-full px-5 text-sm font-semibold text-ink hover:bg-fill">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={cn("inline-flex h-11 items-center justify-center rounded-full px-5 text-sm font-semibold text-white", danger ? "bg-coral hover:bg-coral/90" : "bg-deep-blue hover:bg-deep-blue-dark")}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-[15px] leading-6 text-ink">{body}</p>
    </Modal>
  );
}
