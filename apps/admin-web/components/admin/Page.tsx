import type { ReactNode } from "react";

/** Top of every admin page: title, one-line description, optional action on the right. */
export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-[clamp(12px,1.5vh,20px)] flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 className="admin-title font-extrabold text-primary">{title}</h1>
        {description ? <p className="mt-1 text-secondary">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

/** A page: its header, then the sections stacked with the shell's fluid gap. */
export function Page({ title, description, action, children }: { title: string; description?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <div>
      <PageHeader title={title} description={description} action={action} />
      <div className="flex flex-col admin-section-gap">{children}</div>
    </div>
  );
}

/** Centred empty / error line inside a card. */
export function EmptyState({ children, error }: { children: ReactNode; error?: boolean }) {
  return <p className={error ? "py-8 text-center text-sm text-danger" : "py-8 text-center text-sm text-secondary"}>{children}</p>;
}
