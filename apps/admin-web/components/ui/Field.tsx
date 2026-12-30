import {
  Children,
  isValidElement,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type InputHTMLAttributes,
  type OptionHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

// The one text field, the same underline look as the mobile apps' Field: a small-caps label,
// the control, a hairline that turns brand blue on focus, and an error / hint line beneath.
type Shared = {
  label?: string;
  required?: boolean;
  error?: string;
  hint?: string;
  /** Trailing text inside the field, e.g. a unit. */
  suffix?: ReactNode;
  /** Leading text inside the field, e.g. "$". */
  prefix?: ReactNode;
  className?: string;
};

const CONTROL = "w-full min-w-0 bg-transparent text-[15px] text-ink placeholder:text-slate/60 focus:outline-none disabled:cursor-not-allowed disabled:text-slate";

function Frame({ id, label, required, error, hint, suffix, prefix, className, children, trailing }: Shared & { id: string; children: ReactNode; trailing?: ReactNode }) {
  return (
    <div className={cn("flex min-w-0 flex-col", className)}>
      {label ? (
        <label htmlFor={id} className="mb-1 text-[11px] font-bold uppercase tracking-[0.12em] text-slate">
          {label}
          {required ? <span className="text-coral"> *</span> : null}
        </label>
      ) : null}
      <div className={cn("flex items-center gap-2 border-b pb-2 transition-colors focus-within:border-deep-blue", error ? "border-coral" : "border-line")}>
        {prefix ? <span className="shrink-0 text-[15px] text-slate">{prefix}</span> : null}
        {children}
        {suffix ? <span className="shrink-0 text-sm font-semibold text-slate">{suffix}</span> : null}
        {trailing}
      </div>
      {error ? <p className="mt-1.5 text-xs font-medium text-coral">{error}</p> : hint ? <p className="mt-1.5 text-xs text-slate">{hint}</p> : null}
    </div>
  );
}

export function Input({ label, required, error, hint, suffix, prefix, className, id, ...props }: Shared & Omit<InputHTMLAttributes<HTMLInputElement>, "className" | "prefix">) {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <Frame id={fieldId} {...{ label, required, error, hint, suffix, prefix, className }}>
      <input id={fieldId} required={required} aria-invalid={!!error} className={cn(CONTROL, "h-8")} {...props} />
    </Frame>
  );
}

// Sparkr's own listbox, not the browser's native dropdown (which can't be styled and looks
// out of place next to the rest of the kit): a button showing the current value, and an
// absolutely positioned option list drawn with the same surface/shadow as the "…" Menu.
export function Select({ label, required, error, hint, className, id, children, value, onChange, disabled, ...props }: Shared & Omit<SelectHTMLAttributes<HTMLSelectElement>, "className">) {
  const auto = useId();
  const fieldId = id ?? auto;
  const [open, setOpen] = useState(false);
  const [rect, setRect] = useState<{ left: number; top: number; width: number } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const options = Children.toArray(children)
    .filter((c): c is ReactElement<OptionHTMLAttributes<HTMLOptionElement>> => isValidElement(c))
    .map((c) => ({ value: String(c.props.value ?? ""), label: c.props.children, disabled: c.props.disabled }));
  const selected = options.find((o) => o.value === value) ?? options[0];

  // The list is portalled to <body> and positioned with fixed coords (instead of being
  // absolutely positioned inside this field) so it can't be clipped by a Modal/Drawer's own
  // overflow-y-auto scroller, and always opens downward from the button.
  const place = () => {
    const r = ref.current?.getBoundingClientRect();
    if (r) setRect({ left: r.left, top: r.bottom, width: r.width });
  };

  useLayoutEffect(() => {
    if (!open) return;
    place();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node) && !listRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open]);

  const choose = (v: string) => {
    setOpen(false);
    onChange?.({ target: { value: v } } as unknown as ChangeEvent<HTMLSelectElement>);
  };

  return (
    <Frame id={fieldId} {...{ label, required, error, hint, className }}>
      <div ref={ref} className="relative w-full min-w-0">
        <button
          type="button"
          id={fieldId}
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-invalid={!!error}
          onClick={() => setOpen((o) => !o)}
          className={cn(CONTROL, "flex h-8 w-full items-center justify-between gap-2 text-left")}
        >
          <span className="truncate">{selected?.label}</span>
          <ChevronDown size={16} className={cn("shrink-0 text-slate transition-transform", open && "rotate-180")} />
        </button>
        {open && rect
          ? createPortal(
              <div
                ref={listRef}
                role="listbox"
                style={{ position: "fixed", left: rect.left, top: rect.top, width: rect.width }}
                className="z-[70] mt-1.5 max-h-60 overflow-y-auto rounded-tile border border-line bg-surface p-1.5 shadow-float"
              >
                {options.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    role="option"
                    aria-selected={o.value === selected?.value}
                    disabled={o.disabled}
                    onClick={() => choose(o.value)}
                    className={cn(
                      "flex h-9 w-full items-center justify-between gap-2 rounded-[10px] px-3 text-left text-sm font-medium transition-colors disabled:opacity-40",
                      o.value === selected?.value ? "bg-deep-blue-tint text-deep-blue" : "text-ink hover:bg-fill"
                    )}
                  >
                    <span className="truncate">{o.label}</span>
                    {o.value === selected?.value ? <Check size={14} className="shrink-0" /> : null}
                  </button>
                ))}
              </div>,
              document.body
            )
          : null}
      </div>
    </Frame>
  );
}

export function Textarea({ label, required, error, hint, className, id, ...props }: Shared & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "className">) {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <Frame id={fieldId} {...{ label, required, error, hint, className }}>
      <textarea id={fieldId} required={required} aria-invalid={!!error} className={cn(CONTROL, "min-h-20 resize-y py-1")} {...props} />
    </Frame>
  );
}

/** A label for a control that isn't a text field (a chip group, a switch row). */
export function FieldLabel({ children, required, className }: { children: ReactNode; required?: boolean; className?: string }) {
  return (
    <p className={cn("mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-slate", className)}>
      {children}
      {required ? <span className="text-coral"> *</span> : null}
    </p>
  );
}

/** A compact pill-shaped number box for editing one figure in a row (a fee %, a price). */
export function PillInput({ className, suffix, prefix, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "className" | "prefix"> & { className?: string; suffix?: ReactNode; prefix?: ReactNode }) {
  return (
    <span className={cn("inline-flex h-10 items-center gap-1 rounded-full bg-fill px-3.5 text-sm font-semibold text-ink focus-within:ring-2 focus-within:ring-deep-blue/40", className)}>
      {prefix ? <span className="text-slate">{prefix}</span> : null}
      <input className="w-16 bg-transparent text-right font-semibold text-ink focus:outline-none" {...props} />
      {suffix ? <span className="text-slate">{suffix}</span> : null}
    </span>
  );
}

/** The search pill: a rounded tinted field with a leading icon. */
export function SearchInput({ className, icon, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "className"> & { className?: string; icon?: ReactNode }) {
  return (
    <label className={cn("flex h-11 items-center gap-2.5 rounded-full bg-fill px-4 text-sm text-ink focus-within:ring-2 focus-within:ring-deep-blue/30", className)}>
      {icon ? <span className="shrink-0 text-slate">{icon}</span> : null}
      <input type="search" className="w-full min-w-0 bg-transparent placeholder:text-slate/70 focus:outline-none" {...props} />
    </label>
  );
}
