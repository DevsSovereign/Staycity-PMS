import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Search, Users } from "lucide-react";
import {
  relationshipLabel,
  stayStatusLabel,
  type GuestRelationship,
  type GuestReservationOutcome,
  type GuestStayStatus,
} from "@/lib/data/guests";
import { cn } from "@/lib/utils/cn";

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

export function RelationshipBadge({ value }: { value: GuestRelationship }) {
  const label = relationshipLabel(value);
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold",
        value === "returning" && "bg-success-50 text-success",
        value === "first-time" && "bg-brand-50 text-brand-700",
        value === "not-yet-stayed" && "bg-canvas text-ink-muted",
      )}
    >
      {label}
    </span>
  );
}

export function StayStatusBadge({ value }: { value: GuestStayStatus }) {
  const label = stayStatusLabel(value);
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold",
        value === "currently-staying" && "bg-brand-50 text-brand-700",
        value === "arriving-today" && "bg-brand-50 text-brand-700",
        value === "upcoming" && "bg-canvas text-ink-muted",
        value === "checked-out" && "bg-canvas text-ink-muted",
        value === "no-active-stay" && "bg-canvas text-ink-muted",
      )}
    >
      {label}
    </span>
  );
}

export function ReservationStatusBadge({
  value,
}: {
  value: GuestReservationOutcome;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold",
        value === "Checked-in" && "bg-brand-50 text-brand-700",
        value === "Partial check-in" && "bg-amber-50 text-amber-700",
        value === "Confirmed" && "bg-brand-50 text-brand-700",
        value === "Upcoming" && "bg-brand-50 text-brand-700",
        value === "Checked-out" && "bg-success-50 text-success",
        value === "Cancelled" && "bg-canvas text-ink-muted",
        value === "No-show" && "bg-ink text-white",
      )}
    >
      {value}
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
  value: string | number;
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
