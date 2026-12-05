"use client";

import { useState, type ReactNode } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from "lucide-react";
import Link from "next/link";
import { Menu } from "@/components/ui/menu";
import {
  defaultEventWindow,
  paymentOutcomes,
  recordTabs,
  refundStatuses,
  type CancellationRecord,
  type NoShowRecord,
  type PaymentOutcome,
  type RecordTabId,
  type RefundStatus,
} from "@/lib/data/event-records";
import { filterGroups, getOptionLabel } from "@/lib/data/reservations";
import { cn } from "@/lib/utils/cn";
import { formatDate, parseDateKey } from "@/lib/utils/dates";
import { toolbarButtonClasses } from "../toolbar-button";
import { EventDatesMenu, type DateRange } from "./event-dates-menu";

type RecordsViewProps = {
  propertyId: string;
  cancellations: CancellationRecord[];
  noShows: NoShowRecord[];
};

type AnyRecord = CancellationRecord | NoShowRecord;

const outcomeTones: Record<RefundStatus | PaymentOutcome, string> = {
  "no-payment-received": "bg-[#f2f4f7] text-ink-muted",
  "no-refund-due": "bg-[#f2f4f7] text-ink-muted",
  "review-required": "bg-[#fef6e7] text-[#b45309]",
  "refund-pending": "bg-[#fdf1d6] text-[#a15c07]",
  refunded: "bg-success-50 text-success",
  "deposit-on-record": "bg-brand-50 text-brand-600",
};

const outcomeLabels: Record<RefundStatus | PaymentOutcome, string> =
  Object.fromEntries(
    [...refundStatuses, ...paymentOutcomes].map((item) => [
      item.value,
      item.label,
    ]),
  ) as Record<RefundStatus | PaymentOutcome, string>;

const bookingSources = filterGroups.find(
  (group) => group.key === "bookingSource",
)!.options;

const cell = "px-3 py-3.5 whitespace-nowrap";
const subText = "mt-0.5 block text-[11px] font-normal text-ink-muted";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30";

function formatEventDate(eventAt: string) {
  return formatDate(parseDateKey(eventAt.slice(0, 10)));
}

function formatEventTime(eventAt: string) {
  const [hours, minutes] = eventAt.slice(11, 16).split(":").map(Number);
  const period = hours < 12 ? "AM" : "PM";
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${period}`;
}

function isCancellation(record: AnyRecord): record is CancellationRecord {
  return "refundStatus" in record;
}

function outcomeOf(record: AnyRecord) {
  return isCancellation(record) ? record.refundStatus : record.paymentOutcome;
}

function OutcomeBadge({ value }: { value: RefundStatus | PaymentOutcome }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-semibold whitespace-nowrap",
        outcomeTones[value],
      )}
    >
      {outcomeLabels[value]}
    </span>
  );
}

export function RecordsView({
  propertyId,
  cancellations,
  noShows,
}: RecordsViewProps) {
  const [tab, setTab] = useState<RecordTabId>("cancellations");
  const [search, setSearch] = useState("");
  const [dates, setDates] = useState<DateRange | null>(() => ({
    start: parseDateKey(defaultEventWindow.start),
    end: parseDateKey(defaultEventWindow.end),
  }));
  const [source, setSource] = useState("all");
  const [outcome, setOutcome] = useState("all");

  const term = search.trim().toLowerCase();
  const matchesShared = (record: AnyRecord) => {
    if (
      term &&
      !record.guest.toLowerCase().includes(term) &&
      !record.reference.toLowerCase().includes(term)
    ) {
      return false;
    }
    if (source !== "all" && record.bookingSource !== source) return false;
    if (dates) {
      const day = parseDateKey(record.eventAt.slice(0, 10));
      if (day < dates.start || day > dates.end) return false;
    }
    return true;
  };

  const visible = {
    cancellations: cancellations.filter(matchesShared),
    "no-shows": noShows.filter(matchesShared),
  };
  const records = (visible[tab] as AnyRecord[])
    .filter((record) => outcome === "all" || outcomeOf(record) === outcome)
    .sort((a, b) => b.eventAt.localeCompare(a.eventAt));

  const isCancellations = tab === "cancellations";
  const outcomeOptions = isCancellations ? refundStatuses : paymentOutcomes;
  const columns = [
    "Reference",
    "Guest / room type",
    "Scheduled arrival",
    isCancellations ? "Cancelled on" : "Marked no-show",
    isCancellations ? "Requested by" : "Current status",
    "Booking source",
    isCancellations ? "Refund status" : "Payment outcome",
  ];
  const isFiltered =
    Boolean(term) || source !== "all" || outcome !== "all" || Boolean(dates);

  const changeTab = (next: RecordTabId) => {
    setTab(next);
    setOutcome("all");
  };

  const clearFilters = () => {
    setSearch("");
    setSource("all");
    setOutcome("all");
    setDates(null);
  };

  return (
    <>
      <Link
        href={`/properties/${propertyId}/reservations`}
        className={cn(
          "inline-flex items-center gap-1 self-start rounded text-[13px] font-semibold text-brand-600 hover:text-brand-700",
          focusRing,
        )}
      >
        <ChevronLeft className="size-4" />
        Back to reservations
      </Link>
      <h1 className="mt-3 text-heading font-bold text-ink">
        Cancellation &amp; no-show records
      </h1>
      <p className="mt-1 text-sm text-ink-muted">
        Review recorded events and check whether a payment needs follow-up.
      </p>

      <div
        role="tablist"
        aria-label="Record type"
        className="mt-6 flex gap-2 border-b border-line"
      >
        {recordTabs.map((item) => {
          const active = item.id === tab;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => changeTab(item.id)}
              className={cn(
                "relative h-10 shrink-0 px-3 text-sm whitespace-nowrap transition-colors first:pl-0",
                focusRing,
                active
                  ? "font-semibold text-brand-600 after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded-full after:bg-brand-500 first:after:left-0"
                  : "text-ink-muted hover:text-ink",
              )}
            >
              {item.label} ({visible[item.id].length})
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
        <label className="flex h-10 w-full items-center gap-2 rounded-lg border border-line bg-surface px-3 transition-colors focus-within:border-brand-500 lg:w-[340px]">
          <Search
            className="size-4 shrink-0 text-ink-muted"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by guest name or reference"
            aria-label="Search records"
            className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-placeholder [&::-webkit-search-cancel-button]:hidden"
          />
          {search ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearch("")}
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded text-ink-muted transition-colors hover:text-ink",
                focusRing,
              )}
            >
              <X className="size-4" />
            </button>
          ) : null}
        </label>

        <div className="relative grid w-full gap-2.5 sm:flex sm:w-auto sm:flex-wrap sm:items-end">
          <div>
            <p className="mb-1.5 text-xs font-semibold text-ink-muted">
              Event dates
            </p>
            <EventDatesMenu value={dates} onChange={setDates} />
          </div>
          <FilterSelect
            label="Booking source"
            value={source}
            onChange={setSource}
            allLabel="All booking sources"
            options={bookingSources}
          />
          <FilterSelect
            label={isCancellations ? "Refund status" : "Payment outcome"}
            value={outcome}
            onChange={setOutcome}
            allLabel={
              isCancellations ? "All refund statuses" : "All payment outcomes"
            }
            options={outcomeOptions}
          />
        </div>
      </div>

      <p className="mt-3 text-right text-[11px] text-ink-muted">
        Newest event first · WAT
      </p>

      <div className="mt-2 overflow-hidden rounded-xl border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-left text-[13px]">
            <thead className="bg-[#f2f4f7]">
              <tr>
                {columns.map((column) => (
                  <th
                    key={column}
                    scope="col"
                    className="h-12 px-3 text-xs font-semibold whitespace-nowrap text-ink-muted first:pl-4"
                  >
                    {column}
                  </th>
                ))}
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {records.length ? (
                records.map((record) => (
                  <RecordRow key={record.reference} record={record} />
                ))
              ) : (
                <tr>
                  <td colSpan={columns.length + 1}>
                    <div className="flex flex-col items-center px-6 py-14 text-center">
                      <p className="text-sm font-bold text-ink">
                        No records found
                      </p>
                      {isFiltered ? (
                        <button
                          type="button"
                          onClick={clearFilters}
                          className={cn(
                            "mt-2 rounded text-[13px] font-semibold text-brand-600 hover:text-brand-700",
                            focusRing,
                          )}
                        >
                          Clear filters
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <p className="mt-4 text-[13px] text-ink-muted">
        Showing {records.length} {records.length === 1 ? "record" : "records"}
      </p>
    </>
  );
}

type FilterSelectProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  allLabel: string;
  options: readonly { value: string; label: string }[];
};

function FilterSelect({
  label,
  value,
  onChange,
  allLabel,
  options,
}: FilterSelectProps) {
  return (
    <div className="relative">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          toolbarButtonClasses(value !== "all"),
          "w-full cursor-pointer appearance-none pr-9 sm:w-auto",
        )}
      >
        <option value="all">{allLabel}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-muted" />
    </div>
  );
}

function RecordRow({ record }: { record: AnyRecord }) {
  const cancellation = isCancellation(record);
  const roomType = getOptionLabel("roomType", record.roomType);
  const eventDate = formatEventDate(record.eventAt);
  const eventTime = formatEventTime(record.eventAt);

  const actor: ReactNode = cancellation ? (
    <span className="font-semibold text-ink">{record.requestedBy}</span>
  ) : record.reinstated ? (
    <span className="font-semibold text-ink">
      Confirmed
      <span className={subText}>Reinstated</span>
    </span>
  ) : (
    <span className="font-semibold text-[#b45309]">No-show</span>
  );

  const details = [
    { label: "Room type", value: roomType },
    {
      label: "Scheduled arrival",
      value: formatDate(parseDateKey(record.scheduledArrival)),
    },
    {
      label: cancellation ? "Cancelled on" : "Marked no-show",
      value: `${eventDate}, ${eventTime}`,
    },
    {
      label: cancellation ? "Requested by" : "Current status",
      value: cancellation
        ? record.requestedBy
        : record.reinstated
          ? "Confirmed · Reinstated"
          : "No-show",
    },
    {
      label: "Booking source",
      value: getOptionLabel("bookingSource", record.bookingSource),
    },
  ];

  return (
    <tr className="border-t border-line transition-colors hover:bg-canvas">
      <td className={cn(cell, "pl-4 font-semibold text-brand-600")}>
        {record.reference}
      </td>
      <td className={cn(cell, "font-semibold text-ink")}>
        {record.guest}
        <span className={subText}>{roomType}</span>
      </td>
      <td className={cn(cell, "text-ink-muted")}>
        {formatDate(parseDateKey(record.scheduledArrival))}
      </td>
      <td className={cn(cell, "font-semibold text-ink")}>
        {eventDate}
        <span className={subText}>{eventTime}</span>
      </td>
      <td className={cell}>{actor}</td>
      <td className={cn(cell, "text-ink-muted")}>
        {getOptionLabel("bookingSource", record.bookingSource)}
      </td>
      <td className={cell}>
        <OutcomeBadge value={outcomeOf(record)} />
      </td>
      <td className="pr-4 text-right">
        <Menu
          floating
          align="end"
          panelRole="dialog"
          className="inline-block"
          panelClassName="w-72 p-0"
          triggerLabel={`View details for ${record.reference}`}
          triggerClassName={cn(
            "inline-flex items-center gap-1 rounded px-1 py-1 text-[13px] font-semibold whitespace-nowrap text-brand-600 hover:text-brand-700",
            focusRing,
          )}
          trigger={
            <>
              View details
              <ChevronRight className="size-4 text-ink-muted" />
            </>
          }
        >
          {() => (
            <div className="p-3 text-left">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-ink">
                    {record.guest}
                  </p>
                  <p className="text-xs font-semibold text-brand-600">
                    {record.reference}
                  </p>
                </div>
                <OutcomeBadge value={outcomeOf(record)} />
              </div>
              <dl className="mt-3 flex flex-col gap-1.5 border-t border-line pt-3 text-xs">
                {details.map((row) => (
                  <div key={row.label} className="flex justify-between gap-4">
                    <dt className="text-ink-muted">{row.label}</dt>
                    <dd className="text-right font-semibold text-ink">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </Menu>
      </td>
    </tr>
  );
}
