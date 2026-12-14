"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  CalendarCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  RefreshCcw,
} from "lucide-react";
import {
  EditContactModal,
  GuestNotesModal,
} from "@/components/guests/guest-modals";
import { GuestsPageFrame } from "@/components/guests/guests-page-frame";
import {
  GuestInitials,
  GuestSummaryCard,
  GuestsEmptyState,
  RelationshipBadge,
  ReservationStatusBadge,
  StayStatusBadge,
} from "@/components/guests/guests-ui";
import { useGuests } from "@/components/guests/use-guests";
import { buttonClasses } from "@/components/ui/button";
import {
  formatBookedRange,
  formatGuestDate,
  type GuestReservationOutcome,
  type PropertyGuest,
} from "@/lib/data/guests";
import { cn } from "@/lib/utils/cn";

type OutcomeFilter = "all" | GuestReservationOutcome;

export function GuestProfile({
  propertyId,
  guestId,
}: {
  propertyId: string;
  guestId: string;
}) {
  const guests = useGuests(propertyId);
  const guest =
    guests.find((item) => item.id === guestId || item.reference === guestId) ??
    null;

  const [notesOpen, setNotesOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [outcome, setOutcome] = useState<OutcomeFilter>("all");

  if (!guest) {
    return (
      <GuestsPageFrame
        title="Guest profile"
        description="Review guest information and the relationship with this property."
        backLink={
          <Link
            href={`/properties/${propertyId}/guest-services`}
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand-600 hover:text-brand-700"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            Guests
          </Link>
        }
      >
        <GuestsEmptyState
          title="Guest not found"
          description="This guest record is not available for this property."
        >
          <Link
            href={`/properties/${propertyId}/guest-services`}
            className={buttonClasses({
              size: "sm",
              className: "h-10 px-4 text-[13px]",
            })}
          >
            Back to Guests
          </Link>
        </GuestsEmptyState>
      </GuestsPageFrame>
    );
  }

  return (
    <>
      <GuestProfileContent
        propertyId={propertyId}
        guest={guest}
        outcome={outcome}
        onOutcomeChange={setOutcome}
        onOpenNotes={() => setNotesOpen(true)}
        onOpenContact={() => setContactOpen(true)}
      />
      {notesOpen ? (
        <GuestNotesModal
          propertyId={propertyId}
          guest={guest}
          onClose={() => setNotesOpen(false)}
        />
      ) : null}
      {contactOpen ? (
        <EditContactModal
          propertyId={propertyId}
          guest={guest}
          onClose={() => setContactOpen(false)}
        />
      ) : null}
    </>
  );
}

function GuestProfileContent({
  propertyId,
  guest,
  outcome,
  onOutcomeChange,
  onOpenNotes,
  onOpenContact,
}: {
  propertyId: string;
  guest: PropertyGuest;
  outcome: OutcomeFilter;
  onOutcomeChange: (value: OutcomeFilter) => void;
  onOpenNotes: () => void;
  onOpenContact: () => void;
}) {
  const filteredReservations = useMemo(() => {
    if (outcome === "all") return guest.reservations;
    return guest.reservations.filter((item) => item.status === outcome);
  }, [guest.reservations, outcome]);

  const missingContact = !guest.email || !guest.phone;

  return (
    <GuestsPageFrame
      title="Guest profile"
      description="Review guest information and the relationship with this property."
      backLink={
        <nav className="text-[13px] text-ink-muted">
          <Link
            href={`/properties/${propertyId}/guest-services`}
            className="font-semibold text-brand-600 hover:text-brand-700"
          >
            Guests
          </Link>
          <span className="mx-1.5">/</span>
          <span>Guest profile</span>
        </nav>
      }
      actions={
        <Link
          href={`/properties/${propertyId}/reservations/new`}
          className={buttonClasses({
            size: "sm",
            className: "h-10 px-4 text-[13px]",
          })}
        >
          New reservation
        </Link>
      }
    >
      <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-3">
            <GuestInitials name={guest.fullName} className="size-12 text-base" />
            <div>
              <h2 className="text-lg font-bold text-ink">{guest.fullName}</h2>
              <p className="mt-0.5 text-[13px] text-ink-muted">
                {guest.reference} · Guest since{" "}
                {formatGuestDate(guest.guestSince)}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {guest.historyAvailable ? (
                  <RelationshipBadge value={guest.relationship} />
                ) : (
                  <span className="inline-flex items-center rounded-full bg-canvas px-2.5 py-1 text-[11px] font-semibold text-ink-muted">
                    History unavailable
                  </span>
                )}
                <StayStatusBadge value={guest.stayStatus} />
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
            <button
              type="button"
              onClick={onOpenContact}
              className="inline-flex h-10 items-center rounded-lg border border-line bg-surface px-3 text-[13px] font-semibold text-ink hover:bg-canvas"
            >
              Edit contact details
            </button>
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <GuestSummaryCard
          label="Associated reservations"
          value={guest.historyAvailable ? guest.associatedReservations : "Unavailable"}
          detail="Bookings linked to this guest"
          icon={FileText}
          iconClassName="bg-brand-50 text-brand-600"
        />
        <GuestSummaryCard
          label="Actual visits"
          value={guest.historyAvailable ? guest.visits : "Unavailable"}
          detail="Distinct checked-in stays"
          icon={RefreshCcw}
          iconClassName="bg-success-50 text-success"
        />
        <GuestSummaryCard
          label="Completed stays"
          value={guest.historyAvailable ? guest.completedStays : "Unavailable"}
          detail="Stays that have ended"
          icon={CheckCircle2}
          iconClassName="bg-purple-50 text-purple-600"
        />
        <GuestSummaryCard
          label="Latest arrival"
          value={
            guest.historyAvailable
              ? formatGuestDate(guest.latestArrival)
              : "Unavailable"
          }
          detail="Most recent check-in"
          icon={CalendarCheck}
          iconClassName="bg-amber-50 text-amber-600"
        />
      </section>

      <section className="grid gap-3 lg:grid-cols-2">
        <article className="rounded-xl border border-line bg-surface p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-ink">Guest information</h3>
            <button
              type="button"
              onClick={onOpenNotes}
              className="text-[12px] font-semibold text-brand-600 hover:text-brand-700"
            >
              Add note
            </button>
          </div>
          <dl className="space-y-3 text-[13px]">
            <div>
              <dt className="text-ink-muted">Full name</dt>
              <dd className="mt-0.5 font-semibold text-ink">{guest.fullName}</dd>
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
          {guest.currentStay ? (
            <div className="space-y-3 text-[13px]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700">
                  {guest.currentStay.statusLabel}
                </span>
              </div>
              <p className="font-semibold text-ink">{guest.currentStay.label}</p>
              <p className="text-ink-muted">
                {guest.currentStay.reservationReference} ·{" "}
                {guest.currentStay.dates}
              </p>
              <div className="pt-1 text-right">
                <Link
                  href={`/properties/${propertyId}/reservations/${guest.currentStay.reservationReference}`}
                  className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:text-brand-700"
                >
                  {guest.currentStay.hrefLabel}
                  <ChevronRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-2 text-[13px]">
              <p className="font-semibold text-ink">
                No current or upcoming stay
              </p>
              <p className="text-ink-muted">
                Last departure {formatGuestDate(guest.lastDeparture)}
              </p>
            </div>
          )}
        </article>
      </section>

      <section className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-sm font-bold text-ink">Reservation history</h3>
          <select
            value={outcome}
            onChange={(event) =>
              onOutcomeChange(event.target.value as OutcomeFilter)
            }
            className="h-9 rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none focus:border-brand-500"
            aria-label="Filter by outcome"
          >
            <option value="all">All outcomes</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Checked-in">Checked-in</option>
            <option value="Partial check-in">Partial check-in</option>
            <option value="Checked-out">Checked-out</option>
            <option value="No-show">No-show</option>
            <option value="Cancelled">Cancelled</option>
            <option value="Upcoming">Upcoming</option>
          </select>
        </div>

        {!guest.historyAvailable ? (
          <div className="m-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-4">
            <p className="text-sm font-semibold text-amber-900">
              Reservation history unavailable
            </p>
            <p className="mt-1 text-[13px] leading-5 text-amber-800">
              Guest information is verified. Reservation history and visit
              totals cannot be confirmed right now.
            </p>
            <button
              type="button"
              className={cn(
                buttonClasses({
                  size: "sm",
                  className: "mt-3 h-9 px-4 text-[13px]",
                }),
              )}
              onClick={() => window.location.reload()}
            >
              Try again
            </button>
          </div>
        ) : filteredReservations.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <p className="text-sm font-semibold text-ink">
              No matching reservations
            </p>
            <button
              type="button"
              onClick={() => onOutcomeChange("all")}
              className="mt-3 text-[13px] font-semibold text-brand-600 hover:text-brand-700"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <>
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
                  {filteredReservations.map((item) => (
                    <tr key={item.reference} className="border-t border-line">
                      <td className="px-4 py-3 font-semibold text-ink">
                        {item.reference}
                      </td>
                      <td className="px-4 py-3 text-ink">
                        {formatBookedRange(item.bookedFrom, item.bookedTo)}
                      </td>
                      <td className="px-4 py-3 text-ink">{item.source}</td>
                      <td className="px-4 py-3 text-ink">{item.relationship}</td>
                      <td className="px-4 py-3 text-ink">{item.accommodation}</td>
                      <td className="px-4 py-3">
                        <ReservationStatusBadge value={item.status} />
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/properties/${propertyId}/reservations/${item.reference}`}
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
            <p className="border-t border-line px-4 py-3 text-[12px] text-ink-muted">
              {guest.associatedReservations} associated reservations ·{" "}
              {guest.visits} actual visits · {guest.completedStays} completed
              stays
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
            {guest.notes.length ? "View notes" : "Add note"}
          </button>
        </div>
        {guest.notes.length === 0 ? (
          <p className="text-[13px] text-ink-muted">No internal notes yet.</p>
        ) : (
          <ul className="space-y-3">
            {guest.notes.slice(0, 2).map((note) => (
              <li key={note.id} className="rounded-lg bg-canvas/50 px-3 py-3">
                <p className="text-[13px] text-ink">{note.body}</p>
                <p className="mt-1 text-[11px] text-ink-muted">
                  {note.author} · {note.role}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </GuestsPageFrame>
  );
}
