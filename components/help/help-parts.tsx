"use client";

import { useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import {
  BedDouble,
  ChartLine,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  FileText,
  LoaderCircle,
  LockKeyholeOpen,
  ReceiptText,
  Search,
  UserRound,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { FormAlert } from "@/components/ui/form-alert";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { humanize } from "@/lib/api/labels";
import type { SupportCase } from "@/lib/api/settings";
import {
  UPLOAD_LIMITS,
  uploadPropertyAssets,
  type UploadedFile,
} from "@/lib/api/upload";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";
import { Pill, fieldLabel } from "../settings/settings-parts";

const topicIcons: [RegExp, LucideIcon][] = [
  [/front|desk|arriv|depart/, UserRound],
  [/reserv|booking/, ReceiptText],
  [/room|inventor|rate/, BedDouble],
  [/housekeep|clean/, CircleCheck],
  [/mainten|issue/, CircleAlert],
  [/guest/, UserRound],
  [/financ|pay/, Wallet],
  [/staff|setting|account|security/, LockKeyholeOpen],
  [/report/, ChartLine],
];

export function topicIcon(key: string | null | undefined) {
  const value = (key ?? "").toLowerCase();
  return (
    topicIcons.find(([pattern]) => pattern.test(value))?.[1] ?? CircleCheck
  );
}

export type HelpTab = "overview" | "centre" | "requests";

export function keyLabel(value: string | null | undefined) {
  if (!value) return "—";
  return /\s/.test(value) ? value : humanize(value);
}

export function useHelpBase() {
  return `/properties/${useWorkspace().routeKey}/help`;
}

const timeFormat = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
});

const dayFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});

export function requestTimeLabel(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const today = new Date().toDateString() === date.toDateString();
  return `${today ? "Today" : dayFormat.format(date)} · ${timeFormat.format(date)}`;
}

export function activityTimeLabel(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${dayFormat.format(date)} · ${timeFormat.format(date)}`;
}

export function HelpPage({
  crumb,
  title,
  description,
  tab,
  action,
  children,
}: {
  crumb?: string;
  title: string;
  description: string;
  tab: HelpTab;
  action?: ReactNode;
  children: ReactNode;
}) {
  const base = useHelpBase();
  const tabs: { id: HelpTab; label: string; href: string }[] = [
    { id: "overview", label: "Overview", href: base },
    { id: "centre", label: "Help Centre", href: `${base}/centre` },
    { id: "requests", label: "Support requests", href: `${base}/requests` },
  ];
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
              Help &amp; Support
            </Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{crumb}</span>
          </>
        ) : (
          <span aria-current="page">Help &amp; Support</span>
        )}
      </nav>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl min-w-0">
          <h1 className="text-heading font-bold text-ink">{title}</h1>
          <p className="mt-1 text-sm text-ink-muted">{description}</p>
        </div>
        {action}
      </div>
      <nav
        aria-label="Help & Support"
        className="mt-4 flex gap-2 overflow-x-auto border-b border-line"
      >
        {tabs.map((item) => {
          const active = item.id === tab;
          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "-mb-px min-w-[110px] border-b-2 px-4 py-2.5 text-center text-[13px] whitespace-nowrap transition-colors sm:min-w-[130px]",
                active
                  ? "border-brand-500 font-semibold text-brand-600"
                  : "border-transparent text-ink-muted hover:text-ink",
                focusRing,
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      {children}
    </div>
  );
}

export function HelpSearch({
  initial = "",
  hero = false,
}: {
  initial?: string;
  hero?: boolean;
}) {
  const router = useRouter();
  const base = useHelpBase();
  const [query, setQuery] = useState(initial);
  const field = (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        const value = query.trim();
        router.push(
          value
            ? `${base}/centre?q=${encodeURIComponent(value)}`
            : `${base}/centre`,
        );
      }}
      className={cn("relative block", hero && "mt-3")}
    >
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2 text-ink-muted"
        aria-hidden="true"
      />
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search the Help Centre"
        aria-label="Search the Help Centre"
        className="h-10 w-full rounded-lg border border-line bg-surface pr-3 pl-10 text-[13px] text-ink transition-colors outline-none placeholder:text-ink-muted hover:border-line-strong focus:border-brand-500"
      />
    </form>
  );
  if (!hero) {
    return (
      <section className="mt-4 rounded-xl border border-line bg-surface p-3">
        {field}
      </section>
    );
  }
  return (
    <section className="mt-4 rounded-xl border border-brand-500/15 bg-[#e6f1fa] p-4">
      <h2 className="text-base font-bold text-ink">How can we help you?</h2>
      {field}
    </section>
  );
}

export function LinkTile({
  href,
  icon: Icon,
  title,
  description,
}: {
  href: string;
  icon: LucideIcon;
  title: string;
  description: string | null;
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
        {description ? (
          <span className="block text-xs text-ink-muted">{description}</span>
        ) : null}
      </span>
      <ChevronRight
        className="size-4 shrink-0 text-brand-600"
        strokeWidth={2.25}
        aria-hidden="true"
      />
    </Link>
  );
}

export function CardHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <h2 className="text-lg font-bold text-ink">{title}</h2>
        {description ? (
          <p className="mt-0.5 text-xs text-ink-muted">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

const statusTones: Record<string, "blue" | "amber" | "green" | "gray"> = {
  Submitted: "gray",
  "In progress": "blue",
  "Action needed": "amber",
  Resolved: "green",
  Closed: "gray",
};

export function StatusPill({ status }: { status: string }) {
  return <Pill tone={statusTones[status] ?? "gray"}>{status}</Pill>;
}

export function RequestsTable({
  requests,
  withCategory = false,
}: {
  requests: SupportCase[];
  withCategory?: boolean;
}) {
  const base = useHelpBase();
  const headings = [
    "Reference / subject",
    ...(withCategory ? ["Category"] : []),
    "Scope",
    "Last update",
    "Status",
    "Action",
  ];
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full min-w-[680px] text-left text-[13px]">
        <thead>
          <tr className="bg-[#f2f4f7] text-xs text-ink-muted">
            {headings.map((heading, index) => (
              <th
                key={heading}
                scope="col"
                className={cn(
                  "px-3 py-3 font-medium",
                  index === 0 && "rounded-l-lg",
                  index === headings.length - 1 && "rounded-r-lg",
                )}
              >
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {requests.map((request) => (
            <tr
              key={request.id}
              className="border-b border-line last:border-b-0"
            >
              <th scope="row" className="px-3 py-3.5 font-normal">
                <span className="block font-semibold text-ink">
                  {request.reference}
                </span>
                <span className="mt-0.5 block text-[11px] text-ink-muted">
                  {request.subject}
                </span>
              </th>
              {withCategory ? (
                <td className="px-3 py-3 text-ink">
                  {keyLabel(request.category)}
                </td>
              ) : null}
              <td className="px-3 py-3 text-ink">{keyLabel(request.scope)}</td>
              <td className="px-3 py-3 whitespace-nowrap text-ink">
                {requestTimeLabel(request.updatedAt)}
              </td>
              <td className="px-3 py-3">
                <StatusPill status={request.status} />
              </td>
              <td className="px-3 py-3">
                <Link
                  href={`${base}/requests/${request.id}`}
                  aria-label={`View request ${request.reference}`}
                  className={cn(
                    "inline-flex items-center gap-1 rounded text-xs font-semibold text-brand-600 hover:text-brand-700",
                    focusRing,
                  )}
                >
                  View request
                  <ChevronRight
                    className="size-3.5"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function StillNeedHelp() {
  const base = useHelpBase();
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#e6f1fa] px-4 py-3">
      <div className="flex gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-surface font-serif text-[10px] leading-none font-bold text-brand-600"
        >
          i
        </span>
        <div>
          <p className="text-[13px] font-semibold text-brand-600">
            Still need help?
          </p>
          <p className="mt-0.5 text-xs text-ink">
            If the guide does not solve your issue, contact StayCity Support.
          </p>
        </div>
      </div>
      <Link
        href={`${base}/contact`}
        className={cn(
          "inline-flex h-10 min-w-[170px] items-center justify-center rounded-lg bg-brand-500 px-5 text-[13px] font-semibold text-white transition-colors hover:bg-brand-600",
          focusRing,
        )}
      >
        Contact Support
      </Link>
    </div>
  );
}

export function SupportAttachmentField({
  value,
  onChange,
  disabled,
  error,
  note,
  className,
}: {
  value: UploadedFile | null;
  onChange: (file: UploadedFile | null) => void;
  disabled?: boolean;
  error?: string | null;
  note?: string | null;
  className?: string;
}) {
  const { propertyId } = useWorkspace();
  const inputId = useId();
  const upload = useMutation({
    mutationFn: (file: File) => uploadPropertyAssets(propertyId, [file]),
    onSuccess: (files) => onChange(files[0] ?? null),
  });
  const busy = disabled || upload.isPending;

  return (
    <div className={cn("block", className)}>
      <span className={fieldLabel}>Supporting file (optional)</span>
      {value ? (
        <div className="flex h-10 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-[13px] text-ink">
          <FileText className="size-4 shrink-0 text-ink-muted" aria-hidden />
          <a
            href={value.url}
            target="_blank"
            rel="noreferrer"
            className="min-w-0 flex-1 truncate font-semibold text-brand-600 hover:text-brand-700"
          >
            {value.originalName || value.filename}
          </a>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange(null)}
            aria-label="Remove file"
            className={cn(
              "flex size-7 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-canvas",
              focusRing,
            )}
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <label
          htmlFor={inputId}
          aria-disabled={busy || undefined}
          className={cn(
            "flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-line bg-surface px-3 text-[13px] font-semibold text-brand-600 hover:border-line-strong",
            busy && "pointer-events-none opacity-70",
          )}
        >
          {upload.isPending ? (
            <LoaderCircle
              className="size-4 animate-spin text-brand-500"
              aria-label="Loading"
            />
          ) : (
            <FileText className="size-4" aria-hidden="true" />
          )}
          {upload.isPending ? null : "Choose a file"}
          <input
            id={inputId}
            type="file"
            accept={UPLOAD_LIMITS.accept}
            disabled={busy}
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) upload.mutate(file);
            }}
          />
        </label>
      )}
      {error ? (
        <span
          role="alert"
          className="mt-1.5 block text-xs font-medium text-danger"
        >
          {error}
        </span>
      ) : null}
      <FormAlert error={upload.error} className="mt-2" />
      {note ? (
        <span className="mt-1.5 block text-xs text-ink-muted">{note}</span>
      ) : null}
    </div>
  );
}
