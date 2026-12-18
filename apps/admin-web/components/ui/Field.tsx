import { useId, type ComponentType, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type Shared = {
  label?: string;
  required?: boolean;
  error?: string;
  /** Leading icon, drawn in text-secondary unless `iconTile` is set. */
  icon?: ComponentType<{ size?: number; className?: string }>;
  /** The login page's style: the icon in a small brand-tinted tile. */
  iconTile?: boolean;
  /** Trailing text or element inside the field, e.g. a unit. */
  suffix?: ReactNode;
  className?: string;
};

const CONTROL = "w-full bg-transparent text-primary placeholder:text-secondary focus:outline-none disabled:cursor-not-allowed";

function Frame({ id, label, required, error, icon: Icon, iconTile, suffix, className, children }: Shared & { id: string; children: ReactNode }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label ? (
        <label htmlFor={id} className="text-sm font-bold text-primary">
          {label}
          {required ? <span className="text-danger"> *</span> : null}
        </label>
      ) : null}
      <div
        className={cn(
          "flex items-center gap-3 rounded-lg border bg-card px-4 py-3 focus-within:border-brand-blue focus-within:ring-1 focus-within:ring-brand-blue has-[:disabled]:bg-app has-[:disabled]:opacity-70",
          error ? "border-danger" : "border-subtle"
        )}
      >
        {Icon ? (
          iconTile ? (
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-brand-blue/10 text-brand-blue">
              <Icon size={14} />
            </span>
          ) : (
            <Icon size={18} className="shrink-0 text-secondary" />
          )
        ) : null}
        {children}
        {suffix ? <span className="shrink-0 text-sm font-semibold text-secondary">{suffix}</span> : null}
      </div>
      {error ? <p className="text-sm text-danger">{error}</p> : null}
    </div>
  );
}

export function Input({ label, required, error, icon, iconTile, suffix, className, id, ...props }: Shared & Omit<InputHTMLAttributes<HTMLInputElement>, "className">) {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <Frame id={fieldId} {...{ label, required, error, icon, iconTile, suffix, className }}>
      <input id={fieldId} required={required} aria-invalid={!!error} className={CONTROL} {...props} />
    </Frame>
  );
}

export function Select({ label, required, error, icon, iconTile, className, id, children, ...props }: Shared & Omit<SelectHTMLAttributes<HTMLSelectElement>, "className">) {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <Frame id={fieldId} {...{ label, required, error, icon, iconTile, className }}>
      <select id={fieldId} required={required} aria-invalid={!!error} className={cn(CONTROL, "cursor-pointer")} {...props}>
        {children}
      </select>
    </Frame>
  );
}

export function Textarea({ label, required, error, icon, iconTile, className, id, ...props }: Shared & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "className">) {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <Frame id={fieldId} {...{ label, required, error, icon, iconTile, className }}>
      <textarea id={fieldId} required={required} aria-invalid={!!error} className={cn(CONTROL, "resize-y")} {...props} />
    </Frame>
  );
}

/** A label for a control that isn't a text field (a chip group, …), same style as the fields'. */
export function FieldLabel({ children, required }: { children: ReactNode; required?: boolean }) {
  return (
    <p className="mb-1.5 text-sm font-bold text-primary">
      {children}
      {required ? <span className="text-danger"> *</span> : null}
    </p>
  );
}
