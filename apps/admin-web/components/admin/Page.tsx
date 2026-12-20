import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Top of every admin page: a big title, one line under it, the page's one action on the right. */
export function PageHeader({ title, description, action, className }: { title: string; description?: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        <h1 className="admin-title font-bold tracking-tight text-ink">{title}</h1>
        {description ? <p className="mt-1 text-[15px] text-slate">{description}</p> : null}
      </div>
      {action ? <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div> : null}
    </div>
  );
}

/** A page: its header, then its sections stacked with the shell's fluid gap. */
export function Page({ title, description, action, children }: { title: string; description?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col admin-section-gap pb-6">
      <PageHeader title={title} description={description} action={action} />
      {children}
    </div>
  );
}

/** Centred "nothing here" line, with the one action that would change that. */
export function EmptyState({ children, action, className }: { children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 px-6 py-12 text-center", className)}>
      <p className="text-sm text-slate">{children}</p>
      {action}
    </div>
  );
}
