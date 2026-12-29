"use client";

import Link from "next/link";
import { useDeferredValue, useState } from "react";
import {
  BedDouble,
  ChevronRight,
  Filter,
  LoaderCircle,
  RefreshCcw,
  Search,
  UserPlus,
  UsersRound,
  X,
} from "lucide-react";
import { GuestsPageFrame } from "@/components/guests/guests-page-frame";
import {
  GuestInitials,
  GuestSummaryCard,
  GuestsEmptyState,
  RelationshipBadge,
  StayStatusBadge,
  formatGuestDate,
  relationshipLabel,
} from "@/components/guests/guests-ui";
import {
  useGuestCount,
  useGuestDirectory,
} from "@/components/guests/use-guests";
import { Pagination } from "@/components/reservations/pagination";
import { buttonClasses } from "@/components/ui/button";
import { LoadError } from "@/components/ui/load-error";
import { PageSpinner } from "@/components/ui/page-spinner";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import type { UseQueryResult } from "@tanstack/react-query";
import {
  guestRelationships,
  type GuestDirectory,
  type GuestDirectorySummary,
  type GuestQuery,
  type GuestRelationship,
} from "@/lib/api/guests";
import { cn } from "@/lib/utils/cn";

const PAGE_SIZE = 8;

type RelationshipFilter = "all" | GuestRelationship;
type StayFilter = "all" | "staying" | "not-staying";

type Filters = {
  relationship: RelationshipFilter;
  stay: StayFilter;
  stayedFrom: string;
  stayedTo: string;
};

const noFilters: Filters = {
  relationship: "all",
  stay: "all",
  stayedFrom: "",
  stayedTo: "",
};

const selectClasses =
  "h-10 rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none hover:border-line-strong focus:border-brand-500";

function RelationshipOptions() {
  return (
    <>
      <option value="all">All guests</option>
      {guestRelationships.map((value) => (
        <option key={value} value={value}>
          {relationshipLabel(value)}
        </option>
      ))}
    </>
  );
}

function StayOptions() {
  return (
    <>
      <option value="all">All stay statuses</option>
      <option value="staying">Currently staying</option>
      <option value="not-staying">No active stay</option>
    </>
  );
}

function CountValue({
  value,
  isPending,
  isError,
}: {
  value: number | undefined;
  isPending: boolean;
  isError: boolean;
}) {
  if (isError) return "Unavailable";
  if (isPending || value === undefined) {
    return (
      <LoaderCircle
        className="size-5 animate-spin text-brand-500"
        aria-label="Loading"
      />
    );
  }
  return value;
}

function SummaryCard({
  query,
  field,
  directory,
  ...props
}: {
  query: GuestQuery;
  field: keyof Omit<GuestDirectorySummary, "monthStart">;
  directory: UseQueryResult<GuestDirectory>;
  label: string;
  detail: string;
  icon: typeof UsersRound;
  iconClassName: string;
}) {
  const summary = directory.data?.summary;
  const fallback = useGuestCount(query, directory.isSuccess && !summary);
  const value = summary ? (summary[field] ?? undefined) : fallback.data;
  return (
    <GuestSummaryCard
      {...props}
      value={
        <CountValue
          value={value}
          isPending={
            summary ? false : directory.isPending || fallback.isPending
          }
          isError={
            summary
              ? summary[field] === null
              : directory.isError || fallback.isError
          }
        />
      }
    />
  );
}

export function GuestsOverview() {
  const { routeKey, can } = useWorkspace();
  const [query, setQuery] = useState("");
  const search = useDeferredValue(query.trim());
  const [filters, setFilters] = useState<Filters>(noFilters);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [draft, setDraft] = useState<Filters>(noFilters);
  const [page, setPage] = useState(1);

  const filterKey = `${search}|${JSON.stringify(filters)}`;
  const [pageFilterKey, setPageFilterKey] = useState(filterKey);
  if (pageFilterKey !== filterKey) {
    setPageFilterKey(filterKey);
    setPage(1);
  }

  const directoryQuery: GuestQuery = {
    search: search || undefined,
    relationship:
      filters.relationship === "all" ? undefined : filters.relationship,
    currentlyStaying:
      filters.stay === "all" ? undefined : filters.stay === "staying",
    stayedFrom: filters.stayedFrom || undefined,
    stayedTo: filters.stayedTo || undefined,
    page,
    pageSize: PAGE_SIZE,
  };

  const directory = useGuestDirectory(directoryQuery);
  const guests = directory.data?.items ?? [];
  const pagination = directory.data?.pagination;
  const total = pagination?.total ?? 0;
  const totalPages = Math.max(1, pagination?.totalPages ?? 1);
  const currentPage = Math.min(page, totalPages);

  const filtered =
    Boolean(search) ||
    filters.relationship !== "all" ||
    filters.stay !== "all" ||
    Boolean(filters.stayedFrom) ||
    Boolean(filters.stayedTo);

  const openFilters = () => {
    setDraft(filters);
    setFiltersOpen(true);
  };

  const applyFilters = () => {
    setFilters(draft);
    setFiltersOpen(false);
  };

  const clearSearch = () => {
    setQuery("");
    setFilters(noFilters);
  };

  return (
    <GuestsPageFrame
      title="Guests"
      description="View guest profiles, reservation history and repeat visits at this property."
      actions={
        can("guestservice.read") ? (
          <Link
            href={`/properties/${routeKey}/guest-services/requests`}
            className="inline-flex h-10 items-center rounded-lg border border-line bg-surface px-3 text-[13px] font-semibold text-ink hover:bg-canvas"
          >
            Guest requests
          </Link>
        ) : null
      }
    >
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          query={{}}
          field="totalProfiles"
          directory={directory}
          label="Guest records"
          detail="All recorded profiles"
          icon={UsersRound}
          iconClassName="bg-brand-50 text-brand-600"
        />
        <SummaryCard
          query={{ relationship: "RETURNING" }}
          field="returningGuests"
          directory={directory}
          label="Returning guests"
          detail="Two or more actual visits"
          icon={RefreshCcw}
          iconClassName="bg-success-50 text-success"
        />
        <SummaryCard
          query={{ currentlyStaying: true }}
          field="currentlyStaying"
          directory={directory}
          label="Currently staying"
          detail="Identified guests with active stays"
          icon={BedDouble}
          iconClassName="bg-purple-50 text-purple-600"
        />
        <SummaryCard
          query={{ relationship: "FIRST_TIME" }}
          field="firstTimeGuests"
          directory={directory}
          label="First-time guests"
          detail="One actual visit so far"
          icon={UserPlus}
          iconClassName="bg-amber-50 text-amber-600"
        />
      </section>

      <section className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="flex flex-col gap-3 border-b border-line px-4 py-3 lg:flex-row lg:items-center">
          <label className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-placeholder"
              aria-hidden="true"
            />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name, contact or reservation ID"
              className="h-10 w-full rounded-lg border border-line bg-surface pr-3 pl-9 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-placeholder hover:border-line-strong focus:border-brand-500"
            />
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filters.relationship}
              onChange={(event) =>
                setFilters({
                  ...filters,
                  relationship: event.target.value as RelationshipFilter,
                })
              }
              className={selectClasses}
              aria-label="Relationship"
            >
              <RelationshipOptions />
            </select>

            <select
              value={filters.stay}
              onChange={(event) =>
                setFilters({
                  ...filters,
                  stay: event.target.value as StayFilter,
                })
              }
              className={selectClasses}
              aria-label="Stay status"
            >
              <StayOptions />
            </select>

            <div className="relative">
              <button
                type="button"
                onClick={openFilters}
                className={cn(
                  "inline-flex h-10 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-[13px] font-semibold text-ink hover:bg-canvas",
                  (filters.relationship !== "all" ||
                    filters.stay !== "all" ||
                    filters.stayedFrom ||
                    filters.stayedTo) &&
                    "border-brand-200 bg-brand-50 text-brand-700",
                )}
              >
                <Filter className="size-4" aria-hidden="true" />
                Filters
              </button>

              {filtersOpen ? (
                <div className="absolute top-[calc(100%+8px)] right-0 z-20 w-[280px] rounded-xl border border-line bg-surface p-4 shadow-lg">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-ink">
                      Filter guests
                    </h3>
                    <button
                      type="button"
                      onClick={() => setFiltersOpen(false)}
                      className="rounded-md p-1 text-ink-muted hover:bg-canvas"
                      aria-label="Close filters"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                  <label className="mb-3 block">
                    <span className="mb-1.5 block text-[12px] font-semibold text-ink">
                      Relationship
                    </span>
                    <select
                      value={draft.relationship}
                      onChange={(event) =>
                        setDraft({
                          ...draft,
                          relationship: event.target
                            .value as RelationshipFilter,
                        })
                      }
                      className={cn(selectClasses, "w-full")}
                    >
                      <RelationshipOptions />
                    </select>
                  </label>
                  <label className="mb-3 block">
                    <span className="mb-1.5 block text-[12px] font-semibold text-ink">
                      Stay status
                    </span>
                    <select
                      value={draft.stay}
                      onChange={(event) =>
                        setDraft({
                          ...draft,
                          stay: event.target.value as StayFilter,
                        })
                      }
                      className={cn(selectClasses, "w-full")}
                    >
                      <StayOptions />
                    </select>
                  </label>
                  <div className="mb-4 grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="mb-1.5 block text-[12px] font-semibold text-ink">
                        Stayed from
                      </span>
                      <input
                        type="date"
                        value={draft.stayedFrom}
                        onChange={(event) =>
                          setDraft({ ...draft, stayedFrom: event.target.value })
                        }
                        className={cn(selectClasses, "w-full px-2")}
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-[12px] font-semibold text-ink">
                        Stayed to
                      </span>
                      <input
                        type="date"
                        value={draft.stayedTo}
                        onChange={(event) =>
                          setDraft({ ...draft, stayedTo: event.target.value })
                        }
                        className={cn(selectClasses, "w-full px-2")}
                      />
                    </label>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setDraft(noFilters)}
                      className="text-[13px] font-semibold text-brand-600 hover:text-brand-700"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={applyFilters}
                      className={buttonClasses({
                        size: "sm",
                        className: "h-9 px-4 text-[13px]",
                      })}
                    >
                      Apply filters
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {directory.isError ? (
          <LoadError
            error={directory.error}
            onRetry={() => directory.refetch()}
            retrying={directory.isFetching}
          />
        ) : directory.isPending ? (
          <PageSpinner />
        ) : total === 0 && !filtered ? (
          <GuestsEmptyState
            title="No guest records yet"
            description="Guest records appear when reservations are confirmed and named stays are recorded."
          >
            {can("reservations.read") ? (
              <Link
                href={`/properties/${routeKey}/reservations`}
                className={buttonClasses({
                  size: "sm",
                  className: "h-10 px-4 text-[13px]",
                })}
              >
                Go to Reservations
              </Link>
            ) : null}
          </GuestsEmptyState>
        ) : guests.length === 0 ? (
          <GuestsEmptyState
            icon="search"
            title="No guests match your search"
            description="Check your search or clear filters to see other guest records."
          >
            <button
              type="button"
              onClick={clearSearch}
              className={buttonClasses({
                size: "sm",
                className: "h-10 px-4 text-[13px]",
              })}
            >
              Clear search
            </button>
          </GuestsEmptyState>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-[13px]">
                <thead className="bg-canvas text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
                  <tr>
                    <th className="px-4 py-3 font-semibold">
                      Guest / reference
                    </th>
                    <th className="px-4 py-3 font-semibold">Contact</th>
                    <th className="px-4 py-3 font-semibold">Visits</th>
                    <th className="px-4 py-3 font-semibold">Last arrival</th>
                    <th className="px-4 py-3 font-semibold">Relationship</th>
                    <th className="px-4 py-3 font-semibold">Stay status</th>
                    <th className="px-4 py-3 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {guests.map((guest) => (
                    <tr
                      key={guest.id}
                      className="border-t border-line hover:bg-canvas/60"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <GuestInitials name={guest.fullName} />
                          <div>
                            <p className="font-semibold text-ink">
                              {guest.fullName}
                            </p>
                            {guest.reference ? (
                              <p className="text-[12px] text-ink-muted">
                                {guest.reference}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-ink">
                          {guest.email ?? "Not recorded"}
                        </p>
                        <p className="text-[12px] text-ink-muted">
                          {guest.phone ?? "No phone"}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-semibold text-ink">
                        {guest.visits ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-ink">
                        {formatGuestDate(guest.lastArrival)}
                      </td>
                      <td className="px-4 py-3">
                        <RelationshipBadge value={guest.relationship} />
                      </td>
                      <td className="px-4 py-3">
                        <StayStatusBadge
                          currentlyStaying={guest.currentlyStaying}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/properties/${routeKey}/guest-services/${guest.id}`}
                          className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:text-brand-700"
                        >
                          View
                          <ChevronRight className="size-4" aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[12px] text-ink-muted">
                Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                {(currentPage - 1) * PAGE_SIZE + guests.length} of {total}{" "}
                guests
              </p>
              <Pagination
                page={currentPage}
                pageCount={totalPages}
                onChange={setPage}
              />
            </div>
          </>
        )}
      </section>
    </GuestsPageFrame>
  );
}
