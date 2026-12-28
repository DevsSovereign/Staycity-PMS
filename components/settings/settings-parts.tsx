"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight, LoaderCircle, type LucideIcon } from "lucide-react";
import { FormAlert } from "@/components/ui/form-alert";
import { OptionSelect } from "@/components/ui/option-select";
import { LoadError } from "@/components/ui/load-error";
import { Modal, ModalButton, ModalFooter } from "@/components/ui/modal";
import { PageSpinner } from "@/components/ui/page-spinner";
import { SelectMenu } from "@/components/ui/select-menu";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import type { OptionGroup } from "@/lib/api/options";
import { useOptionGroup } from "@/lib/api/use-options";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";
import { outlineButton, primaryButton } from "../rooms/room-parts";

export type ChangeRow = {
  setting: string;
  before: string;
  after: string;
};

export function useSettingsBase() {
  return `/properties/${useWorkspace().routeKey}/settings`;
}

export function SettingsPage({
  crumb,
  title,
  description,
  action,
  children,
}: {
  crumb?: string;
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  const base = useSettingsBase();
  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-[13px] font-semibold text-brand-600"
      >
        {crumb ? (
          <>
            <Link
              href={base}
              className={cn("rounded hover:text-brand-700", focusRing)}
            >
              Settings
            </Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{crumb}</span>
          </>
        ) : (
          <span aria-current="page">Settings</span>
        )}
      </nav>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl min-w-0">
          <h1 className="text-heading font-bold text-ink">{title}</h1>
          <p className="mt-1 text-sm text-ink-muted">{description}</p>
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

export function IconCircle({
  icon: Icon,
  className,
  iconClassName,
}: {
  icon: LucideIcon;
  className?: string;
  iconClassName?: string;
}) {
  return (
    <span
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-500",
        className,
      )}
    >
      <Icon
        className={cn("size-5", iconClassName)}
        strokeWidth={1.75}
        aria-hidden="true"
      />
    </span>
  );
}

export function SettingsCard({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn("rounded-xl border border-line bg-surface p-5", className)}
    >
      {children}
    </section>
  );
}

export function CardHeading({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div>
      <h2 className="text-lg font-bold text-ink">{title}</h2>
      {description ? (
        <p className="mt-0.5 text-xs text-ink-muted">{description}</p>
      ) : null}
    </div>
  );
}

export function SettingRows({
  rows,
  className,
}: {
  rows: { label: string; value: ReactNode }[];
  className?: string;
}) {
  return (
    <dl className={cn("mt-2", className)}>
      {rows.map((row) => (
        <div
          key={row.label}
          className="flex items-center justify-between gap-4 border-b border-line py-3 text-[13px] last:border-b-0"
        >
          <dt className="text-ink-muted">{row.label}</dt>
          <dd className="text-right font-bold text-ink">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export const pillTones = {
  green: "bg-success-50 text-success",
  blue: "bg-brand-50 text-brand-600",
  amber: "bg-[#fef3e6] text-[#b25e09]",
  gray: "bg-[#e4e7ec] text-ink-muted",
};

export function Pill({
  tone,
  children,
}: {
  tone: keyof typeof pillTones;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-[11px] font-semibold whitespace-nowrap",
        pillTones[tone],
      )}
    >
      {children}
    </span>
  );
}

export function SettingsLink({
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
        "inline-flex w-fit items-center gap-1 rounded text-xs font-semibold whitespace-nowrap text-brand-600 hover:text-brand-700",
        focusRing,
        className,
      )}
    >
      {children}
      <ChevronRight className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
    </Link>
  );
}

const noticeTones = {
  info: { box: "bg-[#e6f1fa]", title: "text-brand-600", mark: "i" },
  success: { box: "bg-success-50", title: "text-success", mark: "i" },
  warning: { box: "bg-[#fdf0e1]", title: "text-[#b25e09]", mark: "!" },
  danger: { box: "bg-[#fdecec]", title: "text-danger", mark: "!" },
};

export function Notice({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: keyof typeof noticeTones;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  const style = noticeTones[tone];
  return (
    <div
      role={
        tone === "success" ? "status" : tone === "danger" ? "alert" : undefined
      }
      className={cn("flex gap-3 rounded-lg px-4 py-3", style.box, className)}
    >
      <span
        aria-hidden="true"
        className={cn(
          "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-surface font-serif text-[10px] leading-none font-bold",
          style.title,
        )}
      >
        {style.mark}
      </span>
      <div className="min-w-0">
        <p className={cn("text-[13px] font-semibold", style.title)}>{title}</p>
        <p className="mt-0.5 text-xs text-ink">{children}</p>
      </div>
    </div>
  );
}

export function StateCard({
  icon,
  title,
  text,
  action,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  action: ReactNode;
}) {
  return (
    <section className="mt-4 flex min-h-[480px] flex-1 flex-col items-center justify-center rounded-xl border border-line bg-surface px-6 py-16 text-center">
      <IconCircle icon={icon} className="size-12" />
      <h2 className="mt-4 text-lg font-bold text-ink">{title}</h2>
      <p className="mt-1 max-w-[620px] text-[13px] text-ink-muted">{text}</p>
      {action}
    </section>
  );
}

export const stateAction = cn(
  outlineButton,
  "mt-6 h-10 w-[200px] border-line text-[13px] hover:border-brand-500/40",
);

export const fieldLabel = "mb-1.5 block text-[13px] font-semibold text-ink";

export const fieldInput =
  "h-10 w-full rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-placeholder hover:border-line-strong focus:border-brand-500 disabled:border-line disabled:bg-[#f2f4f7] disabled:text-ink";

export function ReadOnlyField({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className={fieldLabel}>{label}</p>
      <p className="flex h-10 items-center rounded-lg border border-line bg-[#f2f4f7] px-3 text-[13px] text-ink">
        {value || "—"}
      </p>
    </div>
  );
}

export function SelectField({
  label,
  value,
  options,
  onChange,
  hint,
  error,
  placeholder,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  hint?: string;
  error?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <p className={fieldLabel}>{label}</p>
      <SelectMenu
        label={label}
        value={value}
        options={options}
        onChange={onChange}
        placeholder={placeholder}
        floating
        className="[&>button]:h-10"
      />
      {error ? (
        <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function ReviewChangesModal({
  title,
  description,
  changes,
  pending,
  error,
  reason,
  onReasonChange,
  onBack,
  onConfirm,
}: {
  title: string;
  description: string;
  changes: ChangeRow[];
  pending: boolean;
  error?: unknown;
  reason?: string;
  onReasonChange?: (value: string) => void;
  onBack: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal
      title={title}
      description={description}
      onClose={onBack}
      busy={pending}
      size="lg"
    >
      <table className="w-full text-left text-[13px]">
        <thead>
          <tr className="bg-[#f2f4f7] text-xs text-ink-muted">
            <th scope="col" className="rounded-l-lg px-3 py-2.5 font-medium">
              Setting
            </th>
            <th scope="col" className="px-3 py-2.5 font-medium">
              Before
            </th>
            <th scope="col" className="rounded-r-lg px-3 py-2.5 font-medium">
              After
            </th>
          </tr>
        </thead>
        <tbody>
          {changes.map((change) => (
            <tr key={change.setting} className="border-b border-line">
              <th scope="row" className="px-3 py-3.5 font-semibold text-ink">
                {change.setting}
              </th>
              <td className="px-3 py-3.5 text-ink">{change.before}</td>
              <td className="px-3 py-3.5 text-ink">{change.after}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {onReasonChange ? (
        <label className="mt-6 block">
          <span className={fieldLabel}>Reason for change</span>
          <textarea
            value={reason ?? ""}
            rows={2}
            disabled={pending}
            onChange={(event) => onReasonChange(event.target.value)}
            className={cn(fieldInput, "h-auto resize-none py-2.5")}
          />
        </label>
      ) : null}
      <Notice title="Existing bookings stay unchanged" className="mt-6">
        Previously agreed arrival and departure times and actual occupancy
        remain authoritative. No new fee is created.
      </Notice>
      <FormAlert error={error} className="mt-4" />
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onBack} disabled={pending}>
          Back
        </ModalButton>
        <ModalButton onClick={onConfirm} pending={pending}>
          Confirm changes
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

export function FormActions({
  submitLabel,
  onCancel,
  onSubmit,
  pending = false,
  disabled = false,
}: {
  submitLabel: string;
  onCancel: () => void;
  onSubmit: () => void;
  pending?: boolean;
  disabled?: boolean;
}) {
  return (
    <div className="mt-8 flex justify-end gap-3">
      <button
        type="button"
        onClick={onCancel}
        disabled={pending}
        className={cn(outlineButton, "h-10 w-[120px] border-line text-[13px]")}
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={onSubmit}
        disabled={pending || disabled}
        aria-busy={pending || undefined}
        className={cn(
          primaryButton,
          "h-10 min-w-[140px] px-5 text-[13px]",
          pending && "disabled:bg-brand-500",
        )}
      >
        {pending ? (
          <LoaderCircle className="size-4 animate-spin" aria-label="Loading" />
        ) : (
          submitLabel
        )}
      </button>
    </div>
  );
}

export function QueryState({
  query,
}: {
  query: {
    isPending: boolean;
    error: unknown;
    isFetching: boolean;
    refetch: () => unknown;
  };
}) {
  if (query.isPending && !query.error) return <PageSpinner />;
  return (
    <LoadError
      error={query.error}
      onRetry={() => query.refetch()}
      retrying={query.isFetching}
    />
  );
}

export function TimeField({
  label,
  value,
  onChange,
  error,
  hint,
  id,
  group,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  id: string;
  group?: OptionGroup;
}) {
  return (
    <label className="block">
      <span className={fieldLabel}>{label}</span>
      {group ? (
        <OptionField
          group={group}
          value={value}
          onChange={onChange}
          describedBy={`${id}-message`}
          fallbackType="time"
        />
      ) : (
        <input
          type="time"
          value={value}
          aria-describedby={`${id}-message`}
          onChange={(event) => onChange(event.target.value)}
          className={fieldInput}
        />
      )}
      {error ? (
        <span
          id={`${id}-message`}
          role="alert"
          className="mt-1.5 block text-xs font-medium text-danger"
        >
          {error}
        </span>
      ) : hint ? (
        <span
          id={`${id}-message`}
          className="mt-1.5 block text-xs text-ink-muted"
        >
          {hint}
        </span>
      ) : null}
    </label>
  );
}

export function OptionField({
  group,
  value,
  onChange,
  describedBy,
  fallbackType,
}: {
  group: OptionGroup;
  value: string;
  onChange: (value: string) => void;
  describedBy: string;
  fallbackType: "time" | "number";
}) {
  const { available, pending } = useOptionGroup(group);
  if (available || pending) {
    return (
      <OptionSelect
        group={group}
        value={value}
        onChange={onChange}
        aria-describedby={describedBy}
        placeholder="Not configured"
        className={fieldInput}
      />
    );
  }
  return (
    <input
      type={fallbackType}
      min={fallbackType === "number" ? 0 : undefined}
      inputMode={fallbackType === "number" ? "numeric" : undefined}
      value={value}
      aria-describedby={describedBy}
      onChange={(event) => onChange(event.target.value)}
      className={cn(
        fieldInput,
        "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
      )}
    />
  );
}
