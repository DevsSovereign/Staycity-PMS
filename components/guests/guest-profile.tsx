"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import {
  CalendarCheck,
  CheckCircle2,
  ChevronRight,
  FileText,
  RefreshCcw,
} from "lucide-react";
import {
  CorrectAssociationModal,
  EditContactModal,
  GuestNotesModal,
} from "@/components/guests/guest-modals";
import { GuestsPageFrame } from "@/components/guests/guests-page-frame";
import {
  GuestInitials,
  GuestSummaryCard,
  RelationshipBadge,
  ReservationStatusBadge,
  StayStatusBadge,
  formatBookedRange,
  formatGuestDate,
} from "@/components/guests/guests-ui";
import { useGuestNotes, useGuestProfile } from "@/components/guests/use-guests";
import { buttonClasses } from "@/components/ui/button";
import { LoadError } from "@/components/ui/load-error";
import { Paged } from "@/components/ui/paged";
import { PageSpinner } from "@/components/ui/page-spinner";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import {
  guestRoles,
  reservationSources,
  type GuestBooking,
  type GuestProfile as Profile,
  type GuestProfileQuery,
  type GuestRole,
} from "@/lib/api/guests";
import { humanize } from "@/lib/api/labels";
import { useOptionGroup } from "@/lib/api/use-options";

const selectClasses =
  "h-9 rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none focus:border-brand-500";

function Breadcrumb({ routeKey }: { routeKey: string }) {
  return (
    <nav className="text-[13px] text-ink-muted">
      <Link
        href={`/properties/${routeKey}/guest-services`}
        className="font-semibold text-brand-600 hover:text-brand-700"
      >
        Guests
      </Link>
      <span className="mx-1.5">/</span>
      <span>Guest profile</span>
    </nav>
  );
}

function Frame({
  routeKey,
  actions,
  children,
}: {
  routeKey: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <GuestsPageFrame
      title="Guest profile"
      description="Review guest information and the relationship with this property."
      backLink={<Breadcrumb routeKey={routeKey} />}
      actions={actions}
    >
      {children}
    </GuestsPageFrame>
  );
}

export function GuestProfile({ profileId }: { profileId: string }) {
  const { routeKey } = useWorkspace();
  const profile = useGuestProfile(profileId, {});

  const [notesOpen, setNotesOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [correcting, setCorrecting] = useState<GuestBooking | null>(null);

  if (profile.isError) {
    return (
      <Frame routeKey={routeKey}>
        <LoadError
          error={profile.error}
          onRetry={() => profile.refetch()}
          retrying={profile.isFetching}
        />
      </Frame>
    );
  }

  if (!profile.data) {
    return (
      <Frame routeKey={routeKey}>
        <PageSpinner />
      </Frame>
    );
  }

  const guest = profile.data;

  return (
    <>
      <GuestProfileContent
        guest={guest}
        onOpenNotes={() => setNotesOpen(true)}
        onOpenContact={() => setContactOpen(true)}
        onCorrect={setCorrecting}
      />
      {notesOpen ? (
        <GuestNotesModal guest={guest} onClose={() => setNotesOpen(false)} />
      ) : null}
      {contactOpen ? (
        <EditContactModal guest={guest} onClose={() => setContactOpen(false)} />
      ) : null}
      {correcting ? (
        <CorrectAssociationModal
          guest={guest}
          booking={correcting}
          onClose={() => setCorrecting(null)}
        />
      ) : null}
    </>
  );
}

function statValue(value: number | null) {
  return value ?? "Unavailable";
}

function GuestProfileContent({
  guest,
  onOpenNotes,
  onOpenContact,
  onCorrect,
}: {
  guest: Profile;
  onOpenNotes: () => void;
  onOpenContact: () => void;
  onCorrect: (booking: GuestBooking) => void;
}) {
  const { routeKey, can } = useWorkspace();
  const sourceOptions = useOptionGroup("reservation.sources");
  const sourceChoices = sourceOptions.available
    ? sourceOptions.options
    : reservationSources.map((value) => ({ value, label: humanize(value) }));
  const [filters, setFilters] = useState<GuestProfileQuery>({});
  const filtered = Boolean(filters.source || filters.role || filters.outcome);
  const history = useGuestProfile(guest.id, filters);
  const notes = useGuestNotes(guest.id, false);

  const outcomes = useMemo(
    () =>
      [
        ...new Set(
          guest.bookings
            .map((item) => item.outcome)
            .filter((item): item is string => Boolean(item)),
        ),
      ].sort(),
    [guest.bookings],
  );

  const bookings = filtered ? (history.data?.bookings ?? []) : guest.bookings;
  const missingContact = !guest.email || !guest.phone;
  const stats = guest.statistics;
  const canCorrect = can("guestservice.write");
  const writable = can("guestservice.write");
  const viewable = can("reservations.read");
  const stay = guest.currentStay;

  const setFilter = (patch: GuestProfileQuery) =>
    setFilters((current) => ({ ...current, ...patch }));

  return (
    <Frame
      routeKey={routeKey}
      actions={
        can("reservations.write") ? (
          <Link
            href={`/properties/${routeKey}/reservations/new`}
            className={buttonClasses({
              size: "sm",
              className: "h-10 px-4 text-[13px]",
            })}
          >
            New reservation
          </Link>
        ) : null
      }
    >
      <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-3">
            <GuestInitials
              name={guest.fullName}
              className="size-12 text-base"
            />
            <div>
              <h2 className="text-lg font-bold text-ink">{guest.fullName}</h2>
              <p className="mt-0.5 text-[13px] text-ink-muted">
                {[
                  guest.reference,
                  guest.guestSince
                    ? `Guest since ${formatGuestDate(guest.guestSince)}`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <RelationshipBadge value={guest.relationship} />
                <StayStatusBadge currentlyStaying={guest.currentlyStaying} />
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onOpenNotes}
              className="inline-flex h-10 items-center rounded-lg border border-line bg-surface px-3 text-[13px] font-semibold text-ink hover:bg-canvas"
            >
              Guest notes
            </button>
            {writable ? (
              <button
                type="button"
                onClick={onOpenContact}
                className="inline-flex h-10 items-center rounded-lg border border-line bg-surface px-3 text-[13px] font-semibold text-ink hover:bg-canvas"
              >
                Edit contact details
              </button>
            ) : null}
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <GuestSummaryCard
          label="Associated reservations"
          value={statValue(stats.associatedReservations)}
          detail="Bookings linked to this guest"
          icon={FileText}
          iconClassName="bg-brand-50 text-brand-600"
        />
        <GuestSummaryCard
          label="Actual visits"
          value={statValue(stats.visits)}
          detail="Distinct checked-in stays"
          icon={RefreshCcw}
          iconClassName="bg-success-50 text-success"
        />
        <GuestSummaryCard
          label="Completed stays"
          value={statValue(stats.completedStays)}
          detail="Stays that have ended"
          icon={CheckCircle2}
          iconClassName="bg-purple-50 text-purple-600"
        />
        <GuestSummaryCard
          label="Latest arrival"
          value={formatGuestDate(stats.latestArrival)}
          detail="Most recent check-in"
          icon={CalendarCheck}
          iconClassName="bg-amber-50 text-amber-600"
        />
      </section>

      <section className="grid gap-3 lg:grid-cols-2">
        <article className="rounded-xl border border-line bg-surface p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-ink">Guest information</h3>
            {writable ? (
              <button
                type="button"
                onClick={onOpenNotes}
                className="text-[12px] font-semibold text-brand-600 hover:text-brand-700"
              >
                Add note
              </button>
            ) : null}
          </div>
          <dl className="space-y-3 text-[13px]">
            <div>
              <dt className="text-ink-muted">Full name</dt>
              <dd className="mt-0.5 font-semibold text-ink">
                {guest.fullName}
              </dd>
            </div>
            <div>
              <dt className="text-ink-muted">Email</dt>
              <dd className="mt-0.5 font-semibold text-ink">
                {guest.email ? (
                  <a
                    href={`mailto:${guest.email}`}
                    className="text-brand-600 hover:text-brand-700"
                  >
                    {guest.email}
                  </a>
                ) : (
                  "Not recorded"
                )}
              </dd>
            </div>
            <div>
              <dt className="text-ink-muted">Phone</dt>
              <dd className="mt-0.5 font-semibold text-ink">
                {guest.phone ?? "Not recorded"}
              </dd>
            </div>
          </dl>
          {missingContact ? (
            <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-800">
              Missing contact details · Follow up when available.
            </p>
          ) : null}
        </article>

        <article className="rounded-xl border border-line bg-surface p-4 sm:p-5">
          <h3 className="mb-3 text-sm font-bold text-ink">
            Current / next stay
          </h3>
          {stay ? (
            <div className="space-y-3 text-[13px]">
              <div className="flex flex-wrap items-center gap-2">
                <ReservationStatusBadge
                  value={stay.outcome}
                  label={stay.outcomeLabel}
                />
              </div>
              {stay.accommodation ? (
                <p className="font-semibold text-ink">{stay.accommodation}</p>
              ) : null}
              <p className="text-ink-muted">
                {[
                  stay.reference,
                  formatBookedRange(stay.checkInDate, stay.checkOutDate),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {stay.reservationId && viewable ? (
                <div className="pt-1 text-right">
                  <Link
                    href={`/properties/${routeKey}/reservations/${stay.reservationId}`}
                    className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:text-brand-700"
                  >
                    View reservation
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="space-y-2 text-[13px]">
              <p className="font-semibold text-ink">
                No current or upcoming stay
              </p>
              {stats.lastDeparture ? (
                <p className="text-ink-muted">
                  Last departure {formatGuestDate(stats.lastDeparture)}
                </p>
              ) : null}
            </div>
          )}
        </article>
      </section>

      <section className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-sm font-bold text-ink">Reservation history</h3>
          <div className="flex flex-wrap gap-2">
            <select
              value={filters.source ?? ""}
              onChange={(event) =>
                setFilter({ source: event.target.value || undefined })
              }
              className={selectClasses}
              aria-label="Filter by source"
            >
              <option value="">All sources</option>
              {sourceChoices.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <select
              value={filters.role ?? ""}
              onChange={(event) =>
                setFilter({
                  role: (event.target.value || undefined) as
                    GuestRole | undefined,
                })
              }
              className={selectClasses}
              aria-label="Filter by relationship"
            >
              <option value="">All relationships</option>
              {guestRoles.map((value) => (
                <option key={value} value={value}>
                  {humanize(value)}
                </option>
              ))}
            </select>
            <select
              value={filters.outcome ?? ""}
              onChange={(event) =>
                setFilter({ outcome: event.target.value || undefined })
              }
              className={selectClasses}
              aria-label="Filter by outcome"
            >
              <option value="">All outcomes</option>
              {outcomes.map((value) => (
                <option key={value} value={value}>
                  {humanize(value)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filtered && history.isError ? (
          <LoadError
            error={history.error}
            onRetry={() => history.refetch()}
            retrying={history.isFetching}
            className="py-10"
          />
        ) : filtered && history.isPending ? (
          <PageSpinner />
        ) : bookings.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <p className="text-sm font-semibold text-ink">
              {filtered ? "No matching reservations" : "No reservations yet"}
            </p>
            {filtered ? (
              <button
                type="button"
                onClick={() => setFilters({})}
                className="mt-3 text-[13px] font-semibold text-brand-600 hover:text-brand-700"
              >
                Clear filters
              </button>
            ) : null}
          </div>
        ) : (
          <>
            <Paged
              rows={bookings}
              className="border-t border-line px-4 py-3"
              resetKey={JSON.stringify(filters)}
            >
              {(pageRows) => (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left text-[13px]">
                    <thead className="bg-canvas text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
                      <tr>
                        <th className="px-4 py-3">Reservation</th>
                        <th className="px-4 py-3">Booked dates</th>
                        <th className="px-4 py-3">Source</th>
                        <th className="px-4 py-3">Relationship</th>
                        <th className="px-4 py-3">Accommodation</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pageRows.map((item) => (
                        <tr key={item.key} className="border-t border-line">
                          <td className="px-4 py-3 font-semibold text-ink">
                            {item.reference ?? "—"}
                          </td>
                          <td className="px-4 py-3 text-ink">
                            {formatBookedRange(
                              item.checkInDate,
                              item.checkOutDate,
                            )}
                          </td>
                          <td className="px-4 py-3 text-ink">
                            {item.sourceLabel ?? (humanize(item.source) || "—")}
                          </td>
                          <td className="px-4 py-3 text-ink">
                            {humanize(item.role) || "—"}
                          </td>
                          <td className="px-4 py-3 text-ink">
                            {item.accommodation ?? "—"}
                          </td>
                          <td className="px-4 py-3">
                            <ReservationStatusBadge
                              value={item.outcome}
                              label={item.outcomeLabel}
                            />
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              {item.reservationId && viewable ? (
                                <Link
                                  href={`/properties/${routeKey}/reservations/${item.reservationId}`}
                                  className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:text-brand-700"
                                >
                                  View
                                  <ChevronRight
                                    className="size-4"
                                    aria-hidden="true"
                                  />
                                </Link>
                              ) : null}
                              {canCorrect && item.associationId ? (
                                <button
                                  type="button"
                                  onClick={() => onCorrect(item)}
                                  className="font-semibold whitespace-nowrap text-brand-600 hover:text-brand-700"
                                >
                                  Correct link
                                </button>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Paged>
            <p className="border-t border-line px-4 py-3 text-[12px] text-ink-muted">
              {statValue(stats.associatedReservations)} associated reservations
              · {statValue(stats.visits)} actual visits ·{" "}
              {statValue(stats.completedStays)} completed stays
            </p>
          </>
        )}
      </section>

      <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-ink">Internal guest notes</h3>
          <button
            type="button"
            onClick={onOpenNotes}
            className="text-[12px] font-semibold text-brand-600 hover:text-brand-700"
          >
            {notes.data?.items.length ? "View notes" : "Add note"}
          </button>
        </div>
        {notes.isError ? (
          <LoadError
            error={notes.error}
            onRetry={() => notes.refetch()}
            retrying={notes.isFetching}
            className="py-6"
          />
        ) : notes.isPending ? (
          <PageSpinner />
        ) : notes.data.items.length === 0 ? (
          <p className="text-[13px] text-ink-muted">No internal notes yet.</p>
        ) : (
          <ul className="space-y-3">
            {notes.data.items.slice(0, 2).map((note) => (
              <li key={note.id} className="rounded-lg bg-canvas/50 px-3 py-3">
                <p className="text-[13px] text-ink">{note.body}</p>
                <p className="mt-1 text-[11px] text-ink-muted">
                  {[
                    note.author,
                    note.authorRole ? humanize(note.authorRole) : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Frame>
  );
}
