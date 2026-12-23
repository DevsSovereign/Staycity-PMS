import type { ReactNode } from "react";
import {
  BrushCleaning,
  ChevronRight,
  LockOpen,
  TriangleAlert,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { IssueSeverity, IssueStatus } from "@/lib/api/operations";
import { severityLabels, statusLabels } from "@/lib/maintenance/model";
import Link from "next/link";
import { cn } from "@/lib/utils/cn";

export const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30";

export const linkButton = cn(
  "inline-flex items-center gap-1 rounded text-[13px] font-semibold whitespace-nowrap text-brand-600 hover:text-brand-700",
  focusRing,
);

const severityTones: Record<IssueSeverity, string> = {
  CRITICAL: "bg-danger text-white",
  HIGH: "bg-[#fdecec] text-danger",
  MEDIUM: "bg-[#fef6e7] text-[#b45309]",
  LOW: "bg-[#f2f4f7] text-ink-muted",
};

const statusTones: Record<IssueStatus, string> = {
  REPORTED: "bg-[#fef6e7] text-[#b45309]",
  IN_PROGRESS: "bg-brand-50 text-brand-600",
  RESOLVED: "bg-success-50 text-success",
};

export const statusColors: Record<IssueStatus, string> = {
  REPORTED: "#f59e0b",
  IN_PROGRESS: "#006bb9",
  RESOLVED: "#22b55e",
};

export function activityIcon(type: string): {
  icon: LucideIcon;
  className: string;
} {
  const kind = type.toUpperCase();
  if (kind.includes("HANDOFF") || kind.includes("HOUSEKEEPING"))
    return { icon: BrushCleaning, className: "text-success" };
  if (kind.includes("RELEASE") || kind.includes("CANCEL"))
    return { icon: LockOpen, className: "text-success" };
  if (kind.includes("REPORT"))
    return { icon: TriangleAlert, className: "text-danger" };
  return { icon: Wrench, className: "text-brand-500" };
}

const pillClasses =
  "inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-semibold whitespace-nowrap";

export function SeverityPill({
  value,
  label,
}: {
  value: IssueSeverity | null;
  label?: string | null;
}) {
  if (!value)
    return <span className={cn(pillClasses, "text-ink-muted")}>—</span>;
  return (
    <span className={cn(pillClasses, severityTones[value])}>
      {label || severityLabels[value]}
    </span>
  );
}

export function StatusPill({
  value,
  label,
}: {
  value: IssueStatus;
  label?: string | null;
}) {
  return (
    <span className={cn(pillClasses, statusTones[value])}>
      {label || statusLabels[value]}
    </span>
  );
}

export function ViewButton({
  label,
  description,
  href,
}: {
  label: string;
  description: string;
  href: string;
}) {
  return (
    <Link href={href} aria-label={description} className={linkButton}>
      {label}
      <ChevronRight className="size-3.5" />
    </Link>
  );
}

export function Panel({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className="flex min-w-0 flex-col rounded-xl border border-line bg-surface p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-ink">{title}</h2>
          {description ? (
            <p className="mt-0.5 text-xs text-ink-muted">{description}</p>
          ) : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function EmptyState({
  icon: Icon,
  tone,
  title,
  description,
}: {
  icon: LucideIcon;
  tone: string;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-6 text-center">
      <span
        className={cn(
          "flex size-14 items-center justify-center rounded-full",
          tone,
        )}
      >
        <Icon className="size-7" strokeWidth={1.5} aria-hidden="true" />
      </span>
      <p className="mt-4 text-[15px] font-bold text-ink">{title}</p>
      <p className="mt-1 text-[13px] text-ink-muted">{description}</p>
    </div>
  );
}

export function DataTable({
  columns,
  minWidth,
  children,
}: {
  columns: string[];
  minWidth: string;
  children: ReactNode;
}) {
  return (
    <div className="mt-4 overflow-hidden rounded-lg border border-line">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-[13px]" style={{ minWidth }}>
          <thead className="bg-[#f8f9fb]">
            <tr>
              {columns.map((column) => (
                <th
                  key={column}
                  scope="col"
                  className="h-10 px-3 text-xs font-semibold whitespace-nowrap text-ink-muted first:pl-4"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line border-t border-line">
            {children}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export const cellClasses = "h-11 px-3 whitespace-nowrap first:pl-4";

export function IssueStatusChart({
  counts,
}: {
  counts: Record<IssueStatus, number>;
}) {
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const gap = 1.5;
  const segments: IssueStatus[] = ["IN_PROGRESS", "RESOLVED", "REPORTED"];
  const legend: IssueStatus[] = ["REPORTED", "IN_PROGRESS", "RESOLVED"];
  const percent = (value: number) => Math.round((value / total) * 100);

  let offset = 0;

  return (
    <div className="mt-4 flex flex-1 flex-wrap items-center justify-center gap-x-8 gap-y-5 py-2">
      <div className="relative size-40 shrink-0">
        <svg
          viewBox="0 0 100 100"
          className="size-full -rotate-90"
          role="img"
          aria-label={legend
            .map((key) => `${statusLabels[key]} ${counts[key]}`)
            .join(", ")}
        >
          {segments.map((key) => {
            const length = (counts[key] / total) * circumference;
            const dash = Math.max(length - gap, 0);
            const circle = (
              <circle
                key={key}
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke={statusColors[key]}
                strokeWidth="18"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-offset}
              />
            );
            offset += length;
            return circle;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl leading-none font-bold text-ink">
            {total}
          </span>
          <span className="mt-1 text-xs text-ink-muted">Issues</span>
        </div>
      </div>
      <ul className="flex min-w-[180px] flex-col gap-3 text-[13px]">
        {legend.map((key) => (
          <li
            key={key}
            className="grid grid-cols-[1fr_32px_40px] items-center gap-2"
          >
            <span className="flex items-center gap-2 text-ink-muted">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-full"
                style={{ backgroundColor: statusColors[key] }}
              />
              {statusLabels[key]}
            </span>
            <span className="text-right font-semibold text-ink">
              {counts[key]}
            </span>
            <span className="text-right text-ink-muted">
              {percent(counts[key])}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  hint?: string;
  icon: LucideIcon;
  tone: string;
}) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-xl border border-line bg-surface p-3.5 sm:flex-row sm:p-4">
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-full",
          tone,
        )}
      >
        <Icon className="size-5" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <dt className="text-[13px] font-semibold text-ink">{label}</dt>
        <dd className="mt-1 text-2xl leading-none font-bold text-ink">
          {value}
        </dd>
        {hint ? (
          <dd className="mt-1.5 text-xs text-ink-muted">{hint}</dd>
        ) : null}
      </div>
    </div>
  );
}
