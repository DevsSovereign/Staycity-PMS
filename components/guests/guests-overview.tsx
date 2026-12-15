"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  BedDouble,
  ChevronRight,
  Filter,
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
} from "@/components/guests/guests-ui";
import { useGuests } from "@/components/guests/use-guests";
import { Pagination } from "@/components/reservations/pagination";
import { buttonClasses } from "@/components/ui/button";
import {
  formatGuestDate,
  getGuestSummary,
  relationshipLabel,
  stayStatusLabel,
  type GuestRelationship,
  type GuestStayStatus,
} from "@/lib/data/guests";
import { cn } from "@/lib/utils/cn";

const PAGE_SIZE = 8;

type RelationshipFilter = "all" | GuestRelationship;
type StayFilter = "all" | GuestStayStatus;

export function GuestsOverview({ propertyId }: { propertyId: string }) {
  const guests = useGuests(propertyId);
  const [query, setQuery] = useState("");
  const [relationship, setRelationship] = useState<RelationshipFilter>("all");
  const [stayStatus, setStayStatus] = useState<StayFilter>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [draftRelationship, setDraftRelationship] =
    useState<RelationshipFilter>("all");
  const [draftStayStatus, setDraftStayStatus] = useState<StayFilter>("all");
  const [page, setPage] = useState(1);

  const filterKey = `${query}|${relationship}|${stayStatus}`;
  const [pageFilterKey, setPageFilterKey] = useState(filterKey);
  if (pageFilterKey !== filterKey) {
    setPageFilterKey(filterKey);
    setPage(1);
  }

  const summary = useMemo(() => getGuestSummary(guests), [guests]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return guests.filter((guest) => {
      const matchesRelationship =
        relationship === "all" || guest.relationship === relationship;
      const matchesStay =
        stayStatus === "all" || guest.stayStatus === stayStatus;
      const matchesQuery =
        !term ||
        guest.fullName.toLowerCase().includes(term) ||
        guest.reference.toLowerCase().includes(term) ||
        (guest.email?.toLowerCase().includes(term) ?? false) ||
        (guest.phone?.toLowerCase().includes(term) ?? false) ||
        guest.reservations.some((item) =>
          item.reference.toLowerCase().includes(term),
        );
      return matchesRelationship && matchesStay && matchesQuery;
    });
  }, [guests, query, relationship, stayStatus]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const openFilters = () => {
    setDraftRelationship(relationship);
    setDraftStayStatus(stayStatus);
    setFiltersOpen(true);
  };

  const applyFilters = () => {
    setRelationship(draftRelationship);
    setStayStatus(draftStayStatus);
    setFiltersOpen(false);
  };

  const resetFilters = () => {
    setDraftRelationship("all");
    setDraftStayStatus("all");
  };

  const clearSearch = () => {
    setQuery("");
    setRelationship("all");
    setStayStatus("all");
  };

  const hasGuests = guests.length > 0;
  const hasMatches = filtered.length > 0;

  return (
    <GuestsPageFrame
      title="Guests"
      description="View guest profiles, reservation history and repeat visits at this property."
    >
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <GuestSummaryCard
          label="Guest records"
          value={summary.records}
          detail="All recorded profiles"
          icon={UsersRound}
          iconClassName="bg-brand-50 text-brand-600"
        />
        <GuestSummaryCard
          label="Returning guests"
          value={summary.returning}
          detail="Two or more actual visits"
          icon={RefreshCcw}
          iconClassName="bg-success-50 text-success"
        />
        <GuestSummaryCard
          label="Currently staying"
          value={summary.currentlyStaying}
          detail="Identified guests with active stays"
          icon={BedDouble}
          iconClassName="bg-purple-50 text-purple-600"
        />
        <GuestSummaryCard
          label="First-time arrivals"
          value={summary.firstTimeArrivals}
          detail="First actual visit this month"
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
              value={relationship}
              onChange={(event) =>
                setRelationship(event.target.value as RelationshipFilter)
              }
              className="h-10 rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none hover:border-line-strong focus:border-brand-500"
              aria-label="Relationship"
            >
              <option value="all">All guests</option>
              <option value="returning">Returning</option>
              <option value="first-time">First-time</option>
              <option value="not-yet-stayed">Not yet stayed</option>
            </select>

            <select
              value={stayStatus}
              onChange={(event) =>
                setStayStatus(event.target.value as StayFilter)
              }
              className="h-10 rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none hover:border-line-strong focus:border-brand-500"
              aria-label="Stay status"
            >
              <option value="all">All stay statuses</option>
              <option value="currently-staying">Currently staying</option>
              <option value="arriving-today">Arriving today</option>
              <option value="upcoming">Upcoming booking</option>
              <option value="checked-out">Checked out</option>
              <option value="no-active-stay">No active stay</option>
            </select>

            <div className="relative">
              <button
                type="button"
                onClick={openFilters}
                className={cn(
                  "inline-flex h-10 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-[13px] font-semibold text-ink hover:bg-canvas",
                  (relationship !== "all" || stayStatus !== "all") &&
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
                      value={draftRelationship}
                      onChange={(event) =>
                        setDraftRelationship(
                          event.target.value as RelationshipFilter,
                        )
                      }
                      className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none focus:border-brand-500"
                    >
                      <option value="all">All guests</option>
                      <option value="returning">Returning</option>
                      <option value="first-time">First-time</option>
                      <option value="not-yet-stayed">Not yet stayed</option>
                    </select>
                  </label>
                  <label className="mb-4 block">
                    <span className="mb-1.5 block text-[12px] font-semibold text-ink">
                      Stay status
                    </span>
                    <select
                      value={draftStayStatus}
                      onChange={(event) =>
                        setDraftStayStatus(event.target.value as StayFilter)
                      }
                      className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none focus:border-brand-500"
                    >
                      <option value="all">All stay statuses</option>
                      <option value="currently-staying">Currently staying</option>
                      <option value="arriving-today">Arriving today</option>
                      <option value="upcoming">Upcoming booking</option>
                      <option value="checked-out">Checked out</option>
                      <option value="no-active-stay">No active stay</option>
                    </select>
                  </label>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={resetFilters}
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

        {!hasGuests ? (
          <GuestsEmptyState
            title="No guest records yet"
            description="Guest records appear when reservations are confirmed and named stays are recorded."
          >
            <Link
              href={`/properties/${propertyId}/reservations`}
              className={buttonClasses({
                size: "sm",
                className: "h-10 px-4 text-[13px]",
              })}
            >
              Go to Reservations
            </Link>
          </GuestsEmptyState>
        ) : !hasMatches ? (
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
                    <th className="px-4 py-3 font-semibold">Guest / reference</th>
                    <th className="px-4 py-3 font-semibold">Contact</th>
                    <th className="px-4 py-3 font-semibold">Visits</th>
                    <th className="px-4 py-3 font-semibold">Last arrival</th>
                    <th className="px-4 py-3 font-semibold">Relationship</th>
                    <th className="px-4 py-3 font-semibold">Stay status</th>
                    <th className="px-4 py-3 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((guest) => (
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
                            <p className="text-[12px] text-ink-muted">
                              {guest.reference}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-ink">{guest.email ?? "Not recorded"}</p>
                        <p className="text-[12px] text-ink-muted">
                          {guest.phone ?? "No phone"}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-semibold text-ink">
                        {guest.visits}
                      </td>
                      <td className="px-4 py-3 text-ink">
                        {formatGuestDate(guest.lastArrival)}
                      </td>
                      <td className="px-4 py-3">
                        <RelationshipBadge value={guest.relationship} />
                        <span className="sr-only">
                          {relationshipLabel(guest.relationship)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <StayStatusBadge value={guest.stayStatus} />
                        <span className="sr-only">
                          {stayStatusLabel(guest.stayStatus)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/properties/${propertyId}/guest-services/${guest.id}`}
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
                {Math.min(currentPage * PAGE_SIZE, filtered.length)} of{" "}
                {filtered.length} guests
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
