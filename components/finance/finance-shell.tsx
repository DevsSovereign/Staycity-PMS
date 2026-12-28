"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { usePeriodQuery } from "@/components/finance/finance-data";
import { useWorkspace } from "@/components/workspace/workspace-provider";

export function FinanceShell({
  title,
  description,
  actions,
  children,
  showBack = true,
}: {
  title: string;
  description: string;
  actions?: ReactNode;
  children: ReactNode;
  showBack?: boolean;
}) {
  const { routeKey } = useWorkspace();
  const base = `/properties/${routeKey}/finance${usePeriodQuery()}`;

  return (
    <div className="flex flex-1 flex-col gap-5 px-4 pt-7 pb-10 sm:px-6">
      {showBack ? (
        <Link
          href={base}
          className="inline-flex w-fit items-center gap-1 text-[13px] font-semibold text-brand-600 hover:text-brand-700"
        >
          <ChevronLeft className="size-4" />
          Back to Finance Overview
        </Link>
      ) : (
        <nav className="text-[13px] text-ink-muted">
          <Link
            href={base}
            className="font-semibold text-brand-600 hover:text-brand-700"
          >
            Finance
          </Link>
          <span className="mx-1.5">/</span>
          <span>{title}</span>
        </nav>
      )}

      <header className="space-y-1">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1 className="text-heading font-bold text-ink">{title}</h1>
          {actions ? <div className="shrink-0">{actions}</div> : null}
        </div>
        <p className="max-w-3xl text-sm text-ink-muted">{description}</p>
      </header>

      {children}
    </div>
  );
}
