"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

type ToastTone = "success" | "error" | "info";

type Toast = { id: number; tone: ToastTone; message: string; detail?: string };

type ToastApi = {
  show: (message: string, tone?: ToastTone, detail?: string) => void;
  success: (message: string, detail?: string) => void;
  error: (message: string, detail?: string) => void;
  info: (message: string, detail?: string) => void;
};

const ToastContext = createContext<ToastApi | null>(null);

const DURATION_MS = 4000;

const DOT: Record<ToastTone, string> = {
  success: "bg-green",
  error: "bg-coral",
  info: "bg-deep-blue",
};

// Non-blocking confirmations, bottom-right, same tones as the mobile apps' Toast
// (green = done, coral = removed / failed, brand blue = plain information).
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => setToasts((cur) => cur.filter((t) => t.id !== id)), []);

  const show = useCallback(
    (message: string, tone: ToastTone = "success", detail?: string) => {
      const id = nextId.current++;
      setToasts((cur) => [...cur.slice(-3), { id, tone, message, detail }]);
      setTimeout(() => dismiss(id), DURATION_MS);
    },
    [dismiss]
  );

  const api = useMemo<ToastApi>(
    () => ({
      show,
      success: (m, d) => show(m, "success", d),
      error: (m, d) => show(m, "error", d),
      info: (m, d) => show(m, "info", d),
    }),
    [show]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed bottom-5 right-5 z-[80] flex w-[min(24rem,calc(100vw-2.5rem))] flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id} role="status" className="pointer-events-auto flex items-start gap-3 rounded-tile bg-surface px-4 py-3 shadow-float">
            <span className={cn("mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full", DOT[t.tone])} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">{t.message}</p>
              {t.detail ? <p className="mt-0.5 text-xs text-slate">{t.detail}</p> : null}
            </div>
            <button type="button" onClick={() => dismiss(t.id)} className="-mr-1 -mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate hover:bg-fill hover:text-ink" aria-label="Dismiss">
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within a ToastProvider");
  return ctx;
}
