"use client";

import { useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { CalendarDays, ChevronDown, Search, X } from "lucide-react";
import {
  formatFinanceDate,
  formatFinanceDateTime,
  formatMoney,
  useFinanceOverview,
  useFinancePeriod,
} from "@/components/finance/finance-data";
import { LoadError } from "@/components/ui/load-error";
import { PageSpinner } from "@/components/ui/page-spinner";
import type { FinanceActivity } from "@/lib/api/finance";
import { humanize } from "@/lib/api/labels";
import type { OptionGroup } from "@/lib/api/options";
import { useOptionGroup, useOptionsQuery } from "@/lib/api/use-options";
import { cn } from "@/lib/utils/cn";

export function FinanceOptionSelect({
  group,
  fallback,
  value,
  onChange,
  placeholder,
  required,
  className,
}: {
  group: OptionGroup;
  fallback: readonly string[];
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  required?: boolean;
  className?: string;
}) {
  const { options, available, pending } = useOptionGroup(group);
  const choices = available
    ? options
        .filter(
          (option) => option.selectable !== false || option.value === value,
        )
        .map((option) => ({
          value: option.value,
          label: option.label,
          disabled: option.permitted === false,
        }))
    : fallback.map((item) => ({
        value: item,
        label: humanize(item),
        disabled: false,
      }));
  return (
    <select
      value={value}
      required={required}
      disabled={pending}
      onChange={(event) => onChange(event.target.value)}
      className={className}
    >
      <option value="">{placeholder}</option>
      {choices.map((item) => (
        <option key={item.value} value={item.value} disabled={item.disabled}>
          {item.label}
        </option>
      ))}
    </select>
  );
}

export function useMethodRequiresReference(method: string) {
  const query = useOptionsQuery();
  const raw = query.data?.groups["finance.receiptMethods"];
  if (!method || !Array.isArray(raw)) return null;
  const match = raw.find(
    (item): item is Record<string, unknown> =>
      Boolean(item) &&
      typeof item === "object" &&
      (item as Record<string, unknown>).value === method,
  );
  return match && typeof match.requiresReference === "boolean"
    ? match.requiresReference
    : null;
}

export function FinanceMoney({
  amount,
  currency = "NGN",
  className,
  tone = "default",
}: {
  amount: number | null | undefined;
  currency?: string;
  className?: string;
  tone?: "default" | "danger" | "success" | "muted";
}) {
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
      {formatMoney(amount, currency)}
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
  detail: ReactNode;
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
    "neutral" | "brand" | "success" | "warning" | "danger" | "purple" | "dark";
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
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {children}
        </div>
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

export function FinanceScope({ scope }: { scope: "PERIOD" | "CURRENT" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase",
        scope === "PERIOD"
          ? "bg-brand-50 text-brand-700"
          : "bg-amber-50 text-amber-700",
      )}
    >
      {scope === "PERIOD" ? "Selected period" : "Current"}
    </span>
  );
}

export function FinancePeriodPicker() {
  const { period, setPeriod } = useFinancePeriod();
  const overview = useFinanceOverview();
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(period.from ?? "");
  const [to, setTo] = useState(period.to ?? "");
  const loaded = overview.data?.period;
  const shown = loaded
    ? {
        from: loaded.from.slice(0, 10),
        to: loaded.to.slice(0, 10),
        days: loaded.days,
      }
    : undefined;
  const label = shown
    ? `${formatFinanceDate(shown.from)} – ${formatFinanceDate(shown.to)}`
    : period.from && period.to
      ? `${formatFinanceDate(period.from)} – ${formatFinanceDate(period.to)}`
      : "Default period";

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          setFrom(period.from ?? shown?.from ?? "");
          setTo(period.to ?? shown?.to ?? "");
          setOpen((current) => !current);
        }}
        aria-expanded={open}
        className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-[13px] font-medium text-ink shadow-sm"
      >
        <CalendarDays className="size-4 text-ink-muted" aria-hidden="true" />
        {label}
        <ChevronDown className="size-4 text-ink-muted" aria-hidden="true" />
      </button>
      {open ? (
        <div className="absolute right-0 z-30 mt-2 w-72 rounded-xl border border-line bg-surface p-4 shadow-lg">
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className={financeLabelClasses}>From</span>
              <input
                type="date"
                value={from}
                max={to || undefined}
                onChange={(event) => setFrom(event.target.value)}
                className={financeFieldClasses}
              />
            </label>
            <label className="block">
              <span className={financeLabelClasses}>To</span>
              <input
                type="date"
                value={to}
                min={from || undefined}
                onChange={(event) => setTo(event.target.value)}
                className={financeFieldClasses}
              />
            </label>
          </div>
          {shown ? (
            <p className="mt-2 text-[11px] text-ink-muted">{shown.days} days</p>
          ) : null}
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setPeriod({});
                setOpen(false);
              }}
              className="inline-flex h-9 items-center rounded-lg border border-line px-3 text-[13px] font-semibold"
            >
              Reset
            </button>
            <button
              type="button"
              disabled={!from || !to}
              onClick={() => {
                setPeriod({ from, to });
                setOpen(false);
              }}
              className="inline-flex h-9 items-center rounded-lg bg-brand-500 px-3 text-[13px] font-semibold text-white disabled:bg-brand-500/40"
            >
              Apply
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function FinanceActivityList({
  title,
  items,
}: {
  title: string;
  items: FinanceActivity[];
}) {
  if (items.length === 0) return null;
  return (
    <div className="mt-5">
      <p className="mb-3 text-[12px] font-semibold">{title}</p>
      <ul className="relative space-y-4 pl-4">
        <span
          aria-hidden="true"
          className="absolute top-1.5 bottom-1.5 left-[5px] w-px bg-brand-100"
        />
        {items.map((item, index) => (
          <li key={item.id} className="relative">
            <span
              className={cn(
                "absolute top-1.5 -left-4 size-2.5 rounded-full",
                index === 0
                  ? "bg-brand-600"
                  : "border-2 border-brand-600 bg-surface",
              )}
            />
            <p className="text-[13px] font-semibold text-ink">{item.title}</p>
            {item.description ? (
              <p className="mt-0.5 text-[12px] text-ink">{item.description}</p>
            ) : null}
            <p className="mt-0.5 text-[12px] text-ink-muted">
              {[item.actorName, formatFinanceDateTime(item.occurredAt)]
                .filter((part) => part && part !== "—")
                .join(" · ")}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function FinanceQueryState({
  query,
}: {
  query: {
    isPending: boolean;
    error: unknown;
    refetch: () => unknown;
    isFetching: boolean;
  };
}) {
  if (query.isPending && !query.error) return <PageSpinner />;
  if (query.error) {
    return (
      <LoadError
        error={query.error}
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
        className="py-12"
      />
    );
  }
  return null;
}

export function FinanceListEmpty({
  filtered,
  title,
  emptyTitle,
  emptyDescription = "Nothing has been recorded in this period.",
  onClear,
}: {
  filtered: boolean;
  title: string;
  emptyTitle: string;
  emptyDescription?: string;
  onClear: () => void;
}) {
  return filtered ? (
    <FinanceEmptyState
      title={title}
      description="Try another keyword or clear filters."
    >
      <button
        type="button"
        onClick={onClear}
        className="inline-flex h-10 items-center rounded-lg bg-brand-500 px-4 text-[13px] font-semibold text-white hover:bg-brand-600"
      >
        Clear filters
      </button>
    </FinanceEmptyState>
  ) : (
    <FinanceEmptyState title={emptyTitle} description={emptyDescription} />
  );
}

export const financeSelectClasses =
  "h-10 rounded-lg border border-line bg-surface px-3 text-[13px]";
