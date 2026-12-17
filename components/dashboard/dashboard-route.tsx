"use client";

import type { ReactNode } from "react";
import {
  dashboardRoles,
  setDashboardComplete,
  setDashboardRole,
  useDashboardComplete,
  useDashboardRole,
} from "@/lib/dashboard/dashboard-preview-store";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";
import { OperationsDashboard } from "./operations-dashboard";

const option = (active: boolean) =>
  cn(
    "h-8 rounded-full px-3.5 text-xs font-semibold whitespace-nowrap transition-colors",
    active
      ? "bg-brand-500 text-white"
      : "text-ink-muted hover:bg-canvas hover:text-ink",
    focusRing,
  );

export function DashboardRoute({
  propertyId,
  published,
  children,
}: {
  propertyId: string;
  published: boolean;
  children: ReactNode;
}) {
  const complete = useDashboardComplete(propertyId, published);
  const role = useDashboardRole();
  return (
    <>
      {complete ? (
        <OperationsDashboard propertyId={propertyId} role={role} />
      ) : (
        children
      )}
      <div className="fixed right-5 bottom-5 z-30 flex max-w-[calc(100vw-2.5rem)] flex-wrap items-center justify-end gap-1 rounded-3xl border border-line bg-surface p-1 shadow-lg shadow-ink/10">
        <span className="px-2.5 text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
          Preview
        </span>
        <div
          role="group"
          aria-label="Dashboard setup preview"
          className="flex items-center gap-1"
        >
          <button
            type="button"
            aria-pressed={!complete}
            onClick={() => setDashboardComplete(propertyId, false)}
            className={option(!complete)}
          >
            Initial setup
          </button>
          <button
            type="button"
            aria-pressed={complete}
            onClick={() => setDashboardComplete(propertyId, true)}
            className={option(complete)}
          >
            Completed setup
          </button>
        </div>
        {complete ? (
          <>
            <span aria-hidden="true" className="mx-1 h-5 w-px bg-line" />
            <div
              role="group"
              aria-label="Dashboard role preview"
              className="flex flex-wrap items-center gap-1"
            >
              {dashboardRoles.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={role === item.value}
                  onClick={() => setDashboardRole(item.value)}
                  className={option(role === item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </>
        ) : null}
      </div>
    </>
  );
}
