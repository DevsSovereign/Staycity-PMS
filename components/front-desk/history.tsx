"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  CalendarDays,
  Check,
  ChevronDown,
  Clock,
  FileText,
  Lock,
} from "lucide-react";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { FormAlert } from "@/components/ui/form-alert";
import { LoadError } from "@/components/ui/load-error";
import { Menu, menuItemClasses } from "@/components/ui/menu";
import { PageSpinner } from "@/components/ui/page-spinner";
import { saveFile } from "@/lib/api/client";
import {
  frontDeskApi,
  frontDeskKeys,
  type DeskActivity,
} from "@/lib/api/front-desk";
import { humanize } from "@/lib/api/labels";
import type { DateRange } from "@/lib/api/types";
import {
  fullDay,
  shiftKey,
  stamp,
  stampFull,
  stayRange,
} from "@/lib/front-desk/format";
import { useDeskOverview } from "@/lib/front-desk/queries";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import {
  ArrowButton,
  Breadcrumb,
  DeskDialog,
  EmptyState,
  Pagination,
  Spinner,
  deskHrefs,
  fieldClasses,
  focusRing,
  primaryAction,
  secondaryAction,
} from "./front-desk-parts";
import { Facts, Note } from "./stay-parts";

type Range =
  | { kind: "today" | "yesterday" | "7" | "30" | "all" }
  | { kind: "custom"; start: string; end: string };

const pageSize = 7;

function rangeQuery(range: Range, today: string): DateRange {
  switch (range.kind) {
    case "today":
      return { from: today, to: today };
    case "yesterday":
      return { from: shiftKey(today, -1), to: shiftKey(today, -1) };
    case "7":
      return { from: shiftKey(today, -6), to: today };
    case "30":
      return { from: shiftKey(today, -29), to: today };
    case "custom":
      return { from: range.start, to: range.end };
    default:
      return {};
  }
}

export function HistoryPage() {
  const overview = useDeskOverview();
  if (overview.error && !overview.data) {
    return (
      <LoadError
        error={overview.error}
        onRetry={() => overview.refetch()}
        retrying={overview.isFetching}
      />
    );
  }
  if (!overview.data) return <PageSpinner />;
  return <HistoryView today={overview.data.date} />;
}

function HistoryView({ today }: { today: string }) {
  const { propertyId, routeKey, property } = useWorkspace();
  const hrefs = deskHrefs(routeKey);
  const [range, setRange] = useState<Range>({ kind: "today" });
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState<DeskActivity | null>(null);
  const [exporting, setExporting] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const dates = rangeQuery(range, today);
  const query = { ...dates, page, pageSize };
  const history = useQuery({
    queryKey: frontDeskKeys.history(propertyId, query),
    queryFn: () => frontDeskApi.history(propertyId, query),
  });

  const rows = history.data?.items ?? [];
  const total = history.data?.pagination.total ?? 0;
  const pages = history.data?.pagination.totalPages ?? 1;
  const rangeLabel =
    range.kind === "custom"
      ? stayRange(range.start, range.end)
      : range.kind === "today"
        ? `Today, ${fullDay(today)}`
        : range.kind === "yesterday"
          ? `Yesterday, ${fullDay(shiftKey(today, -1))}`
          : range.kind === "7"
            ? "Last 7 days"
            : range.kind === "30"
              ? "Last 30 days"
              : "All time";
  const noun = (n: number) => `activit${n === 1 ? "y" : "ies"}`;

  const rangeItems: { kind: Range["kind"]; label: string }[] = [
    { kind: "today", label: "Today" },
    { kind: "yesterday", label: "Yesterday" },
    { kind: "7", label: "Last 7 days" },
    { kind: "30", label: "Last 30 days" },
    { kind: "all", label: "All time" },
    { kind: "custom", label: "Custom date range" },
  ];

  const dropdown = (open: boolean) =>
    cn(
      "inline-flex h-10 w-full items-center justify-between gap-2 rounded-lg border bg-surface px-3 text-[13px] text-ink transition-colors",
      open ? "border-brand-500" : "border-line hover:border-line-strong",
      focusRing,
    );

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-28 sm:px-6">
      <Breadcrumb
        items={[
          { label: "Front Desk", href: hrefs.frontDesk },
          { label: "History" },
        ]}
      />
      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[28px] leading-tight font-bold text-ink">
            Front Desk History
          </h1>
          <p className="mt-1 text-[13px] text-ink-muted">
            View and track front desk activities across this property.
          </p>
        </div>
        <button
          type="button"
          disabled={!history.data || total === 0}
          onClick={() => setExporting(true)}
          className={cn(
            secondaryAction,
            "disabled:border-transparent disabled:bg-[#e4e7ec] disabled:text-ink-subtle disabled:opacity-100",
          )}
        >
          Export history
        </button>
      </div>

      <section className="mt-5 flex min-w-0 flex-col rounded-xl border border-line bg-surface px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-ink">Activity history</h2>
          <div className="w-full sm:w-[220px]">
            <Menu
              align="end"
              triggerLabel="Date range"
              triggerClassName={dropdown}
              trigger={
                <>
                  <span className="flex min-w-0 items-center gap-2">
                    <CalendarDays
                      className="size-4 shrink-0 text-ink-muted"
                      aria-hidden="true"
                    />
                    <span className="truncate">{rangeLabel}</span>
                  </span>
                  <ChevronDown
                    className="size-4 text-ink-muted"
                    aria-hidden="true"
                  />
                </>
              }
              panelClassName="mt-1 w-full min-w-[200px]"
            >
              {(close) =>
                rangeItems.map((item) => (
                  <button
                    key={item.kind}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      close();
                      setPage(1);
                      if (item.kind === "custom") setCustomOpen(true);
                      else setRange({ kind: item.kind } as Range);
                    }}
                    className={cn(
                      menuItemClasses,
                      "justify-between text-[13px]",
                      range.kind === item.kind && "bg-brand-50 text-brand-600",
                    )}
                  >
                    {item.label}
                    {range.kind === item.kind ? (
                      <Check
                        className="size-4 text-brand-500"
                        aria-hidden="true"
                      />
                    ) : null}
                  </button>
                ))
              }
            </Menu>
          </div>
        </div>

        <div className="mt-3 overflow-x-auto">
          {history.error ? (
            <LoadError
              error={history.error}
              onRetry={() => history.refetch()}
              retrying={history.isFetching}
              className="py-12"
            />
          ) : !history.data ? (
            <PageSpinner />
          ) : (
            <>
              <table className="w-full min-w-[720px] border-collapse text-left text-[13px]">
                <thead>
                  <tr className="bg-[#eef1f5] text-xs text-ink-muted">
                    {["Date & time", "Activity", "Performed by", "Action"].map(
                      (label, index, list) => (
                        <th
                          key={label}
                          scope="col"
                          className={cn(
                            "px-3 py-2.5 font-medium whitespace-nowrap",
                            index === 0 && "rounded-l-md",
                            index === list.length - 1 && "rounded-r-md",
                          )}
                        >
                          {label}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((entry) => (
                    <tr key={entry.id} className="border-b border-line">
                      <td className="px-3 py-2.5 whitespace-nowrap text-ink">
                        {stamp(entry.occurredAt)}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <FileText
                            className="size-5 shrink-0 text-brand-500"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-ink">
                              {entry.title}
                            </p>
                            {entry.description ? (
                              <p className="text-[11px] text-ink-muted">
                                {entry.description}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap text-ink">
                        {entry.actorName ??
                          (entry.actorType ? humanize(entry.actorType) : "—")}
                      </td>
                      <td className="px-3 py-2.5">
                        <ArrowButton
                          onClick={() => setViewing(entry)}
                          className="text-xs whitespace-nowrap"
                        >
                          View details
                        </ArrowButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {total === 0 ? (
                <EmptyState
                  icon={Clock}
                  title={
                    range.kind === "all"
                      ? "No front desk activity yet"
                      : "No activity in this date range"
                  }
                  description={
                    range.kind === "all"
                      ? "Check-ins, check-outs, room changes and other front desk updates will appear here."
                      : "Try a different date range."
                  }
                />
              ) : null}
            </>
          )}
        </div>

        {history.data && total > 0 ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-ink-muted">
              Showing {(page - 1) * pageSize + 1}–
              {Math.min(page * pageSize, total)} of {total} {noun(total)}
            </p>
            {pages > 1 ? (
              <Pagination page={page} pages={pages} onChange={setPage} />
            ) : null}
          </div>
        ) : null}
      </section>

      {viewing ? (
        <ActivityDetails
          entry={viewing}
          hrefs={hrefs}
          onClose={() => setViewing(null)}
        />
      ) : null}
      {customOpen ? (
        <CustomRange
          today={today}
          initial={range.kind === "custom" ? range : null}
          onClose={() => setCustomOpen(false)}
          onApply={(start, end) => {
            setRange({ kind: "custom", start, end });
            setCustomOpen(false);
            setPage(1);
          }}
        />
      ) : null}
      {exporting ? (
        <ExportModal
          dates={dates}
          today={today}
          rows={[
            ["Property", property.name],
            ["Date range", rangeLabel],
            ["Matching activities", String(total)],
          ]}
          onClose={() => setExporting(false)}
        />
      ) : null}
    </div>
  );
}

function ActivityDetails({
  entry,
  hrefs,
  onClose,
}: {
  entry: DeskActivity;
  hrefs: ReturnType<typeof deskHrefs>;
  onClose: () => void;
}) {
  const { can } = useWorkspace();
  const type = entry.relatedRecordType ?? "";
  const id = entry.relatedRecordId ?? "";
  const link = !id
    ? null
    : type === "RESERVATION"
      ? !can("reservations.read")
        ? null
        : { label: "View reservation", href: hrefs.reservation(id) }
      : type === "ROOM_STAY" || type === "STAY"
        ? { label: "View stay", href: hrefs.stay(id) }
        : null;
  return (
    <DeskDialog
      title="Activity details"
      subtitle="View a recorded activity."
      onClose={onClose}
      size="md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className={cn(secondaryAction, "mr-auto min-w-[88px]")}
          >
            Close
          </button>
          {link ? (
            <Link href={link.href} className={primaryAction}>
              {link.label}
            </Link>
          ) : null}
        </>
      }
    >
      <div className="rounded-lg bg-[#eaf2fb] px-3.5 py-3">
        <p className="text-[15px] font-bold text-ink">{entry.title}</p>
        {entry.description ? (
          <p className="mt-1 text-[13px] text-ink">{entry.description}</p>
        ) : null}
      </div>
      <Facts
        className="mt-3"
        rows={[
          ["Date & time", stampFull(entry.occurredAt)],
          [
            "Performed by",
            entry.actorName ??
              (entry.actorType ? humanize(entry.actorType) : "—"),
          ],
          ["Category", humanize(entry.category) || "—"],
          ["Type", humanize(entry.type) || "—"],
          ["Related record", type ? humanize(type) : "—"],
        ]}
      />
    </DeskDialog>
  );
}

function CustomRange({
  today,
  initial,
  onClose,
  onApply,
}: {
  today: string;
  initial: { start: string; end: string } | null;
  onClose: () => void;
  onApply: (start: string, end: string) => void;
}) {
  const [start, setStart] = useState(initial?.start ?? shiftKey(today, -6));
  const [end, setEnd] = useState(initial?.end ?? today);
  const valid = start !== "" && end !== "" && start <= end;
  return (
    <DeskDialog
      title="Custom date range"
      subtitle="Filter events by the dates on which they occurred."
      onClose={onClose}
      size="md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className={cn(secondaryAction, "mr-auto min-w-[88px]")}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!valid}
            onClick={() => onApply(start, end)}
            className={primaryAction}
          >
            Apply date range
          </button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="history-start"
            className="mb-1.5 block text-xs font-semibold text-ink"
          >
            Start date
          </label>
          <input
            id="history-start"
            type="date"
            value={start}
            max={end || today}
            onChange={(event) => setStart(event.target.value)}
            className={fieldClasses}
          />
        </div>
        <div>
          <label
            htmlFor="history-end"
            className="mb-1.5 block text-xs font-semibold text-ink"
          >
            End date
          </label>
          <input
            id="history-end"
            type="date"
            value={end}
            min={start}
            max={today}
            onChange={(event) => setEnd(event.target.value)}
            className={fieldClasses}
          />
        </div>
      </div>
      <Note tone="info" title="Recorded activity dates" className="mt-3">
        Dates are inclusive. The date range is for recorded activity, not
        reservation travel dates.
      </Note>
    </DeskDialog>
  );
}

function ExportModal({
  dates,
  today,
  rows,
  onClose,
}: {
  dates: DateRange;
  today: string;
  rows: [string, string][];
  onClose: () => void;
}) {
  const { propertyId } = useWorkspace();
  const exporter = useMutation({
    mutationFn: () => frontDeskApi.exportHistory(propertyId, dates),
    onSuccess: ({ blob, filename }) => {
      saveFile(blob, filename ?? `front-desk-history-${today}.csv`);
      toast({ title: "History exported" });
      onClose();
    },
  });
  const busy = exporter.isPending;
  return (
    <DeskDialog
      title="Export front desk history"
      subtitle="Download records matching the selected date range."
      onClose={onClose}
      size="md"
      busy={busy}
      footer={
        <>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className={cn(secondaryAction, "mr-auto min-w-[88px]")}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            aria-busy={busy || undefined}
            onClick={() => exporter.mutate()}
            className={cn(primaryAction, "min-w-[130px]")}
          >
            {busy ? <Spinner /> : "Export history"}
          </button>
        </>
      }
    >
      <FormAlert error={exporter.error} className="mb-3" />
      <Facts rows={rows} />
      <p className="mt-4 mb-1.5 text-xs font-semibold text-ink">File format</p>
      <div className="relative">
        <input
          aria-label="File format"
          value="CSV (.csv)"
          readOnly
          disabled
          className={cn(fieldClasses, "pr-9")}
        />
        <Lock
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-muted"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </div>
      <Note tone="info" title="Export scope" className="mt-3">
        Includes all matching activity records, not just the current page.
        Access follows your property permissions.
      </Note>
    </DeskDialog>
  );
}
