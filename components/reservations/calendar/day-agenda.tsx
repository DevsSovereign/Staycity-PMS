"use client";

import Link from "next/link";
import { BedDouble, LogIn, LogOut, type LucideIcon } from "lucide-react";
import type { CalendarStay, ReservationCalendar } from "@/lib/api/reservations";
import { useReservationHref } from "@/lib/hooks/use-reservation-href";
import { cn } from "@/lib/utils/cn";
import { formatDayHeader, isSameDay, parseDateKey } from "@/lib/utils/dates";
import { StatusBadge } from "../status-badge";
import {
  freeOn,
  occupiesNight,
  stayStatusLabel,
  type AvailabilityIndex,
} from "./stay-utils";

type DayAgendaProps = {
  day: Date;
  rows: ReservationCalendar["rows"];
  availability: AvailabilityIndex | null;
};

type AgendaStay = CalendarStay & { roomType: string };

type Lane = {
  title: string;
  icon: LucideIcon;
  empty: string;
  stays: AgendaStay[];
  detail: (stay: AgendaStay) => string;
};

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

export function DayAgenda({ day, rows, availability }: DayAgendaProps) {
  const reservationHref = useReservationHref();
  const stays: AgendaStay[] = rows.flatMap((row) =>
    row.stays.map((stay) => ({ ...stay, roomType: row.name })),
  );
  const isArrival = (stay: AgendaStay) =>
    isSameDay(parseDateKey(stay.from), day);
  const isDeparture = (stay: AgendaStay) =>
    isSameDay(parseDateKey(stay.until), day);

  const lanes: Lane[] = [
    {
      title: "Arriving",
      icon: LogIn,
      empty: "No arrivals",
      stays: stays.filter(isArrival),
      detail: (stay) => `Check-in · ${plural(stay.nights, "night", "nights")}`,
    },
    {
      title: "In house",
      icon: BedDouble,
      empty: "No guests staying over",
      stays: stays.filter(
        (stay) => occupiesNight(stay, day) && !isArrival(stay),
      ),
      detail: (stay) =>
        `Checks out ${formatDayHeader(parseDateKey(stay.until))}`,
    },
    {
      title: "Departing",
      icon: LogOut,
      empty: "No departures",
      stays: stays.filter(isDeparture),
      detail: (stay) =>
        `Check-out · arrived ${formatDayHeader(parseDateKey(stay.from))}`,
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {rows.map((roomType) => {
          const summary = freeOn(availability, roomType.offerId, day);
          return (
            <div
              key={roomType.offerId}
              className="rounded-xl border border-line bg-surface px-4 py-3"
            >
              <p className="text-xs text-ink-muted">{roomType.name}</p>
              {summary ? (
                <p className="mt-0.5 text-sm font-bold text-ink">
                  <span
                    className={
                      summary.sellable > 0 ? "text-success" : "text-ink-subtle"
                    }
                  >
                    {summary.sellable > 0 ? `${summary.sellable} free` : "Full"}
                  </span>
                  <span className="font-normal text-ink-muted">
                    {" "}
                    of {summary.registered} tonight
                  </span>
                </p>
              ) : (
                <p className="mt-0.5 text-sm font-bold text-ink-subtle">—</p>
              )}
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {lanes.map(({ title, icon: Icon, empty, stays: laneStays, detail }) => (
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
                {laneStays.length}
              </span>
            </header>
            {laneStays.length ? (
              <ul className="divide-y divide-line">
                {laneStays.map((stay) => (
                  <li key={stay.stayId} className="px-4 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-bold text-ink">
                          {stay.guestName}
                        </p>
                        <p className="text-xs text-ink-muted">
                          <Link
                            href={reservationHref(stay.reservationId)}
                            className="rounded font-semibold text-brand-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
                          >
                            {stay.reference}
                          </Link>{" "}
                          · {stay.roomType}
                          {stay.room ? ` · ${stay.room.identifier}` : ""}
                        </p>
                      </div>
                      <StatusBadge status={stayStatusLabel(stay)} />
                    </div>
                    <p className="mt-1.5 text-xs text-ink-subtle">
                      {detail(stay)}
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
