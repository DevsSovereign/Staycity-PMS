import type { Reservation, ReservationStatus } from "@/lib/data/reservations";
import { parseDateKey } from "@/lib/utils/dates";

export const barTones: Record<ReservationStatus, string> = {
  confirmed: "border-brand-500 bg-brand-50",
  "checked-in": "border-success bg-success-50",
  "checked-out": "border-ink-placeholder bg-[#f2f4f7] text-ink-muted",
  cancelled: "border-danger bg-[#fdecec]",
  "no-show": "border-[#b45309] bg-[#fef6e7]",
};

export const calendarStatuses: ReservationStatus[] = [
  "confirmed",
  "checked-in",
  "checked-out",
];

export function isOnCalendar(reservation: Reservation) {
  return calendarStatuses.includes(reservation.status);
}

export function occupiesNight(reservation: Reservation, night: Date) {
  return (
    parseDateKey(reservation.checkIn) <= night &&
    parseDateKey(reservation.checkOut) > night
  );
}
