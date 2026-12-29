"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { humanize } from "@/lib/api/labels";
import type { OfferOption, ReservationRecord } from "@/lib/api/reservations";
import { useReservationHref } from "@/lib/hooks/use-reservation-href";
import { useToday } from "@/lib/hooks/use-today";
import { cn } from "@/lib/utils/cn";
import {
  formatKey,
  formatMoney,
  nightsBetween,
  offerSummary,
  sourceLabel,
} from "./format";
import { RowActions } from "./row-actions";
import { StatusBadge } from "./status-badge";

const reservationColumns = [
  "Reference",
  "Guest",
  "Room type",
  "Check-in",
  "Check-out",
  "Nights",
  "Booking source",
  "Payment",
  "Status",
] as const;

type ReservationsTableProps = {
  reservations: ReservationRecord[];
  offers: OfferOption[];
  empty: ReactNode;
};

const cell = "px-4 py-3.5 whitespace-nowrap";

function paymentStatus(reservation: ReservationRecord) {
  const { totalAmount, paidAmount, balance } = reservation;
  if (totalAmount === null && paidAmount === null && balance === null) {
    return reservation.paymentTerm ? humanize(reservation.paymentTerm) : "—";
  }
  if ((balance ?? 0) <= 0) return "Paid";
  return (paidAmount ?? 0) > 0 ? "Part paid" : "Unpaid";
}
const mutedCell = cn(cell, "text-ink-muted");
const subText = "block text-[11px]";

export function ReservationsTable({
  reservations,
  offers,
  empty,
}: ReservationsTableProps) {
  const today = useToday();
  const reservationHref = useReservationHref();

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1040px] text-left text-[13px]">
          <thead className="bg-[#f2f4f7]">
            <tr>
              {reservationColumns.map((column) => (
                <th
                  key={column}
                  scope="col"
                  className="h-12 px-4 text-xs font-semibold whitespace-nowrap text-ink"
                >
                  {column}
                </th>
              ))}
              <th scope="col" className="w-12">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {reservations.length ? (
              reservations.map((reservation) => {
                const arrivesToday =
                  reservation.status === "CONFIRMED" &&
                  reservation.checkInDate === today;
                const roomCount =
                  reservation.roomCount ?? reservation.stays.length;
                const roomTypes =
                  reservation.roomTypes.join(", ") ||
                  offerSummary(reservation.stays, offers);
                const nights =
                  reservation.nights ??
                  (reservation.checkInDate && reservation.checkOutDate
                    ? nightsBetween(
                        reservation.checkInDate,
                        reservation.checkOutDate,
                      )
                    : null);
                const balanceDue =
                  reservation.balance !== null && reservation.balance > 0;

                return (
                  <tr
                    key={reservation.id || reservation.reference}
                    className="border-t border-line transition-colors hover:bg-canvas"
                  >
                    <td className={cn(cell, "font-semibold text-brand-600")}>
                      {reservation.id ? (
                        <Link
                          href={reservationHref(reservation.id)}
                          className="rounded hover:text-brand-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
                        >
                          {reservation.reference}
                        </Link>
                      ) : (
                        reservation.reference
                      )}
                    </td>
                    <td className={cn(cell, "font-semibold text-ink")}>
                      {reservation.leadGuestName}
                    </td>
                    <td className={cn(cell, "text-ink")}>
                      {roomTypes || "—"}
                      {roomCount > 1 ? (
                        <span className={cn(subText, "text-ink-subtle")}>
                          {roomCount} rooms
                        </span>
                      ) : null}
                    </td>
                    <td className={mutedCell}>
                      {formatKey(reservation.checkInDate)}
                      {arrivesToday ? (
                        <span
                          className={cn(
                            subText,
                            "font-semibold text-brand-600",
                          )}
                        >
                          Arrives today
                        </span>
                      ) : null}
                    </td>
                    <td className={mutedCell}>
                      {formatKey(reservation.checkOutDate)}
                    </td>
                    <td className={mutedCell}>{nights ?? "—"}</td>
                    <td className={mutedCell}>
                      {sourceLabel(reservation.source, reservation.sourceLabel)}
                    </td>
                    <td className={mutedCell}>
                      {paymentStatus(reservation)}
                      {balanceDue ? (
                        <span className={cn(subText, "text-ink-subtle")}>
                          Balance{" "}
                          {formatMoney(
                            reservation.balance,
                            reservation.currency,
                          )}
                        </span>
                      ) : null}
                    </td>
                    <td className={cell}>
                      <StatusBadge
                        status={
                          reservation.noShow ? "NO_SHOW" : reservation.status
                        }
                        label={
                          reservation.noShow ? null : reservation.statusLabel
                        }
                      />
                    </td>
                    <td className="pr-3 text-right">
                      <RowActions reservation={reservation} />
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={reservationColumns.length + 1}>{empty}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
