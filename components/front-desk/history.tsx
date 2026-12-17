"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BedDouble,
  CalendarCheck,
  CalendarDays,
  Check,
  ChevronDown,
  CircleCheck,
  Clock,
  FileText,
  Lock,
  LogOut,
  MessageSquareText,
  RotateCw,
  Search,
  Settings,
  UserRound,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { Menu, menuItemClasses } from "@/components/ui/menu";
import { PageSpinner } from "@/components/ui/page-spinner";
import { fullDay, shiftKey } from "@/lib/data/front-desk";
import {
  departureRange,
  shortStamp,
  stampFull,
} from "@/lib/data/front-desk-departures";
import {
  activityFilters,
  historySeeds,
  historyUsers,
  liveHistory,
  matchesActivity,
  type ActivityFilter,
  type HistoryEntry,
  type HistoryType,
} from "@/lib/data/front-desk-history";
import { getProperty } from "@/lib/data/properties";
import {
  useDepartureData,
  useDeparturePreview,
} from "@/lib/front-desk/departures-store";
import { useToday } from "@/lib/rooms/registration-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { Spinner } from "./arrival-readiness";
import {
  ArrowButton,
  Breadcrumb,
  DeskDialog,
  DeskPreviewBar,
  EmptyState,
  deskHrefs,
  fieldClasses,
  focusRing,
  primaryAction,
  secondaryAction,
  textLink,
} from "./front-desk-parts";
import { Pagination } from "./in-house";
import { Facts, Note } from "./stay-parts";

type Range =
  | { kind: "today" | "yesterday" | "7" | "30" | "all" }
  | { kind: "custom"; start: string; end: string };

type Filters = { activity: ActivityFilter; user: string; room: string };

const emptyFilters: Filters = { activity: "all", user: "", room: "" };
const pageSize = 8;

const icons: Record<HistoryType, [LucideIcon, string]> = {
  "check-in": [CircleCheck, "text-success"],
  "partial-check-in": [BedDouble, "text-brand-500"],
  "check-out": [LogOut, "text-brand-500"],
  "follow-up": [MessageSquareText, "text-brand-500"],
  "room-changed": [BedDouble, "text-brand-500"],
  "late-check-out": [Clock, "text-brand-500"],
  "stay-extended": [CalendarDays, "text-brand-500"],
  payment: [Wallet, "text-brand-500"],
  "payment-deferred": [Clock, "text-[#d27b14]"],
  "guest-update": [UserRound, "text-brand-500"],
  "guest-request": [FileText, "text-brand-500"],
  reservation: [CalendarCheck, "text-brand-500"],
  handover: [BedDouble, "text-brand-500"],
  system: [Settings, "text-brand-500"],
};

function escapeCell(value: string) {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

function download(entries: HistoryEntry[], today: string) {
  const rows = [
    [
      "Date & time",
      "Activity",
      "Details",
      "Guest",
      "Reservation",
      "Room(s)",
      "Performed by",
    ],
    ...entries.map((entry) => [
      `${stampFull(entry.at)} WAT`,
      entry.title,
      entry.sub,
      entry.guest ?? "—",
      entry.reference ?? "—",
      entry.roomLabel,
      entry.by,
    ]),
  ];
  const csv = rows.map((row) => row.map(escapeCell).join(",")).join("\r\n");
  const blob = new Blob([`﻿${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `front-desk-history-${today}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  window.setTimeout(() => {
    anchor.remove();
    URL.revokeObjectURL(url);
  }, 0);
}

export function HistoryPage({
  propertyId,
  reservation,
  activity,
  from,
}: {
  propertyId: string;
  reservation?: string;
  activity?: ActivityFilter;
  from?: string;
}) {
  const today = useToday();
  const preview = useDeparturePreview();
  if (!today) return <PageSpinner />;
  return (
    <HistoryView
      key={preview.history}
      propertyId={propertyId}
      today={today}
      reservation={reservation}
      activity={activity}
      from={from}
    />
  );
}

function HistoryView({
  propertyId,
  today,
  reservation: initialReservation,
  activity,
  from,
}: {
  propertyId: string;
  today: string;
  reservation?: string;
  activity?: ActivityFilter;
  from?: string;
}) {
  const preview = useDeparturePreview();
  const hrefs = deskHrefs(propertyId);
  const data = useDepartureData(today, today);
  const [search, setSearch] = useState("");
  const [range, setRange] = useState<Range>(
    initialReservation ? { kind: "all" } : { kind: "today" },
  );
  const [filters, setFilters] = useState<Filters>({
    ...emptyFilters,
    activity: activity ?? "all",
  });
  const [reservation, setReservation] = useState(initialReservation ?? "");
  const [sort, setSort] = useState<"newest" | "oldest">("newest");
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState<HistoryEntry | null>(null);
  const [exporting, setExporting] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  if (!data) return <PageSpinner />;

  const property = getProperty(propertyId)?.name ?? "Property";
  const empty = preview.history === "empty";
  const all = empty
    ? []
    : [
        ...historySeeds(today),
        ...liveHistory([
          ...data.departures,
          ...data.unresolved,
          ...data.inHouse,
        ]),
      ];
  const rooms = [...new Set(all.flatMap((entry) => entry.rooms))].sort();
  const inRange = (key: string) => {
    if (range.kind === "today") return key === today;
    if (range.kind === "yesterday") return key === shiftKey(today, -1);
    if (range.kind === "7") return key >= shiftKey(today, -6) && key <= today;
    if (range.kind === "30") return key >= shiftKey(today, -29) && key <= today;
    if (range.kind === "custom") return key >= range.start && key <= range.end;
    return true;
  };
  const query = search.trim().toLowerCase();
  const rows = all
    .filter((entry) => {
      if (!inRange(entry.at.slice(0, 10))) return false;
      if (!matchesActivity(entry, filters.activity)) return false;
      if (filters.user && entry.by !== filters.user) return false;
      if (filters.room === "none" && entry.rooms.length > 0) return false;
      if (
        filters.room &&
        filters.room !== "none" &&
        !entry.rooms.includes(filters.room)
      )
        return false;
      if (reservation && entry.reference !== reservation) return false;
      if (
        query &&
        ![
          entry.guest ?? "",
          entry.reference ?? "",
          entry.roomLabel,
          ...entry.rooms,
        ]
          .join(" ")
          .toLowerCase()
          .includes(query)
      )
        return false;
      return true;
    })
    .sort((a, b) =>
      sort === "newest" ? b.at.localeCompare(a.at) : a.at.localeCompare(b.at),
    );
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visible = rows.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const activityLabel =
    activityFilters.find((item) => item.value === filters.activity)?.label ??
    "All activities";
  const roomLabel =
    filters.room === "none"
      ? "No physical room"
      : filters.room
        ? `Room ${filters.room}`
        : "All rooms";
  const count =
    (filters.activity !== "all" ? 1 : 0) +
    (filters.user ? 1 : 0) +
    (filters.room ? 1 : 0);
  const chips: { key: string; label: string; clear: () => void }[] = [
    ...(filters.activity !== "all"
      ? [
          {
            key: "activity",
            label: `Activity: ${activityLabel}`,
            clear: () => setFilters({ ...filters, activity: "all" }),
          },
        ]
      : []),
    ...(filters.user
      ? [
          {
            key: "user",
            label: `Performed by: ${filters.user}`,
            clear: () => setFilters({ ...filters, user: "" }),
          },
        ]
      : []),
    ...(filters.room
      ? [
          {
            key: "room",
            label: `Room: ${roomLabel.replace("Room ", "")}`,
            clear: () => setFilters({ ...filters, room: "" }),
          },
        ]
      : []),
    ...(reservation
      ? [
          {
            key: "reservation",
            label: `Reservation: ${reservation}`,
            clear: () => setReservation(""),
          },
        ]
      : []),
  ];
  const rangeLabel =
    range.kind === "custom"
      ? departureRange(range.start, range.end)
      : range.kind === "today"
        ? `Today, ${fullDay(today)}`
        : range.kind === "yesterday"
          ? `Yesterday, ${fullDay(shiftKey(today, -1))}`
          : range.kind === "7"
            ? "Last 7 days"
            : range.kind === "30"
              ? "Last 30 days"
              : "All time";
  const exportRange =
    range.kind === "today"
      ? fullDay(today)
      : range.kind === "yesterday"
        ? fullDay(shiftKey(today, -1))
        : rangeLabel;
  const noun = (n: number) => `activit${n === 1 ? "y" : "ies"}`;

  const clearFilters = () => {
    setFilters(emptyFilters);
    setReservation("");
    setPage(1);
  };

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
          {from === "stay" && initialReservation ? (
            <Link
              href={hrefs.stay(initialReservation)}
              className={cn(textLink, "mt-1 text-xs")}
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Back to stay details
            </Link>
          ) : null}
        </div>
        <button
          type="button"
          disabled={rows.length === 0}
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
        <h2 className="text-lg font-bold text-ink">Activity history</h2>
        <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_200px_100px_150px]">
          <label className="relative block min-w-0">
            <span className="sr-only">Search guest, reference or room</span>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search guest, reference or room"
              className="h-10 w-full rounded-lg border border-line bg-surface pr-9 pl-9 text-[13px] text-ink outline-none placeholder:text-ink-placeholder hover:border-line-strong focus:border-brand-500"
            />
            {search ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch("")}
                className={cn(
                  "absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded text-ink-muted hover:bg-canvas",
                  focusRing,
                )}
              >
                <X className="size-4" />
              </button>
            ) : null}
          </label>
          <Menu
            align="start"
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
          <HistoryFilters
            key={JSON.stringify(filters)}
            filters={filters}
            count={count}
            rooms={rooms}
            onApply={(next) => {
              setFilters(next);
              setPage(1);
            }}
          />
          <Menu
            align="end"
            triggerLabel="Sort order"
            triggerClassName={dropdown}
            trigger={
              <>
                <span>
                  {sort === "newest" ? "Newest first" : "Oldest first"}
                </span>
                <ChevronDown
                  className="size-4 text-ink-muted"
                  aria-hidden="true"
                />
              </>
            }
            panelClassName="mt-1 w-full min-w-[150px]"
          >
            {(close) =>
              (["newest", "oldest"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    close();
                    setSort(value);
                  }}
                  className={cn(
                    menuItemClasses,
                    "justify-between text-[13px]",
                    sort === value && "bg-brand-50 text-brand-600",
                  )}
                >
                  {value === "newest" ? "Newest first" : "Oldest first"}
                  {sort === value ? (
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

        {chips.length > 0 ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {chips.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex h-6 items-center gap-1 rounded-full bg-brand-50 pr-1.5 pl-2.5 text-[11px] font-semibold text-brand-600"
              >
                {chip.label}
                <button
                  type="button"
                  aria-label={`Remove ${chip.label}`}
                  onClick={() => {
                    chip.clear();
                    setPage(1);
                  }}
                  className={cn(
                    "flex size-4 items-center justify-center rounded-full hover:bg-brand-100",
                    focusRing,
                  )}
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
            <ArrowButton onClick={clearFilters} className="ml-auto text-xs">
              Clear filters
            </ArrowButton>
          </div>
        ) : null}

        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="bg-[#eef1f5] text-xs text-ink-muted">
                {[
                  "Date & time",
                  "Activity",
                  "Guest",
                  "Reservation",
                  "Room(s)",
                  "Performed by",
                  "Action",
                ].map((label, index, list) => (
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
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((entry) => {
                const [Icon, color] = icons[entry.type];
                return (
                  <tr key={entry.id} className="border-b border-line">
                    <td className="px-3 py-2.5 whitespace-nowrap text-ink">
                      {shortStamp(entry.at)}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <Icon
                          className={cn("size-5 shrink-0", color)}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold whitespace-nowrap text-ink">
                            {entry.title}
                          </p>
                          <p className="text-[11px] text-ink-muted">
                            {entry.sub}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-ink">
                      {entry.guest ?? "—"}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      {entry.reference ? (
                        <Link
                          href={hrefs.reservation(entry.reference)}
                          className="font-semibold text-brand-500 hover:underline"
                        >
                          {entry.reference}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-ink">
                      {entry.roomLabel}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-ink">
                      {entry.by}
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
                );
              })}
            </tbody>
          </table>
          {all.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="No front desk activity yet"
              description="Check-ins, check-outs, room changes and other front desk updates will appear here."
            />
          ) : rows.length === 0 ? (
            <EmptyState
              icon={RotateCw}
              title="No matching activities"
              description="Try a different search, date range or filter."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    clearFilters();
                  }}
                  className={secondaryAction}
                >
                  Clear search and filters
                </button>
              }
            />
          ) : null}
        </div>

        {rows.length > 0 ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-ink-muted">
              Showing {(currentPage - 1) * pageSize + 1}–
              {Math.min(currentPage * pageSize, rows.length)} of {rows.length}{" "}
              {noun(rows.length)}
            </p>
            <Pagination page={currentPage} pages={pages} onChange={setPage} />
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
          rows={[
            ["Property", property],
            ["Date range", `${exportRange} (WAT)`],
            ["Activity", activityLabel],
            ["Performed by", filters.user || "All users"],
            ["Room", roomLabel],
            ["Search / reservation", reservation || search.trim() || "None"],
            ["Matching activities", String(rows.length)],
          ]}
          scope={
            rows.length > pageSize
              ? `All ${rows.length} matching activities will be included, not just the ${["", "one", "two", "three", "four", "five", "six", "seven", "eight"][pageSize]} displayed on this page. Sensitive identifiers, contact and payment credentials are excluded.`
              : "Includes all matching activity records, not just the current page. Sensitive guest identifiers, contact and payment credentials are excluded. Access follows your property permissions."
          }
          onClose={() => setExporting(false)}
          onExport={() => {
            download(rows, today);
            setExporting(false);
            toast({
              title: "History exported",
              description: `${rows.length} matching ${noun(rows.length)} exported to CSV.`,
            });
          }}
        />
      ) : null}
      <DeskPreviewBar page="history" />
    </div>
  );
}

function HistoryFilters({
  filters,
  count,
  rooms,
  onApply,
}: {
  filters: Filters;
  count: number;
  rooms: string[];
  onApply: (filters: Filters) => void;
}) {
  const [draft, setDraft] = useState(filters);
  const select = (
    id: string,
    label: string,
    value: string,
    onChange: (value: string) => void,
    options: { value: string; label: string }[],
  ) => (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-xs font-semibold text-ink"
      >
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn(fieldClasses, "h-9 text-xs")}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
  return (
    <Menu
      align="end"
      panelRole="dialog"
      triggerLabel="Filters"
      triggerClassName={(open) =>
        cn(
          "inline-flex h-10 w-full items-center rounded-lg border bg-surface px-3 text-[13px] whitespace-nowrap transition-colors",
          open || count > 0
            ? "border-brand-500 text-brand-600"
            : "border-line text-ink hover:border-line-strong",
          focusRing,
        )
      }
      trigger={
        <span onClick={() => setDraft(filters)}>
          {count > 0 ? `Filters (${count})` : "Filters"}
        </span>
      }
      panelClassName="mt-1 w-[240px] p-3"
    >
      {(close) => (
        <div>
          <p className="text-[15px] font-bold text-ink">Filter activities</p>
          <div className="mt-3 flex flex-col gap-3">
            {select(
              "history-activity",
              "Activity type",
              draft.activity,
              (value) =>
                setDraft({ ...draft, activity: value as ActivityFilter }),
              activityFilters.map((item) => ({
                value: item.value,
                label: item.child ? `   ${item.label}` : item.label,
              })),
            )}
            {select(
              "history-user",
              "Performed by",
              draft.user,
              (value) => setDraft({ ...draft, user: value }),
              [
                { value: "", label: "All users" },
                ...historyUsers.map((user) => ({ value: user, label: user })),
              ],
            )}
            {select(
              "history-room",
              "Room",
              draft.room,
              (value) => setDraft({ ...draft, room: value }),
              [
                { value: "", label: "All rooms" },
                { value: "none", label: "No physical room" },
                ...rooms.map((number) => ({
                  value: number,
                  label: `Room ${number}`,
                })),
              ],
            )}
          </div>
          <div className="mt-4 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setDraft(emptyFilters);
                onApply(emptyFilters);
                close();
              }}
              className={cn(textLink, "text-xs")}
            >
              Reset filters
            </button>
            <button
              type="button"
              onClick={() => {
                onApply(draft);
                close();
              }}
              className={cn(primaryAction, "h-9")}
            >
              Apply filters
            </button>
          </div>
        </div>
      )}
    </Menu>
  );
}

function ActivityDetails({
  entry,
  hrefs,
  onClose,
}: {
  entry: HistoryEntry;
  hrefs: ReturnType<typeof deskHrefs>;
  onClose: () => void;
}) {
  const related = entry.related;
  const link =
    related.kind === "stay"
      ? { label: "View stay", href: hrefs.stay(related.reference) }
      : related.kind === "reservation"
        ? {
            label: "View reservation",
            href: hrefs.reservation(related.reference),
          }
        : related.kind === "cleaning"
          ? { label: "View cleaning task", href: hrefs.housekeeping }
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
        <p className="mt-1 text-[13px] text-ink">{entry.description}</p>
      </div>
      <Facts
        className="mt-3"
        rows={[
          ["Date & time", `${stampFull(entry.at)} WAT`],
          [
            "Performed by",
            entry.role ? `${entry.by} · ${entry.role}` : entry.by,
          ],
          ["Guest", entry.guest ?? "—"],
          ["Reservation", entry.reference ?? "—"],
          ["Affected room(s)", entry.roomLabel],
          [
            "Related record",
            related.kind === "stay"
              ? `Stay · ${related.reference}`
              : related.kind === "reservation"
                ? `Reservation · ${related.reference}`
                : related.kind === "cleaning"
                  ? `Cleaning task · ${related.task}`
                  : "—",
          ],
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
      <Note tone="info" title="Property-local time" className="mt-3">
        Dates are inclusive in Africa/Lagos (WAT). The date range is for
        recorded activity, not reservation travel dates.
      </Note>
    </DeskDialog>
  );
}

function ExportModal({
  rows,
  scope,
  onClose,
  onExport,
}: {
  rows: [string, string][];
  scope: string;
  onClose: () => void;
  onExport: () => void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <DeskDialog
      title="Export front desk history"
      subtitle="Download records matching the selected filters."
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
            onClick={() => {
              setBusy(true);
              setTimeout(() => {
                setBusy(false);
                onExport();
              }, 800);
            }}
            className={cn(primaryAction, "min-w-[130px]")}
          >
            {busy ? <Spinner /> : "Export history"}
          </button>
        </>
      }
    >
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
        {scope}
      </Note>
    </DeskDialog>
  );
}
