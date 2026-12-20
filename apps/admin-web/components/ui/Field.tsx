import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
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

export function Select({ label, required, error, hint, className, id, children, ...props }: Shared & Omit<SelectHTMLAttributes<HTMLSelectElement>, "className">) {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <Frame id={fieldId} {...{ label, required, error, hint, className }} trailing={<ChevronDown size={16} className="pointer-events-none -ml-6 shrink-0 text-slate" />}>
      <select id={fieldId} required={required} aria-invalid={!!error} className={cn(CONTROL, "h-8 cursor-pointer appearance-none pr-6")} {...props}>
        {children}
      </select>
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
