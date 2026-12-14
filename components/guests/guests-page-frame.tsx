import type { ReactNode } from "react";

export function GuestsPageFrame({
  title,
  description,
  actions,
  backLink,
  children,
}: {
  title: string;
  description: string;
  actions?: ReactNode;
  backLink?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col gap-5 px-4 pt-7 pb-10 sm:px-6">
      {backLink}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-heading font-bold text-ink">{title}</h1>
          <p className="mt-1 text-sm text-ink-muted">{description}</p>
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </header>
      {children}
    </div>
  );
}
