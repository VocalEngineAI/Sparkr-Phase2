"use client";

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

type Props = {
  open: boolean;
  onClose: () => void;
  src: string;
  caption?: ReactNode;
};

// A photo blown up full-size over a blurred backdrop — no white card, just the image and an
// optional caption beneath it. Esc and the backdrop close it, same as Modal.
export function Lightbox({ open, onClose, src, caption }: Props) {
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
    <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-3 bg-ink/70 p-6 backdrop-blur-md" onClick={onClose}>
      <button type="button" onClick={onClose} className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label="Close">
        <X size={20} />
      </button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="max-h-[85vh] max-w-full rounded-card object-contain shadow-float" onClick={(e) => e.stopPropagation()} />
      {caption ? <div className="text-sm font-medium text-white/90">{caption}</div> : null}
    </div>,
    document.body
  );
}
