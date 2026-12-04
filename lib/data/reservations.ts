export type FilterOption = {
  value: string;
  label: string;
};

export const reservationTabs = [
  { id: "all", label: "All reservations" },
  { id: "confirmed", label: "Confirmed" },
  { id: "checked-in", label: "Checked in" },
  { id: "checked-out", label: "Checked out" },
  { id: "cancelled", label: "Cancelled" },
  { id: "no-show", label: "No-show" },
] as const;

export type ReservationTabId = (typeof reservationTabs)[number]["id"];

export const reservationColumns = [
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

export const dateBases = [
  { value: "check-in", label: "Check-in" },
  { value: "check-out", label: "Check-out" },
  { value: "date-added", label: "Date added" },
] as const satisfies readonly FilterOption[];

export type DateBasis = (typeof dateBases)[number]["value"];

export const sortOptions: FilterOption[] = [
  { value: "newest", label: "Newest added" },
  { value: "oldest", label: "Oldest added" },
  { value: "earliest-check-in", label: "Earliest check-in" },
  { value: "latest-check-in", label: "Latest check-in" },
];

export const filterGroups = [
  {
    key: "bookingSource",
    label: "Booking source",
    chipLabel: "Source",
    allLabel: "All booking sources",
    options: [
      { value: "marketplace", label: "StayCity Marketplace" },
      { value: "phone", label: "Phone booking" },
      { value: "walk-in", label: "Walk-in" },
      { value: "website", label: "Property website" },
      { value: "booking-com", label: "Booking.com" },
    ],
  },
  {
    key: "roomType",
    label: "Room type",
    chipLabel: "Room type",
    allLabel: "All room types",
    options: [
      { value: "standard-queen", label: "Standard Queen" },
      { value: "deluxe-king", label: "Deluxe King" },
      { value: "executive-suite", label: "Executive Suite" },
    ],
  },
  {
    key: "payment",
    label: "Payment status",
    chipLabel: "Payment",
    allLabel: "All payment statuses",
    options: [
      { value: "fully-paid", label: "Fully paid" },
      { value: "deposit-paid", label: "Deposit paid" },
      { value: "pay-on-arrival", label: "Pay on arrival" },
      { value: "refund-pending", label: "Refund pending" },
      { value: "no-refund-due", label: "No refund due" },
    ],
  },
] as const satisfies readonly {
  key: string;
  label: string;
  chipLabel: string;
  allLabel: string;
  options: readonly FilterOption[];
}[];

export type FilterGroupKey = (typeof filterGroups)[number]["key"];

export type FilterValues = Record<FilterGroupKey, string | null>;

export type DateFilter = {
  basis: DateBasis;
  start: Date;
  end: Date;
};

type OptionValue<K extends FilterGroupKey> = Extract<
  (typeof filterGroups)[number],
  { key: K }
>["options"][number]["value"];

export function getOptionLabel(key: FilterGroupKey, value: string) {
  return (
    filterGroups
      .find((group) => group.key === key)
      ?.options.find((option) => option.value === value)?.label ?? value
  );
}

export type ReservationStatus = Exclude<ReservationTabId, "all">;

export type Reservation = {
  reference: string;
  guest: string;
  roomType: OptionValue<"roomType">;
  rooms: number;
  checkIn: string;
  checkOut: string;
  bookingSource: OptionValue<"bookingSource">;
  payment: OptionValue<"payment">;
  status: ReservationStatus;
  bookedOn: string;
};

type Row = [
  number,
  string,
  Reservation["roomType"],
  string,
  string,
  Reservation["bookingSource"],
  Reservation["payment"],
  ReservationStatus,
  string,
  number?,
];

const oceanviewRows: Row[] = [
  [
    1046,
    "Amara Okafor",
    "deluxe-king",
    "2026-12-04",
    "2026-12-07",
    "marketplace",
    "fully-paid",
    "confirmed",
    "2026-12-03",
  ],
  [
    1045,
    "Ifeoma Eze",
    "standard-queen",
    "2026-12-01",
    "2026-12-03",
    "phone",
    "deposit-paid",
    "confirmed",
    "2026-11-30",
    2,
  ],
  [
    1044,
    "Daniel Adebayo",
    "executive-suite",
    "2026-12-01",
    "2026-12-02",
    "walk-in",
    "fully-paid",
    "checked-in",
    "2026-11-30",
  ],
  [
    1043,
    "Zainab Bello",
    "deluxe-king",
    "2026-12-05",
    "2026-12-07",
    "website",
    "pay-on-arrival",
    "confirmed",
    "2026-11-29",
  ],
  [
    1042,
    "Tobi Adeyemi",
    "standard-queen",
    "2026-12-03",
    "2026-12-05",
    "booking-com",
    "pay-on-arrival",
    "confirmed",
    "2026-11-28",
  ],
  [
    1041,
    "Mariam Yusuf",
    "deluxe-king",
    "2026-11-30",
    "2026-12-02",
    "marketplace",
    "fully-paid",
    "checked-in",
    "2026-11-27",
  ],
  [
    1040,
    "Chinonso Obi",
    "standard-queen",
    "2026-11-27",
    "2026-11-30",
    "phone",
    "fully-paid",
    "checked-out",
    "2026-11-25",
  ],
  [
    1039,
    "Bola Ibrahim",
    "executive-suite",
    "2026-12-05",
    "2026-12-08",
    "marketplace",
    "refund-pending",
    "cancelled",
    "2026-11-24",
  ],
  [
    1038,
    "Nneoma Okoro",
    "deluxe-king",
    "2026-11-29",
    "2026-12-01",
    "website",
    "fully-paid",
    "checked-out",
    "2026-11-23",
  ],
  [
    1037,
    "Femi Ajayi",
    "standard-queen",
    "2026-11-30",
    "2026-12-02",
    "marketplace",
    "no-refund-due",
    "no-show",
    "2026-11-22",
  ],
  [
    1036,
    "Kelechi Nwosu",
    "executive-suite",
    "2026-12-10",
    "2026-12-13",
    "booking-com",
    "deposit-paid",
    "confirmed",
    "2026-11-21",
  ],
  [
    1035,
    "Halima Sani",
    "deluxe-king",
    "2026-12-12",
    "2026-12-14",
    "marketplace",
    "fully-paid",
    "confirmed",
    "2026-11-20",
  ],
  [
    1034,
    "Emeka Okonkwo",
    "standard-queen",
    "2026-11-24",
    "2026-11-26",
    "walk-in",
    "fully-paid",
    "checked-out",
    "2026-11-20",
  ],
  [
    1033,
    "Funke Adebisi",
    "deluxe-king",
    "2026-12-18",
    "2026-12-22",
    "website",
    "deposit-paid",
    "confirmed",
    "2026-11-19",
    2,
  ],
  [
    1032,
    "Uche Eze",
    "standard-queen",
    "2026-11-22",
    "2026-11-23",
    "phone",
    "fully-paid",
    "checked-out",
    "2026-11-18",
  ],
  [
    1031,
    "Aisha Mohammed",
    "executive-suite",
    "2026-11-28",
    "2026-11-30",
    "booking-com",
    "refund-pending",
    "cancelled",
    "2026-11-17",
  ],
  [
    1030,
    "Segun Oladipo",
    "deluxe-king",
    "2026-12-20",
    "2026-12-24",
    "marketplace",
    "pay-on-arrival",
    "confirmed",
    "2026-11-16",
  ],
  [
    1029,
    "Chiamaka Nnadi",
    "standard-queen",
    "2026-11-20",
    "2026-11-22",
    "website",
    "fully-paid",
    "checked-out",
    "2026-11-15",
  ],
  [
    1028,
    "Musa Danjuma",
    "standard-queen",
    "2026-11-26",
    "2026-11-27",
    "phone",
    "no-refund-due",
    "no-show",
    "2026-11-14",
  ],
  [
    1027,
    "Yetunde Ogunleye",
    "executive-suite",
    "2026-12-24",
    "2026-12-27",
    "marketplace",
    "fully-paid",
    "confirmed",
    "2026-11-13",
  ],
  [
    1026,
    "Ibrahim Lawal",
    "deluxe-king",
    "2026-11-18",
    "2026-11-21",
    "walk-in",
    "fully-paid",
    "checked-out",
    "2026-11-12",
  ],
  [
    1025,
    "Ngozi Chukwu",
    "standard-queen",
    "2026-12-02",
    "2026-12-06",
    "booking-com",
    "deposit-paid",
    "checked-in",
    "2026-11-11",
  ],
  [
    1024,
    "Tunde Bakare",
    "deluxe-king",
    "2026-11-15",
    "2026-11-17",
    "website",
    "refund-pending",
    "cancelled",
    "2026-11-10",
  ],
  [
    1023,
    "Grace Etim",
    "executive-suite",
    "2026-11-14",
    "2026-11-16",
    "marketplace",
    "fully-paid",
    "checked-out",
    "2026-11-09",
  ],
];

const toReservation = ([
  id,
  guest,
  roomType,
  checkIn,
  checkOut,
  bookingSource,
  payment,
  status,
  bookedOn,
  rooms = 1,
]: Row): Reservation => ({
  reference: `RES-${id}`,
  guest,
  roomType,
  rooms,
  checkIn,
  checkOut,
  bookingSource,
  payment,
  status,
  bookedOn,
});

const reservationsByProperty: Record<string, Reservation[]> = {
  "oceanview-apartments": oceanviewRows.map(toReservation),
};

export function getReservations(propertyId: string) {
  return reservationsByProperty[propertyId] ?? [];
}

export type KnownGuest = {
  name: string;
  email: string;
  phone: string;
};

export function getPropertyGuests(propertyId: string): KnownGuest[] {
  const seen = new Set<string>();
  return getReservations(propertyId).flatMap(({ guest, reference }) => {
    if (seen.has(guest)) return [];
    seen.add(guest);
    return [
      {
        name: guest,
        email: `${guest.toLowerCase().replace(/\s+/g, ".")}@example.com`,
        phone: `803${reference.replace(/\D/g, "").padStart(7, "0")}`,
      },
    ];
  });
}

export function getNextReference(propertyId: string) {
  const numbers = getReservations(propertyId).map(({ reference }) =>
    Number(reference.replace(/\D/g, "")),
  );
  return `RES-${numbers.length ? Math.max(...numbers) + 1 : 1001}`;
}
