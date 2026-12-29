"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Download, X } from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { HousekeepingPageFrame } from "@/components/housekeeping/housekeeping-page-frame";
import { FormAlert } from "@/components/ui/form-alert";
import { LoadError } from "@/components/ui/load-error";
import { Paged } from "@/components/ui/paged";
import { PageSpinner } from "@/components/ui/page-spinner";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { saveFile } from "@/lib/api/client";
import { humanize } from "@/lib/api/labels";
import {
  housekeepingApi,
  housekeepingKeys,
  toHkEvent,
  type HkEvent,
} from "@/lib/api/operations";
import { useToday } from "@/lib/hooks/use-today";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { listPageSize } from "./hk-shared";

type DateFilter = "all" | "today" | "yesterday" | "7days" | "30days" | "custom";
type CleanerFilter = "all" | "no-cleaner" | string;

const historyQuery = { page: 1, pageSize: listPageSize };

function formatHistoryDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function formatDetailDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function activityLabel(activity: HkEvent) {
  return activity.title && activity.title !== activity.type
    ? activity.title
    : humanize(activity.type);
}

function conditionLabel(value: string) {
  return humanize(value);
}

function startOfDay(date: Date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  return start;
}

function formatLocalDateValue(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function matchesDateFilter(
  value: string,
  filter: DateFilter,
  customStart: string,
  customEnd: string,
  referenceDay: string | null,
) {
  if (filter === "all") return true;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  if (filter === "custom") {
    if (customStart) {
      const start = startOfDay(new Date(`${customStart}T00:00:00`));
      if (date < start) return false;
    }
    if (customEnd) {
      const end = startOfDay(new Date(`${customEnd}T00:00:00`));
      end.setDate(end.getDate() + 1);
      if (date >= end) return false;
    }
    return true;
  }
  if (!referenceDay) return false;

  const today = startOfDay(new Date(`${referenceDay}T00:00:00`));
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  if (filter === "today") {
    return date >= today && date < tomorrow;
  }
  if (filter === "yesterday") {
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    return date >= yesterday && date < today;
  }
  if (filter === "7days" || filter === "30days") {
    const start = new Date(today);
    start.setDate(start.getDate() - (filter === "7days" ? 6 : 29));
    return date >= start && date < tomorrow;
  }
  return false;
}

function activityBadgeClass(activity: HkEvent) {
  const to = activity.to?.toUpperCase();
  if (to === "CLEAN") return "bg-brand-50 text-brand-700";
  if (to === "DIRTY") return "bg-amber-50 text-amber-800";
  if (to === "READY") return "bg-success-50 text-success";
  return "";
}

export function HousekeepingHistory() {
  const { propertyId } = useWorkspace();
  const propertyToday = useToday();
  const history = useQuery({
    queryKey: housekeepingKeys.history(propertyId, historyQuery),
    queryFn: () => housekeepingApi.history(propertyId, historyQuery),
    select: (data) => ({
      items: (data.items ?? []).map(toHkEvent),
      total: Number(data.pagination?.total ?? 0),
    }),
  });
  const exportCsv = useMutation({
    mutationFn: () => housekeepingApi.exportHistory(propertyId),
    onSuccess: ({ blob, filename }) => {
      saveFile(
        blob,
        filename ??
          `housekeeping-history-${propertyToday ?? new Date().toISOString().slice(0, 10)}.csv`,
      );
      toast({
        title: "History exported",
        description: "Housekeeping history was downloaded as a CSV file.",
      });
    },
  });
  const [query, setQuery] = useState("");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [referenceDay, setReferenceDay] = useState<string | null>(null);
  const [todayOptionLabel, setTodayOptionLabel] = useState("Today");
  const [activityFilter, setActivityFilter] = useState("all");
  const [roomTypeFilter, setRoomTypeFilter] = useState("all");
  const [cleanerFilter, setCleanerFilter] = useState<CleanerFilter>("all");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [selectedActivity, setSelectedActivity] = useState<HkEvent | null>(
    null,
  );

  useEffect(() => {
    if (!selectedActivity) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedActivity(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedActivity]);

  if (history.isPending) return <PageSpinner />;
  if (history.isError) {
    return (
      <LoadError
        error={history.error}
        onRetry={() => history.refetch()}
        retrying={history.isFetching}
      />
    );
  }

  const activities = history.data.items;
  const unique = (values: (string | null)[]) =>
    Array.from(
      new Set(values.filter((value): value is string => Boolean(value))),
    );
  const activityOptions = unique(activities.map(activityLabel));
  const roomTypes = unique(activities.map((item) => item.roomType));
  const cleanerNames = unique(activities.map((item) => item.cleaner));
  const searchTerm = query.trim().toLowerCase();
  const filteredActivities = activities.filter((activity) => {
    const matchesSearch =
      !searchTerm ||
      (activity.room?.toLowerCase().includes(searchTerm) ?? false) ||
      (activity.roomType?.toLowerCase().includes(searchTerm) ?? false) ||
      (activity.cleaner?.toLowerCase().includes(searchTerm) ?? false);
    const matchesDate = matchesDateFilter(
      activity.at,
      dateFilter,
      customStart,
      customEnd,
      referenceDay,
    );
    const matchesActivity =
      activityFilter === "all" || activityLabel(activity) === activityFilter;
    const matchesRoomType =
      roomTypeFilter === "all" || activity.roomType === roomTypeFilter;
    const matchesCleaner =
      cleanerFilter === "all" ||
      (cleanerFilter === "no-cleaner"
        ? activity.cleaner === null
        : activity.cleaner === cleanerFilter);
    return (
      matchesSearch &&
      matchesDate &&
      matchesActivity &&
      matchesRoomType &&
      matchesCleaner
    );
  });

  const roomLabel = (activity: HkEvent) =>
    activity.room
      ? [`Room ${activity.room}`, activity.roomType].filter(Boolean).join(" · ")
      : "—";

  const selectedTransition =
    selectedActivity?.from && selectedActivity.to
      ? {
          from: conditionLabel(selectedActivity.from),
          to: conditionLabel(selectedActivity.to),
        }
      : null;

  return (
    <HousekeepingPageFrame
      title="Housekeeping History"
      description="Track room cleaning, assignments and readiness updates."
      actions={
        <button
          type="button"
          onClick={() => exportCsv.mutate()}
          disabled={exportCsv.isPending}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-brand-500 bg-surface px-4 text-xs font-semibold text-brand-500 transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
        >
          <Download className="size-4" aria-hidden="true" />
          Export history
        </button>
      }
    >
      <FormAlert error={exportCsv.error} />
      <section className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="border-b border-line px-4 py-3">
          <h2 className="text-base font-bold text-ink">Activity history</h2>
        </div>

        <div className="grid gap-2 border-b border-line p-3 sm:grid-cols-2 xl:grid-cols-5">
          <label className="relative">
            <span className="sr-only">Search room or cleaner</span>
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-ink-subtle"
            >
              <circle
                cx="8.75"
                cy="8.75"
                r="5.75"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path
                d="m13 13 4 4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search room or cleaner"
              className="h-9 w-full rounded-lg border border-line bg-surface pr-3 pl-8 text-xs text-ink outline-none placeholder:text-ink-subtle focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
            />
          </label>

          <label className="relative">
            <span className="sr-only">Filter by date</span>
            <CalendarDays
              className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <select
              value={dateFilter}
              onChange={(event) => {
                const nextFilter = event.target.value as DateFilter;
                setDateFilter(nextFilter);
                if (nextFilter !== "all" && nextFilter !== "custom") {
                  const day = propertyToday ?? formatLocalDateValue(new Date());
                  const now = new Date(`${day}T00:00:00`);
                  setReferenceDay(day);
                  setTodayOptionLabel(
                    `Today, ${new Intl.DateTimeFormat("en", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    }).format(now)}`,
                  );
                }
              }}
              className="h-9 w-full rounded-lg border border-line bg-surface pr-3 pl-8 text-xs text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
            >
              <option value="all">All time</option>
              <option value="today">{todayOptionLabel}</option>
              <option value="yesterday">Yesterday</option>
              <option value="7days">Last 7 days</option>
              <option value="30days">Last 30 days</option>
              <option value="custom">Custom range</option>
            </select>
          </label>

          <label>
            <span className="sr-only">Filter by activity</span>
            <select
              value={activityFilter}
              onChange={(event) => setActivityFilter(event.target.value)}
              className="h-9 w-full rounded-lg border border-line bg-surface px-3 text-xs text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
            >
              <option value="all">All activities</option>
              {activityOptions.map((activity) => (
                <option key={activity} value={activity}>
                  {activity}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span className="sr-only">Filter by room type</span>
            <select
              value={roomTypeFilter}
              onChange={(event) => setRoomTypeFilter(event.target.value)}
              className="h-9 w-full rounded-lg border border-line bg-surface px-3 text-xs text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
            >
              <option value="all">All room types</option>
              {roomTypes.map((roomType) => (
                <option key={roomType} value={roomType}>
                  {roomType}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span className="sr-only">Filter by cleaner</span>
            <select
              value={cleanerFilter}
              onChange={(event) =>
                setCleanerFilter(event.target.value as CleanerFilter)
              }
              className="h-9 w-full rounded-lg border border-line bg-surface px-3 text-xs text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
            >
              <option value="all">All cleaners</option>
              {cleanerNames.map((cleaner) => (
                <option key={cleaner} value={cleaner}>
                  {cleaner}
                </option>
              ))}
              <option value="no-cleaner">No cleaner</option>
            </select>
          </label>
        </div>

        {dateFilter === "custom" ? (
          <div className="flex flex-wrap items-center gap-3 border-b border-line px-3 py-2">
            <label className="flex items-center gap-2 text-xs text-ink-muted">
              From
              <input
                type="date"
                value={customStart}
                max={customEnd || undefined}
                onChange={(event) => setCustomStart(event.target.value)}
                className="h-8 rounded-md border border-line bg-surface px-2 text-xs text-ink outline-none focus:border-brand-500"
              />
            </label>
            <label className="flex items-center gap-2 text-xs text-ink-muted">
              To
              <input
                type="date"
                value={customEnd}
                min={customStart || undefined}
                onChange={(event) => setCustomEnd(event.target.value)}
                className="h-8 rounded-md border border-line bg-surface px-2 text-xs text-ink outline-none focus:border-brand-500"
              />
            </label>
          </div>
        ) : null}

        <Paged
          rows={filteredActivities}
          className="border-t border-line px-4 py-3"
          resetKey={[
            searchTerm,
            dateFilter,
            customStart,
            customEnd,
            activityFilter,
            roomTypeFilter,
            cleanerFilter,
          ].join("|")}
          summary={(range) =>
            `Showing ${range} of ${filteredActivities.length} activities${history.data.total > activities.length ? ` (${activities.length} of ${history.data.total} loaded)` : ""}`
          }
        >
          {(pageRows) => (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[790px] text-left">
                <thead className="bg-brand-50">
                  <tr>
                    {[
                      "Date & time",
                      "Room",
                      "Activity",
                      "Cleaner",
                      "Updated by",
                      "Action",
                    ].map((heading) => (
                      <th
                        key={heading}
                        scope="col"
                        className="h-10 px-3 text-xs font-semibold text-ink-muted"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {pageRows.map((activity) => (
                    <tr key={activity.id} className="text-xs text-ink">
                      <td className="whitespace-nowrap px-3 py-3">
                        {formatHistoryDate(activity.at)}
                      </td>
                      <td className="px-3 py-3">
                        <span className="whitespace-nowrap">
                          {roomLabel(activity)}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={cn(
                            "whitespace-nowrap rounded-full px-2 py-1",
                            activityBadgeClass(activity),
                          )}
                        >
                          {activityLabel(activity)}
                        </span>
                      </td>
                      <td className="px-3 py-3">{activity.cleaner ?? "—"}</td>
                      <td className="whitespace-nowrap px-3 py-3">
                        {activity.updatedBy ?? "—"}
                      </td>
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          onClick={() => setSelectedActivity(activity)}
                          className="whitespace-nowrap font-semibold text-brand-500 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
                        >
                          View details
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredActivities.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-10 text-center text-xs text-ink-muted"
                      >
                        {activities.length
                          ? "No activities match these filters."
                          : "No housekeeping activity recorded yet."}
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          )}
        </Paged>
      </section>

      {selectedActivity ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4 py-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedActivity(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="history-detail-title"
            className="max-h-[calc(100dvh-3rem)] w-full max-w-md overflow-y-auto rounded-xl border border-line bg-surface p-5 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="history-detail-title"
                  className="text-base font-bold text-ink"
                >
                  Housekeeping activity
                </h2>
                <p className="mt-1 text-[11px] text-ink-muted">
                  {roomLabel(selectedActivity)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedActivity(null)}
                aria-label="Close dialog"
                className="flex size-8 items-center justify-center rounded-md text-ink-muted hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <h3 className="mt-4 text-sm font-bold text-ink">
              {activityLabel(selectedActivity)}
            </h3>
            {selectedTransition ? (
              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-brand-50 px-3 py-2.5 text-xs">
                <span className="rounded-full bg-brand-100 px-2.5 py-1 font-semibold text-brand-700">
                  {selectedTransition.from}
                </span>
                <span aria-hidden="true" className="text-ink-muted">
                  →
                </span>
                <span className="rounded-full bg-amber-100 px-2.5 py-1 font-semibold text-amber-800">
                  {selectedTransition.to}
                </span>
              </div>
            ) : null}

            <dl className="mt-4 space-y-2 border-t border-line pt-3 text-xs">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Assigned cleaner</dt>
                <dd className="text-right font-medium text-ink">
                  {selectedActivity.cleaner ?? "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Updated by</dt>
                <dd className="text-right font-medium text-ink">
                  {selectedActivity.updatedBy ?? "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Date & time</dt>
                <dd className="text-right font-medium text-ink">
                  {formatDetailDate(selectedActivity.at)}
                </dd>
              </div>
            </dl>

            {selectedActivity.note ? (
              <div className="mt-4 rounded-lg bg-amber-50 p-3">
                <h4 className="text-[11px] font-semibold text-amber-900">
                  Activity note
                </h4>
                <p className="mt-1 text-xs text-amber-900/90">
                  {selectedActivity.note}
                </p>
              </div>
            ) : null}

            <div className="mt-4 flex justify-end border-t border-line pt-3">
              <button
                type="button"
                onClick={() => setSelectedActivity(null)}
                className="h-9 rounded-lg border border-brand-500 px-4 text-xs font-semibold text-brand-500 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
              >
                Close
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </HousekeepingPageFrame>
  );
}
