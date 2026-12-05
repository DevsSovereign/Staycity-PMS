"use client";

import { useState } from "react";
import { FileClock, Plus, Search, X } from "lucide-react";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { queryReservations } from "@/lib/data/query-reservations";
import {
  filterGroups,
  reservationTabs,
  type DateFilter,
  type FilterValues,
  type Reservation,
  type ReservationTabId,
} from "@/lib/data/reservations";
import type { RoomTypeAvailability } from "@/lib/data/room-types";
import { cn } from "@/lib/utils/cn";
import { CalendarView } from "./calendar/calendar-view";
import { DatesMenu, formatDateFilter } from "./dates-menu";
import { FiltersMenu, countFilters, emptyFilters } from "./filters-menu";
import { ReservationsEmpty } from "./reservations-empty";
import { ReservationsNoResults } from "./reservations-no-results";
import { Pagination } from "./pagination";
import { ReservationsTable } from "./reservations-table";
import { SortMenu } from "./sort-menu";
import { ViewToggle, type ReservationView } from "./view-toggle";

const pageSize = 10;

type ReservationsViewProps = {
  propertyId: string;
  reservations: Reservation[];
  roomTypes: RoomTypeAvailability[];
};

export function ReservationsView({
  propertyId,
  reservations,
  roomTypes,
}: ReservationsViewProps) {
  const [view, setView] = useState<ReservationView>("list");
  const [activeTab, setActiveTab] = useState<ReservationTabId>("all");
  const [search, setSearch] = useState("");
  const [dates, setDates] = useState<DateFilter | null>(null);
  const [filters, setFilters] = useState<FilterValues>(emptyFilters);
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const withFirstPage =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };
  const changeTab = withFirstPage(setActiveTab);
  const changeSearch = withFirstPage(setSearch);
  const changeDates = withFirstPage(setDates);
  const changeFilters = withFirstPage(setFilters);
  const changeSort = withFirstPage(setSort);

  const results = queryReservations(reservations, {
    tab: activeTab,
    search,
    dates,
    filters,
    sort,
  });
  const pageCount = Math.max(1, Math.ceil(results.length / pageSize));
  const firstIndex = (page - 1) * pageSize;
  const pageResults = results.slice(firstIndex, firstIndex + pageSize);

  const hasSearch = search.trim().length > 0;
  const filterCount = countFilters(filters) + (dates ? 1 : 0);

  const chips = [
    ...(dates
      ? [
          {
            key: "dates",
            label: formatDateFilter(dates),
            remove: () => changeDates(null),
          },
        ]
      : []),
    ...filterGroups.flatMap((group) => {
      const option = group.options.find(
        (item) => item.value === filters[group.key],
      );
      return option
        ? [
            {
              key: group.key,
              label: `${group.chipLabel}: ${option.label}`,
              remove: () => changeFilters({ ...filters, [group.key]: null }),
            },
          ]
        : [];
    }),
  ];

  const clearAll = () => {
    setSearch("");
    setDates(null);
    setFilters(emptyFilters);
    setPage(1);
  };

  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">Reservations</h1>
          <p className="mt-1 text-sm text-ink-muted">
            View and manage bookings for this property.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/properties/${propertyId}/reservations/records`}
            className="flex h-11 items-center gap-2 rounded-lg border border-line bg-surface px-4 text-[13px] font-semibold whitespace-nowrap text-ink transition-colors hover:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
          >
            <FileClock className="size-4 text-ink-muted" strokeWidth={1.75} />
            Cancellation &amp; no-show records
          </Link>
          <ViewToggle value={view} onChange={setView} />
          <Link
            href={`/properties/${propertyId}/reservations/new`}
            className={buttonClasses({
              size: "sm",
              className: "px-5 text-sm font-semibold",
            })}
          >
            <Plus className="size-4" aria-hidden="true" />
            Create reservation
          </Link>
        </div>
      </header>

      {view === "calendar" ? (
        <div className="mt-6 border-t border-line pt-5">
          <CalendarView reservations={reservations} roomTypes={roomTypes} />
        </div>
      ) : (
        <>
          <div
            role="tablist"
            aria-label="Reservation status"
            className="scrollbar-none mt-6 flex gap-2 overflow-x-auto border-b border-line"
          >
            {reservationTabs.map((tab) => {
              const active = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => changeTab(tab.id)}
                  className={cn(
                    "relative h-10 shrink-0 px-3 text-sm whitespace-nowrap transition-colors first:pl-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30",
                    active
                      ? "font-semibold text-ink after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded-full after:bg-brand-500"
                      : "text-ink-muted hover:text-ink",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <label className="flex h-10 w-full items-center gap-2 rounded-lg border border-line bg-surface px-3 transition-colors focus-within:border-brand-500 sm:w-[370px]">
              <Search
                className="size-4 shrink-0 text-ink-muted"
                strokeWidth={1.75}
              />
              <input
                type="search"
                value={search}
                onChange={(e) => changeSearch(e.target.value)}
                placeholder="Search by guest name or reservation reference"
                aria-label="Search reservations"
                className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-placeholder [&::-webkit-search-cancel-button]:hidden"
              />
              {search ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => changeSearch("")}
                  className="flex size-6 shrink-0 items-center justify-center rounded text-ink-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
                >
                  <X className="size-4" />
                </button>
              ) : null}
            </label>

            <div className="relative flex flex-wrap gap-2.5">
              <DatesMenu value={dates} onChange={changeDates} />
              <FiltersMenu values={filters} onChange={changeFilters} />
              <SortMenu value={sort} onChange={changeSort} />
            </div>
          </div>

          {chips.length ? (
            <ul
              aria-label="Active filters"
              className="mt-3 flex flex-wrap gap-2"
            >
              {chips.map((chip) => (
                <li
                  key={chip.key}
                  className="flex h-7 items-center gap-1 rounded-full border border-line bg-surface pr-1.5 pl-3 text-xs font-semibold text-ink"
                >
                  {chip.label}
                  <button
                    type="button"
                    aria-label={`Remove ${chip.label}`}
                    onClick={chip.remove}
                    className="flex size-4 items-center justify-center rounded-full text-ink-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
                  >
                    <X className="size-3" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          <div className="mt-4">
            <ReservationsTable
              reservations={pageResults}
              empty={
                hasSearch || filterCount ? (
                  <ReservationsNoResults
                    hasSearch={hasSearch}
                    filterCount={filterCount}
                    onClear={clearAll}
                  />
                ) : (
                  <ReservationsEmpty />
                )
              }
            />
            {results.length ? (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-[13px] text-ink-muted">
                  Showing {firstIndex + 1}–{firstIndex + pageResults.length} of{" "}
                  {results.length} reservations
                </p>
                {pageCount > 1 ? (
                  <Pagination
                    page={page}
                    pageCount={pageCount}
                    onChange={setPage}
                  />
                ) : null}
              </div>
            ) : null}
          </div>
        </>
      )}
    </>
  );
}
