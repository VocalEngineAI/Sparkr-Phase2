import type { HTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

// Sits inside a Card (`CardContent className="p-0"`). Below `md` it scrolls sideways with
// the first column pinned, so wide rows stay readable on a phone.
export function Table({ className, ...props }: HTMLAttributes<HTMLTableElement>) {
  return (
    <div className="overflow-x-auto">
      <table className={cn("w-full min-w-[640px] border-collapse text-left text-sm", className)} {...props} />
    </div>
  );
}

export function THead({ className, ...props }: HTMLAttributes<HTMLTableSectionElement>) {
  return <thead className={cn("[&_tr]:border-b [&_tr]:border-subtle", className)} {...props} />;
}

export function TBody(props: HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody {...props} />;
}

export function TR({ className, ...props }: HTMLAttributes<HTMLTableRowElement>) {
  return <tr className={cn("border-b border-subtle bg-card last:border-b-0", className)} {...props} />;
}

const STICKY = "sticky left-0 z-10 bg-card md:static";

export function TH({ className, sticky, ...props }: ThHTMLAttributes<HTMLTableCellElement> & { sticky?: boolean }) {
  return (
    <th
      className={cn("admin-row-pad sticky top-0 whitespace-nowrap bg-card px-4 font-medium text-secondary", sticky && STICKY, sticky && "z-20", className)}
      {...props}
    />
  );
}

export function TD({ className, sticky, ...props }: TdHTMLAttributes<HTMLTableCellElement> & { sticky?: boolean }) {
  return <td className={cn("admin-row-pad px-4 align-middle text-primary", sticky && STICKY, className)} {...props} />;
}

/** Right-aligned cell for a row's actions: outline View → primary main action → red trash. */
export function TActions({ className, children, ...props }: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={cn("admin-row-pad px-4", className)} {...props}>
      <div className="flex items-center justify-end gap-2">{children}</div>
    </td>
  );
}
