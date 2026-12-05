import {
  getPropertyGuests,
  getReservations,
  type Reservation,
  type ReservationStatus,
} from "./reservations";
import { getRoomTypes } from "./room-types";
import {
  addDays,
  daysBetween,
  parseDateKey,
  toDateKey,
} from "@/lib/utils/dates";

export const taxRate = 0.075;

const vipGuests = new Set(["Amara Okafor", "Mariam Yusuf", "Daniel Adebayo"]);

const onlineSources = new Set<Reservation["bookingSource"]>([
  "marketplace",
  "website",
  "booking-com",
]);

const roomNumberBase: Record<string, number> = {
  "standard-queen": 101,
  "deluxe-king": 201,
  "executive-suite": 301,
};

export type Payment = {
  label: string;
  date: string;
  time: string;
  method: string;
  amount: number;
};

export type ReservationDetails = Reservation & {
  email: string;
  countryCode: string;
  phone: string;
  country: string;
  vip: boolean;
  adults: number;
  children: number;
  entryMethod: string;
  specialRequests: string;
  createdTime: string;
  createdBy: string;
  payments: Payment[];
};

export function priceStay(nightlyRate: number, nights: number, rooms: number) {
  const roomCharges = nightlyRate * nights * rooms;
  const taxes = Math.round(roomCharges * taxRate);
  return { roomCharges, taxes, total: roomCharges + taxes };
}

export function getRoomOptions(roomTypeId: string, totalRooms: number) {
  const base = roomNumberBase[roomTypeId] ?? 101;
  return Array.from(
    { length: totalRooms },
    (_, index) => `Room ${base + index}`,
  );
}

function timeFromSeed(seed: number, baseHour: number, spread: number) {
  const hours = baseHour + (seed % spread);
  const minutes = (seed * 7) % 60;
  const period = hours < 12 ? "AM" : "PM";
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${period}`;
}

export function formatPhone(countryCode: string, phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  const groups = [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6)];
  return `${countryCode} ${groups.filter(Boolean).join(" ")}`;
}

export function getReservationDetails(
  propertyId: string,
  reference: string,
): ReservationDetails | null {
  const reservation = getReservations(propertyId).find(
    (item) => item.reference.toLowerCase() === reference.toLowerCase(),
  );
  if (!reservation) return null;

  const seed = Number(reservation.reference.replace(/\D/g, ""));
  const guest = getPropertyGuests(propertyId).find(
    (item) => item.name === reservation.guest,
  );
  const roomType = getRoomTypes(propertyId).find(
    (item) => item.id === reservation.roomType,
  );
  const nights = daysBetween(
    parseDateKey(reservation.checkIn),
    parseDateKey(reservation.checkOut),
  );
  const { total } = priceStay(
    roomType?.nightlyRate ?? 0,
    nights,
    reservation.rooms,
  );
  const online = onlineSources.has(reservation.bookingSource);
  const paymentTime = timeFromSeed(seed + 3, 9, 9);

  const payments: Payment[] =
    reservation.payment === "fully-paid" ||
    reservation.payment === "refund-pending"
      ? [
          {
            label: "Payment received",
            date: reservation.bookedOn,
            time: paymentTime,
            method: online ? "Card" : "Bank transfer",
            amount: total,
          },
        ]
      : reservation.payment === "deposit-paid"
        ? [
            {
              label: "Deposit received",
              date: reservation.bookedOn,
              time: paymentTime,
              method: "Bank transfer",
              amount: Math.round(total / 2000) * 1000,
            },
          ]
        : [];

  return {
    ...reservation,
    email: guest?.email ?? "",
    countryCode: "+234",
    phone: guest?.phone ?? "",
    country: "Nigeria",
    vip: vipGuests.has(reservation.guest),
    adults: reservation.rooms * 2,
    children: 0,
    entryMethod: online ? "Online booking" : "Manual Entry",
    specialRequests: seed % 3 === 0 ? "Late check-in" : "-",
    createdTime: timeFromSeed(seed, 8, 10),
    createdBy: online ? "Guest" : "Front Desk",
    payments,
  };
}

export type TimelineEvent = {
  title: string;
  detail: string;
  upcoming: boolean;
};

export type Stamp = { date: string; time: string; note?: string };

export type LogEntry = { title: string; stamp: Stamp; suffix: string };

export type ActionStamps = Partial<
  Record<Exclude<ReservationStatus, "confirmed">, Stamp>
>;

export function buildTimeline(
  details: ReservationDetails,
  status: ReservationStatus,
  stamps: ActionStamps,
  log: LogEntry[],
  format: (key: string) => string,
  money: (amount: number) => string,
): TimelineEvent[] {
  const defaults: Required<ActionStamps> = {
    "checked-in": { date: details.checkIn, time: "2:00 PM" },
    "checked-out": { date: details.checkOut, time: "11:30 AM" },
    cancelled: { date: details.bookedOn, time: "4:30 PM" },
    "no-show": {
      date: toDateKey(addDays(parseDateKey(details.checkIn), 1)),
      time: "12:15 AM",
    },
  };
  const at = (key: keyof ActionStamps) => stamps[key] ?? defaults[key];
  const event = (
    title: string,
    { date, time, note }: Stamp,
    suffix = "",
    upcoming = false,
  ): TimelineEvent => ({
    title,
    detail: `${format(date)} · ${time}${suffix}${note ? ` · ${note}` : ""}`,
    upcoming,
  });

  const events = [
    event(
      "Reservation created",
      { date: details.bookedOn, time: details.createdTime },
      ` by ${details.createdBy}`,
    ),
    ...details.payments.map((payment) =>
      event(payment.label, payment, ` · ${money(payment.amount)}`),
    ),
    ...log.map((entry) => event(entry.title, entry.stamp, entry.suffix)),
  ];

  const checkInPending = event(
    "Check-in pending",
    { date: details.checkIn, time: "2:00 PM" },
    "",
    true,
  );
  const checkedIn = event("Checked in", at("checked-in"));

  const byStatus: Record<ReservationStatus, TimelineEvent[]> = {
    confirmed: [checkInPending],
    "checked-in": [
      checkedIn,
      event(
        "Check-out pending",
        { date: details.checkOut, time: "12:00 PM" },
        "",
        true,
      ),
    ],
    "checked-out": [checkedIn, event("Checked out", at("checked-out"))],
    cancelled: [event("Reservation cancelled", at("cancelled"))],
    "no-show": [event("Marked no-show", at("no-show"))],
  };

  return [...events, ...byStatus[status]];
}

export type GuestInfo = {
  name: string;
  email: string;
  countryCode: string;
  phone: string;
};

export type StayInfo = {
  checkIn: string;
  checkOut: string;
  roomType: Reservation["roomType"];
  rooms: number;
  adults: number;
  children: number;
};

export function formatGuests(adults: number, children: number) {
  const parts = [`${adults} ${adults === 1 ? "adult" : "adults"}`];
  if (children)
    parts.push(`${children} ${children === 1 ? "child" : "children"}`);
  return parts.join(", ");
}
