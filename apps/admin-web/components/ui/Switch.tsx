"use client";

import { cn } from "@/lib/cn";

type SwitchProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  className?: string;
};

// A plain on / off switch: 44 × 24 track, blue when on, grey when off, the knob slides
// 20px. The padding around the track lifts the hit area to 44px without any pseudo-element.
export function Switch({ checked, onChange, label, disabled, className }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
      className={cn("group inline-flex shrink-0 cursor-pointer items-center rounded-full p-2.5 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50", className)}
    >
      <span
        aria-hidden="true"
        className={cn(
          "relative block h-6 w-11 rounded-full transition-colors duration-200 group-focus-visible:ring-2 group-focus-visible:ring-deep-blue/40 group-focus-visible:ring-offset-2",
          checked ? "bg-deep-blue" : "bg-slate/35"
        )}
      >
        <span className={cn("absolute left-0.5 top-0.5 block h-5 w-5 rounded-full bg-white shadow-[0_1px_3px_rgba(22,48,74,0.3)] transition-transform duration-200", checked ? "translate-x-5" : "translate-x-0")} />
      </span>
    </button>
  );
}

/** A flat row with a title, an optional line under it, and the switch on the right. */
export function SwitchRow({ title, detail, checked, onChange, tag, disabled }: { title: string; detail?: string; checked: boolean; onChange: (v: boolean) => void; tag?: string; disabled?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-sm font-semibold text-ink">
          {title}
          {tag ? <span className="rounded-full bg-fill px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate">{tag}</span> : null}
        </p>
        {detail ? <p className="mt-0.5 text-xs text-slate">{detail}</p> : null}
      </div>
      <Switch checked={checked} onChange={onChange} label={title} disabled={disabled} className="-mr-2.5" />
    </div>
  );
}
