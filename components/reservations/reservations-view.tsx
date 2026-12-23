"use client";

import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { FileClock, Plus, Search, X } from "lucide-react";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { LoadError } from "@/components/ui/load-error";
import { PageSpinner } from "@/components/ui/page-spinner";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { humanize } from "@/lib/api/labels";
import {
  readReservation,
  reservationKeys,
  reservationStatuses,
  reservationsApi,
  type ReservationQuery,
  type ReservationStatus,
} from "@/lib/api/reservations";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { cn } from "@/lib/utils/cn";
import { addDays, toDateKey } from "@/lib/utils/dates";
import { CalendarView } from "./calendar/calendar-view";
import { DatesMenu, formatDateFilter, type DateFilter } from "./dates-menu";
import {
  FiltersMenu,
  countFilters,
  emptyFilters,
  useFilterGroups,
  type FilterValues,
} from "./filters-menu";
import { ReservationsEmpty } from "./reservations-empty";
import { ReservationsNoResults } from "./reservations-no-results";
import { Pagination } from "./pagination";
import { ReservationsTable } from "./reservations-table";
import { useOffers } from "./use-offers";
import { ViewToggle, type ReservationView } from "./view-toggle";

const pageSize = 10;

type ReservationTabId = "all" | ReservationStatus;

const reservationTabs: { id: ReservationTabId; label: string }[] = [
  { id: "all", label: "All reservations" },
  ...reservationStatuses.map((status) => ({
    id: status,
    label: humanize(status),
  })),
];

export function ReservationsView() {
  const { propertyId, routeKey, can } = useWorkspace();
  const [view, setView] = useState<ReservationView>("list");
  const [activeTab, setActiveTab] = useState<ReservationTabId>("all");
  const [search, setSearch] = useState("");
  const [dates, setDates] = useState<DateFilter | null>(null);
  const [filters, setFilters] = useState<FilterValues>(emptyFilters);
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const offers = useOffers();
  const filterGroups = useFilterGroups();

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

  const query: ReservationQuery = {
    page,
    pageSize,
    status: activeTab === "all" ? undefined : activeTab,
    source: filters.source ?? undefined,
    search: debouncedSearch || undefined,
    from: dates ? toDateKey(dates.start) : undefined,
    to: dates ? toDateKey(addDays(dates.end, 1)) : undefined,
  };
  const reservations = useQuery({
    queryKey: reservationKeys.list(propertyId, query),
    queryFn: () => reservationsApi.list(propertyId, query),
    placeholderData: keepPreviousData,
    enabled: view === "list",
  });

  const pageResults = (reservations.data?.items ?? []).map(readReservation);
  const total = reservations.data?.pagination.total ?? 0;
  const pageCount = Math.max(1, reservations.data?.pagination.totalPages ?? 1);
  const firstIndex = (page - 1) * pageSize;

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
            href={`/properties/${routeKey}/reservations/records`}
            className="flex h-11 items-center gap-2 rounded-lg border border-line bg-surface px-4 text-[13px] font-semibold whitespace-nowrap text-ink transition-colors hover:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
          >
            <FileClock className="size-4 text-ink-muted" strokeWidth={1.75} />
            Cancellation &amp; no-show records
          </Link>
          <ViewToggle value={view} onChange={setView} />
          {can("reservations.write") ? (
            <Link
              href={`/properties/${routeKey}/reservations/new`}
              className={buttonClasses({
                size: "sm",
                className: "px-5 text-sm font-semibold",
              })}
            >
              <Plus className="size-4" aria-hidden="true" />
              Create reservation
            </Link>
          ) : null}
        </div>
      </header>

      {view === "calendar" ? (
        <div className="mt-6 border-t border-line pt-5">
          <CalendarView />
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
            {reservations.isPending ? (
              <PageSpinner />
            ) : reservations.isError && !reservations.data ? (
              <LoadError
                error={reservations.error}
                onRetry={() => reservations.refetch()}
                retrying={reservations.isFetching}
              />
            ) : (
              <>
                <ReservationsTable
                  reservations={pageResults}
                  offers={offers.data ?? []}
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
                {total ? (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-[13px] text-ink-muted">
                      Showing {firstIndex + 1}–{firstIndex + pageResults.length}{" "}
                      of {total} reservations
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
              </>
            )}
          </div>
        </>
      )}
    </>
  );
}
