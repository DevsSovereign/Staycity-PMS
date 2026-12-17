import { shiftKey } from "./front-desk";
import type { Departure, StayActivity } from "./front-desk-departures";

export type HistoryType =
  | "check-in"
  | "partial-check-in"
  | "check-out"
  | "follow-up"
  | "room-changed"
  | "late-check-out"
  | "stay-extended"
  | "payment"
  | "payment-deferred"
  | "guest-update"
  | "guest-request"
  | "reservation"
  | "handover"
  | "system";

export type HistoryRelated =
  | { kind: "stay"; reference: string }
  | { kind: "reservation"; reference: string }
  | { kind: "cleaning"; task: string }
  | { kind: "none" };

export type HistoryEntry = {
  id: string;
  at: string;
  type: HistoryType;
  title: string;
  sub: string;
  guest: string | null;
  reference: string | null;
  rooms: string[];
  roomLabel: string;
  by: string;
  role?: string;
  description: string;
  related: HistoryRelated;
};

export type ActivityFilter =
  | "all"
  | "arrivals"
  | "departures"
  | "stay"
  | "room-changed"
  | "late-check-out"
  | "stay-extended"
  | "payments"
  | "guest-updates"
  | "reservations"
  | "system";

export const activityFilters: {
  value: ActivityFilter;
  label: string;
  child?: boolean;
}[] = [
  { value: "all", label: "All activities" },
  { value: "arrivals", label: "Arrivals" },
  { value: "departures", label: "Departures" },
  { value: "stay", label: "Stay management" },
  { value: "room-changed", label: "Room changed", child: true },
  { value: "late-check-out", label: "Late check-out confirmed", child: true },
  { value: "stay-extended", label: "Stay extended", child: true },
  { value: "payments", label: "Payments" },
  { value: "guest-updates", label: "Guest updates" },
  { value: "reservations", label: "Reservations" },
  { value: "system", label: "System activities" },
];

export const historyUsers = [
  "Adeyemi John",
  "Tolu Adeyemi",
  "System",
  "Chinwe Okafor (former staff)",
];

const groups: Record<ActivityFilter, HistoryType[]> = {
  all: [],
  arrivals: ["check-in", "partial-check-in"],
  departures: ["check-out", "follow-up"],
  stay: ["room-changed", "late-check-out", "stay-extended"],
  "room-changed": ["room-changed"],
  "late-check-out": ["late-check-out"],
  "stay-extended": ["stay-extended"],
  payments: ["payment", "payment-deferred"],
  "guest-updates": ["guest-update", "guest-request"],
  reservations: ["reservation"],
  system: ["handover", "system"],
};

export function matchesActivity(entry: HistoryEntry, filter: ActivityFilter) {
  return filter === "all" || groups[filter].includes(entry.type);
}

type Seed = Omit<HistoryEntry, "id" | "at" | "roomLabel" | "related"> & {
  day: number;
  time: string;
  related?: HistoryRelated;
  roomLabel?: string;
};

function room(list: string[]) {
  return list.length ? list.join(", ") : "—";
}

const seeds: Seed[] = [
  {
    day: 0,
    time: "14:05",
    type: "check-in",
    title: "Guest checked in",
    sub: "Check-in completed",
    guest: "Kemi Ajayi",
    reference: "RES-1047",
    rooms: ["304"],
    by: "Adeyemi John",
    description:
      "Kemi Ajayi was checked in to Room 304. Room 304 is now occupied.",
  },
  {
    day: 0,
    time: "14:02",
    type: "payment",
    title: "Payment recorded",
    sub: "₦157,200 received",
    guest: "Kemi Ajayi",
    reference: "RES-1047",
    rooms: [],
    by: "Adeyemi John",
    description: "₦157,200 was received by POS before check-in. Balance is ₦0.",
    related: { kind: "reservation", reference: "RES-1047" },
  },
  {
    day: 0,
    time: "12:20",
    type: "guest-request",
    title: "Guest request recorded",
    sub: "Extra pillows · Pending",
    guest: "Amara Okafor",
    reference: "RES-1046",
    rooms: ["208"],
    by: "Adeyemi John",
    description:
      "Extra pillows were requested for Room 208. The shared request GS-0205 is pending with Housekeeping.",
  },
  {
    day: 0,
    time: "12:15",
    type: "guest-update",
    title: "Guest contact updated",
    sub: "Phone number corrected",
    guest: "Amara Okafor",
    reference: "RES-1046",
    rooms: ["208"],
    by: "Adeyemi John",
    description:
      "The guest's phone number was corrected on the same reservation. No stay details changed.",
  },
  {
    day: 0,
    time: "12:10",
    type: "handover",
    title: "Housekeeping handover",
    sub: "Cleaning task created",
    guest: "Amara Okafor",
    reference: "RES-1046",
    rooms: ["204"],
    by: "System",
    description:
      "Room 204 was released for cleaning after a room change. Cleaning task HK-0313 was created.",
    related: { kind: "cleaning", task: "HK-0313" },
  },
  {
    day: 0,
    time: "12:10",
    type: "room-changed",
    title: "Room changed",
    sub: "Same booked room type",
    guest: "Amara Okafor",
    reference: "RES-1046",
    rooms: ["204", "208"],
    roomLabel: "204 → 208",
    by: "Adeyemi John",
    description:
      "Room 204 was changed to Room 208 at the guest's request. The previous room was released for cleaning.",
  },
  {
    day: 0,
    time: "12:05",
    type: "partial-check-in",
    title: "Partial check-in",
    sub: "2 of 3 room stays checked in",
    guest: "Bola Adeyemi",
    reference: "RES-1052",
    rooms: ["201", "202"],
    by: "Adeyemi John",
    description:
      "Rooms 201 and 202 were checked in. One room stay remains awaiting check-in.",
  },
  {
    day: 0,
    time: "11:45",
    type: "handover",
    title: "Housekeeping handover",
    sub: "Room released for cleaning",
    guest: "Emily Carter",
    reference: "RES-1042",
    rooms: ["301"],
    by: "System",
    description:
      "Room 301 was released for cleaning after check-out. Cleaning task HK-0312 was created.",
    related: { kind: "cleaning", task: "HK-0312" },
  },
  {
    day: 0,
    time: "11:45",
    type: "late-check-out",
    title: "Late check-out confirmed",
    sub: "New time 2:00 pm",
    guest: "Olivia Taylor",
    reference: "RES-1044",
    rooms: ["502"],
    by: "Tolu Adeyemi",
    role: "Property Manager",
    description:
      "Expected check-out moved from 12:00 pm to 2:00 pm on the same date. No fee was applied.",
  },
  {
    day: 0,
    time: "11:43",
    type: "payment",
    title: "Payment recorded",
    sub: "₦85,000 received",
    guest: "Daniel King",
    reference: "RES-1045",
    rooms: [],
    by: "Tolu Adeyemi",
    role: "Property Manager",
    description: "₦85,000 was received by bank transfer. Balance is ₦0.",
    related: { kind: "reservation", reference: "RES-1045" },
  },
  {
    day: 0,
    time: "11:35",
    type: "check-out",
    title: "Guest checked out",
    sub: "Check-out completed",
    guest: "Daniel King",
    reference: "RES-1045",
    rooms: ["118"],
    by: "Adeyemi John",
    description:
      "Daniel King was checked out of Room 118. The room was set to Vacant and Dirty.",
  },
  {
    day: 0,
    time: "11:25",
    type: "stay-extended",
    title: "Stay extended",
    sub: "1 night added",
    guest: "Michael Brown",
    reference: "RES-1055",
    rooms: ["610"],
    by: "Tolu Adeyemi",
    role: "Property Manager",
    description:
      "The stay was extended by one night in the same room. The additional charge was added to the reservation.",
  },
  {
    day: 0,
    time: "11:15",
    type: "reservation",
    title: "Reservation updated",
    sub: "Arrival time changed",
    guest: "Fatima Bello",
    reference: "RES-1056",
    rooms: [],
    by: "Tolu Adeyemi",
    role: "Property Manager",
    description:
      "The expected arrival time was updated to 6:00 pm. Dates and room type are unchanged.",
    related: { kind: "reservation", reference: "RES-1056" },
  },
  {
    day: 0,
    time: "11:05",
    type: "follow-up",
    title: "Departure follow-up recorded",
    sub: "No response",
    guest: "Grace Williams",
    reference: "RES-1039",
    rooms: ["210"],
    by: "Adeyemi John",
    description:
      "Called the guest; no answer. Occupancy and departure status unchanged.",
  },
  {
    day: 0,
    time: "10:42",
    type: "check-in",
    title: "Guest checked in",
    sub: "Check-in completed",
    guest: "David Wilson",
    reference: "RES-1049",
    rooms: ["205"],
    by: "Adeyemi John",
    description:
      "David Wilson was checked in to Room 205. Room 205 is now occupied.",
  },
  {
    day: 0,
    time: "10:30",
    type: "payment-deferred",
    title: "Payment deferred",
    sub: "Due terms changed",
    guest: "Amina Yusuf",
    reference: "RES-1050",
    rooms: [],
    by: "Tolu Adeyemi",
    role: "Property Manager",
    description:
      "₦75,000 due at check-in was deferred to check-out. No payment was received.",
    related: { kind: "reservation", reference: "RES-1050" },
  },
  {
    day: 0,
    time: "10:15",
    type: "handover",
    title: "Housekeeping handover",
    sub: "Room released for cleaning",
    guest: "Halima Bello",
    reference: "RES-1058",
    rooms: ["714"],
    by: "System",
    description:
      "Room 714 was released for cleaning after check-out. Cleaning task HK-0311 was created.",
    related: { kind: "cleaning", task: "HK-0311" },
  },
  {
    day: 0,
    time: "10:14",
    type: "check-out",
    title: "Guest checked out",
    sub: "Check-out completed",
    guest: "Halima Bello",
    reference: "RES-1058",
    rooms: ["714"],
    by: "Adeyemi John",
    description:
      "Halima Bello was checked out of Room 714. The room was set to Vacant and Dirty.",
  },
  {
    day: 0,
    time: "09:50",
    type: "guest-update",
    title: "Guest contact updated",
    sub: "Email address added",
    guest: "Peter Obi",
    reference: "RES-1057",
    rooms: ["408"],
    by: "Adeyemi John",
    description:
      "An email address was added to the reservation contact. No stay details changed.",
  },
  {
    day: 0,
    time: "09:30",
    type: "payment",
    title: "Payment recorded",
    sub: "₦45,000 received",
    guest: "Sophia Lee",
    reference: "RES-1053",
    rooms: [],
    by: "Tolu Adeyemi",
    role: "Property Manager",
    description: "₦45,000 was received by cash. Balance is ₦15,000.",
    related: { kind: "reservation", reference: "RES-1053" },
  },
  {
    day: 0,
    time: "08:45",
    type: "guest-request",
    title: "Guest request recorded",
    sub: "Airport transfer · Pending",
    guest: "Zainab Ali",
    reference: "RES-1060",
    rooms: ["612"],
    by: "Adeyemi John",
    description:
      "An airport transfer was requested for departure. The shared request is pending with Concierge.",
  },
  {
    day: 0,
    time: "08:20",
    type: "reservation",
    title: "Reservation created",
    sub: "Walk-in booking",
    guest: "Ifeoma Nwosu",
    reference: "RES-1065",
    rooms: [],
    by: "Chinwe Okafor (former staff)",
    role: "Front Desk",
    description:
      "A walk-in reservation was created for one night. The staff account has since been deactivated.",
    related: { kind: "reservation", reference: "RES-1065" },
  },
  {
    day: 0,
    time: "07:10",
    type: "check-out",
    title: "Guest checked out",
    sub: "Early check-out",
    guest: "Kunle Adebayo",
    reference: "RES-1059",
    rooms: ["309"],
    by: "Adeyemi John",
    description:
      "Kunle Adebayo checked out before 8:00 am. Existing charges were unchanged.",
  },
  {
    day: 0,
    time: "06:00",
    type: "system",
    title: "Night audit completed",
    sub: "Business date rolled over",
    guest: null,
    reference: null,
    rooms: [],
    by: "System",
    description:
      "The business date was rolled over and arrival and departure lists were generated.",
  },
  {
    day: -1,
    time: "18:20",
    type: "check-in",
    title: "Guest checked in",
    sub: "Check-in completed",
    guest: "Tola Adebayo",
    reference: "RES-1054",
    rooms: ["312"],
    by: "Adeyemi John",
    description:
      "Tola Adebayo was checked in to Room 312. Room 312 is now occupied.",
  },
  {
    day: -1,
    time: "16:40",
    type: "payment",
    title: "Payment recorded",
    sub: "₦120,000 received",
    guest: "Tola Adebayo",
    reference: "RES-1054",
    rooms: [],
    by: "Tolu Adeyemi",
    role: "Property Manager",
    description: "₦120,000 was received by POS. Balance is ₦0.",
    related: { kind: "reservation", reference: "RES-1054" },
  },
  {
    day: -2,
    time: "14:15",
    type: "check-in",
    title: "Guest checked in",
    sub: "Check-in completed",
    guest: "Amara Okafor",
    reference: "RES-1046",
    rooms: ["204"],
    by: "Adeyemi John",
    description:
      "Amara Okafor was checked in to Room 204. Room 204 is now occupied.",
  },
  {
    day: -2,
    time: "14:00",
    type: "payment",
    title: "Payment recorded",
    sub: "₦180,000 received",
    guest: "Amara Okafor",
    reference: "RES-1046",
    rooms: [],
    by: "Tolu Adeyemi",
    role: "Property Manager",
    description: "₦180,000 was received by bank transfer before check-in.",
    related: { kind: "reservation", reference: "RES-1046" },
  },
  {
    day: -4,
    time: "14:10",
    type: "check-in",
    title: "Guest checked in",
    sub: "Check-in completed",
    guest: "Grace Williams",
    reference: "RES-1039",
    rooms: ["210"],
    by: "Adeyemi John",
    description:
      "Grace Williams was checked in to Room 210. Room 210 is now occupied.",
  },
];

export function historySeeds(today: string): HistoryEntry[] {
  return seeds.map((seed, index) => {
    const { day, time, related, roomLabel, ...rest } = seed;
    return {
      ...rest,
      id: `HIS-${String(index + 1).padStart(3, "0")}`,
      at: `${shiftKey(today, day)}T${time}`,
      roomLabel: roomLabel ?? room(seed.rooms),
      related:
        related ??
        (seed.reference
          ? { kind: "stay", reference: seed.reference }
          : { kind: "none" }),
    };
  });
}

export type StayRecord = {
  activity: string;
  details: string;
  outcome: { tone: "green" | "blue" | "amber"; label: string };
  type: HistoryType;
  sub: string;
  rooms: string[];
  roomLabel: string;
  from?: string;
  to?: string;
};

export function describeActivity(
  stay: Departure,
  item: StayActivity,
): StayRecord {
  const text = item.text;
  const first = stay.rooms[0]?.number ?? "";
  const done = { tone: "green" as const, label: "Completed" };
  const tail = text.includes(" · ")
    ? text.split(" · ").slice(1).join(" · ")
    : "";
  const changed = text.match(/(\d+) → (\d+)/);
  if (changed && /Room changed|reassigned/.test(text)) {
    const [, from, to] = changed;
    return {
      activity: "Room reassigned",
      details: `${from} → ${to}`,
      outcome: done,
      type: "room-changed",
      sub: "Same booked room type",
      rooms: [from, to],
      roomLabel: `${from} → ${to}`,
      from,
      to,
    };
  }
  const queue = text.match(/^Room (\d+) added to Cleaning Queue/);
  if (queue) {
    return {
      activity: "Housekeeping handover",
      details: `Room ${queue[1]}`,
      outcome: { tone: "blue", label: "Created" },
      type: "handover",
      sub: "Cleaning task created",
      rooms: [queue[1]],
      roomLabel: queue[1],
    };
  }
  if (text.startsWith("Guest checked in") || text === "Room stays checked in") {
    const rooms = tail
      ? [tail.replace("Room ", "")]
      : stay.rooms.filter((r) => r.checkedIn).map((r) => r.number);
    return {
      activity: text.startsWith("Guest") ? "Guest checked in" : text,
      details:
        rooms.length === 1 ? `Room ${rooms[0]}` : `Rooms ${rooms.join(", ")}`,
      outcome: done,
      type: rooms.length < stay.rooms.length ? "partial-check-in" : "check-in",
      sub:
        rooms.length < stay.rooms.length
          ? `${rooms.length} of ${stay.rooms.length} room stays checked in`
          : "Check-in completed",
      rooms,
      roomLabel: rooms.join(", "),
    };
  }
  if (text.startsWith("Payment recorded")) {
    return {
      activity: "Payment recorded",
      details: tail,
      outcome: { tone: "green", label: "Recorded" },
      type: "payment",
      sub: `${tail} received`,
      rooms: [],
      roomLabel: "—",
    };
  }
  if (/checked out/.test(text)) {
    return {
      activity: "Guest checked out",
      details: `Room ${first}`,
      outcome: done,
      type: "check-out",
      sub: "Check-out completed",
      rooms: [first],
      roomLabel: first,
    };
  }
  if (text.startsWith("Guest request created")) {
    return {
      activity: "Guest request recorded",
      details: tail,
      outcome: { tone: "blue", label: "Created" },
      type: "guest-request",
      sub: `${tail} · Pending`,
      rooms: [first],
      roomLabel: first,
    };
  }
  if (text.startsWith("Guest contact details updated")) {
    return {
      activity: "Guest contact updated",
      details: "Contact details",
      outcome: done,
      type: "guest-update",
      sub: "Contact details corrected",
      rooms: [first],
      roomLabel: first,
    };
  }
  if (text.startsWith("Late check-out confirmed")) {
    return {
      activity: "Late check-out confirmed",
      details: `New time ${stay.time}`,
      outcome: done,
      type: "late-check-out",
      sub: `New time ${stay.time}`,
      rooms: [first],
      roomLabel: first,
    };
  }
  if (
    text.startsWith("Stay extension confirmed") ||
    / extended to /.test(text)
  ) {
    return {
      activity: "Stay extended",
      details: text,
      outcome: done,
      type: "stay-extended",
      sub: "Stay extension confirmed",
      rooms: [first],
      roomLabel: first,
    };
  }
  if (text.startsWith("Extension proposal sent")) {
    return {
      activity: "Extension proposal sent",
      details: "Sent through StayCity",
      outcome: { tone: "blue", label: "Awaiting guest" },
      type: "stay-extended",
      sub: "Awaiting guest",
      rooms: [first],
      roomLabel: first,
    };
  }
  if (text.startsWith("Extension proposal not accepted")) {
    return {
      activity: "Extension proposal not accepted",
      details: "Declined by guest",
      outcome: { tone: "amber", label: "Not accepted" },
      type: "stay-extended",
      sub: "Declined by guest",
      rooms: [first],
      roomLabel: first,
    };
  }
  if (text.startsWith("Departure follow-up recorded")) {
    return {
      activity: "Departure follow-up",
      details: tail,
      outcome: { tone: "green", label: "Recorded" },
      type: "follow-up",
      sub: tail,
      rooms: [first],
      roomLabel: first,
    };
  }
  return {
    activity: text,
    details: "—",
    outcome: { tone: "green", label: "Recorded" },
    type: "system",
    sub: "Recorded",
    rooms: [],
    roomLabel: "—",
  };
}

export function liveHistory(stays: Departure[]): HistoryEntry[] {
  return stays.flatMap((stay) =>
    stay.activity
      .filter((item) => item.id.startsWith("activity-"))
      .map((item) => {
        const record = describeActivity(stay, item);
        return {
          id: `LIVE-${item.id}`,
          at: item.at,
          type: record.type,
          title:
            record.type === "room-changed" ? "Room changed" : record.activity,
          sub: record.sub,
          guest: stay.stayingGuest,
          reference: stay.reference,
          rooms: record.rooms,
          roomLabel: record.roomLabel,
          by: item.by,
          description: item.note
            ? `${item.text}. ${item.note}`
            : `${item.text}.`,
          related: { kind: "stay", reference: stay.reference } as const,
        };
      }),
  );
}
