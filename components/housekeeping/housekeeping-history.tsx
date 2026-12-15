"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Download, X } from "lucide-react";
import { HousekeepingPageFrame } from "@/components/housekeeping/housekeeping-page-frame";
import { useCleaningTeam } from "@/components/housekeeping/use-cleaning-team";
import { housekeepingMockActivities } from "@/lib/data/housekeeping";
import type { RoomActivityRecord } from "@/lib/data/room-inventory";
import { useRoomInventory } from "@/components/rooms-inventory/use-room-inventory";
import { cn } from "@/lib/utils/cn";

const activityOptions = [
  "Room assessed",
  "Cleaner assigned",
  "Cleaner reassigned",
  "Cleaner unassigned",
  "Marked Dirty",
  "Marked Clean",
  "Marked Ready",
  "Sent back for cleaning",
  "Issue reported",
  "Maintenance block added",
  "Maintenance block removed",
] as const;

type ActivityLabel = (typeof activityOptions)[number];
type DateFilter = "all" | "today" | "yesterday" | "7days" | "30days" | "custom";
type ActivityFilter = "all" | ActivityLabel;
type CleanerFilter = "all" | "no-cleaner" | string;

type HistoryActivity = {
  id: string;
  createdAt: string;
  roomNumber: string;
  roomType: string;
  activity: ActivityLabel;
  rawActivity: string;
  cleaner: string | null;
  updatedBy: string;
  note?: string;
};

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

function parseMockDate(value: string) {
  const match = value.match(
    /^(\d{1,2})\s+([a-z]+),\s+(\d{1,2}):(\d{2})\s*(am|pm)$/i,
  );
  if (!match) return new Date(value);

  const month = new Date(`${match[2]} 1, 2026`).getMonth();
  const day = Number(match[1]);
  let hour = Number(match[3]) % 12;
  if (match[5].toLowerCase() === "pm") hour += 12;
  return new Date(2026, month, day, hour, Number(match[4]));
}

function getActivityLabel(activity: string): ActivityLabel {
  if (activity.startsWith("Assessed as ")) return "Room assessed";
  if (activity === "Maintenance issue reported") return "Issue reported";
  if (activityOptions.some((option) => option === activity)) {
    return activity as ActivityLabel;
  }
  return "Room assessed";
}

function createHistoryActivities(
  rooms: ReturnType<typeof useRoomInventory>,
): HistoryActivity[] {
  const roomsWithHistory = new Set(
    rooms
      .filter((room) => room.activities?.length)
      .map((room) => room.number),
  );
  const recordedActivities: HistoryActivity[] = rooms.flatMap((room) =>
    (room.activities ?? []).map((activity: RoomActivityRecord) => ({
      id: activity.id,
      createdAt: activity.createdAt,
      roomNumber: room.number,
      roomType: room.roomType,
      activity: getActivityLabel(activity.activity),
      rawActivity: activity.activity,
      cleaner: activity.cleaner,
      updatedBy: activity.updatedBy,
      ...(activity.note ? { note: activity.note } : {}),
    })),
  );
  const mockActivities: HistoryActivity[] = housekeepingMockActivities
    .filter((activity) => !roomsWithHistory.has(activity.roomNumber))
    .map((activity) => ({
      id: activity.id,
      createdAt: parseMockDate(activity.date).toISOString(),
      roomNumber: activity.roomNumber,
      roomType: activity.roomType,
      activity: getActivityLabel(activity.activity),
      rawActivity: activity.activity,
      cleaner: activity.cleaner === "—" ? null : activity.cleaner,
      updatedBy: activity.updatedBy,
      ...("note" in activity && activity.note ? { note: activity.note } : {}),
    }));

  return [...recordedActivities, ...mockActivities].sort(
    (first, second) =>
      new Date(second.createdAt).getTime() -
      new Date(first.createdAt).getTime(),
  );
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

function getActivityTransition(activity: HistoryActivity) {
  switch (activity.activity) {
    case "Room assessed": {
      const condition = activity.rawActivity.replace("Assessed as ", "");
      return {
        from: "Not assessed",
        to: condition || "Assessed",
        status: "Assessment recorded",
      };
    }
    case "Cleaner assigned":
      return {
        from: "Unassigned",
        to: activity.cleaner ?? "Assigned",
        status: "Cleaner assigned",
      };
    case "Cleaner reassigned":
      return {
        from: "Previous cleaner",
        to: activity.cleaner ?? "Reassigned",
        status: "Cleaner reassigned",
      };
    case "Cleaner unassigned":
      return {
        from: "Assigned",
        to: "Unassigned",
        status: "Awaiting assignment",
      };
    case "Marked Dirty":
      return { from: "Current status", to: "Dirty", status: "Needs cleaning" };
    case "Marked Clean":
      return { from: "Dirty", to: "Clean", status: "Awaiting final check" };
    case "Marked Ready":
      return { from: "Clean", to: "Ready", status: "Ready for guests" };
    case "Sent back for cleaning":
      return { from: "Clean", to: "Dirty", status: "Awaiting cleaning" };
    case "Issue reported":
      return { from: "Reported", to: "Awaiting review", status: "Issue reported" };
    case "Maintenance block added":
      return { from: "Available", to: "Blocked", status: "Room blocked" };
    case "Maintenance block removed":
      return { from: "Blocked", to: "Available", status: "Room available" };
  }
}

function getNoteHeading(activity: ActivityLabel) {
  if (activity === "Sent back for cleaning") return "Reason for further cleaning";
  if (activity === "Issue reported") return "Issue details";
  if (activity === "Maintenance block added") return "Blocker details";
  return "Activity note";
}

function escapeCsvCell(value: string) {
  return `"${value.replaceAll('"', '""')}"`;
}

function activityBadgeClass(activity: ActivityLabel) {
  if (activity === "Marked Clean") return "bg-brand-50 text-brand-700";
  if (activity === "Marked Dirty") return "bg-amber-50 text-amber-800";
  if (activity === "Marked Ready") return "bg-success-50 text-success";
  return "";
}

export function HousekeepingHistory({ propertyId }: { propertyId: string }) {
  const rooms = useRoomInventory(propertyId);
  const cleaners = useCleaningTeam(propertyId);
  const activities = createHistoryActivities(rooms);
  const [query, setQuery] = useState("");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [referenceDay, setReferenceDay] = useState<string | null>(null);
  const [todayOptionLabel, setTodayOptionLabel] = useState("Today");
  const [activityFilter, setActivityFilter] =
    useState<ActivityFilter>("all");
  const [roomTypeFilter, setRoomTypeFilter] = useState("all");
  const [cleanerFilter, setCleanerFilter] = useState<CleanerFilter>("all");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [selectedActivity, setSelectedActivity] =
    useState<HistoryActivity | null>(null);

  useEffect(() => {
    if (!selectedActivity) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedActivity(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedActivity]);

  const roomTypes = Array.from(
    new Set([...rooms.map((room) => room.roomType), ...activities.map((item) => item.roomType)]),
  );
  const cleanerNames = Array.from(
    new Set([
      ...cleaners.map((cleaner) => cleaner.name),
      ...activities.flatMap((item) => (item.cleaner ? [item.cleaner] : [])),
    ]),
  );
  const searchTerm = query.trim().toLowerCase();
  const filteredActivities = activities.filter((activity) => {
    const matchesSearch =
      !searchTerm ||
      activity.roomNumber.toLowerCase().includes(searchTerm) ||
      activity.roomType.toLowerCase().includes(searchTerm) ||
      (activity.cleaner?.toLowerCase().includes(searchTerm) ?? false);
    const matchesDate = matchesDateFilter(
      activity.createdAt,
      dateFilter,
      customStart,
      customEnd,
      referenceDay,
    );
    const matchesActivity =
      activityFilter === "all" || activity.activity === activityFilter;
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

  const exportHistory = () => {
    const rows = [
      ["Date & time", "Room", "Room type", "Activity", "Cleaner", "Updated by", "Details"],
      ...filteredActivities.map((activity) => [
        formatDetailDate(activity.createdAt),
        activity.roomNumber,
        activity.roomType,
        activity.activity,
        activity.cleaner ?? "No cleaner",
        activity.updatedBy,
        activity.note ?? "",
      ]),
    ];
    const csv = rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
    const blob = new Blob([`\uFEFF${csv}`], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `housekeeping-history-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    window.setTimeout(() => {
      anchor.remove();
      URL.revokeObjectURL(url);
    }, 1000);
  };

  const selectedTransition = selectedActivity
    ? getActivityTransition(selectedActivity)
    : null;

  return (
    <HousekeepingPageFrame
      title="Housekeeping History"
      description="Track room cleaning, assignments and readiness updates."
      actions={
        <button
          type="button"
          onClick={exportHistory}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-brand-500 bg-surface px-4 text-xs font-semibold text-brand-500 transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
        >
          <Download className="size-4" aria-hidden="true" />
          Export history
        </button>
      }
    >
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
              <circle cx="8.75" cy="8.75" r="5.75" stroke="currentColor" strokeWidth="1.5" />
              <path d="m13 13 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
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
                  const now = new Date();
                  setReferenceDay(formatLocalDateValue(now));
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
              onChange={(event) =>
                setActivityFilter(event.target.value as ActivityFilter)
              }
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

        <div className="overflow-x-auto">
          <table className="w-full min-w-[790px] text-left">
            <thead className="bg-brand-50">
              <tr>
                {["Date & time", "Room", "Activity", "Cleaner", "Updated by", "Action"].map(
                  (heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="h-10 px-3 text-xs font-semibold text-ink-muted"
                    >
                      {heading}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filteredActivities.map((activity) => (
                <tr key={activity.id} className="text-xs text-ink">
                  <td className="whitespace-nowrap px-3 py-3">
                    {formatHistoryDate(activity.createdAt)}
                  </td>
                  <td className="px-3 py-3">
                    <span className="whitespace-nowrap">
                      Room {activity.roomNumber} · {activity.roomType}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={cn(
                        "whitespace-nowrap rounded-full px-2 py-1",
                        activityBadgeClass(activity.activity),
                      )}
                    >
                      {activity.activity}
                    </span>
                  </td>
                  <td className="px-3 py-3">{activity.cleaner ?? "—"}</td>
                  <td className="whitespace-nowrap px-3 py-3">
                    {activity.updatedBy}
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
                    No activities match these filters.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <p className="border-t border-line px-3 py-3 text-xs text-ink-muted">
          Showing{" "}
          {filteredActivities.length
            ? `1–${filteredActivities.length}`
            : "0"}{" "}
          of {activities.length} activities
        </p>
      </section>

      {selectedActivity && selectedTransition ? (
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
                  Room {selectedActivity.roomNumber} ·{" "}
                  {selectedActivity.roomType}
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
              {selectedActivity.activity}
            </h3>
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
              <span className="hidden h-5 border-l border-brand-200 sm:block" />
              <span className="text-[11px] font-medium text-ink-muted">
                {selectedTransition.status}
              </span>
            </div>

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
                  {selectedActivity.updatedBy}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Date & time</dt>
                <dd className="text-right font-medium text-ink">
                  {formatDetailDate(selectedActivity.createdAt)}
                </dd>
              </div>
            </dl>

            {selectedActivity.note ? (
              <div className="mt-4 rounded-lg bg-amber-50 p-3">
                <h4 className="text-[11px] font-semibold text-amber-900">
                  {getNoteHeading(selectedActivity.activity)}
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
