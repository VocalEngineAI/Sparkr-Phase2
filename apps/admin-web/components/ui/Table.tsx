import type { HTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

// The reference's file list: small-caps column headings, hairline rows, a soft hover. Sits
// inside a flush Card. Below `md` it scrolls sideways with the first column pinned.
export function Table({ className, ...props }: HTMLAttributes<HTMLTableElement>) {
  return (
    <div className="admin-scroll overflow-x-auto">
      <table className={cn("w-full min-w-[640px] border-collapse text-left text-sm", className)} {...props} />
    </div>
  );
}

export function THead(props: HTMLAttributes<HTMLTableSectionElement>) {
  return <thead {...props} />;
}

export function TBody(props: HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody {...props} />;
}

export function TR({ className, onClick, ...props }: HTMLAttributes<HTMLTableRowElement>) {
  return <tr className={cn("group border-b border-line transition-colors last:border-b-0", onClick && "cursor-pointer hover:bg-fill/70", className)} onClick={onClick} {...props} />;
}

const STICKY = "sticky left-0 z-10 bg-surface md:static";

export function TH({ className, sticky, ...props }: ThHTMLAttributes<HTMLTableCellElement> & { sticky?: boolean }) {
  return (
    <th
      className={cn("whitespace-nowrap border-b border-line bg-surface px-4 py-3 text-[11px] font-bold uppercase tracking-[0.12em] text-slate first:pl-5 last:pr-5 sm:first:pl-6 sm:last:pr-6", sticky && STICKY, sticky && "z-20", className)}
      {...props}
    />
  );
}

export function TD({ className, sticky, ...props }: TdHTMLAttributes<HTMLTableCellElement> & { sticky?: boolean }) {
  return <td className={cn("px-4 py-3.5 align-middle text-ink first:pl-5 last:pr-5 sm:first:pl-6 sm:last:pr-6", sticky && STICKY, sticky && "group-hover:bg-fill/70", className)} {...props} />;
}

/** Right-aligned cell for a row's actions. */
export function TActions({ className, children, ...props }: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={cn("px-4 py-2.5 last:pr-5 sm:last:pr-6", className)} {...props}>
      <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </td>
  );
}
