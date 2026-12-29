"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  Info,
  type LucideIcon,
} from "lucide-react";
import { Paged } from "@/components/ui/paged";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";
import { outlineButton } from "../rooms/room-parts";

export function ReportPage({
  crumb,
  title,
  description,
  period,
  actions,
  footer,
  children,
}: {
  crumb?: string;
  title: string;
  description?: string;
  period?: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const { routeKey } = useWorkspace();
  return (
    <div
      data-report-root
      className="flex flex-1 flex-col px-4 pt-5 pb-8 sm:px-6"
    >
      {crumb ? (
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-[13px] font-semibold text-brand-600"
        >
          <Link
            href={`/properties/${routeKey}/reports`}
            className={cn("rounded hover:text-brand-700", focusRing)}
          >
            Reports
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{crumb}</span>
        </nav>
      ) : null}
      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl min-w-0">
          <h1 className="text-heading font-bold text-ink">{title}</h1>
          {description ? (
            <p className="mt-1 text-sm text-ink-muted">{description}</p>
          ) : null}
        </div>
        {actions}
      </div>
      {period ? <div className="mt-4">{period}</div> : null}
      {children}
      {footer ? (
        <div className="mt-auto pt-8 text-xs text-ink-muted">{footer}</div>
      ) : null}
    </div>
  );
}

export function PeriodCard({
  picker,
  meta,
}: {
  picker: ReactNode;
  meta: string[];
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-surface px-4 py-3.5 sm:px-5">
      <div className="flex flex-wrap items-start gap-x-5 gap-y-2">
        <span className="pt-0.5 text-xs font-medium text-ink-muted">
          Period
        </span>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
          {picker}
        </div>
      </div>
      <div className="text-left text-ink-muted sm:text-right">
        {meta.map((line, index) => (
          <p
            key={line}
            data-report-meta
            className={index === 0 ? "text-[13px]" : "mt-0.5 text-[11px]"}
          >
            {line}
          </p>
        ))}
      </div>
    </div>
  );
}

export const previousColor = "#98a2b3";

export function percentFormat(value: number) {
  return Number.isInteger(value) ? `${value}%` : `${value.toFixed(1)}%`;
}

export function ReportTabs({
  tabs,
  active,
  wide = false,
}: {
  tabs: { id: string; label: string; href: string }[];
  active: string;
  wide?: boolean;
}) {
  return (
    <nav
      aria-label="Report view"
      className={cn("mt-3 flex gap-2", wide && "flex-wrap")}
    >
      {tabs.map((tab) => (
        <Link
          key={tab.id}
          href={tab.href}
          replace
          scroll={false}
          aria-current={tab.id === active ? "page" : undefined}
          className={cn(
            "flex h-10 items-center justify-center rounded-lg px-6 text-[13px] font-semibold transition-colors",
            wide ? "min-w-[200px] flex-1 sm:flex-none" : "min-w-[100px]",
            tab.id === active
              ? "bg-brand-500 text-white"
              : "border border-line bg-surface text-brand-600 hover:border-brand-500/40",
            focusRing,
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

export const emptyAction = cn(
  outlineButton,
  "mt-6 h-10 w-[190px] border-line text-[13px] hover:border-brand-500/40",
);

export function EmptyCard({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="mt-3 flex min-h-[420px] flex-1 flex-col items-center justify-center rounded-xl border border-line bg-surface px-6 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-500">
        <Icon className="size-5" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-lg font-bold text-ink">{title}</h2>
      <p className="mt-1.5 max-w-md text-xs text-ink-muted">{text}</p>
      {action}
    </div>
  );
}

export function PeriodTrigger({ label }: { label: string }) {
  return (
    <>
      {label}
      <ChevronDown
        className="size-3.5 shrink-0"
        strokeWidth={2.5}
        aria-hidden="true"
      />
    </>
  );
}

export const periodTriggerClass = (open: boolean) =>
  cn(
    "flex h-10 items-center gap-2 rounded-lg border bg-surface px-5 text-sm font-bold whitespace-nowrap text-brand-600 transition-colors",
    open ? "border-brand-500" : "border-line hover:border-line-strong",
    focusRing,
  );

export function StatCard({
  icon: Icon,
  tone,
  label,
  value,
  caption,
}: {
  icon: LucideIcon;
  tone: string;
  label: string;
  value: ReactNode;
  caption: string;
}) {
  return (
    <div
      data-report-stat
      className="flex flex-col justify-between rounded-xl border border-line bg-surface p-4"
    >
      <div className="flex items-start gap-2.5">
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-full",
            tone,
          )}
        >
          <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p
            data-part="label"
            className="text-xs leading-5 font-semibold text-ink"
          >
            {label}
          </p>
          <p
            data-part="value"
            className="mt-1 text-[26px] leading-tight font-bold text-ink"
          >
            {value}
          </p>
        </div>
      </div>
      <p data-part="caption" className="mt-3 text-xs text-ink-muted">
        {caption}
      </p>
    </div>
  );
}

export function StatGrid({ children }: { children: ReactNode }) {
  return (
    <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {children}
    </div>
  );
}

const bannerTones = {
  info: { box: "bg-[#e6f1fa]", text: "text-brand-600", icon: Info },
  warning: { box: "bg-[#fdf0e1]", text: "text-[#b25e09]", icon: CircleAlert },
  success: { box: "bg-success-50", text: "text-success", icon: CircleCheck },
  danger: { box: "bg-[#fdecec]", text: "text-danger", icon: CircleAlert },
};

export function Banner({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: keyof typeof bannerTones;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  const style = bannerTones[tone];
  const Icon = style.icon;
  return (
    <div
      className={cn("flex gap-3 rounded-lg px-4 py-3.5", style.box, className)}
    >
      <Icon
        className={cn("mt-0.5 size-4 shrink-0", style.text)}
        strokeWidth={2}
        aria-hidden="true"
      />
      <div className="min-w-0">
        <p className={cn("text-[13px] font-semibold", style.text)}>{title}</p>
        <p className="mt-0.5 text-[13px] text-ink">{children}</p>
      </div>
    </div>
  );
}

export function StatRows({
  rows,
  className,
}: {
  rows: { label: ReactNode; value: ReactNode; key?: string }[];
  className?: string;
}) {
  return (
    <ul className={cn("mt-3", className)}>
      {rows.map((row) => (
        <li
          key={row.key ?? String(row.label)}
          data-report-row
          className="flex items-center justify-between gap-4 border-b border-line py-3 text-[13px] last:border-b-0"
        >
          <span data-part="label" className="text-ink-muted">
            {row.label}
          </span>
          <span data-part="value" className="font-bold text-ink">
            {row.value}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function TextLink({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex w-fit items-center gap-1 rounded text-[13px] font-semibold whitespace-nowrap text-brand-600 hover:text-brand-700",
        focusRing,
        className,
      )}
    >
      {children}
      <ChevronRight className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
    </Link>
  );
}

export function ReportLinkTile({
  href,
  icon: Icon,
  title,
  description,
}: {
  href: string;
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-3 rounded-lg bg-[#f0f3f7] px-3 py-2.5 transition-colors hover:bg-brand-50",
        focusRing,
      )}
    >
      <Icon
        className="size-5 shrink-0 text-brand-500"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold text-ink">
          {title}
        </span>
        <span className="mt-0.5 block text-xs text-ink-muted">
          {description}
        </span>
      </span>
      <ChevronRight
        className="size-4 shrink-0 text-brand-600"
        strokeWidth={2.25}
        aria-hidden="true"
      />
    </Link>
  );
}

export type Column<Row> = {
  label: string;
  cell: (row: Row) => ReactNode;
  strong?: boolean;
};

export function ReportTable<Row>({
  columns,
  rows,
  rowKey,
  label,
  resetKey,
}: {
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string;
  label: string;
  resetKey?: string;
}) {
  return (
    <Paged rows={rows} resetKey={resetKey}>
      {(pageRows) => (
        <div className="mt-4 overflow-x-auto">
          <table
            className="w-full min-w-[640px] text-left text-[13px]"
            aria-label={label}
          >
            <thead>
              <tr className="bg-[#f0f3f7] text-xs text-ink-muted">
                {columns.map((column) => (
                  <th
                    key={column.label}
                    scope="col"
                    className="px-3 py-3 font-medium first:rounded-l-lg last:rounded-r-lg"
                  >
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageRows.map((row) => (
                <tr key={rowKey(row)} className="border-b border-line">
                  {columns.map((column) => (
                    <td
                      key={column.label}
                      className={cn(
                        "px-3 py-3",
                        column.strong
                          ? "font-semibold text-ink"
                          : "text-ink-muted",
                      )}
                    >
                      {column.cell(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Paged>
  );
}

export function ReportPill({
  tone,
  children,
}: {
  tone: "green" | "amber";
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap",
        tone === "green"
          ? "bg-success-50 text-success"
          : "bg-[#fdf0e1] text-[#b25e09]",
      )}
    >
      {children}
    </span>
  );
}

export function Breakdown({
  rows,
  format = (value) => String(value),
  note,
}: {
  rows: { label: string; value: number; color: string }[];
  format?: (value: number) => string;
  note?: string;
}) {
  return (
    <>
      <div className="mt-4">
        <CapacityBar segments={rows} />
      </div>
      <ul className="mt-3">
        {rows.map((row) => (
          <li
            key={row.label}
            data-report-row
            className="flex items-center justify-between gap-4 py-2 text-[13px]"
          >
            <span
              data-part="label"
              className="flex items-center gap-2 text-ink-muted"
            >
              <span
                aria-hidden="true"
                className="size-2.5 rounded-[2px]"
                style={{ backgroundColor: row.color }}
              />
              {row.label}
            </span>
            <span data-part="value" className="font-bold text-ink">
              {format(row.value)}
            </span>
          </li>
        ))}
      </ul>
      {note ? <p className="mt-3 text-xs text-ink-muted">{note}</p> : null}
    </>
  );
}

export function TwoColumns({ children }: { children: ReactNode }) {
  return (
    <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
      {children}
    </div>
  );
}

export function CapacityBar({
  segments,
}: {
  segments: { label: string; value: number; color: string }[];
}) {
  const total = segments.reduce((sum, item) => sum + item.value, 0) || 1;
  return (
    <div
      className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-sm"
      role="img"
      aria-label={segments
        .map((item) => `${item.label}: ${item.value}`)
        .join(", ")}
    >
      {segments
        .filter((item) => item.value > 0)
        .map((item) => (
          <span
            key={item.label}
            className="h-full"
            style={{
              width: `${(item.value / total) * 100}%`,
              backgroundColor: item.color,
            }}
          />
        ))}
    </div>
  );
}

export const kpiTones = {
  blue: "bg-brand-50 text-brand-500",
  green: "bg-success-50 text-success",
  red: "bg-[#fdecec] text-danger",
  amber: "bg-[#fef3e6] text-[#b25e09]",
  purple: "bg-[#f1ebfd] text-[#7c3aed]",
};

export function Panel({
  title,
  description,
  aside,
  className,
  children,
}: {
  title: string;
  description?: string;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col rounded-xl border border-line bg-surface p-4 sm:p-5",
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-ink">{title}</h2>
          {description ? (
            <p className="mt-0.5 text-[13px] text-ink-muted">{description}</p>
          ) : null}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function ProgressBar({
  percent,
  color,
  className,
}: {
  percent: number;
  color: string;
  className?: string;
}) {
  return (
    <div
      className={cn("h-2 overflow-hidden rounded-full bg-[#eef0f3]", className)}
      role="presentation"
    >
      <div
        className="h-full rounded-full"
        style={{ width: `${Math.min(100, percent)}%`, backgroundColor: color }}
      />
    </div>
  );
}
