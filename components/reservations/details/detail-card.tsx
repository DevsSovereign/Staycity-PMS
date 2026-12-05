import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30";

export const outlineButton = cn(
  "inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-brand-500 bg-surface px-4 text-[13px] font-semibold whitespace-nowrap text-brand-600 transition-colors hover:bg-brand-50 disabled:pointer-events-none",
  focusRing,
);

export const textButton = cn(
  "inline-flex items-center gap-1 rounded text-[13px] font-semibold text-brand-600 hover:text-brand-700",
  focusRing,
);

export function Card({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className="rounded-xl border border-line bg-surface p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-bold text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function FieldGrid({
  fields,
}: {
  fields: { label: string; value: string }[];
}) {
  return (
    <dl className="mt-4 grid grid-cols-2 gap-y-5 sm:grid-cols-3">
      {fields.map((field, index) => (
        <div
          key={field.label}
          className={cn(
            "min-w-0 pr-3",
            index % 3 !== 0 && "sm:border-l sm:border-line sm:pl-4",
            index % 2 !== 0 && "max-sm:border-l max-sm:border-line max-sm:pl-4",
          )}
        >
          <dt className="text-xs text-ink-muted">{field.label}</dt>
          <dd className="mt-1 text-[13px] font-semibold break-words text-ink">
            {field.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function InfoStrip({
  label,
  value,
  action,
}: {
  label: string;
  value: string;
  action?: ReactNode;
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-brand-50/60 px-3 py-2.5">
      <div className="min-w-0">
        <p className="text-[13px] font-semibold text-ink">{label}</p>
        <p className="mt-0.5 text-xs break-words text-ink-muted">{value}</p>
      </div>
      {action}
    </div>
  );
}

export function Pill({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold whitespace-nowrap",
        className,
      )}
    >
      {children}
    </span>
  );
}
