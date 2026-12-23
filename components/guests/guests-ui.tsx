import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Search, Users } from "lucide-react";
import type { GuestRelationship } from "@/lib/api/guests";
import { humanize } from "@/lib/api/labels";
import { cn } from "@/lib/utils/cn";

function parseDate(value: string) {
  return new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00` : value);
}

export function formatGuestDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = parseDate(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatGuestDateTime(value: string | null | undefined) {
  if (!value) return "—";
  const date = parseDate(value);
  if (Number.isNaN(date.getTime())) return value;
  const day = new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
  const time = new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
  return `${day} · ${time}`;
}

export function formatBookedRange(
  from: string | null | undefined,
  to: string | null | undefined,
) {
  if (!from || !to) return `${formatGuestDate(from)} – ${formatGuestDate(to)}`;
  const start = parseDate(from);
  const end = parseDate(to);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return `${from} – ${to}`;
  }
  const sameMonth =
    start.getMonth() === end.getMonth() &&
    start.getFullYear() === end.getFullYear();
  if (sameMonth) {
    return `${start.getDate()}–${end.getDate()} ${new Intl.DateTimeFormat(
      "en",
      { month: "short", year: "numeric" },
    ).format(end)}`;
  }
  return `${formatGuestDate(from)} – ${formatGuestDate(to)}`;
}

export function relationshipLabel(value: GuestRelationship | null) {
  if (value === "RETURNING") return "Returning";
  if (value === "FIRST_TIME") return "First-time";
  if (value === "NOT_YET_STAYED") return "Not yet stayed";
  return "";
}

export function GuestInitials({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const initials =
    parts.length >= 2
      ? `${parts[0]![0]}${parts[1]![0]}`
      : (parts[0]?.slice(0, 2) ?? "?");

  return (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-bold text-brand-600",
        className,
      )}
    >
      {initials.toUpperCase()}
    </span>
  );
}

export function RelationshipBadge({
  value,
}: {
  value: GuestRelationship | null;
}) {
  if (!value) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold",
        value === "RETURNING" && "bg-success-50 text-success",
        value === "FIRST_TIME" && "bg-brand-50 text-brand-700",
        value === "NOT_YET_STAYED" && "bg-canvas text-ink-muted",
      )}
    >
      {relationshipLabel(value)}
    </span>
  );
}

export function StayStatusBadge({
  currentlyStaying,
}: {
  currentlyStaying: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold",
        currentlyStaying
          ? "bg-brand-50 text-brand-700"
          : "bg-canvas text-ink-muted",
      )}
    >
      {currentlyStaying ? "Currently staying" : "No active stay"}
    </span>
  );
}

export function ReservationStatusBadge({
  value,
  label,
}: {
  value: string | null;
  label?: string | null;
}) {
  if (!value) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold",
        ["CHECKED_IN", "IN_HOUSE", "CONFIRMED", "UPCOMING"].includes(value) &&
          "bg-brand-50 text-brand-700",
        value === "PARTIALLY_CHECKED_IN" && "bg-amber-50 text-amber-700",
        ["CHECKED_OUT", "COMPLETED"].includes(value) &&
          "bg-success-50 text-success",
        value === "CANCELLED" && "bg-canvas text-ink-muted",
        value === "NO_SHOW" && "bg-ink text-white",
        ![
          "CHECKED_IN",
          "IN_HOUSE",
          "CONFIRMED",
          "UPCOMING",
          "PARTIALLY_CHECKED_IN",
          "CHECKED_OUT",
          "COMPLETED",
          "CANCELLED",
          "NO_SHOW",
        ].includes(value) && "bg-canvas text-ink-muted",
      )}
    >
      {label ?? humanize(value)}
    </span>
  );
}

export function GuestsEmptyState({
  title,
  description,
  icon = "users",
  children,
}: {
  title: string;
  description: string;
  icon?: "users" | "search";
  children?: ReactNode;
}) {
  const Icon = icon === "search" ? Search : Users;
  return (
    <div className="flex min-h-[280px] flex-col items-center justify-center px-5 py-10 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-brand-50 text-brand-500">
        <Icon className="size-7" strokeWidth={1.8} aria-hidden="true" />
      </span>
      <h3 className="mt-3 text-sm font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-xs leading-5 text-ink-muted">
        {description}
      </p>
      {children ? <div className="mt-4">{children}</div> : null}
    </div>
  );
}

export function GuestSummaryCard({
  label,
  value,
  detail,
  icon: Icon,
  iconClassName,
}: {
  label: string;
  value: ReactNode;
  detail: string;
  icon?: LucideIcon;
  iconClassName?: string;
}) {
  return (
    <article className="flex min-h-[96px] flex-col rounded-xl border border-line bg-surface px-4 py-3.5 shadow-sm">
      <div className="flex items-center gap-2.5">
        {Icon ? (
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-full",
              iconClassName,
            )}
          >
            <Icon className="size-4" strokeWidth={2} aria-hidden="true" />
          </span>
        ) : null}
        <p className="min-w-0 text-[13px] leading-4 font-semibold text-ink">
          {label}
        </p>
      </div>
      <p className="mt-3 text-[22px] leading-none font-bold tracking-tight text-ink">
        {value}
      </p>
      <p className="mt-2 text-[12px] leading-4 text-ink-muted">{detail}</p>
    </article>
  );
}
