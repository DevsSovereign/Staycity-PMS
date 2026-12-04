import { parseDateKey } from "@/lib/utils/dates";
import type {
  DateFilter,
  FilterValues,
  Reservation,
  ReservationTabId,
} from "./reservations";

type ReservationQuery = {
  tab: ReservationTabId;
  search: string;
  dates: DateFilter | null;
  filters: FilterValues;
  sort: string;
};

const dateField = {
  "check-in": "checkIn",
  "check-out": "checkOut",
  "date-added": "bookedOn",
} as const;

const sorters: Record<string, (a: Reservation, b: Reservation) => number> = {
  newest: (a, b) => b.reference.localeCompare(a.reference),
  oldest: (a, b) => a.reference.localeCompare(b.reference),
  "earliest-check-in": (a, b) => a.checkIn.localeCompare(b.checkIn),
  "latest-check-in": (a, b) => b.checkIn.localeCompare(a.checkIn),
};

export function queryReservations(
  reservations: Reservation[],
  { tab, search, dates, filters, sort }: ReservationQuery,
) {
  const term = search.trim().toLowerCase();

  return reservations
    .filter((reservation) => {
      if (tab !== "all" && reservation.status !== tab) return false;
      if (
        term &&
        !reservation.guest.toLowerCase().includes(term) &&
        !reservation.reference.toLowerCase().includes(term)
      ) {
        return false;
      }
      if (
        filters.bookingSource &&
        reservation.bookingSource !== filters.bookingSource
      ) {
        return false;
      }
      if (filters.roomType && reservation.roomType !== filters.roomType) {
        return false;
      }
      if (filters.payment && reservation.payment !== filters.payment) {
        return false;
      }
      if (dates) {
        const date = parseDateKey(reservation[dateField[dates.basis]]);
        if (date < dates.start || date > dates.end) return false;
      }
      return true;
    })
    .sort(sorters[sort] ?? sorters.newest);
}
