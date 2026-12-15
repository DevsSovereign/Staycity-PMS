"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export function FinanceMoney({
  amount,
  className,
  tone = "default",
}: {
  amount: number;
  className?: string;
  tone?: "default" | "danger" | "success" | "muted";
}) {
  const formatted = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);

  return (
    <span
      className={cn(
        "font-semibold tabular-nums",
        tone === "danger" && "text-danger",
        tone === "success" && "text-success",
        tone === "muted" && "text-ink-muted",
        tone === "default" && "text-ink",
        className,
      )}
    >
      {formatted}
    </span>
  );
}

export function FinanceStatCard({
  label,
  value,
  detail,
  tone,
  icon: Icon,
  iconClassName,
}: {
  label: string;
  value: ReactNode;
  detail: string;
  tone?: string;
  icon?: LucideIcon;
  iconClassName?: string;
}) {
  if (Icon) {
    return (
      <article className="flex min-h-[96px] flex-col rounded-xl border border-line bg-surface px-4 py-3.5 shadow-sm">
        <div className="flex items-center gap-2.5">
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-full",
              iconClassName,
            )}
          >
            <Icon className="size-4" strokeWidth={2} aria-hidden="true" />
          </span>
          <p className="min-w-0 text-[13px] leading-4 font-semibold text-ink">
            {label}
          </p>
        </div>
        <div className="mt-3 text-[22px] leading-none font-bold tracking-tight text-ink">
          {value}
        </div>
        <p className="mt-2 text-[12px] leading-4 text-ink-muted">{detail}</p>
      </article>
    );
  }

  return (
    <article className="min-h-[88px] rounded-xl border border-line bg-surface px-4 py-3">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[12px] font-medium text-ink-muted">{label}</p>
        {tone ? (
          <span className={cn("size-2.5 rounded-full", tone)} aria-hidden />
        ) : null}
      </div>
      <div className="mt-1 text-xl font-bold text-ink">{value}</div>
      <p className="mt-0.5 text-[11px] text-ink-subtle">{detail}</p>
    </article>
  );
}

export function FinancePill({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?:
    | "neutral"
    | "brand"
    | "success"
    | "warning"
    | "danger"
    | "purple"
    | "dark";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold",
        tone === "neutral" && "bg-canvas text-ink-muted",
        tone === "brand" && "bg-brand-50 text-brand-700",
        tone === "success" && "bg-success-50 text-success",
        tone === "warning" && "bg-amber-50 text-amber-700",
        tone === "danger" && "bg-[#fdecec] text-danger",
        tone === "purple" && "bg-purple-50 text-purple-700",
        tone === "dark" && "bg-ink text-white",
      )}
    >
      {children}
    </span>
  );
}

export function FinanceEmptyState({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex min-h-[240px] flex-col items-center justify-center px-5 py-10 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-brand-50 text-brand-500">
        <Search className="size-7" strokeWidth={1.8} aria-hidden="true" />
      </span>
      <h3 className="mt-3 text-sm font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-xs leading-5 text-ink-muted">
        {description}
      </p>
      {children ? <div className="mt-4">{children}</div> : null}
    </div>
  );
}

export function FinanceAlert({
  tone = "info",
  title,
  children,
}: {
  tone?: "info" | "warning" | "success" | "danger";
  title?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border px-3 py-2.5 text-[12px] leading-5",
        tone === "info" && "border-brand-100 bg-brand-50 text-brand-900",
        tone === "warning" && "border-amber-200 bg-amber-50 text-amber-900",
        tone === "success" && "border-green-200 bg-green-50 text-green-900",
        tone === "danger" && "border-red-200 bg-[#fdecec] text-danger",
      )}
    >
      {title ? <p className="font-semibold">{title}</p> : null}
      <div className={title ? "mt-1" : undefined}>{children}</div>
    </div>
  );
}

export function FinanceDrawer({
  title,
  subtitle,
  badge,
  onClose,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-ink/40"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex h-full w-full max-w-[420px] flex-col bg-surface shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-ink">{title}</h2>
            {subtitle ? (
              <p className="mt-0.5 text-[13px] text-ink-muted">{subtitle}</p>
            ) : null}
            {badge ? <div className="mt-2">{badge}</div> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex size-8 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-canvas"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer ? (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-4 pb-6">
            {footer}
          </div>
        ) : null}
      </aside>
    </div>
  );
}

export function FinanceDetailRow({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-2 text-[13px]">
      <span className="text-ink-muted">{label}</span>
      <span className="text-right font-semibold text-ink">{value}</span>
    </div>
  );
}

export const financeFieldClasses =
  "h-10 w-full rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-placeholder hover:border-line-strong focus:border-brand-500";

export const financeLabelClasses =
  "mb-1.5 block text-[13px] font-semibold text-ink";
