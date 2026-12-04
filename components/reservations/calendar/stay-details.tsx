import { getOptionLabel, type Reservation } from "@/lib/data/reservations";
import { daysBetween, formatDateRange, parseDateKey } from "@/lib/utils/dates";
import { StatusBadge } from "../status-badge";

export function stayNights(reservation: Reservation) {
  return daysBetween(
    parseDateKey(reservation.checkIn),
    parseDateKey(reservation.checkOut),
  );
}

export function stayRange(reservation: Reservation) {
  const nights = stayNights(reservation);
  return `${formatDateRange(
    parseDateKey(reservation.checkIn),
    parseDateKey(reservation.checkOut),
  )} · ${nights} ${nights === 1 ? "night" : "nights"}`;
}

export function StayDetails({ reservation }: { reservation: Reservation }) {
  const rows = [
    { label: "Stay", value: stayRange(reservation) },
    {
      label: "Room type",
      value: `${reservation.rooms} × ${getOptionLabel("roomType", reservation.roomType)}`,
    },
    {
      label: "Source",
      value: getOptionLabel("bookingSource", reservation.bookingSource),
    },
    { label: "Payment", value: getOptionLabel("payment", reservation.payment) },
  ];

  return (
    <div className="p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-ink">
            {reservation.guest}
          </p>
          <p className="text-xs font-semibold text-brand-600">
            {reservation.reference}
          </p>
        </div>
        <StatusBadge status={reservation.status} />
      </div>
      <dl className="mt-3 flex flex-col gap-1.5 border-t border-line pt-3 text-xs">
        {rows.map((row) => (
          <div key={row.label} className="flex justify-between gap-4">
            <dt className="text-ink-muted">{row.label}</dt>
            <dd className="text-right font-semibold text-ink">{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
