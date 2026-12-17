import { dayMonth, fullDay, naira, nightsOf, shiftKey } from "./front-desk";
import { parseDateKey } from "@/lib/utils/dates";

export type DepartureScenario =
  | "live"
  | "group"
  | "group-partial"
  | "maintenance-block"
  | "no-departures"
  | "load-error";

export type InHouseScenario =
  | "live"
  | "staying-guest"
  | "room-blocked"
  | "extended"
  | "empty"
  | "load-error";

export type RoomChangeOutcome =
  | "complete"
  | "no-rooms"
  | "not-eligible"
  | "interrupted"
  | "checked-out"
  | "no-permission";

export type LateCheckOutOutcome = "available" | "fee" | "unavailable" | "none";

export type ExtensionOutcome =
  | "complete"
  | "room-unavailable"
  | "no-rooms"
  | "availability-changed"
  | "interrupted";

export type GuestResponse = "awaiting" | "accepted" | "declined";

export type StayNotice =
  | { kind: "late"; time: string; from: string }
  | { kind: "extended"; checkOut: string; time: string }
  | {
      kind: "proposal";
      status: GuestResponse;
      checkOut: string;
      original: string;
      amount: number;
      paidBefore: number;
      sentAt: string;
      nights: number;
      seen: boolean;
    }
  | { kind: "unconfirmed"; requested: string; checks: number };

export type CheckOutOutcome =
  "complete" | "taken" | "payment-changed" | "stay-changed" | "interrupted";

export type DepartureRoom = {
  id: string;
  number: string;
  typeName: string;
  adults: number;
  checkedIn: boolean;
  checkedOut: boolean;
  blocked: boolean;
  checkOut: string | null;
  housekeeping: "clean" | "ready";
};

export type GuestRequest = {
  id: string;
  title: string;
  summary: string;
  details: string;
  department: string;
  room: string;
  status: "pending" | "completed" | "confirmed" | "awaiting" | "declined";
  createdAt: string;
  by: string;
};

export type StayPayment = {
  id: string;
  at: string;
  amount: number;
  method: string;
  reference: string;
  by: string;
};

export type StayActivity = {
  id: string;
  at: string;
  text: string;
  by: string;
  note?: string;
};

export type RoomChange = {
  roomId: string;
  from: string;
  to: string;
  checks: number;
};

export type Departure = {
  reference: string;
  guest: string;
  stayingGuest: string;
  email: string;
  phone: string;
  source: string;
  checkIn: string;
  checkOut: string;
  time: string;
  minutes: number;
  rooms: DepartureRoom[];
  suggested: string[] | null;
  accommodation: number;
  additional: number;
  taxes: number;
  received: number;
  deferred: { amount: number; due: string } | null;
  overdue: boolean;
  checkedInAt: string;
  checkedOutAt: string | null;
  checkedOutBy: string | null;
  unconfirmed: { checks: number } | null;
  unsettled: string | null;
  requests: GuestRequest[];
  payments: StayPayment[];
  activity: StayActivity[];
  roomChange: RoomChange | null;
  notice: StayNotice | null;
};

export type RoomState = {
  availability?: "available" | "occupied" | "maintenance";
  housekeeping?: "ready" | "dirty" | "clean" | "cleaning";
};

export type DepartureData = {
  date: string;
  departures: Departure[];
  unresolved: Departure[];
  inHouse: Departure[];
  roomStates: Record<string, RoomState>;
};

export type DepartureStatus =
  "pending" | "overdue" | "partial" | "checked-out" | "unconfirmed";

export const departureScenarios: {
  value: DepartureScenario;
  label: string;
}[] = [
  { value: "live", label: "Live departures" },
  { value: "group", label: "Group stay · fully paid" },
  { value: "group-partial", label: "Group stay · partially paid" },
  { value: "maintenance-block", label: "Room has maintenance block" },
  { value: "no-departures", label: "No departures scheduled" },
  { value: "load-error", label: "Unable to load departures" },
];

export const inHouseScenarios: { value: InHouseScenario; label: string }[] = [
  { value: "live", label: "Live in-house" },
  { value: "staying-guest", label: "Different staying guest" },
  { value: "room-blocked", label: "Current room maintenance blocked" },
  { value: "extended", label: "Room stay extended" },
  { value: "empty", label: "No guests in-house" },
  { value: "load-error", label: "Unable to load in-house guests" },
];

export const roomChangeOutcomes: {
  value: RoomChangeOutcome;
  label: string;
}[] = [
  { value: "complete", label: "Room change completes" },
  { value: "no-rooms", label: "No eligible rooms" },
  { value: "not-eligible", label: "Selected room no longer eligible" },
  { value: "interrupted", label: "Connection interrupted" },
  { value: "checked-out", label: "Guest already checked out" },
  { value: "no-permission", label: "No room change permission" },
];

export const roomChangeReasons = [
  "Guest request",
  "Maintenance issue",
  "Housekeeping issue",
  "Upgrade",
  "Other",
];

export const requestTypes = [
  "Housekeeping",
  "Maintenance",
  "Front Desk",
  "Food & Beverage",
  "Concierge",
];

export const inHouseStatusOptions = [
  { value: "in-house", label: "In-house" },
  { value: "due", label: "Due to depart" },
  { value: "overdue", label: "Overdue" },
  { value: "partial", label: "Partially in-house" },
];

export const lateCheckOutOutcomes: {
  value: LateCheckOutOutcome;
  label: string;
}[] = [
  { value: "available", label: "Late check-out · no fee" },
  { value: "fee", label: "Late check-out · fee applies" },
  { value: "unavailable", label: "Late check-out · time conflict" },
  { value: "none", label: "Late check-out · unavailable" },
];

export const extensionOutcomes: { value: ExtensionOutcome; label: string }[] = [
  { value: "complete", label: "Extension completes" },
  { value: "room-unavailable", label: "Current room unavailable" },
  { value: "no-rooms", label: "No suitable rooms" },
  { value: "availability-changed", label: "Availability changed" },
  { value: "interrupted", label: "Extension interrupted" },
];

export const guestResponses: { value: GuestResponse; label: string }[] = [
  { value: "awaiting", label: "Guest response pending" },
  { value: "accepted", label: "Guest accepts proposal" },
  { value: "declined", label: "Guest declines proposal" },
];

export const lateReasons = [
  "Guest request",
  "Flight or travel delay",
  "Business meeting",
  "Medical reason",
  "Other",
];

export const followUpMethods = ["Phone call", "SMS", "Email", "In person"];

export const followUpOutcomes = [
  "No response",
  "Guest confirmed departure",
  "Guest still occupying room",
  "Guest requested more time",
  "Other",
];

export const checkOutOutcomes: { value: CheckOutOutcome; label: string }[] = [
  { value: "complete", label: "Check-out completes" },
  { value: "taken", label: "Already checked out by staff" },
  { value: "payment-changed", label: "Payment summary changes" },
  { value: "stay-changed", label: "Stay details change" },
  { value: "interrupted", label: "Connection interrupted" },
];

export const departureStatusOptions: {
  value: DepartureStatus;
  label: string;
}[] = [
  { value: "pending", label: "Pending" },
  { value: "overdue", label: "Overdue" },
  { value: "partial", label: "Partially checked out" },
  { value: "checked-out", label: "Checked out" },
  { value: "unconfirmed", label: "Status unconfirmed" },
];

export const paymentStatusOptions = [
  { value: "paid", label: "Fully paid" },
  { value: "due", label: "Balance due" },
];

const monthNames = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function departureRange(start: string, end: string) {
  const a = parseDateKey(start);
  const b = parseDateKey(end);
  if (a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()) {
    return `${a.getDate()}–${b.getDate()} ${monthNames[b.getMonth()]} ${b.getFullYear()}`;
  }
  return `${dayMonth(start)}–${dayMonth(end)} ${b.getFullYear()}`;
}

export function stampFull(stamp: string) {
  const [key, time] = stamp.split("T");
  const [h, m] = time.split(":").map(Number);
  const label = new Date(2000, 0, 1, h, m)
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    .toLowerCase();
  return `${fullDay(key)} · ${label}`;
}

export function totalOf(departure: Departure) {
  return departure.accommodation + departure.additional + departure.taxes;
}

export function balanceOf(departure: Departure) {
  return Math.max(0, totalOf(departure) - departure.received);
}

export function openRooms(departure: Departure) {
  return departure.rooms.filter((room) => !room.checkedOut);
}

export function remainingRooms(departure: Departure) {
  return departure.rooms.filter((room) => room.checkedIn && !room.checkedOut);
}

export function departureStatus(departure: Departure): DepartureStatus {
  if (departure.unconfirmed) return "unconfirmed";
  const done = departure.rooms.filter((room) => room.checkedOut).length;
  if (done === departure.rooms.length) return "checked-out";
  if (done > 0) return "partial";
  return departure.overdue ? "overdue" : "pending";
}

export function roomsLabel(departure: Departure) {
  return departure.rooms.map((room) => room.number).join(", ");
}

export function stayLine(departure: Departure) {
  const nights = nightsOf(departure);
  const range = departureRange(departure.checkIn, departure.checkOut);
  const tail = `${range} · ${nights} night${nights === 1 ? "" : "s"}`;
  if (departure.rooms.length === 1) {
    const room = departure.rooms[0];
    return `Room ${room.number} · ${room.typeName} · ${tail}`;
  }
  const types = [...new Set(departure.rooms.map((room) => room.typeName))];
  return types.length === 1
    ? `${departure.rooms.length} ${types[0]} rooms · ${tail}`
    : `${departure.rooms.length} rooms · Mixed room types · ${tail}`;
}

export function expectedLabel(departure: Departure) {
  return `${fullDay(departure.checkOut)} · ${departure.time}`;
}

export function departureCounts(list: Departure[]) {
  const checkedOut = list.filter(
    (item) => departureStatus(item) === "checked-out",
  ).length;
  const owing = list.filter((item) => balanceOf(item) > 0);
  return {
    expected: list.length,
    checkedOut,
    pending: list.length - checkedOut,
    outstanding: owing.reduce((sum, item) => sum + balanceOf(item), 0),
    owing: owing.length,
  };
}

type Seed = {
  reference: string;
  guest: string;
  source: string;
  nights: number;
  time: string;
  rooms: [string, string][];
  accommodation: number;
  additional?: number;
  taxes: number;
  received: number;
  overdue?: boolean;
  checkedOut?: string;
  suggested?: string[];
  blocked?: boolean;
  checkOut?: string;
  adults?: number;
  awaiting?: string[];
  email?: string;
  phone?: string;
  method?: string;
  payment?: string;
  payer?: string;
  checkInTime?: string;
  checkInLabel?: string;
  requests?: GuestRequest[];
};

let phoneSequence = 100;

function emailOf(name: string) {
  return `${name
    .toLowerCase()
    .replace(/[^a-z ]/g, "")
    .split(" ")
    .join(".")}@example.com`;
}

function compactDate(key: string) {
  const [y, m, d] = key.split("-");
  return `${d}${m}${y.slice(2)}`;
}

function minutesOf(time: string) {
  const [clock, half] = time.split(" ");
  const [h, m] = clock.split(":").map(Number);
  return ((h % 12) + (half === "pm" ? 12 : 0)) * 60 + m;
}

function build(seed: Seed, date: string): Departure {
  const checkOut = seed.checkOut ?? date;
  const checkIn = shiftKey(checkOut, -seed.nights);
  phoneSequence += 1;
  const checkInTime = seed.checkInTime ?? "14:15";
  const paymentId = seed.payment ?? `PAY-${seed.reference.slice(4)}`;
  const method = seed.method ?? "POS";
  const prefix =
    method === "Bank transfer" ? "TRF" : method === "Cash" ? "CSH" : "POS";
  const [h, m] = checkInTime.split(":").map(Number);
  const paidAt = `${checkIn}T${String(m >= 15 ? h : h - 1).padStart(2, "0")}:${String((m + 45) % 60).padStart(2, "0")}`;
  const rooms = seed.rooms.map(([number, typeName]) => ({
    id: `${seed.reference}-${number}`,
    number,
    typeName,
    adults: seed.adults ?? 2,
    checkedIn: !(seed.awaiting ?? []).includes(number),
    checkedOut: Boolean(seed.checkedOut),
    blocked: Boolean(seed.blocked),
    checkOut: null,
    housekeeping: "clean" as const,
  }));
  return {
    reference: seed.reference,
    guest: seed.guest,
    stayingGuest: seed.guest,
    email: seed.email ?? emailOf(seed.guest),
    phone: seed.phone ?? `2348035550${String(phoneSequence).slice(-3)}`,
    source: seed.source,
    checkIn,
    checkOut,
    time: seed.time,
    minutes: minutesOf(seed.time),
    rooms,
    suggested: seed.suggested
      ? seed.suggested.map((number) => `${seed.reference}-${number}`)
      : null,
    accommodation: seed.accommodation,
    additional: seed.additional ?? 0,
    taxes: seed.taxes,
    received: seed.received,
    deferred: null,
    overdue: Boolean(seed.overdue),
    checkedInAt: `${checkIn}T${checkInTime}`,
    checkedOutAt: seed.checkedOut ? `${date}T${seed.checkedOut}` : null,
    checkedOutBy: seed.checkedOut ? "Adeyemi John" : null,
    unconfirmed: null,
    unsettled: null,
    requests: seed.requests ?? [],
    payments:
      seed.received > 0
        ? [
            {
              id: paymentId,
              at: paidAt,
              amount: seed.received,
              method,
              reference: `${prefix}-${compactDate(checkIn)}-${paymentId.slice(4)}`,
              by: seed.payer ?? "Tolu Adeyemi",
            },
          ]
        : [],
    activity: [
      {
        id: `${seed.reference}-in`,
        at: `${checkIn}T${checkInTime}`,
        text:
          seed.checkInLabel ??
          (rooms.length > 1
            ? "Room stays checked in"
            : `Guest checked in · Room ${rooms[0].number}`),
        by: "Adeyemi John",
      },
      ...(seed.received > 0 && rooms.length === 1
        ? [
            {
              id: `${seed.reference}-pay`,
              at: paidAt,
              text: `Payment recorded · ${naira(seed.received)}`,
              by: seed.payer ?? "Tolu Adeyemi",
            },
          ]
        : []),
      ...(seed.checkedOut
        ? [
            {
              id: `${seed.reference}-out`,
              at: `${date}T${seed.checkedOut}`,
              text: "Guest checked out",
              by: "Adeyemi John",
            },
          ]
        : []),
    ].sort((a, b) => b.at.localeCompare(a.at)),
    roomChange: null,
    notice: null,
  };
}

function todaySeeds(blocked: boolean): Seed[] {
  return [
    {
      reference: "RES-1042",
      guest: "Emily Carter",
      source: "Phone booking",
      nights: 7,
      time: "9:00 am",
      rooms: [["301", "Deluxe King"]],
      phone: "2348023456789",
      accommodation: 210000,
      additional: 15000,
      taxes: 15000,
      received: 200000,
      overdue: true,
      blocked,
    },
    {
      reference: "RES-1043",
      guest: "James Smith",
      source: "StayCity Marketplace",
      nights: 3,
      time: "10:30 am",
      rooms: [["415", "Standard Queen"]],
      phone: "2348035550175",
      checkInTime: "14:00",
      accommodation: 165000,
      taxes: 15000,
      received: 180000,
      overdue: true,
    },
    {
      reference: "RES-1044",
      guest: "Olivia Taylor",
      source: "Direct",
      nights: 2,
      time: "2:00 pm",
      rooms: [["502", "Executive Suite"]],
      accommodation: 170000,
      taxes: 20000,
      received: 160000,
    },
    {
      reference: "RES-1045",
      guest: "Daniel King",
      source: "Walk-in",
      nights: 1,
      time: "11:00 am",
      rooms: [["608", "Deluxe King"]],
      accommodation: 45000,
      taxes: 5000,
      received: 50000,
      checkedOut: "10:48",
    },
    {
      reference: "RES-1053",
      guest: "Sophia Lee",
      source: "StayCity Marketplace",
      nights: 4,
      time: "2:30 pm",
      rooms: [["712", "Deluxe King"]],
      accommodation: 180000,
      taxes: 20000,
      received: 185000,
    },
    {
      reference: "RES-1054",
      guest: "Tola Adebayo",
      source: "Direct",
      nights: 2,
      time: "4:00 pm",
      rooms: [["312", "Standard Queen"]],
      accommodation: 110000,
      taxes: 10000,
      received: 120000,
    },
    {
      reference: "RES-1055",
      guest: "Michael Brown",
      source: "Phone booking",
      nights: 3,
      time: "10:00 am",
      rooms: [["204", "Standard Queen"]],
      accommodation: 150000,
      taxes: 15000,
      received: 165000,
      checkedOut: "09:52",
    },
    {
      reference: "RES-1056",
      guest: "Fatima Bello",
      source: "Direct",
      nights: 2,
      time: "11:30 am",
      rooms: [["318", "Deluxe King"]],
      accommodation: 100000,
      taxes: 10000,
      received: 110000,
      checkedOut: "11:05",
    },
    {
      reference: "RES-1057",
      guest: "Peter Obi",
      source: "StayCity Marketplace",
      nights: 5,
      time: "9:30 am",
      rooms: [["405", "Executive Suite"]],
      accommodation: 400000,
      taxes: 40000,
      received: 440000,
      checkedOut: "09:20",
    },
    {
      reference: "RES-1058",
      guest: "Halima Yusuf",
      source: "Walk-in",
      nights: 1,
      time: "12:00 pm",
      rooms: [["610", "Standard Queen"]],
      accommodation: 55000,
      taxes: 5000,
      received: 60000,
      checkedOut: "11:40",
    },
    {
      reference: "RES-1059",
      guest: "Kunle Ade",
      source: "Phone booking",
      nights: 2,
      time: "3:00 pm",
      rooms: [["207", "Deluxe King"]],
      accommodation: 100000,
      taxes: 10000,
      received: 110000,
    },
    {
      reference: "RES-1060",
      guest: "Zainab Musa",
      source: "Direct",
      nights: 3,
      time: "5:00 pm",
      rooms: [["509", "Executive Suite"]],
      accommodation: 255000,
      taxes: 25000,
      received: 280000,
    },
  ];
}

function groupSeeds(partial: boolean): Seed[] {
  return [
    {
      reference: "RES-1052",
      guest: "Bola Adeyemi",
      source: "Phone booking",
      nights: 3,
      time: "12:00 pm",
      rooms: [
        ["201", "Deluxe King"],
        ["202", "Deluxe King"],
        ["305", "Deluxe King"],
      ],
      suggested: ["201", "202"],
      accommodation: 630000,
      taxes: 66600,
      received: partial ? 636600 : 696600,
    },
    {
      reference: "RES-1061",
      guest: "Nneka Okeke",
      source: "Phone booking",
      nights: 3,
      time: "12:00 pm",
      rooms: [
        ["101", "Standard Queen"],
        ["211", "Deluxe King"],
        ["501", "Executive Suite"],
      ],
      accommodation: 650000,
      taxes: 70000,
      received: 720000,
    },
    {
      reference: "RES-1062",
      guest: "Ada Nwosu",
      source: "Direct",
      nights: 2,
      time: "12:00 pm",
      rooms: [["402", "Deluxe King"]],
      accommodation: 100000,
      taxes: 10000,
      received: 110000,
      checkedOut: "10:30",
    },
    {
      reference: "RES-1063",
      guest: "Liam Anderson",
      source: "StayCity Marketplace",
      nights: 2,
      time: "2:00 pm",
      rooms: [["419", "Standard Queen"]],
      accommodation: 110000,
      taxes: 10000,
      received: 95000,
    },
  ];
}

export function getDepartureSeed(
  scenario: DepartureScenario,
  inHouse: InHouseScenario,
  date: string,
  today: string,
): DepartureData {
  const isToday = date === today;
  const empty = scenario === "no-departures";
  const departures = empty
    ? []
    : isToday
      ? todaySeeds(scenario === "maintenance-block").map((seed) =>
          build(seed, date),
        )
      : groupSeeds(scenario === "group-partial").map((seed) =>
          build(seed, date),
        );
  const yesterday = shiftKey(today, -1);
  return {
    date,
    departures,
    unresolved: isToday
      ? [
          build(
            {
              reference: "RES-1039",
              guest: "Grace Williams",
              source: "Phone booking",
              phone: "2348035550142",
              checkInTime: "14:10",
              nights: 3,
              time: "12:00 pm",
              rooms: [["210", "Standard Queen"]],
              accommodation: 135000,
              taxes: 15000,
              received: 150000,
              overdue: true,
              checkOut: yesterday,
            },
            date,
          ),
        ]
      : [],
    inHouse: isToday ? inHouseSeeds(inHouse, today) : [],
    roomStates: {},
  };
}

export function expectedCell(departure: Departure, date: string) {
  return departure.checkOut === date
    ? departure.time
    : `${dayMonth(departure.checkOut)} - ${departure.time}`;
}

const amaraRequests = (today: string): GuestRequest[] => [
  {
    id: "GS-0197",
    title: "Extra towels",
    summary: "Extra towels",
    details: "Guest requested two extra bath towels.",
    department: "Housekeeping",
    room: "204",
    status: "completed",
    createdAt: `${shiftKey(today, -2)}T16:05`,
    by: "Adeyemi John",
  },
  {
    id: "GS-0199",
    title: "Late check-out",
    summary: "Late check-out request",
    details: "Guest asked to check out at 2:00 pm on departure day.",
    department: "Front Desk",
    room: "204",
    status: "pending",
    createdAt: `${shiftKey(today, -1)}T18:40`,
    by: "Adeyemi John",
  },
];

const fillerNames = [
  "Chiamaka Eze",
  "Tunde Bakare",
  "Ruth Danjuma",
  "Ibrahim Sani",
  "Kelechi Obi",
  "Funke Akindele",
  "Segun Arinze",
  "Ngozi Umeh",
  "Yemi Alade",
  "Hassan Lawal",
  "Bisi Coker",
  "Emeka Nwankwo",
  "Aisha Garba",
  "Femi Ogunleye",
  "Joy Edet",
  "Musa Abdullahi",
  "Lara George",
  "Uche Okonkwo",
  "Dayo Fashola",
  "Hauwa Ali",
  "Ada Obiora",
  "Sola Adeleke",
  "Tobi Bello",
  "Zara Usman",
  "Victor Eke",
  "Mercy Johnson",
  "Gbenga Adeyemi",
  "Patience Ojo",
  "Samuel Etim",
  "Rita Nnamdi",
  "Bayo Ogun",
  "Kemi Lawson",
  "Chidi Ibe",
  "Esther Osagie",
  "Ahmed Bala",
  "Nkechi Ani",
  "Wale Thomas",
  "Grace Inyang",
];

const fillerTypes: [string, number][] = [
  ["Standard Queen", 55000],
  ["Deluxe King", 60000],
  ["Executive Suite", 85000],
];

function inHouseSeeds(scenario: InHouseScenario, today: string): Departure[] {
  const amara = build(
    {
      reference: "RES-1046",
      guest: "Amara Okafor",
      source: "Phone booking",
      nights: 4,
      time: "12:00 pm",
      rooms: [["204", "Deluxe King"]],
      accommodation: 216000,
      taxes: 24000,
      received: 180000,
      checkOut: shiftKey(today, 2),
      email: "amara.okafor@example.com",
      phone: "2348023456789",
      method: "Bank transfer",
      payment: "PAY-0180",
      blocked: scenario === "room-blocked",
      requests: amaraRequests(today),
    },
    today,
  );
  const extended = scenario === "extended";
  const bola = build(
    {
      reference: "RES-1052",
      guest: "Bola Adeyemi",
      source: "Phone booking",
      nights: 3,
      time: "12:00 pm",
      rooms: [
        ["201", "Deluxe King"],
        ["202", "Deluxe King"],
        ["305", "Deluxe King"],
      ],
      awaiting: extended ? [] : ["305"],
      accommodation: 630000,
      taxes: 66600,
      received: 696600,
      checkOut: shiftKey(today, 3),
      email: "bola.adeyemi@example.com",
      phone: "2348035550199",
      checkInTime: "12:05",
    },
    shiftKey(today, -3),
  );
  const used = new Set([
    101, 201, 202, 204, 205, 206, 207, 208, 209, 210, 211, 212, 301, 305, 306,
    307, 308, 309, 310, 312, 318, 402, 405, 415, 419, 501, 502, 509, 608, 610,
    712,
  ]);
  const numbers: number[] = [];
  for (const floor of [1, 4, 6, 7]) {
    for (
      let n = floor * 100 + 2;
      n < floor * 100 + 40 && numbers.length < 41;
      n++
    ) {
      if (!used.has(n)) numbers.push(n);
    }
  }
  let cursor = 0;
  const fillers = fillerNames.map((guest, index) => {
    const [typeName, rate] = fillerTypes[index % fillerTypes.length];
    const count = index < 3 ? 2 : 1;
    const rooms: [string, string][] = Array.from({ length: count }, () => [
      String(numbers[cursor++]),
      typeName,
    ]);
    const nights = 2 + (index % 4);
    const accommodation = rate * nights * count;
    const taxes = Math.round(accommodation * 0.1);
    return build(
      {
        reference: `RES-${1100 + index}`,
        guest,
        source: ["Direct", "Phone booking", "StayCity Marketplace", "Walk-in"][
          index % 4
        ],
        nights,
        time: index % 3 === 0 ? "11:00 am" : "12:00 pm",
        rooms,
        accommodation,
        taxes,
        received: accommodation + taxes,
        checkOut: shiftKey(today, 1 + (index % 4)),
        adults: index === 3 ? 2 : 1,
      },
      today,
    );
  });
  if (scenario === "staying-guest") amara.stayingGuest = "Ifunanya Okafor";
  if (extended) {
    bola.rooms[0] = { ...bola.rooms[0], checkOut: shiftKey(today, 4) };
    bola.activity = [
      {
        id: "RES-1052-extend",
        at: `${shiftKey(today, -1)}T11:00`,
        text: `Room stay 1 extended to ${dayMonth(shiftKey(today, 4))}`,
        by: "Adeyemi John",
      },
      ...bola.activity,
    ];
  }
  return [amara, bola, ...fillers];
}

const inHouseRank = [
  "RES-1046",
  "RES-1042",
  "RES-1043",
  "RES-1044",
  "RES-1039",
  "RES-1052",
];

export function inHouseList(data: DepartureData) {
  const all = [...data.inHouse, ...data.departures, ...data.unresolved].filter(
    (stay) => stay.rooms.some((room) => room.checkedIn && !room.checkedOut),
  );
  const rank = (stay: Departure) => {
    const index = inHouseRank.indexOf(stay.reference);
    return index === -1 ? inHouseRank.length : index;
  };
  return all
    .map((stay, index) => ({ stay, index }))
    .sort((a, b) => rank(a.stay) - rank(b.stay) || a.index - b.index)
    .map((item) => item.stay);
}

export type InHouseStatus = "in-house" | "due" | "overdue" | "partial";

export function inHouseStatus(stay: Departure, today: string): InHouseStatus {
  const live = remainingRooms(stay).length;
  if (live < stay.rooms.length) return "partial";
  if (stay.overdue || stay.checkOut < today) return "overdue";
  if (stay.checkOut === today) return "due";
  return "in-house";
}

export function inHouseCounts(list: Departure[], today: string) {
  const rooms = list.flatMap((stay) => remainingRooms(stay));
  const owing = list.filter((stay) => balanceOf(stay) > 0);
  return {
    guests: rooms.reduce((sum, room) => sum + room.adults, 0),
    rooms: rooms.length,
    departing: list.filter((stay) => stay.checkOut === today).length,
    outstanding: owing.reduce((sum, stay) => sum + balanceOf(stay), 0),
    owing: owing.length,
  };
}

export function isOverdue(stay: Departure, today: string) {
  return (
    remainingRooms(stay).length > 0 && (stay.overdue || stay.checkOut < today)
  );
}

export function nightsBetween(start: string, end: string) {
  return Math.round(
    (parseDateKey(end).getTime() - parseDateKey(start).getTime()) / 86400000,
  );
}

export function nightRate(stay: Departure) {
  const nights = Math.max(1, nightsBetween(stay.checkIn, stay.checkOut));
  return Math.round(totalOf(stay) / (nights * stay.rooms.length));
}

export function laterTimes(time: string) {
  const start = Math.floor(minutesOf(time) / 60) + 1;
  const list: string[] = [];
  for (let hour = start; hour <= 18; hour += 1) {
    const h = hour % 12 === 0 ? 12 : hour % 12;
    list.push(`${h}:00 ${hour >= 12 ? "pm" : "am"}`);
  }
  return list;
}

export function timeMinutes(time: string) {
  return minutesOf(time);
}

export function shortTime(time: string) {
  return time.replace(":00", "");
}

export function shortStamp(stamp: string) {
  const [key, time] = stamp.split("T");
  const [h, m] = time.split(":").map(Number);
  const label = new Date(2000, 0, 1, h, m)
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    .toLowerCase();
  return `${dayMonth(key)} · ${label}`;
}

export function roomCheckOut(stay: Departure, room: DepartureRoom) {
  return room.checkOut ?? stay.checkOut;
}

export function bookedTypeLabel(stay: Departure) {
  const types = [...new Set(stay.rooms.map((room) => room.typeName))];
  if (stay.rooms.length === 1) return types[0];
  return types.length === 1
    ? `${stay.rooms.length} × ${types[0]}`
    : `${stay.rooms.length} rooms · Mixed types`;
}

export function guestsLabel(stay: Departure) {
  const adults = stay.rooms.reduce((sum, room) => sum + room.adults, 0);
  return `${adults} adult${adults === 1 ? "" : "s"}`;
}

export type Candidate = {
  number: string;
  availability: "available" | "occupied" | "maintenance" | "current";
  housekeeping: "ready" | "dirty" | "clean" | "cleaning";
  eligible: boolean;
};

const candidateOverrides: Record<
  string,
  [string, Candidate["availability"], Candidate["housekeeping"]][]
> = {
  "RES-1052-201": [
    ["310", "available", "ready"],
    ["306", "available", "dirty"],
    ["201", "current", "clean"],
    ["308", "maintenance", "ready"],
  ],
};

export function replacementRooms(
  data: DepartureData,
  stay: Departure,
  room: DepartureRoom,
): Candidate[] {
  const n = Number(room.number);
  const base =
    candidateOverrides[`${stay.reference}-${room.number}`] ??
    ([
      [String(n + 4), "available", "ready"],
      [String(n + 5), "available", "dirty"],
      [String(n + 3), "occupied", "clean"],
      [String(n + 8), "maintenance", "ready"],
    ] as [string, Candidate["availability"], Candidate["housekeeping"]][]);
  return base.map(([number, availability, housekeeping]) => {
    const state = data.roomStates[number] ?? {};
    const nextAvailability =
      availability === "current"
        ? availability
        : (state.availability ?? availability);
    const nextHousekeeping = state.housekeeping ?? housekeeping;
    return {
      number,
      availability: nextAvailability,
      housekeeping: nextHousekeeping,
      eligible:
        nextAvailability === "available" && nextHousekeeping === "ready",
    };
  });
}
