"use client";

import { useState } from "react";
import {
  CircleCheck,
  CircleAlert,
  ClipboardList,
  FileText,
  Plus,
  Search,
  Wrench,
  X,
} from "lucide-react";
import Link from "next/link";
import { LoadError } from "@/components/ui/load-error";
import { PageSpinner } from "@/components/ui/page-spinner";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import type {
  IssueQuery,
  IssueSeverity,
  IssueStatus,
} from "@/lib/api/operations";
import {
  blockState,
  emptyIssueFilters,
  formatStamp,
  inRange,
  issueFilterGroups,
  type DateReported,
  type IssueFilters,
  type RoomBlock,
} from "@/lib/maintenance/model";
import { cn } from "@/lib/utils/cn";
import { startOfDay } from "@/lib/utils/dates";
import { Pagination } from "../../reservations/pagination";
import {
  SeverityPill,
  StatCard,
  StatusPill,
  ViewButton,
  focusRing,
} from "../maintenance-parts";
import {
  useIssueList,
  useMaintenanceOverview,
  useTechnicians,
} from "../use-maintenance";
import { DateReportedMenu } from "./date-reported-menu";
import { IssueFiltersMenu } from "./issue-filters-menu";

const pageSize = 6;

const columns = [
  "Issue",
  "Location",
  "Severity",
  "Status",
  "Assigned to",
  "Room block",
  "Reported on",
  "Action",
];

const blockTones: Record<RoomBlock, { label: string; className: string }> = {
  ACTIVE: { label: "Active", className: "bg-[#fdecec] text-danger" },
  SCHEDULED: { label: "Scheduled", className: "bg-brand-50 text-brand-600" },
  RELEASED: { label: "Released", className: "bg-success-50 text-success" },
  CANCELLED: { label: "None", className: "bg-[#f2f4f7] text-ink-muted" },
  NONE: { label: "None", className: "bg-[#f2f4f7] text-ink-muted" },
};

const primaryButton = cn(
  "inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-brand-500 px-5 text-[13px] font-semibold whitespace-nowrap text-white transition-colors hover:bg-brand-600",
  focusRing,
);

const cell = "h-14 px-3 whitespace-nowrap first:pl-4";

const apiStatuses = ["REPORTED", "IN_PROGRESS", "RESOLVED"];
const apiSeverities = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

function serverQuery(filters: IssueFilters): IssueQuery {
  return {
    status: apiStatuses.includes(filters.status)
      ? (filters.status as IssueStatus)
      : undefined,
    severity: apiSeverities.includes(filters.severity)
      ? (filters.severity as IssueSeverity)
      : undefined,
    locationType:
      filters.location === "SPACE" || filters.location === "FACILITY"
        ? filters.location
        : undefined,
  };
}

type IssuesViewProps = {
  initialFilters?: IssueFilters;
};

export function IssuesView({
  initialFilters = emptyIssueFilters,
}: IssuesViewProps) {
  const { routeKey, can } = useWorkspace();
  const issuesHref = `/properties/${routeKey}/maintenance/issues`;
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<IssueFilters>(initialFilters);
  const [date, setDate] = useState<DateReported>({ preset: "all" });
  const [page, setPage] = useState(1);
  const [today] = useState(() => startOfDay(new Date()));
  const overview = useMaintenanceOverview();
  const roster = useTechnicians();
  const list = useIssueList(serverQuery(filters));

  const technicianOptions = (roster.data?.technicians ?? []).map((item) => ({
    value: item.staffIdentityId,
    label: item.fullName,
  }));
  const groups = issueFilterGroups(technicianOptions);

  const withFirstPage =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };
  const changeSearch = withFirstPage(setSearch);
  const changeFilters = withFirstPage(setFilters);
  const changeDate = withFirstPage(setDate);

  if (list.isPending || overview.isPending) return <PageSpinner />;
  if (list.isError || overview.isError) {
    const error = list.error ?? overview.error;
    return (
      <LoadError
        error={error}
        onRetry={() => {
          list.refetch();
          overview.refetch();
        }}
        retrying={list.isFetching || overview.isFetching}
      />
    );
  }

  const term = search.trim().toLowerCase();
  const issues = list.data.items;
  const results = issues
    .filter((issue) => {
      if (
        term &&
        ![issue.title, issue.reference, issue.location].some((value) =>
          value.toLowerCase().includes(term),
        )
      )
        return false;
      if (filters.status === "open" && issue.status === "RESOLVED")
        return false;
      if (filters.block !== "all" && blockState(issue) !== filters.block)
        return false;
      if (filters.technician !== "all") {
        const technician = issue.technicianId ?? "unassigned";
        if (technician !== filters.technician) return false;
      }
      return inRange(issue.reportedAt, date, today);
    })
    .sort((a, b) => b.reportedAt.localeCompare(a.reportedAt));
  const pageCount = Math.max(1, Math.ceil(results.length / pageSize));
  const firstIndex = (page - 1) * pageSize;
  const pageResults = results.slice(firstIndex, firstIndex + pageSize);
  const totals = overview.data.totals;
  const totalIssues = Number(totals?.issues ?? 0);
  const filtered =
    Boolean(term) ||
    date.preset !== "all" ||
    Object.values(filters).some((value) => value !== "all");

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

  const clearAll = () => {
    setSearch("");
    setFilters(emptyIssueFilters);
    setDate({ preset: "all" });
    setPage(1);
  };

  return (
    <>
      <nav aria-label="Breadcrumb" className="text-[13px]">
        <ol className="flex items-center gap-1.5">
          <li>
            <Link
              href={`/properties/${routeKey}/maintenance`}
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
            All Issues
          </li>
        </ol>
      </nav>

      <header className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">All Issues</h1>
          <p className="mt-1 text-sm text-ink-muted">
            View and manage maintenance issues across your property.
          </p>
        </div>
        {can("maintenance.report") ? (
          <Link href={`${issuesHref}/new`} className={primaryButton}>
            <Plus className="size-4" />
            Report an issue
          </Link>
        ) : null}
      </header>

      <dl className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="Total issues"
          value={totalIssues}
          icon={FileText}
          tone="bg-brand-50 text-brand-500"
        />
        <StatCard
          label="Reported"
          value={Number(totals?.reported ?? 0)}
          icon={CircleAlert}
          tone="bg-[#fef6e7] text-[#dd900d]"
        />
        <StatCard
          label="In progress"
          value={Number(totals?.inProgress ?? 0)}
          icon={Wrench}
          tone="bg-brand-50 text-brand-500"
        />
        <StatCard
          label="Resolved"
          value={Number(totals?.resolved ?? 0)}
          icon={CircleCheck}
          tone="bg-success-50 text-success"
        />
      </dl>

      <section
        aria-label="Maintenance issues"
        className="mt-4 rounded-xl border border-line bg-surface p-4 sm:p-5"
      >
        <h2 className="text-lg font-bold text-ink">Maintenance issues</h2>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className="flex h-10 min-w-0 flex-1 basis-full items-center gap-2 rounded-lg border border-line bg-surface px-3 transition-colors focus-within:border-brand-500 sm:basis-[320px]">
            <Search
              className="size-4 shrink-0 text-ink-muted"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={search}
              onChange={(e) => changeSearch(e.target.value)}
              placeholder="Search issue, reference or location"
              aria-label="Search issues"
              className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-placeholder [&::-webkit-search-cancel-button]:hidden"
            />
            {search ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => changeSearch("")}
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded text-ink-muted transition-colors hover:text-ink",
                  focusRing,
                )}
              >
                <X className="size-4" />
              </button>
            ) : null}
          </label>
          <div className="relative flex gap-2.5">
            <DateReportedMenu value={date} onChange={changeDate} />
            <IssueFiltersMenu
              value={filters}
              groups={groups}
              onChange={changeFilters}
            />
          </div>
        </div>

        {chips.length ? (
          <ul
            aria-label="Active filters"
            className="mt-3 flex flex-wrap items-center gap-2"
          >
            {chips.map((chip) => (
              <li
                key={chip.key}
                className="flex h-7 items-center gap-1 rounded-full border border-line bg-[#f2f4f7] pr-1.5 pl-3 text-xs font-semibold text-ink"
              >
                {chip.label}
                <button
                  type="button"
                  aria-label={`Remove ${chip.label}`}
                  onClick={chip.remove}
                  className={cn(
                    "flex size-4 items-center justify-center rounded-full text-ink-muted transition-colors hover:text-ink",
                    focusRing,
                  )}
                >
                  <X className="size-3" />
                </button>
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={() => changeFilters(emptyIssueFilters)}
                className={cn(
                  "ml-1 rounded text-xs font-semibold text-brand-600 hover:text-brand-700",
                  focusRing,
                )}
              >
                Clear filters
              </button>
            </li>
          </ul>
        ) : null}

        {!issues.length && !filtered ? (
          <div className="flex flex-col items-center px-4 py-12 text-center">
            <span className="relative flex size-20 items-center justify-center rounded-full bg-brand-50 text-brand-500">
              <ClipboardList
                className="size-9"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <Wrench
                className="absolute right-4 bottom-4 size-5 rounded-sm bg-brand-50"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </span>
            <p className="mt-5 text-xl font-bold text-ink">
              No maintenance issues yet
            </p>
            <p className="mt-1.5 text-sm text-ink-muted">
              Report an issue to start tracking maintenance work at your
              property.
            </p>
            {can("maintenance.report") ? (
              <Link
                href={`${issuesHref}/new`}
                className={cn(primaryButton, "mt-5")}
              >
                <Plus className="size-4" />
                Report an issue
              </Link>
            ) : null}
          </div>
        ) : !results.length ? (
          <div className="flex flex-col items-center px-4 py-12 text-center">
            <span className="flex size-16 items-center justify-center rounded-full bg-brand-50 text-brand-500">
              <Search
                className="size-7"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </span>
            <p className="mt-5 text-xl font-bold text-ink">
              No matching issues
            </p>
            <p className="mt-1.5 text-sm text-ink-muted">
              Try a different search or clear your filters.
            </p>
            <button
              type="button"
              onClick={clearAll}
              className={cn(
                "mt-5 inline-flex h-10 items-center rounded-lg border border-brand-500 bg-surface px-5 text-[13px] font-semibold text-brand-600 transition-colors hover:bg-brand-50",
                focusRing,
              )}
            >
              Clear search and filters
            </button>
          </div>
        ) : (
          <>
            <div className="mt-4 overflow-hidden rounded-lg border border-line">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left text-[13px]">
                  <thead className="bg-[#f2f4f7]">
                    <tr>
                      {columns.map((column) => (
                        <th
                          key={column}
                          scope="col"
                          className="h-10 px-3 text-xs font-semibold whitespace-nowrap text-ink first:pl-4"
                        >
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {pageResults.map((issue) => {
                      const block = blockState(issue);
                      return (
                        <tr
                          key={issue.id}
                          className="transition-colors hover:bg-canvas"
                        >
                          <td className={cell}>
                            <span className="block font-semibold text-ink">
                              {issue.title}
                            </span>
                            <span className="block text-[11px] text-ink-muted">
                              {issue.reference}
                            </span>
                          </td>
                          <td className={cn(cell, "text-ink")}>
                            {issue.location}
                          </td>
                          <td className={cell}>
                            <SeverityPill value={issue.severity} />
                          </td>
                          <td className={cell}>
                            <StatusPill value={issue.status} />
                          </td>
                          <td className={cn(cell, "text-ink")}>
                            {issue.technicianName ?? "Unassigned"}
                          </td>
                          <td className={cell}>
                            {block ? (
                              <span
                                className={cn(
                                  "inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-semibold",
                                  blockTones[block].className,
                                )}
                              >
                                {blockTones[block].label}
                              </span>
                            ) : (
                              <span
                                aria-label="Not applicable"
                                className="pl-2 text-ink-muted"
                              >
                                —
                              </span>
                            )}
                          </td>
                          <td className={cn(cell, "text-ink")}>
                            {formatStamp(issue.reportedAt)}
                          </td>
                          <td className={cell}>
                            <ViewButton
                              label="View issue"
                              description={`View issue ${issue.reference}`}
                              href={`${issuesHref}/${issue.id}`}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[13px] text-ink-muted">
                Showing {firstIndex + 1}–{firstIndex + pageResults.length} of{" "}
                {results.length} {results.length === 1 ? "issue" : "issues"}
              </p>
              {pageCount > 1 ? (
                <Pagination
                  page={page}
                  pageCount={pageCount}
                  onChange={setPage}
                />
              ) : null}
            </div>
          </>
        )}
      </section>
    </>
  );
}
