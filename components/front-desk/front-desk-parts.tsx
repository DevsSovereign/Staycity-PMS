"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Info,
  Search,
  TriangleAlert,
  X,
  type LucideIcon,
} from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Menu } from "@/components/ui/menu";
import { humanize } from "@/lib/api/labels";
import { stayStatusLabel, stayTone } from "@/lib/front-desk/format";
import { cn } from "@/lib/utils/cn";
import {
  formatLongDate,
  parseDateKey,
  startOfMonth,
  toDateKey,
} from "@/lib/utils/dates";
import { focusRing } from "../maintenance/maintenance-parts";

export { focusRing };

export function deskHrefs(routeKey: string) {
  const base = `/properties/${routeKey}`;
  const stayBase = (stayId: string) =>
    `${base}/front-desk/stays/${encodeURIComponent(stayId)}`;
  return {
    frontDesk: `${base}/front-desk`,
    arrivals: `${base}/front-desk/arrivals`,
    departures: `${base}/front-desk/departures`,
    inHouse: `${base}/front-desk/in-house`,
    stay: (stayId: string, from?: string) =>
      `${stayBase(stayId)}${from ? `?from=${from}` : ""}`,
    stayRequests: (stayId: string) => `${stayBase(stayId)}/requests`,
    stayPayments: (stayId: string) => `${stayBase(stayId)}/payments`,
    stayActivity: (stayId: string) => `${stayBase(stayId)}/activity`,
    guestServices: `${base}/guest-services`,
    reservations: `${base}/reservations`,
    newReservation: `${base}/reservations/new`,
    reservation: (reservationId: string) =>
      `${base}/reservations/${encodeURIComponent(reservationId)}`,
    rooms: `${base}/rooms`,
    physical: `${base}/rooms/physical`,
    calendar: `${base}/rooms/calendar`,
    housekeeping: `${base}/housekeeping`,
    maintenance: `${base}/maintenance/issues`,
    outstanding: `${base}/finance/outstanding`,
    history: `${base}/front-desk/history`,
    stayPolicies: `${base}/settings`,
    help: `${base}/help`,
  };
}

export const primaryAction = cn(
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-brand-500 px-4 text-[13px] font-semibold whitespace-nowrap text-white transition-colors hover:bg-brand-600 disabled:pointer-events-none disabled:bg-[#c9ced6] disabled:text-white",
  focusRing,
);

export const secondaryAction = cn(
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-brand-500/60 bg-surface px-4 text-[13px] font-semibold whitespace-nowrap text-brand-600 transition-colors hover:bg-brand-50 disabled:pointer-events-none disabled:opacity-50",
  focusRing,
);

export const warningAction = cn(
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#f0b46b] bg-surface px-4 text-[13px] font-semibold whitespace-nowrap text-[#b25e09] transition-colors hover:bg-[#fef3e6]",
  focusRing,
);

export const textLink = cn(
  "inline-flex items-center gap-1 rounded text-[13px] font-semibold whitespace-nowrap text-brand-500 hover:text-brand-700 hover:underline",
  focusRing,
);

export const fieldClasses =
  "h-10 w-full rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-placeholder hover:border-line-strong focus:border-brand-500 disabled:bg-[#f2f4f7] disabled:text-ink-muted";

export function ArrowLink({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link href={href} className={cn(textLink, className)}>
      {children}
      <ChevronRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
    </Link>
  );
}

export function ArrowButton({
  onClick,
  children,
  className,
}: {
  onClick: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button type="button" onClick={onClick} className={cn(textLink, className)}>
      {children}
      <ChevronRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
    </button>
  );
}

export type Tone = "blue" | "green" | "purple" | "amber" | "red" | "gray";

export const toneSoft: Record<Tone, string> = {
  blue: "bg-brand-50 text-brand-500",
  green: "bg-success-50 text-success",
  purple: "bg-[#f1ebfd] text-[#7a4fd6]",
  amber: "bg-[#fef3e6] text-[#d27b14]",
  red: "bg-[#fdecec] text-danger",
  gray: "bg-[#eef1f5] text-ink-muted",
};

export function IconCircle({
  icon: Icon,
  tone,
  size = "md",
}: {
  icon: LucideIcon;
  tone: Tone;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full",
        toneSoft[tone],
        {
          sm: "size-8",
          md: "size-10",
          lg: "size-12",
          xl: "size-20",
        }[size],
      )}
    >
      <Icon
        className={cn(
          { sm: "size-4", md: "size-5", lg: "size-6", xl: "size-9" }[size],
        )}
        strokeWidth={1.75}
        aria-hidden="true"
      />
    </span>
  );
}

export function Pill({
  tone,
  icon: Icon,
  children,
  className,
}: {
  tone: Tone;
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap",
        toneSoft[tone],
        tone === "amber" && "text-[#b25e09]",
        tone === "green" && "text-[#167a3e]",
        className,
      )}
    >
      {Icon ? (
        <Icon className="size-3.5" strokeWidth={2} aria-hidden="true" />
      ) : null}
      {children}
    </span>
  );
}

export function StatusPill({
  status,
  label,
  icon,
}: {
  status: string | null | undefined;
  label?: string;
  icon?: LucideIcon;
}) {
  return (
    <Pill tone={stayTone(status)} icon={icon}>
      {label ?? stayStatusLabel(status)}
    </Pill>
  );
}

const conditionTones: Record<string, Tone> = {
  READY: "green",
  CLEAN: "gray",
  DIRTY: "amber",
  CLEANING: "amber",
  INSPECTING: "amber",
  OUT_OF_SERVICE: "red",
};

export function HousekeepingTag({
  state,
  label,
}: {
  state: string | null;
  label?: string | null;
}) {
  if (!state) return <span className="text-ink-subtle">—</span>;
  return (
    <Pill tone={conditionTones[state] ?? "gray"}>
      {label || humanize(state)}
    </Pill>
  );
}

export function Callout({
  tone,
  title,
  children,
  icon,
  className,
  action,
}: {
  tone: "info" | "warning" | "success" | "danger" | "muted";
  title?: string;
  children?: ReactNode;
  icon?: LucideIcon;
  className?: string;
  action?: ReactNode;
}) {
  const styles = {
    info: {
      box: "border-brand-500/15 bg-brand-50",
      title: "text-brand-600",
      icon: Info,
      color: "text-brand-500",
    },
    warning: {
      box: "border-[#f6d2a5] bg-[#fef3e6]",
      title: "text-[#b25e09]",
      icon: TriangleAlert,
      color: "text-[#d27b14]",
    },
    success: {
      box: "border-success/20 bg-success-50",
      title: "text-[#167a3e]",
      icon: CircleCheck,
      color: "text-success",
    },
    danger: {
      box: "border-danger/20 bg-[#fdecec]",
      title: "text-danger",
      icon: TriangleAlert,
      color: "text-danger",
    },
    muted: {
      box: "border-line bg-[#f2f4f7]",
      title: "text-ink",
      icon: Info,
      color: "text-ink-muted",
    },
  }[tone];
  const Icon = icon ?? styles.icon;
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5",
        styles.box,
        className,
      )}
    >
      <Icon
        className={cn("mt-0.5 size-4 shrink-0", styles.color)}
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        {title ? (
          <p className={cn("text-[13px] font-semibold", styles.title)}>
            {title}
          </p>
        ) : null}
        {children ? (
          <div className={cn("text-xs text-ink-muted", title ? "mt-0.5" : "")}>
            {children}
          </div>
        ) : null}
      </div>
      {action ? <div className="shrink-0 self-center">{action}</div> : null}
    </div>
  );
}

export function DeskDialog({
  title,
  subtitle,
  icon,
  onClose,
  size = "md",
  centered = false,
  busy = false,
  footer,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  icon?: ReactNode;
  onClose: () => void;
  size?: "sm" | "md" | "lg" | "xl";
  centered?: boolean;
  busy?: boolean;
  footer?: ReactNode;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const requestClose = () => {
    if (!busy) onClose();
  };
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
      className={cn(
        "m-auto w-[calc(100%-2rem)] overflow-visible rounded-2xl bg-transparent p-0 backdrop:bg-ink/45 open:animate-modal-in",
        {
          sm: "max-w-[420px]",
          md: "max-w-[520px]",
          lg: "max-w-[620px]",
          xl: "max-w-[700px]",
        }[size],
      )}
    >
      <div className="flex max-h-[calc(100dvh-3rem)] flex-col rounded-2xl bg-surface shadow-xl shadow-ink/20">
        <div
          className={cn(
            "relative flex gap-3 px-5 pt-5 sm:px-6",
            centered ? "flex-col items-center text-center" : "items-start",
          )}
        >
          {icon}
          <div className={cn("min-w-0 flex-1", !centered && "pr-8")}>
            <h2
              id={titleId}
              className="text-[22px] leading-tight font-bold text-ink"
            >
              {title}
            </h2>
            {subtitle ? (
              <p className="mt-1 text-[13px] text-ink-muted">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={requestClose}
            disabled={busy}
            className={cn(
              "absolute top-4 right-4 flex size-8 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-canvas hover:text-ink disabled:opacity-40",
              focusRing,
            )}
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-5 sm:px-6">
          {children}
        </div>
        {footer ? (
          <div className="flex flex-wrap items-center justify-end gap-3 rounded-b-2xl border-t border-line px-5 py-4 sm:px-6">
            {footer}
          </div>
        ) : null}
      </div>
    </dialog>
  );
}

export function DialogIcon({ icon, tone }: { icon: LucideIcon; tone: Tone }) {
  return <IconCircle icon={icon} tone={tone} size="lg" />;
}

export function Kpi({
  icon,
  tone,
  label,
  value,
  caption,
  action,
}: {
  icon: LucideIcon;
  tone: Tone;
  label: string;
  value: string;
  caption?: string;
  action?: ReactNode;
}) {
  return (
    <section className="flex min-w-0 items-start gap-3 rounded-xl border border-line bg-surface px-3.5 py-3.5">
      <IconCircle icon={icon} tone={tone} />
      <div className="min-w-0">
        <h2 className="text-[13px] font-semibold text-ink">{label}</h2>
        <p className="mt-1 text-[24px] leading-tight font-bold text-ink">
          {value}
        </p>
        {caption ? (
          <p className="mt-1 text-xs text-ink-subtle">{caption}</p>
        ) : null}
        {action ? <div className="mt-1">{action}</div> : null}
      </div>
    </section>
  );
}

export function SectionCard({
  title,
  action,
  className,
  children,
}: {
  title?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col rounded-xl border border-line bg-surface px-4 py-4 sm:px-5",
        className,
      )}
    >
      {title ? (
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-ink">{title}</h2>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function DataTable({
  head,
  rows,
  minWidth = 520,
  empty,
}: {
  head: ReactNode[];
  rows: { key: string; cells: ReactNode[]; className?: string }[];
  minWidth?: number;
  empty?: ReactNode;
}) {
  return (
    <div className="overflow-x-auto">
      <table
        className="w-full border-collapse text-left text-[13px]"
        style={{ minWidth }}
      >
        <thead>
          <tr className="bg-[#eef1f5] text-xs text-ink-muted">
            {head.map((label, index) => (
              <th
                key={index}
                scope="col"
                className={cn(
                  "px-3 py-2.5 font-medium whitespace-nowrap",
                  index === 0 && "rounded-l-md",
                  index === head.length - 1 && "rounded-r-md",
                )}
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.key}
              className={cn("border-b border-line align-middle", row.className)}
            >
              {row.cells.map((cell, index) => (
                <td key={index} className="px-3 py-3 text-ink">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 ? empty : null}
    </div>
  );
}

export function EmptyState({
  icon,
  tone = "blue",
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  tone?: Tone;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-4 py-12 text-center">
      <IconCircle icon={icon} tone={tone} size="xl" />
      <h3 className="mt-5 text-xl font-bold text-ink">{title}</h3>
      <p className="mt-2 max-w-md text-[13px] text-ink-muted">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function Breadcrumb({
  items,
}: {
  items: { label: string; href?: string }[];
}) {
  return (
    <nav aria-label="Breadcrumb" className="text-xs">
      <ol className="flex items-center gap-1.5">
        {items.map((item, index) => (
          <li key={item.label} className="flex items-center gap-1.5">
            {index > 0 ? (
              <span aria-hidden="true" className="text-ink-subtle">
                /
              </span>
            ) : null}
            {item.href ? (
              <Link
                href={item.href}
                className={cn(
                  "rounded font-medium text-brand-500 hover:text-brand-700",
                  focusRing,
                )}
              >
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-ink-muted">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

const shortDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const longWeekday = new Intl.DateTimeFormat("en-GB", { weekday: "long" });

export function DatePicker({
  today,
  value,
  onChange,
  style = "short",
}: {
  today: string;
  value: string;
  onChange: (value: string) => void;
  style?: "short" | "long";
}) {
  const date = parseDateKey(value);
  const [month, setMonth] = useState(() => startOfMonth(date));
  const label =
    style === "long"
      ? `${longWeekday.format(date)}, ${formatLongDate(date)}`
      : `${value === today ? "Today, " : ""}${shortDate.format(date)}`;
  return (
    <Menu
      align="end"
      panelRole="dialog"
      triggerLabel={`Date: ${label}`}
      triggerClassName={cn(
        "flex h-10 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-[13px] font-medium text-ink transition-colors hover:border-line-strong",
        focusRing,
      )}
      trigger={
        <>
          <CalendarDays
            className="size-4 text-ink-muted"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          {label}
          <ChevronDown className="size-4 text-ink-muted" aria-hidden="true" />
        </>
      }
      panelClassName="mt-1 w-[280px] p-3"
    >
      {(close) => (
        <div>
          <Calendar
            month={month}
            onMonthChange={setMonth}
            start={date}
            end={date}
            today={parseDateKey(today)}
            onSelect={(day) => {
              onChange(toDateKey(day));
              close();
            }}
          />
          {value !== today ? (
            <button
              type="button"
              onClick={() => {
                onChange(today);
                setMonth(startOfMonth(parseDateKey(today)));
                close();
              }}
              className={cn(textLink, "mt-3")}
            >
              Back to today
            </button>
          ) : null}
        </div>
      )}
    </Menu>
  );
}

export function Spinner() {
  return (
    <span
      aria-label="Loading"
      className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
    />
  );
}

export function Pagination({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}) {
  const start = Math.min(Math.max(1, page - 1), Math.max(1, pages - 2));
  const numbers = Array.from(
    { length: Math.min(3, pages) },
    (_, index) => start + index,
  );
  const button = (active: boolean) =>
    cn(
      "flex size-8 items-center justify-center rounded-md border text-[13px] font-semibold transition-colors disabled:opacity-40",
      active
        ? "border-brand-500 bg-brand-500 text-white"
        : "border-line bg-surface text-ink hover:bg-canvas",
      focusRing,
    );
  return (
    <nav aria-label="Pagination" className="flex items-center gap-1.5">
      <button
        type="button"
        aria-label="Previous page"
        disabled={page === 1}
        onClick={() => onChange(page - 1)}
        className={button(false)}
      >
        <ChevronLeft className="size-4" />
      </button>
      {numbers.map((number) => (
        <button
          key={number}
          type="button"
          aria-current={number === page ? "page" : undefined}
          onClick={() => onChange(number)}
          className={button(number === page)}
        >
          {number}
        </button>
      ))}
      <button
        type="button"
        aria-label="Next page"
        disabled={page === pages}
        onClick={() => onChange(page + 1)}
        className={button(false)}
      >
        <ChevronRight className="size-4" />
      </button>
    </nav>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  disabled?: boolean;
}) {
  return (
    <label className="relative block min-w-0 flex-1">
      <span className="sr-only">{placeholder}</span>
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
        aria-hidden="true"
      />
      <input
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-lg border border-line bg-surface pr-9 pl-9 text-[13px] text-ink outline-none placeholder:text-ink-placeholder hover:border-line-strong focus:border-brand-500 disabled:bg-[#f2f4f7]"
      />
      {value ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onChange("")}
          className={cn(
            "absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded text-ink-muted hover:bg-canvas",
            focusRing,
          )}
        >
          <X className="size-4" />
        </button>
      ) : null}
    </label>
  );
}

export function FormRow({
  label,
  required = false,
  htmlFor,
  compact = false,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  htmlFor: string;
  compact?: boolean;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        compact
          ? "flex flex-col gap-1"
          : "grid items-center gap-1.5 sm:grid-cols-[170px_minmax(0,1fr)]",
      )}
    >
      <label htmlFor={htmlFor} className="text-[13px] text-ink">
        {label}
        {required ? <span className="text-danger"> *</span> : null}
      </label>
      {children}
      {error ? (
        <p
          role="alert"
          className={cn("text-xs text-danger", !compact && "sm:col-start-2")}
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
