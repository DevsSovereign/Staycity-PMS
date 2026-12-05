"use client";

import Link from "next/link";
import { BedDouble, LogIn, LogOut, type LucideIcon } from "lucide-react";
import { getOptionLabel, type Reservation } from "@/lib/data/reservations";
import type { RoomTypeAvailability } from "@/lib/data/room-types";
import { useReservationHref } from "@/lib/hooks/use-reservation-href";
import { cn } from "@/lib/utils/cn";
import { formatDayHeader, isSameDay, parseDateKey } from "@/lib/utils/dates";
import { StatusBadge } from "../status-badge";
import { stayNights } from "./stay-details";
import { occupiesNight } from "./stay-utils";

type DayAgendaProps = {
  day: Date;
  roomTypes: RoomTypeAvailability[];
  reservations: Reservation[];
};

type Lane = {
  title: string;
  icon: LucideIcon;
  empty: string;
  stays: Reservation[];
  detail: (reservation: Reservation) => string;
};

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

export function DayAgenda({ day, roomTypes, reservations }: DayAgendaProps) {
  const reservationHref = useReservationHref();
  const isArrival = (reservation: Reservation) =>
    isSameDay(parseDateKey(reservation.checkIn), day);
  const isDeparture = (reservation: Reservation) =>
    isSameDay(parseDateKey(reservation.checkOut), day);

  const lanes: Lane[] = [
    {
      title: "Arriving",
      icon: LogIn,
      empty: "No arrivals",
      stays: reservations.filter(isArrival),
      detail: (reservation) =>
        `Check-in · ${plural(stayNights(reservation), "night", "nights")}`,
    },
    {
      title: "In house",
      icon: BedDouble,
      empty: "No guests staying over",
      stays: reservations.filter(
        (reservation) =>
          occupiesNight(reservation, day) && !isArrival(reservation),
      ),
      detail: (reservation) =>
        `Checks out ${formatDayHeader(parseDateKey(reservation.checkOut))}`,
    },
    {
      title: "Departing",
      icon: LogOut,
      empty: "No departures",
      stays: reservations.filter(isDeparture),
      detail: (reservation) =>
        `Check-out · arrived ${formatDayHeader(parseDateKey(reservation.checkIn))}`,
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {roomTypes.map((roomType) => {
          const booked = reservations
            .filter(
              (reservation) =>
                reservation.roomType === roomType.id &&
                occupiesNight(reservation, day),
            )
            .reduce((sum, reservation) => sum + reservation.rooms, 0);
          const free = Math.max(roomType.totalRooms - booked, 0);
          return (
            <div
              key={roomType.id}
              className="rounded-xl border border-line bg-surface px-4 py-3"
            >
              <p className="text-xs text-ink-muted">{roomType.name}</p>
              <p className="mt-0.5 text-sm font-bold text-ink">
                <span className={free > 0 ? "text-success" : "text-ink-subtle"}>
                  {free > 0 ? `${free} free` : "Full"}
                </span>
                <span className="font-normal text-ink-muted">
                  {" "}
                  of {roomType.totalRooms} tonight
                </span>
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {lanes.map(({ title, icon: Icon, empty, stays, detail }) => (
          <section
            key={title}
            aria-label={title}
            className="rounded-xl border border-line bg-surface"
          >
            <header className="flex items-center justify-between border-b border-line px-4 py-3">
              <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
                <Icon className="size-4 text-brand-500" strokeWidth={1.75} />
                {title}
              </h3>
              <span className="rounded-full bg-[#f2f4f7] px-2 py-0.5 text-xs font-semibold text-ink-muted">
                {stays.length}
              </span>
            </header>
            {stays.length ? (
              <ul className="divide-y divide-line">
                {stays.map((reservation) => (
                  <li key={reservation.reference} className="px-4 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-bold text-ink">
                          {reservation.guest}
                        </p>
                        <p className="text-xs text-ink-muted">
                          <Link
                            href={reservationHref(reservation.reference)}
                            className="rounded font-semibold text-brand-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
                          >
                            {reservation.reference}
                          </Link>{" "}
                          · {reservation.rooms} ×{" "}
                          {getOptionLabel("roomType", reservation.roomType)}
                        </p>
                      </div>
                      <StatusBadge status={reservation.status} />
                    </div>
                    <p className="mt-1.5 text-xs text-ink-subtle">
                      {detail(reservation)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p
                className={cn(
                  "px-4 py-8 text-center text-[13px] text-ink-muted",
                )}
              >
                {empty}
              </p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
