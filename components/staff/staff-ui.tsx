"use client";

import type { ReactNode } from "react";
import { Users, X } from "lucide-react";
import { useStaffRoleLabel } from "@/components/staff/use-staff";
import type { AssignableRole, GrantStatus } from "@/lib/api/staff";
import { humanize } from "@/lib/api/labels";
import { cn } from "@/lib/utils/cn";

export function formatStaffDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatStaffDateTime(value: string) {
  const date = new Date(value);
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

export function staffStatusBadgeClass(status: GrantStatus) {
  if (status === "ACTIVE") return "bg-success-50 text-success";
  if (status === "PENDING") return "bg-amber-50 text-amber-700";
  return "bg-canvas text-ink-muted";
}

export function staffRoleBadgeClass(roleId: AssignableRole) {
  if (roleId === "HOUSEKEEPING" || roleId === "PROPERTY_MANAGER") {
    return "bg-success-50 text-success";
  }
  if (roleId === "ACCOUNTANT") return "bg-purple-50 text-purple-700";
  return "bg-brand-50 text-brand-700";
}

export function StaffStatusBadge({ status }: { status: GrantStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold",
        staffStatusBadgeClass(status),
      )}
    >
      {humanize(status)}
    </span>
  );
}

export function StaffRoleBadge({ roleId }: { roleId: AssignableRole }) {
  const roleLabel = useStaffRoleLabel();
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold",
        staffRoleBadgeClass(roleId),
      )}
    >
      {roleLabel(roleId)}
    </span>
  );
}

export function StaffInitials({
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

export function StaffEmptyState({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex min-h-[280px] flex-col items-center justify-center px-5 py-10 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-brand-50 text-brand-500">
        <Users className="size-7" strokeWidth={1.8} aria-hidden="true" />
      </span>
      <h3 className="mt-3 text-sm font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-xs leading-5 text-ink-muted">
        {description}
      </p>
      {children ? <div className="mt-4">{children}</div> : null}
    </div>
  );
}

export function StaffDialogShell({
  title,
  description,
  onClose,
  children,
  titleId = "staff-dialog-title",
}: {
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  titleId?: string;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4 py-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="max-h-[calc(100dvh-3rem)] w-full max-w-md overflow-y-auto rounded-xl border border-line bg-surface p-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id={titleId} className="text-base font-bold text-ink">
              {title}
            </h2>
            {description ? (
              <p className="mt-1.5 text-xs leading-5 text-ink-muted">
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex size-8 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

export function RoleOptionCard({
  selected,
  label,
  description,
  onSelect,
  multi = false,
}: {
  selected: boolean;
  label: string;
  description: string;
  onSelect: () => void;
  multi?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        "flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30",
        selected
          ? "border-brand-500 bg-brand-50"
          : "border-transparent bg-surface hover:bg-canvas",
      )}
    >
      <span
        className={cn(
          "mt-0.5 flex size-4 shrink-0 items-center justify-center border",
          multi ? "rounded-[4px]" : "rounded-full",
          selected
            ? "border-brand-500 bg-brand-500"
            : "border-line-strong bg-surface",
        )}
        aria-hidden="true"
      >
        {selected ? (
          multi ? (
            <span className="size-2 rounded-[1px] bg-white" />
          ) : (
            <span className="size-1.5 rounded-full bg-white" />
          )
        ) : null}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-ink">{label}</span>
        <span className="mt-0.5 block text-xs leading-5 text-ink-muted">
          {description}
        </span>
      </span>
    </button>
  );
}
