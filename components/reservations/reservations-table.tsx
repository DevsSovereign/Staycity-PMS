"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  getOptionLabel,
  reservationColumns,
  type Reservation,
} from "@/lib/data/reservations";
import { useReservationHref } from "@/lib/hooks/use-reservation-href";
import { useToday } from "@/lib/hooks/use-today";
import { cn } from "@/lib/utils/cn";
import { daysBetween, formatDate, parseDateKey } from "@/lib/utils/dates";
import { RowActions } from "./row-actions";
import { StatusBadge } from "./status-badge";

type ReservationsTableProps = {
  reservations: Reservation[];
  empty: ReactNode;
};

const cell = "px-4 py-3.5 whitespace-nowrap";
const mutedCell = cn(cell, "text-ink-muted");
const subText = "block text-[11px]";

export function ReservationsTable({
  reservations,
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
                const checkIn = parseDateKey(reservation.checkIn);
                const checkOut = parseDateKey(reservation.checkOut);
                const arrivesToday =
                  reservation.status === "confirmed" &&
                  reservation.checkIn === today;

                return (
                  <tr
                    key={reservation.reference}
                    className="border-t border-line transition-colors hover:bg-canvas"
                  >
                    <td className={cn(cell, "font-semibold text-brand-600")}>
                      <Link
                        href={reservationHref(reservation.reference)}
                        className="rounded hover:text-brand-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
                      >
                        {reservation.reference}
                      </Link>
                    </td>
                    <td className={cn(cell, "font-semibold text-ink")}>
                      {reservation.guest}
                    </td>
                    <td className={cn(cell, "text-ink")}>
                      {getOptionLabel("roomType", reservation.roomType)}
                      {reservation.rooms > 1 ? (
                        <span className={cn(subText, "text-ink-subtle")}>
                          {reservation.rooms} rooms
                        </span>
                      ) : null}
                    </td>
                    <td className={mutedCell}>
                      {formatDate(checkIn)}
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
                    <td className={mutedCell}>{formatDate(checkOut)}</td>
                    <td className={mutedCell}>
                      {daysBetween(checkIn, checkOut)}
                    </td>
                    <td className={mutedCell}>
                      {getOptionLabel(
                        "bookingSource",
                        reservation.bookingSource,
                      )}
                    </td>
                    <td className={mutedCell}>
                      {getOptionLabel("payment", reservation.payment)}
                    </td>
                    <td className={cell}>
                      <StatusBadge status={reservation.status} />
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
