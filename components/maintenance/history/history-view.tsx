"use client";

import { useState } from "react";
import { Download, History, Search, X } from "lucide-react";
import Link from "next/link";
import { formatStamp, type IssueDetail } from "@/lib/data/issue-details";
import {
  buildHistory,
  emptyHistoryFilters,
  historyFilterGroups,
  historyLabels,
  queryHistory,
  type HistoryEntry,
  type HistoryFilters,
  type TechnicianRecord,
} from "@/lib/data/maintenance-history";
import type { DateReported, Technician } from "@/lib/data/maintenance-issues";
import { useIssueDetailsList } from "@/lib/maintenance/issue-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { startOfDay, toDateKey } from "@/lib/utils/dates";
import { Pagination } from "../../reservations/pagination";
import {
  DateReportedMenu,
  formatDateReported,
} from "../issues/date-reported-menu";
import { focusRing } from "../maintenance-parts";
import { HistoryFiltersMenu, historyIcons } from "./history-parts";
import { ActivityModal, ExportHistoryModal } from "./history-modals";

const pageSize = 8;

const columns = [
  "Date & time",
  "Location",
  "Activity",
  "Issue ref.",
  "Technician",
  "Updated by",
  "Action",
];

const cell = "h-12 px-3 whitespace-nowrap first:pl-4";

const secondaryButton = cn(
  "inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-brand-500/50 bg-surface px-5 text-[13px] font-semibold whitespace-nowrap text-brand-600 transition-colors hover:bg-brand-50 disabled:pointer-events-none disabled:border-line disabled:bg-[#eef1f5] disabled:text-ink-placeholder",
  focusRing,
);

const outlineButton = cn(
  "inline-flex h-10 items-center justify-center rounded-lg border border-brand-500/50 bg-surface px-5 text-[13px] font-semibold text-brand-600 transition-colors hover:bg-brand-50",
  focusRing,
);

function csvValue(value: string) {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

type HistoryViewProps = {
  propertyId: string;
  details: IssueDetail[];
  technicians: Technician[];
  records: TechnicianRecord[];
};

export function HistoryView({
  propertyId,
  details: baseDetails,
  technicians,
  records,
}: HistoryViewProps) {
  const details = useIssueDetailsList(propertyId, baseDetails);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<HistoryFilters>(emptyHistoryFilters);
  const [date, setDate] = useState<DateReported>({ preset: "all" });
  const [page, setPage] = useState(1);
  const [today] = useState(() => startOfDay(new Date()));
  const [selected, setSelected] = useState<HistoryEntry | null>(null);
  const [exporting, setExporting] = useState(false);

  const entries = buildHistory(details, technicians, records);
  const groups = historyFilterGroups(entries, technicians);
  const technicianName = (value: string | null) =>
    technicians.find((item) => item.value === value)?.short ?? "—";

  const results = queryHistory(entries, {
    search,
    filters,
    date,
    today,
    technicianName,
  });
  const pageCount = Math.max(1, Math.ceil(results.length / pageSize));
  const current = Math.min(page, pageCount);
  const firstIndex = (current - 1) * pageSize;
  const pageResults = results.slice(firstIndex, firstIndex + pageSize);

  const withFirstPage =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };
  const changeSearch = withFirstPage(setSearch);
  const changeFilters = withFirstPage(setFilters);
  const changeDate = withFirstPage(setDate);

  const clearAll = () => {
    setSearch("");
    setFilters(emptyHistoryFilters);
    setDate({ preset: "all" });
    setPage(1);
  };

  const chips = groups.flatMap((group) => {
    const option = group.options.find(
      (item) => item.value === filters[group.key],
    );
    return option
      ? [
          {
            key: group.key,
            label: `${group.label}: ${option.label}`,
            remove: () => changeFilters({ ...filters, [group.key]: "all" }),
          },
        ]
      : [];
  });

  const scope: [string, string][] = [
    ["Date range", formatDateReported(date)],
    ...groups.map((group): [string, string] => [
      group.label,
      group.options.find((item) => item.value === filters[group.key])?.label ??
        group.allLabel,
    ]),
  ];

  const exportHistory = () => {
    const rows = [
      columns.slice(0, -1),
      ...results.map((entry) => [
        formatStamp(entry.at),
        entry.location ?? "—",
        historyLabels[entry.kind],
        entry.reference ?? "—",
        entry.technician ? technicianName(entry.technician) : "—",
        entry.updatedBy,
      ]),
    ];
    const csv = rows.map((row) => row.map(csvValue).join(",")).join("\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `maintenance-history-${toDateKey(today)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setExporting(false);
    toast({
      title: "History exported",
      description: `${results.length} ${results.length === 1 ? "activity was" : "activities were"} downloaded as a CSV file.`,
    });
  };

  const hasEntries = entries.length > 0;

  return (
    <>
      <nav aria-label="Breadcrumb" className="text-[13px]">
        <ol className="flex items-center gap-1.5">
          <li>
            <Link
              href={`/properties/${propertyId}/maintenance`}
              className={cn(
                "rounded font-semibold text-brand-600 hover:text-brand-700",
                focusRing,
              )}
            >
              Maintenance
            </Link>
          </li>
          <li aria-hidden="true" className="text-ink-placeholder">
            /
          </li>
          <li aria-current="page" className="text-ink-muted">
            Maintenance History
          </li>
        </ol>
      </nav>

      <header className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">
            Maintenance History
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Track issue updates, room availability changes and team activity
            across your property.
          </p>
        </div>
        <button
          type="button"
          disabled={!results.length}
          onClick={() => setExporting(true)}
          className={secondaryButton}
        >
          <Download className="size-4" strokeWidth={1.75} />
          Export history
        </button>
      </header>

      <section
        aria-label="Activity history"
        className="mt-6 rounded-xl border border-line bg-surface p-4 sm:p-5"
      >
        <h2 className="text-xl font-bold text-ink">Activity history</h2>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className="flex h-10 min-w-0 flex-1 basis-64 items-center gap-2 rounded-lg border border-line bg-surface px-3 transition-colors focus-within:border-brand-500">
            <Search
              className="size-4 shrink-0 text-ink-muted"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={search}
              onChange={(e) => changeSearch(e.target.value)}
              placeholder="Search issue, reference or technician"
              aria-label="Search activity history"
              className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-placeholder [&::-webkit-search-cancel-button]:hidden"
            />
            {search ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => changeSearch("")}
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded text-ink-muted hover:text-ink",
                  focusRing,
                )}
              >
                <X className="size-4" />
              </button>
            ) : null}
          </label>
          <DateReportedMenu
            value={date}
            onChange={changeDate}
            label="Date"
            idleLabel="All time"
          />
          <HistoryFiltersMenu
            value={filters}
            groups={groups}
            onChange={changeFilters}
          />
        </div>

        {chips.length ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {chips.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-canvas pr-1.5 pl-3 text-xs font-semibold text-ink"
              >
                {chip.label}
                <button
                  type="button"
                  aria-label={`Remove ${chip.label}`}
                  onClick={chip.remove}
                  className={cn(
                    "flex size-5 items-center justify-center rounded text-ink-muted hover:text-ink",
                    focusRing,
                  )}
                >
                  <X className="size-3.5" />
                </button>
              </span>
            ))}
            <button
              type="button"
              onClick={() => changeFilters(emptyHistoryFilters)}
              className={cn(
                "rounded px-1 text-xs font-semibold text-brand-600 hover:text-brand-700",
                focusRing,
              )}
            >
              Clear filters
            </button>
          </div>
        ) : null}

        {hasEntries ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-[13px]">
              <thead className="bg-brand-50/70">
                <tr>
                  {columns.map((column) => (
                    <th
                      key={column}
                      scope="col"
                      className="h-10 px-3 text-xs font-semibold whitespace-nowrap text-ink first:rounded-l-lg first:pl-4 last:rounded-r-lg"
                    >
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {pageResults.map((entry) => {
                  const { icon: Icon, className } = historyIcons[entry.kind];
                  return (
                    <tr key={entry.id}>
                      <td className={cn(cell, "text-ink")}>
                        {formatStamp(entry.at)}
                      </td>
                      <td className={cn(cell, "text-ink")}>
                        {entry.location ?? "—"}
                      </td>
                      <td className={cn(cell, "text-ink")}>
                        <span className="flex items-center gap-2.5">
                          <Icon
                            className={cn("size-4.5 shrink-0", className)}
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          {historyLabels[entry.kind]}
                        </span>
                      </td>
                      <td className={cn(cell, "text-ink")}>
                        {entry.reference ?? "—"}
                      </td>
                      <td className={cn(cell, "text-ink")}>
                        {technicianName(entry.technician)}
                      </td>
                      <td className={cn(cell, "text-ink")}>
                        {entry.updatedBy}
                      </td>
                      <td className={cell}>
                        <button
                          type="button"
                          onClick={() => setSelected(entry)}
                          aria-label={`View details for ${historyLabels[entry.kind]}${entry.reference ? ` on ${entry.reference}` : ""}`}
                          className={cn(
                            "rounded font-semibold text-brand-600 hover:text-brand-700",
                            focusRing,
                          )}
                        >
                          View details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {results.length ? (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-[13px] text-ink-muted">
                  Showing {firstIndex + 1}–
                  {Math.min(firstIndex + pageSize, results.length)} of{" "}
                  {results.length}{" "}
                  {results.length === 1 ? "activity" : "activities"}
                </p>
                {pageCount > 1 ? (
                  <Pagination
                    page={current}
                    pageCount={pageCount}
                    onChange={setPage}
                  />
                ) : null}
              </div>
            ) : (
              <div className="flex flex-col items-center px-4 py-12 text-center">
                <span className="flex size-16 items-center justify-center rounded-full bg-brand-50 text-brand-500">
                  <Search className="size-7" strokeWidth={1.5} />
                </span>
                <p className="mt-5 text-xl font-bold text-ink">
                  No matching activities
                </p>
                <p className="mt-1.5 text-sm text-ink-muted">
                  Try a different search or change your filters.
                </p>
                <button
                  type="button"
                  onClick={clearAll}
                  className={cn(outlineButton, "mt-5")}
                >
                  Clear search and filters
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center px-4 py-14 text-center">
            <span className="flex size-16 items-center justify-center rounded-full bg-brand-50 text-brand-500">
              <History className="size-7" strokeWidth={1.5} />
            </span>
            <p className="mt-5 text-xl font-bold text-ink">
              No maintenance activity yet
            </p>
            <p className="mt-1.5 text-sm text-ink-muted">
              Issue reports, work updates, room block changes and technician
              activity will appear here.
            </p>
            <Link
              href={`/properties/${propertyId}/maintenance`}
              className={cn(outlineButton, "mt-5")}
            >
              Go to maintenance
            </Link>
          </div>
        )}
      </section>

      {selected ? (
        <ActivityModal
          entry={selected}
          technicians={technicians}
          propertyId={propertyId}
          onClose={() => setSelected(null)}
        />
      ) : null}
      {exporting ? (
        <ExportHistoryModal
          scope={scope}
          count={results.length}
          onClose={() => setExporting(false)}
          onExport={exportHistory}
        />
      ) : null}
    </>
  );
}
