"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  CalendarDays,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  Clock,
  Info,
  TriangleAlert,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Menu } from "@/components/ui/menu";
import {
  checkInOutcomes,
  deskScenarios,
  type ArrivalStatus,
  type Housekeeping,
} from "@/lib/data/front-desk";
import { getReservations } from "@/lib/data/reservations";
import {
  checkOutOutcomes,
  departureScenarios,
  extensionOutcomes,
  guestResponses,
  lateCheckOutOutcomes,
  inHouseScenarios,
  roomChangeOutcomes,
} from "@/lib/data/front-desk-departures";
import {
  setDeparturePreview,
  useDeparturePreview,
} from "@/lib/front-desk/departures-store";
import {
  setDeskPreview,
  useDeskPreview,
  type OverviewState,
} from "@/lib/front-desk/front-desk-store";
import { cn } from "@/lib/utils/cn";
import {
  formatLongDate,
  parseDateKey,
  startOfMonth,
  toDateKey,
} from "@/lib/utils/dates";
import { focusRing } from "../maintenance/maintenance-parts";

export { focusRing };

export function deskHrefs(propertyId: string) {
  const base = `/properties/${propertyId}`;
  const known = new Set(getReservations(propertyId).map((r) => r.reference));
  return {
    frontDesk: `${base}/front-desk`,
    arrivals: `${base}/front-desk/arrivals`,
    departures: `${base}/front-desk/departures`,
    inHouse: `${base}/front-desk/in-house`,
    stay: (reference: string, date?: string, from?: string) => {
      const query = new URLSearchParams();
      if (date) query.set("date", date);
      if (from) query.set("from", from);
      const text = query.toString();
      return `${base}/front-desk/stays/${reference}${text ? `?${text}` : ""}`;
    },
    stayRequests: (reference: string, date?: string) =>
      `${base}/front-desk/stays/${reference}/requests${date ? `?date=${date}` : ""}`,
    stayPayments: (reference: string, date?: string) =>
      `${base}/front-desk/stays/${reference}/payments${date ? `?date=${date}` : ""}`,
    guestServices: `${base}/guest-services`,
    reservations: `${base}/reservations`,
    newReservation: `${base}/reservations/new`,
    reservation: (reference: string) =>
      known.has(reference)
        ? `${base}/reservations/${reference}`
        : `${base}/reservations`,
    rooms: `${base}/rooms`,
    physical: `${base}/rooms/physical`,
    calendar: `${base}/rooms/calendar`,
    housekeeping: `${base}/housekeeping`,
    maintenance: `${base}/maintenance/issues`,
    outstanding: `${base}/finance/outstanding`,
    history: `${base}/front-desk/history`,
    historyFor: (reference: string, from?: string) =>
      `${base}/front-desk/history?reservation=${reference}${from ? `&from=${from}` : ""}`,
    stayActivity: (reference: string, date?: string) =>
      `${base}/front-desk/stays/${reference}/activity${date ? `?date=${date}` : ""}`,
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

const statusPills: Record<
  ArrivalStatus,
  { tone: Tone; icon: LucideIcon; label: string }
> = {
  pending: { tone: "amber", icon: CalendarDays, label: "Pending" },
  late: { tone: "red", icon: Clock, label: "Late arrival recorded" },
  partial: { tone: "blue", icon: Users, label: "" },
  "checked-in": { tone: "green", icon: CircleCheck, label: "Checked in" },
  unconfirmed: { tone: "amber", icon: Clock, label: "Check-in unconfirmed" },
};

export function ArrivalPill({
  status,
  partial,
  short = false,
}: {
  status: ArrivalStatus;
  partial?: string;
  short?: boolean;
}) {
  const pill = statusPills[status];
  const label =
    status === "partial"
      ? (partial ?? "")
      : short && status === "late"
        ? "Late arrival"
        : pill.label;
  return (
    <Pill tone={pill.tone} icon={short ? undefined : pill.icon}>
      {label}
    </Pill>
  );
}

const housekeepingPills: Record<Housekeeping, { tone: Tone; label: string }> = {
  ready: { tone: "green", label: "Ready" },
  clean: { tone: "gray", label: "Clean" },
  dirty: { tone: "amber", label: "Dirty" },
  cleaning: { tone: "amber", label: "Cleaning" },
};

export function HousekeepingTag({ state }: { state: Housekeeping }) {
  const pill = housekeepingPills[state];
  return <Pill tone={pill.tone}>{pill.label}</Pill>;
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

const option = (active: boolean) =>
  cn(
    "h-8 rounded-full px-3 text-xs font-semibold whitespace-nowrap transition-colors",
    active
      ? "bg-brand-500 text-white"
      : "text-ink-muted hover:bg-canvas hover:text-ink",
    focusRing,
  );

const selectClasses = cn(
  "h-8 rounded-full border border-line bg-surface pr-7 pl-3 text-xs font-semibold text-ink",
  focusRing,
);

export function DeskPreviewBar({
  page,
}: {
  page: "overview" | "arrivals" | "departures" | "in-house" | "history";
}) {
  const preview = useDeskPreview();
  const departures = useDeparturePreview();
  const overviewOptions: { value: OverviewState; label: string }[] = [
    { value: "initial", label: "Initial setup" },
    { value: "quiet", label: "No activity" },
    { value: "operating", label: "Operating" },
  ];
  const stayControls = (
    <>
      <label className="sr-only" htmlFor="late-outcome">
        Late check-out outcome
      </label>
      <select
        id="late-outcome"
        value={departures.late}
        onChange={(event) =>
          setDeparturePreview({
            late: event.target.value as typeof departures.late,
          })
        }
        className={selectClasses}
      >
        {lateCheckOutOutcomes.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>
      <label className="sr-only" htmlFor="extension-outcome">
        Extension outcome
      </label>
      <select
        id="extension-outcome"
        value={departures.extension}
        onChange={(event) =>
          setDeparturePreview({
            extension: event.target.value as typeof departures.extension,
          })
        }
        className={selectClasses}
      >
        {extensionOutcomes.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>
      <label className="sr-only" htmlFor="guest-response">
        Guest response
      </label>
      <select
        id="guest-response"
        value={departures.guestResponse}
        onChange={(event) =>
          setDeparturePreview({
            guestResponse: event.target
              .value as typeof departures.guestResponse,
          })
        }
        className={selectClasses}
      >
        {guestResponses.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>
    </>
  );
  return (
    <div className="fixed right-5 bottom-5 z-30 flex max-w-[calc(100vw-2.5rem)] lg:max-w-[calc(100vw-300px)] flex-wrap items-center justify-end gap-1 rounded-3xl border border-line bg-surface p-1 shadow-lg shadow-ink/10">
      <span className="px-2.5 text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
        Preview
      </span>
      {page === "overview" ? (
        <div
          role="group"
          aria-label="Front desk state preview"
          className="flex items-center gap-1"
        >
          {overviewOptions.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={preview.overview === item.value}
              onClick={() => setDeskPreview({ overview: item.value })}
              className={option(preview.overview === item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
      {page === "in-house" ? (
        <>
          <div
            role="group"
            aria-label="Role preview"
            className="flex items-center gap-1"
          >
            {(["front-desk", "manager"] as const).map((role) => (
              <button
                key={role}
                type="button"
                aria-pressed={preview.role === role}
                onClick={() => setDeskPreview({ role })}
                className={option(preview.role === role)}
              >
                {role === "front-desk" ? "Front desk" : "Property manager"}
              </button>
            ))}
          </div>
          <span aria-hidden="true" className="mx-1 h-5 w-px bg-line" />
          <label className="sr-only" htmlFor="in-house-scenario">
            Scenario
          </label>
          <select
            id="in-house-scenario"
            value={departures.inHouse}
            onChange={(event) =>
              setDeparturePreview({
                inHouse: event.target.value as typeof departures.inHouse,
              })
            }
            className={selectClasses}
          >
            {inHouseScenarios.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="room-change-outcome">
            Room change outcome
          </label>
          <select
            id="room-change-outcome"
            value={departures.roomChange}
            onChange={(event) =>
              setDeparturePreview({
                roomChange: event.target.value as typeof departures.roomChange,
              })
            }
            className={selectClasses}
          >
            {roomChangeOutcomes.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          {stayControls}
        </>
      ) : null}
      {page === "history" ? (
        <>
          <label className="sr-only" htmlFor="history-scenario">
            History scenario
          </label>
          <select
            id="history-scenario"
            value={departures.history}
            onChange={(event) =>
              setDeparturePreview({
                history: event.target.value as typeof departures.history,
              })
            }
            className={selectClasses}
          >
            <option value="live">Live activity</option>
            <option value="empty">No activity yet</option>
          </select>
        </>
      ) : null}
      {page === "departures" ? (
        <>
          <div
            role="group"
            aria-label="Role preview"
            className="flex items-center gap-1"
          >
            {(["front-desk", "manager"] as const).map((role) => (
              <button
                key={role}
                type="button"
                aria-pressed={preview.role === role}
                onClick={() => setDeskPreview({ role })}
                className={option(preview.role === role)}
              >
                {role === "front-desk" ? "Front desk" : "Property manager"}
              </button>
            ))}
          </div>
          <span aria-hidden="true" className="mx-1 h-5 w-px bg-line" />
          <label className="sr-only" htmlFor="departure-scenario">
            Scenario
          </label>
          <select
            id="departure-scenario"
            value={departures.scenario}
            onChange={(event) =>
              setDeparturePreview({
                scenario: event.target.value as typeof departures.scenario,
              })
            }
            className={selectClasses}
          >
            {departureScenarios.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="departure-outcome">
            Check-out outcome
          </label>
          <select
            id="departure-outcome"
            value={departures.outcome}
            onChange={(event) =>
              setDeparturePreview({
                outcome: event.target.value as typeof departures.outcome,
              })
            }
            className={selectClasses}
          >
            {checkOutOutcomes.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          {stayControls}
        </>
      ) : null}
      {page === "arrivals" ||
      (page === "overview" && preview.overview === "operating") ? (
        <>
          {page === "overview" ? (
            <span aria-hidden="true" className="mx-1 h-5 w-px bg-line" />
          ) : null}
          <div
            role="group"
            aria-label="Property type preview"
            className="flex items-center gap-1"
          >
            {(["hotel", "shortlet"] as const).map((type) => (
              <button
                key={type}
                type="button"
                aria-pressed={preview.type === type}
                onClick={() => setDeskPreview({ type })}
                className={option(preview.type === type)}
              >
                {type === "hotel" ? "Hotel" : "Shortlet"}
              </button>
            ))}
          </div>
          <span aria-hidden="true" className="mx-1 h-5 w-px bg-line" />
          <div
            role="group"
            aria-label="Role preview"
            className="flex items-center gap-1"
          >
            {(["front-desk", "manager"] as const).map((role) => (
              <button
                key={role}
                type="button"
                aria-pressed={preview.role === role}
                onClick={() => setDeskPreview({ role })}
                className={option(preview.role === role)}
              >
                {role === "front-desk" ? "Front desk" : "Property manager"}
              </button>
            ))}
          </div>
          <span aria-hidden="true" className="mx-1 h-5 w-px bg-line" />
          <label className="sr-only" htmlFor="desk-scenario">
            Scenario
          </label>
          <select
            id="desk-scenario"
            value={preview.scenario}
            onChange={(event) =>
              setDeskPreview({
                scenario: event.target.value as typeof preview.scenario,
              })
            }
            className={selectClasses}
          >
            {deskScenarios
              .filter(
                (item) =>
                  preview.type === "hotel" ||
                  !["group-new", "group-mixed", "rooms-ready"].includes(
                    item.value,
                  ),
              )
              .map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
          </select>
          <label className="sr-only" htmlFor="desk-outcome">
            Check-in outcome
          </label>
          <select
            id="desk-outcome"
            value={preview.outcome}
            onChange={(event) =>
              setDeskPreview({
                outcome: event.target.value as typeof preview.outcome,
              })
            }
            className={selectClasses}
          >
            {checkInOutcomes.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </>
      ) : null}
    </div>
  );
}
