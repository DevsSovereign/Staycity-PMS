import {
  blockReasonNoun,
  blockState,
  type RegisteredRoom,
} from "@/lib/data/room-registration";
import { floorLabel } from "@/lib/data/room-type-details";

export type RoomEventKind =
  "front-desk" | "housekeeping" | "maintenance" | "inventory";

export type RoomEventIcon =
  | "check-in"
  | "check-out"
  | "ready"
  | "clean"
  | "dirty"
  | "maintenance"
  | "edit"
  | "registered"
  | "type"
  | "retired"
  | "block";

export type RoomEvent = {
  id: string;
  kind: RoomEventKind;
  icon: RoomEventIcon;
  title: string;
  summary: string;
  by: string;
  role: string;
  at: string;
  changes: { label: string; value: string }[];
  reason?: string;
};

export const eventKindLabels: Record<RoomEventKind, string> = {
  "front-desk": "Front Desk",
  housekeeping: "Housekeeping",
  maintenance: "Maintenance",
  inventory: "Physical inventory",
};

const defaultNotes = [
  "Quiet side",
  "Corner room",
  "Garden view",
  "Quiet side",
  "Near lift",
  "Street view",
  "Garden view",
  "Near stairs",
  "Corner room",
  "Near lift",
];

export function roomFloor(room: RegisteredRoom) {
  return room.floor?.trim() || floorLabel(room.name);
}

export function roomFloorShort(room: RegisteredRoom) {
  return roomFloor(room).replace(/\s*floor$/i, "");
}

export function roomLocation(room: RegisteredRoom) {
  return room.building?.trim() || "Main building";
}

export function roomNote(room: RegisteredRoom) {
  if (room.notes !== undefined) return room.notes.trim() || "—";
  const digit = Number(room.name.at(-1));
  return Number.isFinite(digit) ? defaultNotes[digit] : "—";
}

function dayAt(today: string, offset: number, time: string) {
  const [year, month, day] = today.split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(year, month - 1, day + offset, hours, minutes).toISOString();
}

const shortDay = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});
const longDay = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
const clock = new Intl.DateTimeFormat("en-GB", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

export function eventDate(at: string) {
  return longDay.format(new Date(at));
}

export function eventTime(at: string) {
  return clock.format(new Date(at)).toLowerCase();
}

export function eventStamp(at: string) {
  return `${shortDay.format(new Date(at))} · ${eventTime(at)}`;
}

export function eventLongStamp(at: string) {
  return `${eventDate(at)} · ${eventTime(at)}`;
}

function keyDate(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

const stayGuests: [string, string][] = [
  ["Zainab Bello", "RES-1043"],
  ["Chidi Nwosu", "RES-1041"],
  ["Halima Musa", "RES-1040"],
  ["Kunle Ajayi", "RES-1038"],
  ["Ngozi Eze", "RES-1037"],
  ["Femi Johnson", "RES-1035"],
  ["Bola Hassan", "RES-1034"],
  ["Uche Obi", "RES-1033"],
];

export type RoomStay = {
  guest: string;
  reference: string;
  checkIn: string;
  checkOut: string;
};

export function getRoomStay(
  room: RegisteredRoom,
  today: string | null,
): RoomStay | null {
  if (!room.occupied || !today) return null;
  const special = matches(room, "deluxe-room-204");
  const index =
    [...room.id].reduce((total, char) => total + char.charCodeAt(0), 0) %
    stayGuests.length;
  const [guest, reference] = special
    ? ["Amara Okafor", "RES-1046"]
    : stayGuests[index];
  return {
    guest,
    reference,
    checkIn: dayAt(today, -2, "14:15"),
    checkOut: dayAt(today, 3, "12:00"),
  };
}

function matches(room: RegisteredRoom, key: string) {
  return (
    room.id === key ||
    `${room.originalTypeId ?? room.roomTypeId}-${room.name}` === key
  );
}

const issueReferences: Record<string, string> = {
  "deluxe-room-209": "MNT-023",
  "standard-room-112": "MNT-022",
};

export type RoomMaintenance = {
  title: string;
  reference: string;
  began: string;
  expected: string;
  status: "In progress" | "Scheduled";
};

export function getRoomMaintenance(
  room: RegisteredRoom,
  today: string | null,
): RoomMaintenance | null {
  if (!room.block) return null;
  const state = blockState(room.block, today);
  if (state === "ended") return null;
  const lastNight = keyDate(room.block.until);
  lastNight.setDate(lastNight.getDate() - 1);
  return {
    title:
      room.block.note?.trim() ||
      `${blockReasonNoun[room.block.reason][0].toUpperCase()}${blockReasonNoun[room.block.reason].slice(1)} block`,
    reference:
      Object.entries(issueReferences).find(([key]) =>
        matches(room, key),
      )?.[1] ?? "—",
    began: `${shortDay.format(keyDate(room.block.from))} · 8:20 am`,
    expected: longDay.format(lastNight),
    status: state === "active" ? "In progress" : "Scheduled",
  };
}

export function lastConditionTime(room: RegisteredRoom, today: string | null) {
  if (!today) return "—";
  if (room.housekeeping === "not-assessed") return "Not yet assessed";
  if (room.occupied) return eventStamp(dayAt(today, -2, "12:10"));
  if (room.block) return eventStamp(dayAt(today, 0, "07:30"));
  if (room.housekeeping === "dirty")
    return eventStamp(dayAt(today, 0, "10:05"));
  if (room.housekeeping === "clean")
    return eventStamp(dayAt(today, 0, "09:15"));
  return eventStamp(dayAt(today, 0, "10:40"));
}

const people = {
  frontDesk: { by: "Tolu Adeyemi", role: "Front Desk" },
  frontDeskAlt: { by: "David Ade", role: "Front Desk" },
  housekeeping: { by: "Aisha Bello", role: "Housekeeping" },
  system: { by: "System", role: "Automated" },
  manager: { by: "Adeyemi John", role: "Property Manager" },
};

export function getSeedRoomEvents(
  room: RegisteredRoom,
  today: string | null,
  typeName: string,
): RoomEvent[] {
  if (!today) return [];
  const events: Omit<RoomEvent, "id">[] = [];
  const add = (
    offset: number,
    time: string,
    event: Omit<RoomEvent, "id" | "at" | "changes"> & {
      changes?: RoomEvent["changes"];
    },
  ) =>
    events.push({
      ...event,
      changes: event.changes ?? [],
      at: dayAt(today, offset, time),
    });

  const seeded = room.housekeeping !== "not-assessed";
  if (room.occupied) {
    const stay = getRoomStay(room, today);
    add(-2, "14:15", {
      kind: "front-desk",
      icon: "check-in",
      title: "Guest checked in",
      summary: stay ? `${stay.reference} · ${stay.guest}` : "Guest arrival",
      ...people.frontDesk,
    });
    add(-2, "12:10", {
      kind: "housekeeping",
      icon: "ready",
      title: "Room marked Ready",
      summary: "Housekeeping inspection completed",
      ...people.housekeeping,
    });
    add(-2, "11:00", {
      kind: "housekeeping",
      icon: "clean",
      title: "Room marked Clean",
      summary: "Housekeeping condition updated",
      ...people.housekeeping,
    });
    add(-2, "09:20", {
      kind: "front-desk",
      icon: "check-out",
      title: "Guest checked out",
      summary: "RES-1036",
      ...people.frontDeskAlt,
    });
    add(-2, "09:20", {
      kind: "housekeeping",
      icon: "dirty",
      title: "Room marked Dirty",
      summary: "Checkout turnover",
      ...people.system,
    });
  } else if (room.block && blockState(room.block, today) === "active") {
    const maintenance = getRoomMaintenance(room, today);
    add(0, "08:20", {
      kind: "maintenance",
      icon: "maintenance",
      title: "Maintenance block started",
      summary: maintenance
        ? `${maintenance.reference} · ${maintenance.title}`
        : "Maintenance block",
      ...people.frontDesk,
    });
    if (room.housekeeping === "clean" || room.housekeeping === "ready")
      add(0, "07:30", {
        kind: "housekeeping",
        icon: "clean",
        title: "Room marked Clean",
        summary: "Housekeeping condition updated",
        ...people.housekeeping,
      });
    add(0, "07:00", {
      kind: "front-desk",
      icon: "check-out",
      title: "Room checked out",
      summary: "RES-1039",
      ...people.frontDeskAlt,
    });
  } else if (seeded) {
    if (room.housekeeping === "ready") {
      add(0, "10:40", {
        kind: "housekeeping",
        icon: "ready",
        title: "Room marked Ready",
        summary: "Housekeeping inspection completed",
        ...people.housekeeping,
      });
    }
    if (room.housekeeping === "ready" || room.housekeeping === "clean") {
      add(0, "09:15", {
        kind: "housekeeping",
        icon: "clean",
        title: "Room marked Clean",
        summary: "Housekeeping condition updated",
        ...people.housekeeping,
      });
    }
    add(0, room.housekeeping === "dirty" ? "10:05" : "08:00", {
      kind: "housekeeping",
      icon: "dirty",
      title: "Room marked Dirty",
      summary: "Checkout turnover",
      ...people.system,
    });
    add(0, room.housekeeping === "dirty" ? "10:05" : "08:00", {
      kind: "front-desk",
      icon: "check-out",
      title: "Guest checked out",
      summary: "RES-1042",
      ...people.frontDeskAlt,
    });
  }

  if (matches(room, "deluxe-room-204")) {
    add(-12, "15:00", {
      kind: "inventory",
      icon: "edit",
      title: "Room identifier updated",
      summary: "Internal identifier correction",
      ...people.manager,
      changes: [
        { label: "Previous identifier", value: "240" },
        { label: "New identifier", value: "204" },
      ],
      reason: "Registered with an incorrect room number.",
    });
  }
  add(seeded ? -14 : 0, seeded ? "09:12" : "00:00", {
    kind: "inventory",
    icon: "registered",
    title: "Room registered",
    summary: `Physical room record created under ${typeName}`,
    ...people.manager,
  });
  return events.map((event, index) => ({
    ...event,
    id: `${room.id}-seed-${index}`,
  }));
}

export function getCapacityNights(today: string, current: number) {
  return [
    { offset: 1, confirmed: current - 2, holds: 2 },
    { offset: 2, confirmed: current - 2, holds: 1 },
    { offset: 3, confirmed: current - 3, holds: 1 },
  ].map((night) => ({
    date: longDay.format(
      new Date(
        keyDate(today).getFullYear(),
        keyDate(today).getMonth(),
        keyDate(today).getDate() + night.offset,
      ),
    ),
    eligible: current - 1,
    confirmed: night.confirmed,
    holds: night.holds,
    required: night.confirmed + night.holds,
  }));
}
