"use client";

import { useState, type ReactNode } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { LoadError } from "@/components/ui/load-error";
import { Menu } from "@/components/ui/menu";
import { PageSpinner } from "@/components/ui/page-spinner";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { humanize } from "@/lib/api/labels";
import {
  readReservationEvent,
  reservationKeys,
  reservationsApi,
  type ReservationEvent,
} from "@/lib/api/reservations";
import { useReservationHref } from "@/lib/hooks/use-reservation-href";
import { cn } from "@/lib/utils/cn";
import { addDays, toDateKey } from "@/lib/utils/dates";
import { formatKey, formatStamp, sourceLabel } from "../format";
import { Pagination } from "../pagination";
import { EventDatesMenu, type DateRange } from "./event-dates-menu";

const recordTabs = [
  { id: "cancellations", label: "Cancellations" },
  { id: "no-shows", label: "No-shows" },
] as const;

type RecordTabId = (typeof recordTabs)[number]["id"];

const pageSize = 20;

const cell = "px-3 py-3.5 whitespace-nowrap";
const subText = "mt-0.5 block text-[11px] font-normal text-ink-muted";
const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30";

function useEvents(kind: RecordTabId, dates: DateRange | null, page: number) {
  const { propertyId } = useWorkspace();
  const query = {
    kind,
    page,
    pageSize,
    from: dates ? toDateKey(dates.start) : undefined,
    to: dates ? toDateKey(addDays(dates.end, 1)) : undefined,
  };
  return useQuery({
    queryKey: reservationKeys.events(propertyId, query),
    queryFn: () => reservationsApi.events(propertyId, query),
    placeholderData: keepPreviousData,
  });
}

export function RecordsView() {
  const { routeKey } = useWorkspace();
  const [tab, setTab] = useState<RecordTabId>("cancellations");
  const [dates, setDates] = useState<DateRange | null>(null);
  const [pages, setPages] = useState<Record<RecordTabId, number>>({
    cancellations: 1,
    "no-shows": 1,
  });

  const results = {
    cancellations: useEvents("cancellations", dates, pages.cancellations),
    "no-shows": useEvents("no-shows", dates, pages["no-shows"]),
  };
  const active = results[tab];
  const records = (active.data?.items ?? []).map(readReservationEvent);
  const total = active.data?.pagination.total ?? 0;
  const pageCount = Math.max(1, active.data?.pagination.totalPages ?? 1);

  const isCancellations = tab === "cancellations";
  const columns = [
    "Reference",
    "Guest / room type",
    "Scheduled arrival",
    isCancellations ? "Cancelled on" : "Marked no-show",
    isCancellations ? "Requested by" : "Current status",
    "Booking source",
  ];

  const changeDates = (next: DateRange | null) => {
    setDates(next);
    setPages({ cancellations: 1, "no-shows": 1 });
  };

  return (
    <>
      <Link
        href={`/properties/${routeKey}/reservations`}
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
          const selected = item.id === tab;
          const count = results[item.id].data?.pagination.total;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setTab(item.id)}
              className={cn(
                "relative h-10 shrink-0 px-3 text-sm whitespace-nowrap transition-colors first:pl-0",
                focusRing,
                selected
                  ? "font-semibold text-brand-600 after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded-full after:bg-brand-500 first:after:left-0"
                  : "text-ink-muted hover:text-ink",
              )}
            >
              {item.label}
              {count === undefined ? "" : ` (${count})`}
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-end justify-end gap-3">
        <div className="relative grid w-full gap-2.5 sm:flex sm:w-auto sm:flex-wrap sm:items-end">
          <div>
            <p className="mb-1.5 text-xs font-semibold text-ink-muted">
              Event dates
            </p>
            <EventDatesMenu value={dates} onChange={changeDates} />
          </div>
        </div>
      </div>

      <p className="mt-3 text-right text-[11px] text-ink-muted">
        Newest event first
      </p>

      {active.isPending ? (
        <PageSpinner />
      ) : active.isError && !active.data ? (
        <LoadError
          error={active.error}
          onRetry={() => active.refetch()}
          retrying={active.isFetching}
        />
      ) : (
        <>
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
                      <RecordRow
                        key={record.id}
                        record={record}
                        cancellation={isCancellations}
                      />
                    ))
                  ) : (
                    <tr>
                      <td colSpan={columns.length + 1}>
                        <div className="flex flex-col items-center px-6 py-14 text-center">
                          <p className="text-sm font-bold text-ink">
                            No records found
                          </p>
                          {dates ? (
                            <button
                              type="button"
                              onClick={() => changeDates(null)}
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

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[13px] text-ink-muted">
              Showing {records.length} of {total}{" "}
              {total === 1 ? "record" : "records"}
            </p>
            {pageCount > 1 ? (
              <Pagination
                page={pages[tab]}
                pageCount={pageCount}
                onChange={(page) =>
                  setPages((current) => ({ ...current, [tab]: page }))
                }
              />
            ) : null}
          </div>
        </>
      )}
    </>
  );
}

function RecordRow({
  record,
  cancellation,
}: {
  record: ReservationEvent;
  cancellation: boolean;
}) {
  const reservationHref = useReservationHref();
  const event = formatStamp(record.occurredAt);
  const actorName =
    record.actorName ?? (record.actorType ? humanize(record.actorType) : "—");
  const status =
    record.reservationStatusLabel ||
    (record.reservationStatus ? humanize(record.reservationStatus) : "—");

  const actor: ReactNode = cancellation ? (
    <span className="font-semibold text-ink">{actorName}</span>
  ) : (
    <span className="font-semibold text-ink">{status}</span>
  );

  const details = [
    { label: "Room type", value: record.offerName ?? "—" },
    { label: "Scheduled arrival", value: formatKey(record.checkInDate) },
    {
      label: cancellation ? "Cancelled on" : "Marked no-show",
      value: event.time ? `${event.date}, ${event.time}` : event.date,
    },
    {
      label: cancellation ? "Requested by" : "Current status",
      value: cancellation ? actorName : status,
    },
    {
      label: "Booking source",
      value: sourceLabel(record.source, record.sourceLabel),
    },
  ];

  const reference = record.reference ?? record.title ?? "—";

  return (
    <tr className="border-t border-line transition-colors hover:bg-canvas">
      <td className={cn(cell, "pl-4 font-semibold text-brand-600")}>
        {record.reservationId ? (
          <Link
            href={reservationHref(record.reservationId)}
            className={cn("rounded hover:underline", focusRing)}
          >
            {reference}
          </Link>
        ) : (
          reference
        )}
      </td>
      <td className={cn(cell, "font-semibold text-ink")}>
        {record.guestName ?? "—"}
        {record.offerName ? (
          <span className={subText}>{record.offerName}</span>
        ) : null}
      </td>
      <td className={cn(cell, "text-ink-muted")}>
        {formatKey(record.checkInDate)}
      </td>
      <td className={cn(cell, "font-semibold text-ink")}>
        {event.date}
        {event.time ? <span className={subText}>{event.time}</span> : null}
      </td>
      <td className={cell}>{actor}</td>
      <td className={cn(cell, "text-ink-muted")}>
        {sourceLabel(record.source, record.sourceLabel)}
      </td>
      <td className="pr-4 text-right">
        <Menu
          floating
          align="end"
          panelRole="dialog"
          className="inline-block"
          panelClassName="w-72 p-0"
          triggerLabel={`View details for ${reference}`}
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
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-ink">
                  {record.guestName ?? record.title ?? "—"}
                </p>
                <p className="text-xs font-semibold text-brand-600">
                  {reference}
                </p>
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
              {record.description ? (
                <p className="mt-3 border-t border-line pt-3 text-xs break-words whitespace-normal text-ink-muted">
                  {record.description}
                </p>
              ) : null}
            </div>
          )}
        </Menu>
      </td>
    </tr>
  );
}
