import { addDays, parseDateKey, toDateKey } from "@/lib/utils/dates";

export type DeskType = "hotel" | "shortlet";

export type DeskScenario =
  | "live"
  | "group-new"
  | "group-mixed"
  | "rooms-ready"
  | "no-arrivals"
  | "load-error"
  | "readiness-error";

export type CheckInOutcome = "complete" | "taken" | "interrupted" | "cancelled";

export type DeskRole = "front-desk" | "manager";

export type Housekeeping = "ready" | "clean" | "dirty" | "cleaning";

export type RoomBlock =
  { kind: "maintenance" } | { kind: "dates"; start: string; end: string };

export type DeskRoom = {
  id: string;
  name: string;
  typeId: string;
  housekeeping: Housekeeping;
  occupiedBy: string | null;
  block: RoomBlock | null;
  filler?: boolean;
};

export type DeskRoomType = {
  id: string;
  name: string;
  short?: string;
  unit?: string;
  pooled?: boolean;
};

export type RoomStay = {
  id: string;
  typeId: string;
  adults: number;
  roomId: string | null;
  checkedIn: boolean;
};

export type Deferral = { amount: number; due: string; by: string };

export type Unconfirmed = { roomId: string; checks: number };

export type Arrival = {
  reference: string;
  guest: string;
  email: string;
  phone: string;
  source: string;
  arrival: string;
  minutes: number;
  checkIn: string;
  checkOut: string;
  stays: RoomStay[];
  total: number;
  received: number;
  payAtArrival: boolean;
  deferral: Deferral | null;
  lateRecorded: boolean;
  early: boolean;
  unconfirmed: Unconfirmed | null;
  cancelled: boolean;
  checkedInAt: string | null;
};

export type DeskActivity = {
  id: string;
  at: string;
  activity: string;
  guest: string;
  room: string;
  by: string;
};

export type DeskData = {
  type: DeskType;
  types: DeskRoomType[];
  rooms: DeskRoom[];
  arrivals: Arrival[];
  unresolved: Arrival | null;
  activity: DeskActivity[];
  countBy: "stays" | "reservations";
};

export const deskScenarios: { value: DeskScenario; label: string }[] = [
  { value: "live", label: "Live arrivals" },
  { value: "group-new", label: "Group booking · not started" },
  { value: "group-mixed", label: "Group booking · mixed types" },
  { value: "rooms-ready", label: "All stays can be accommodated" },
  { value: "no-arrivals", label: "No arrivals today" },
  { value: "load-error", label: "Unable to load arrivals" },
  { value: "readiness-error", label: "Readiness unavailable" },
];

export const checkInOutcomes: { value: CheckInOutcome; label: string }[] = [
  { value: "complete", label: "Check-in completes" },
  { value: "taken", label: "Room taken meanwhile" },
  { value: "interrupted", label: "Connection interrupted" },
  { value: "cancelled", label: "Reservation cancelled" },
];

export const bookingSources = [
  "Direct",
  "Phone booking",
  "Marketplace",
  "Walk-in",
] as const;

export const paymentMethods = [
  { value: "pos", label: "POS" },
  { value: "cash", label: "Cash" },
  { value: "transfer", label: "Bank transfer" },
];

const months = [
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

export function shiftKey(key: string, days: number) {
  return toDateKey(addDays(parseDateKey(key), days));
}

export function dayMonth(key: string) {
  const date = parseDateKey(key);
  return `${date.getDate()} ${months[date.getMonth()]}`;
}

export function fullDay(key: string) {
  return `${dayMonth(key)} ${parseDateKey(key).getFullYear()}`;
}

export function stayRange(start: string, end: string, withYear = true) {
  const a = parseDateKey(start);
  const b = parseDateKey(end);
  const tail = withYear ? ` ${b.getFullYear()}` : "";
  if (a.getMonth() === b.getMonth()) {
    return `${a.getDate()}–${b.getDate()} ${months[b.getMonth()]}${tail}`;
  }
  return `${dayMonth(start)} – ${dayMonth(end)}${tail}`;
}

export function nightsOf(arrival: Pick<Arrival, "checkIn" | "checkOut">) {
  return Math.round(
    (parseDateKey(arrival.checkOut).getTime() -
      parseDateKey(arrival.checkIn).getTime()) /
      86400000,
  );
}

export function phoneLabel(phone: string) {
  if (!phone) return "—";
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("234") && digits.length === 13) {
    return `+234 ${digits.slice(3, 6)} ${digits.slice(6, 9)} ${digits.slice(9)}`;
  }
  return digits.startsWith("0") ? digits : `+${digits}`;
}

export function naira(value: number) {
  return `₦${value.toLocaleString("en-NG")}`;
}

export function clockTime(date: Date) {
  return date
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    .toLowerCase();
}

export function stampOf(date: Date) {
  return `${toDateKey(date)}T${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export function stampLabel(stamp: string, style: "short" | "long" = "short") {
  const [key, time] = stamp.split("T");
  const [h, m] = time.split(":").map(Number);
  const date = new Date(2000, 0, 1, h, m);
  if (style === "long") return `${fullDay(key)}, ${clockTime(date)}`;
  return `${dayMonth(key)} · ${clockTime(date)}`;
}

export function blockLabel(block: RoomBlock) {
  if (block.kind === "maintenance") return "Maintenance";
  return `${stayRange(block.start, block.end, false)} block`;
}

function overlaps(block: RoomBlock, start: string, end: string) {
  if (block.kind === "maintenance") return true;
  return block.start < end && block.end > start;
}

export type Eligibility =
  "eligible" | "occupied" | "not-ready" | "blocked" | "date-conflict";

export function eligibilityOf(
  room: DeskRoom,
  start: string,
  end: string,
): Eligibility {
  if (room.occupiedBy) return "occupied";
  if (room.block?.kind === "maintenance") return "blocked";
  if (room.housekeeping !== "ready") return "not-ready";
  if (room.block && overlaps(room.block, start, end)) return "date-conflict";
  return "eligible";
}

export function readyNow(room: DeskRoom) {
  return !room.occupiedBy && !room.block && room.housekeeping === "ready";
}

export function pendingStays(arrival: Arrival) {
  return arrival.stays.filter((stay) => !stay.checkedIn);
}

export function activeArrivals(data: DeskData) {
  return data.arrivals.filter((item) => !item.cancelled);
}

export function dueOnArrival(arrival: Arrival) {
  if (!arrival.payAtArrival || arrival.deferral) return 0;
  return Math.max(arrival.total - arrival.received, 0);
}

export function outstanding(arrival: Arrival) {
  return Math.max(arrival.total - arrival.received, 0);
}

export type ArrivalStatus =
  "pending" | "late" | "partial" | "checked-in" | "unconfirmed";

export function statusOf(arrival: Arrival): ArrivalStatus {
  if (arrival.unconfirmed) return "unconfirmed";
  const done = arrival.stays.filter((stay) => stay.checkedIn).length;
  if (done === arrival.stays.length) return "checked-in";
  if (done > 0) return "partial";
  if (arrival.lateRecorded) return "late";
  return "pending";
}

export function typeName(data: DeskData, typeId: string) {
  return data.types.find((type) => type.id === typeId)?.name ?? typeId;
}

export function roomName(data: DeskData, roomId: string | null) {
  return data.rooms.find((room) => room.id === roomId)?.name ?? "";
}

export function bookedLabel(data: DeskData, arrival: Arrival) {
  const ids = [...new Set(arrival.stays.map((stay) => stay.typeId))];
  const type = data.types.find((item) => item.id === ids[0]);
  if (arrival.stays.length > 1) {
    return ids.length > 1
      ? `${arrival.stays.length} rooms · Mixed types`
      : `${type?.name} × ${arrival.stays.length}`;
  }
  const stay = arrival.stays[0];
  const base = type?.unit
    ? `${type.short ?? type.name} · ${type.unit}`
    : (type?.name ?? "");
  if (stay.checkedIn && stay.roomId && !type?.unit) {
    return `${base} · ${roomName(data, stay.roomId)}`;
  }
  return base;
}

export type TypeReadiness = {
  type: DeskRoomType;
  pending: number;
  capacity: number;
  atRisk: number;
};

export function readinessOf(data: DeskData): TypeReadiness[] {
  const pending = new Map<string, number>();
  activeArrivals(data).forEach((arrival) =>
    pendingStays(arrival).forEach((stay) =>
      pending.set(stay.typeId, (pending.get(stay.typeId) ?? 0) + 1),
    ),
  );
  return data.types
    .filter((type) => pending.has(type.id))
    .map((type) => {
      const count = pending.get(type.id) ?? 0;
      const eligible = data.rooms.filter(
        (room) => room.typeId === type.id && readyNow(room),
      ).length;
      const capacity = Math.min(eligible, count);
      return { type, pending: count, capacity, atRisk: count - capacity };
    });
}

export function deskCounts(data: DeskData) {
  const arrivals = activeArrivals(data);
  const ready = data.rooms.filter(readyNow).length;
  if (data.countBy === "reservations") {
    const checkedIn = arrivals.filter(
      (item) => statusOf(item) === "checked-in",
    ).length;
    return {
      expected: arrivals.length,
      checkedIn,
      pending: arrivals.length - checkedIn,
      ready,
    };
  }
  const stays = arrivals.flatMap((item) => item.stays);
  const checkedIn = stays.filter((stay) => stay.checkedIn).length;
  return {
    expected: stays.length,
    checkedIn,
    pending: stays.length - checkedIn,
    ready,
  };
}

type ArrivalSeed = Partial<Arrival> &
  Pick<Arrival, "reference" | "guest" | "arrival" | "minutes"> & {
    stayTypes: string[];
    nights: number;
    rooms?: (string | null)[];
    total?: number;
  };

function arrivalFrom(today: string, seed: ArrivalSeed): Arrival {
  const { stayTypes, nights, rooms = [], ...rest } = seed;
  const first = seed.guest.split(" ")[0].toLowerCase();
  const last = seed.guest.split(" ").slice(-1)[0].toLowerCase();
  const total = seed.total ?? 232200 * stayTypes.length;
  return {
    email: `${first}.${last}@example.com`,
    phone: "",
    source: "Phone booking",
    checkIn: today,
    checkOut: shiftKey(today, nights),
    received: total,
    payAtArrival: false,
    deferral: null,
    lateRecorded: false,
    early: false,
    unconfirmed: null,
    cancelled: false,
    checkedInAt: null,
    ...rest,
    total,
    stays: stayTypes.map((typeId, index) => ({
      id: `${seed.reference}-${index + 1}`,
      typeId,
      adults: 2,
      roomId: rooms[index] ?? null,
      checkedIn: Boolean(rooms[index]),
    })),
  };
}

function room(
  name: string,
  typeId: string,
  housekeeping: Housekeeping = "ready",
  extra: Partial<DeskRoom> = {},
): DeskRoom {
  return {
    id: name.toLowerCase().replace(/\s+/g, "-"),
    name,
    typeId,
    housekeeping,
    occupiedBy: null,
    block: null,
    ...extra,
  };
}

const hotelTypes: DeskRoomType[] = [
  { id: "deluxe-king", name: "Deluxe King" },
  { id: "executive-suite", name: "Executive Suite" },
  { id: "standard-queen", name: "Standard Queen" },
  { id: "classic-double", name: "Classic Double" },
];

function withFillers(rooms: DeskRoom[], target: number, typeId: string) {
  const ready = rooms.filter(readyNow).length;
  const fillers = Array.from({ length: Math.max(target - ready, 0) }, (_, i) =>
    room(`Room ${601 + i}`, typeId, "ready", { filler: true }),
  );
  return [...rooms, ...fillers];
}

function checkedInSeeds(today: string): ArrivalSeed[] {
  const guests = [
    [
      "RES-1054",
      "Ifeoma Nwankwo",
      "standard-queen",
      "Room 107",
      "9:00 am",
      540,
    ],
    ["RES-1055", "Daniel Brooks", "deluxe-king", "Room 312", "9:30 am", 570],
    ["RES-1056", "Halima Sani", "classic-double", "Room 402", "10:00 am", 600],
    ["RES-1057", "Peter Obi", "classic-double", "Room 404", "10:15 am", 615],
    ["RES-1058", "Zainab Musa", "standard-queen", "Room 109", "10:45 am", 645],
    ["RES-1059", "Chris Evans", "deluxe-king", "Room 314", "11:00 am", 660],
    [
      "RES-1060",
      "Funke Akindele",
      "classic-double",
      "Room 406",
      "11:10 am",
      670,
    ],
    ["RES-1061", "Musa Bello", "classic-double", "Room 410", "11:20 am", 680],
    ["RES-1062", "Lola Martins", "classic-double", "Room 408", "11:40 am", 700],
  ] as const;
  return guests.map(([reference, guest, type, roomName, arrival, minutes]) => ({
    reference,
    guest,
    arrival,
    minutes,
    stayTypes: [type],
    nights: 2,
    rooms: [roomName.toLowerCase().replace(/\s+/g, "-")],
    source: minutes % 2 ? "Marketplace" : "Direct",
    checkedInAt: `${today}T${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`,
  }));
}

function occupiedRooms(arrivals: Arrival[]) {
  return arrivals.flatMap((arrival) =>
    arrival.stays
      .filter((stay) => stay.checkedIn && stay.roomId)
      .map((stay) => [stay.roomId as string, arrival.reference] as const),
  );
}

function hotelSeed(today: string, scenario: DeskScenario): DeskData {
  const mixed = scenario === "group-mixed";
  const fresh = scenario === "group-new" || mixed;
  const seeds: ArrivalSeed[] = [
    {
      reference: "RES-1047",
      guest: "Kemi Ajayi",
      arrival: "2:00 pm",
      minutes: 840,
      stayTypes: ["deluxe-king"],
      nights: 3,
      received: 75000,
      payAtArrival: true,
      phone: "",
    },
    {
      reference: "RES-1050",
      guest: "Amina Yusuf",
      arrival: "11:30 am",
      minutes: 690,
      stayTypes: ["deluxe-king"],
      nights: 2,
      source: "Marketplace",
      phone: "2348035550118",
    },
    {
      reference: "RES-1048",
      guest: "Sarah Johnson",
      arrival: "3:00 pm",
      minutes: 900,
      stayTypes: ["executive-suite"],
      nights: 3,
      lateRecorded: true,
      source: "Direct",
      phone: "2348035550121",
    },
    {
      reference: "RES-1049",
      guest: "David Wilson",
      arrival: "10:30 am",
      minutes: 630,
      stayTypes: ["standard-queen"],
      nights: 2,
      rooms: ["room-205"],
      source: "Direct",
      phone: "2348035550125",
      checkedInAt: `${today}T10:42`,
    },
    {
      reference: "RES-1051",
      guest: "Grace Williams",
      arrival: "4:00 pm",
      minutes: 960,
      stayTypes: ["standard-queen"],
      nights: 3,
      early: true,
      source: "Marketplace",
      phone: "2348035550129",
    },
    {
      reference: "RES-1052",
      guest: "Bola Adeyemi",
      arrival: "12:00 pm",
      minutes: 720,
      stayTypes: mixed
        ? ["standard-queen", "deluxe-king", "executive-suite"]
        : ["deluxe-king", "deluxe-king", "deluxe-king"],
      nights: 3,
      rooms: fresh ? [] : ["room-201", "room-202"],
      total: mixed ? 720000 : 696600,
      phone: "2348035550132",
      checkedInAt: fresh ? null : `${today}T12:10`,
    },
    {
      reference: "RES-1053",
      guest: "Chika Obi",
      arrival: "4:00 pm",
      minutes: 960,
      stayTypes: ["executive-suite"],
      nights: 2,
      source: "Direct",
      phone: "2348035550136",
    },
    ...checkedInSeeds(today),
  ];
  const arrivals = seeds.map((seed) => arrivalFrom(today, seed));
  const executive = mixed
    ? [
        room("Room 501", "executive-suite"),
        room("Room 502", "executive-suite"),
        room("Room 503", "executive-suite", "ready", {
          block: { kind: "maintenance" },
        }),
      ]
    : [
        room("Room 502", "executive-suite", "clean"),
        room("Room 503", "executive-suite", "dirty"),
        room("Room 504", "executive-suite", "ready", {
          block: { kind: "maintenance" },
        }),
        room("Room 505", "executive-suite", "ready", {
          block: {
            kind: "dates",
            start: shiftKey(today, 2),
            end: shiftKey(today, 4),
          },
        }),
      ];
  if (scenario === "rooms-ready") {
    executive[1] = { ...executive[1], housekeeping: "ready" };
    executive[3] = { ...executive[3], block: null };
  }
  const rooms: DeskRoom[] = [
    room("Room 101", "standard-queen"),
    room("Room 103", "standard-queen"),
    room("Room 105", "standard-queen", "dirty"),
    room("Room 107", "standard-queen"),
    room("Room 109", "standard-queen"),
    room("Room 205", "standard-queen"),
    room("Room 201", "deluxe-king"),
    room("Room 202", "deluxe-king"),
    ...(mixed ? [room("Room 206", "deluxe-king", "cleaning")] : []),
    room("Room 304", "deluxe-king"),
    room("Room 305", "deluxe-king"),
    room("Room 306", "deluxe-king", "dirty"),
    room("Room 308", "deluxe-king", "clean", {
      block: { kind: "maintenance" },
    }),
    room("Room 310", "deluxe-king"),
    room("Room 312", "deluxe-king"),
    room("Room 314", "deluxe-king"),
    ...executive,
    room("Room 410", "classic-double"),
    room("Room 402", "classic-double"),
    room("Room 404", "classic-double"),
    room("Room 406", "classic-double"),
    room("Room 408", "classic-double"),
  ];
  const occupied = new Map(occupiedRooms(arrivals));
  if (!mixed) occupied.set("room-502", "RES-1031");
  const placed = rooms.map((item) =>
    occupied.has(item.id)
      ? { ...item, occupiedBy: occupied.get(item.id) ?? null }
      : item,
  );
  const rooms24 = withFillers(
    placed,
    scenario === "rooms-ready" ? 26 : 24,
    "classic-double",
  );
  return {
    type: "hotel",
    types: hotelTypes,
    rooms: rooms24,
    arrivals: scenario === "no-arrivals" ? [] : arrivals,
    unresolved:
      scenario === "no-arrivals"
        ? null
        : arrivalFrom(shiftKey(today, -1), {
            reference: "RES-1040",
            guest: "James Adewale",
            arrival: "2:00 pm",
            minutes: 840,
            stayTypes: ["deluxe-king"],
            nights: 3,
            phone: "2348035550140",
          }),
    activity: [
      {
        id: "seed-1",
        at: `${today}T10:42`,
        activity: "Check-in completed",
        guest: "David Wilson · RES-1049",
        room: "205",
        by: "Adeyemi John",
      },
      {
        id: "seed-2",
        at: `${today}T09:58`,
        activity: "Late arrival recorded",
        guest: "Sarah Johnson · RES-1048",
        room: "—",
        by: "Adeyemi John",
      },
    ],
    countBy: "stays",
  };
}

const shortletTypes: DeskRoomType[] = [
  { id: "city-studio", name: "City Studio", pooled: true },
  {
    id: "oceanview-apartment",
    name: "Oceanview Apartment",
    short: "Oceanview Apt",
    unit: "Unit B",
  },
  { id: "garden-apartment", name: "Garden Apartment", unit: "Unit A" },
];

function shortletSeed(today: string, scenario: DeskScenario): DeskData {
  const seeds: ArrivalSeed[] = [
    {
      reference: "RES-1075",
      guest: "Ada Nwosu",
      arrival: "2:00 pm",
      minutes: 840,
      stayTypes: ["oceanview-apartment"],
      nights: 2,
      total: 360000,
      phone: "2348035550175",
    },
    {
      reference: "RES-1071",
      guest: "Tobi Lawal",
      arrival: "1:00 pm",
      minutes: 780,
      stayTypes: ["city-studio", "city-studio"],
      nights: 3,
      total: 540000,
      source: "Marketplace",
      phone: "2348035550171",
    },
    {
      reference: "RES-1073",
      guest: "Ngozi Eze",
      arrival: "3:00 pm",
      minutes: 900,
      stayTypes: ["city-studio"],
      nights: 2,
      total: 180000,
      source: "Direct",
      phone: "2348035550173",
    },
    {
      reference: "RES-1074",
      guest: "Femi Okoro",
      arrival: "4:00 pm",
      minutes: 960,
      stayTypes: ["garden-apartment"],
      nights: 4,
      total: 480000,
      phone: "2348035550174",
    },
    {
      reference: "RES-1070",
      guest: "Lara Bello",
      arrival: "11:00 am",
      minutes: 660,
      stayTypes: ["city-studio"],
      nights: 2,
      rooms: ["studio-4"],
      total: 180000,
      source: "Direct",
      phone: "2348035550170",
      checkedInAt: `${today}T11:05`,
    },
  ];
  const arrivals = seeds.map((seed) => arrivalFrom(today, seed));
  const rooms: DeskRoom[] = [
    room("Studio 1", "city-studio"),
    room("Studio 2", "city-studio"),
    room("Studio 3", "city-studio"),
    room("Studio 4", "city-studio", "ready", { occupiedBy: "RES-1070" }),
    room("Unit B", "oceanview-apartment", "cleaning"),
    room("Unit A", "garden-apartment"),
  ];
  return {
    type: "shortlet",
    types: shortletTypes,
    rooms,
    arrivals: scenario === "no-arrivals" ? [] : arrivals,
    unresolved: null,
    activity: [
      {
        id: "seed-1",
        at: `${today}T11:05`,
        activity: "Check-in completed",
        guest: "Lara Bello · RES-1070",
        room: "Studio 4",
        by: "Adeyemi John",
      },
    ],
    countBy: "reservations",
  };
}

export function getDeskSeed(
  type: DeskType,
  scenario: DeskScenario,
  today: string,
): DeskData {
  return type === "hotel"
    ? hotelSeed(today, scenario)
    : shortletSeed(today, scenario);
}

export const deskOverview = {
  departures: [
    { guest: "Emily Carter", room: "301", time: "9:00 am", status: "Overdue" },
    { guest: "James Smith", room: "415", time: "10:30 am", status: "Overdue" },
  ],
  inHouse: [
    { guest: "Amara Okafor", room: "204", type: "Deluxe King", out: 2 },
    { guest: "Olivia Taylor", room: "502", type: "Executive Suite", out: 0 },
  ],
  departuresExpected: 12,
  departuresDone: 5,
  inHouseGuests: 64,
  occupiedRooms: 52,
};
