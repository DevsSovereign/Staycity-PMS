"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { CalendarStay } from "@/lib/api/reservations";
import { useReservationHref } from "@/lib/hooks/use-reservation-href";
import { formatDateRange, parseDateKey } from "@/lib/utils/dates";
import { sourceLabel } from "../format";
import { StatusBadge } from "../status-badge";
import { stayStatusLabel } from "./stay-utils";

export function stayRange(stay: CalendarStay) {
  return `${formatDateRange(
    parseDateKey(stay.from),
    parseDateKey(stay.until),
  )} · ${stay.nights} ${stay.nights === 1 ? "night" : "nights"}`;
}

export function StayDetails({
  stay,
  roomType,
}: {
  stay: CalendarStay;
  roomType: string;
}) {
  const reservationHref = useReservationHref();
  const rows = [
    { label: "Stay", value: stayRange(stay) },
    { label: "Room type", value: roomType },
    { label: "Source", value: sourceLabel(stay.source, stay.sourceLabel) },
    { label: "Room", value: stay.room?.identifier ?? "Assigned at check-in" },
  ];

  return (
    <div className="p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-ink">
            {stay.guestName}
          </p>
          <p className="text-xs font-semibold text-brand-600">
            {stay.reference}
          </p>
        </div>
        <StatusBadge status={stayStatusLabel(stay)} />
      </div>
      <dl className="mt-3 flex flex-col gap-1.5 border-t border-line pt-3 text-xs">
        {rows.map((row) => (
          <div key={row.label} className="flex justify-between gap-4">
            <dt className="text-ink-muted">{row.label}</dt>
            <dd className="text-right font-semibold text-ink">{row.value}</dd>
          </div>
        ))}
      </dl>
      <Link
        href={reservationHref(stay.reservationId)}
        className="mt-3 flex items-center justify-center gap-1.5 rounded-lg border border-line py-2 text-xs font-semibold text-brand-600 transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
      >
        View reservation
        <ArrowRight className="size-3.5" />
      </Link>
    </div>
  );
}
