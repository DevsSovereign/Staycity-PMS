export type ApprovedRoomType = {
  id: string;
  name: string;
  approved: number;
};

export type HousekeepingState = "not-assessed" | "dirty" | "clean" | "ready";

export type BlockReason =
  | "maintenance"
  | "owner-use"
  | "renovation"
  | "closure"
  | "temporary"
  | "operational";

export type RoomBlock = {
  from: string;
  until: string;
  reason: BlockReason;
  note?: string;
};

export type ExistingBooking = {
  id: string;
  guest: string;
  roomTypeId: string;
  rooms: number;
  checkIn: string;
  checkOut: string;
};

export const blockReasons: { value: BlockReason; label: string }[] = [
  { value: "maintenance", label: "Maintenance / repair" },
  { value: "owner-use", label: "Owner use" },
  { value: "renovation", label: "Renovation" },
  { value: "closure", label: "Other closure" },
];

export const blockReasonShort: Record<BlockReason, string> = {
  maintenance: "Maintenance",
  "owner-use": "Owner use",
  renovation: "Renovation",
  closure: "Closure",
  temporary: "Temporary closure",
  operational: "Operational closure",
};

export const blockReasonNoun: Record<BlockReason, string> = {
  maintenance: "maintenance",
  "owner-use": "owner use",
  renovation: "renovation",
  closure: "closure",
  temporary: "temporary closure",
  operational: "operational closure",
};

export type RegisteredRoom = {
  id: string;
  name: string;
  roomTypeId: string;
  housekeeping: HousekeepingState;
  block: RoomBlock | null;
  addedAt: number;
  floor?: string;
  building?: string;
  notes?: string;
  originalTypeId?: string;
  occupied?: boolean;
  retired?: RoomRetirement | null;
  originalHousekeeping?: HousekeepingState;
};

export type RoomRetirement = {
  reason: string;
  note: string;
  at: string;
};

export type RoomDetails = Pick<RegisteredRoom, "floor" | "building" | "notes">;

export const housekeepingLabels: Record<HousekeepingState, string> = {
  "not-assessed": "Not assessed",
  dirty: "Dirty",
  clean: "Clean",
  ready: "Ready",
};

const approvedRoomTypes: ApprovedRoomType[] = [
  { id: "standard-room", name: "Standard Queen", approved: 12 },
  { id: "deluxe-room", name: "Deluxe King", approved: 10 },
  { id: "executive-suite", name: "Executive Suite", approved: 8 },
];

const seededRanges: Record<string, [string, string, number][]> = {
  "oceanview-apartments": [
    ["standard-room", "1", 8],
    ["deluxe-room", "2", 4],
  ],
};

const approvedByProperty: Record<string, ApprovedRoomType[]> = {};

export function getApprovedRoomTypes(propertyId: string): ApprovedRoomType[] {
  return approvedByProperty[propertyId] ?? approvedRoomTypes;
}

function shiftKey(today: string, days: number) {
  const [year, month, day] = today.split("-").map(Number);
  const date = new Date(year, month - 1, day + days);
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${mm}-${dd}`;
}

const seededBookings: Record<
  string,
  [string, string, number, number, number][]
> = {
  "oceanview-apartments": [
    ["Tola Adeyemi", "standard-room", 2, 0, 2],
    ["Emeka Okafor", "deluxe-room", 1, 1, 3],
    ["Bisi Cole", "standard-room", 1, 2, 4],
  ],
};

const seededBlocks: Record<
  string,
  [string, number, number, string, BlockReason][]
> = {
  "oceanview-apartments": [
    ["standard-room-112", 0, 2, "Plumbing leak", "maintenance"],
    ["deluxe-room-209", 0, 4, "Air conditioning fault", "maintenance"],
    ["standard-room-109", 7, 9, "", "temporary"],
  ],
};

export function getSeededBookings(
  propertyId: string,
  today: string | null,
): ExistingBooking[] {
  if (!today) return [];
  return (seededBookings[propertyId] ?? []).map(
    ([guest, roomTypeId, rooms, start, end], index) => ({
      id: `seed-booking-${index}`,
      guest,
      roomTypeId,
      rooms,
      checkIn: shiftKey(today, start),
      checkOut: shiftKey(today, end),
    }),
  );
}

export function getSeededBlocks(
  propertyId: string,
  today: string | null,
): Record<string, RoomBlock> {
  if (!today) return {};
  return Object.fromEntries(
    (seededBlocks[propertyId] ?? []).map(
      ([roomId, start, end, note, reason]) => [
        roomId,
        {
          from: shiftKey(today, start),
          until: shiftKey(today, end),
          reason,
          note: note || undefined,
        },
      ],
    ),
  );
}

export function nightsBetween(from: string, until: string) {
  const [a, b] = [from, until].map((key) => {
    const [year, month, day] = key.split("-").map(Number);
    return Date.UTC(year, month - 1, day);
  });
  return Math.max(Math.round((b - a) / 86400000), 0);
}

export function lastNight(until: string) {
  return shiftKey(until, -1);
}

const roomNames = (floor: string, from: number, to: number) =>
  Array.from(
    { length: to - from + 1 },
    (_, index) => `${floor}${String(from + index).padStart(2, "0")}`,
  );

const expectedRooms: Record<string, Record<string, string[]>> = {
  "oceanview-apartments": {
    "standard-room": roomNames("1", 9, 12),
    "deluxe-room": roomNames("2", 5, 10),
    "executive-suite": roomNames("3", 1, 8),
  },
};

const seededConditions: Record<
  string,
  Record<string, Record<string, HousekeepingState>>
> = {
  "oceanview-apartments": {
    "standard-room": { "111": "dirty", "112": "dirty" },
    "deluxe-room": { "209": "clean", "210": "dirty" },
    "executive-suite": { "307": "dirty", "308": "clean" },
  },
};

const occupiedByProperty: Record<string, Record<string, string[]>> = {
  "oceanview-apartments": {
    "standard-room": roomNames("1", 1, 8),
    "deluxe-room": roomNames("2", 1, 7),
    "executive-suite": roomNames("3", 1, 5),
  },
};

export function getExpectedRooms(propertyId: string, roomTypeId: string) {
  return expectedRooms[propertyId]?.[roomTypeId] ?? [];
}

export function initialHousekeeping(
  propertyId: string,
  roomTypeId: string,
  name: string,
): HousekeepingState {
  const condition = seededConditions[propertyId]?.[roomTypeId]?.[name];
  if (condition) return condition;
  return expectedRooms[propertyId]?.[roomTypeId]?.includes(name)
    ? "ready"
    : "not-assessed";
}

export function isOccupied(
  propertyId: string,
  room: Pick<RegisteredRoom, "roomTypeId" | "name">,
) {
  return Boolean(
    occupiedByProperty[propertyId]?.[room.roomTypeId]?.includes(room.name),
  );
}

export function getSeededRooms(propertyId: string): RegisteredRoom[] {
  let order = 0;
  return (seededRanges[propertyId] ?? []).flatMap(
    ([roomTypeId, floor, count]) =>
      Array.from({ length: count }, (_, index) => {
        const name = `${floor}${String(index + 1).padStart(2, "0")}`;
        order += 1;
        return {
          id: `${roomTypeId}-${name}`,
          name,
          roomTypeId,
          housekeeping: "ready" as const,
          block: null,
          addedAt: order,
        };
      }),
  );
}

export function pluralRoomType(name: string) {
  return name.endsWith("s") ? name : `${name}s`;
}

export function compareRoomNames(a: string, b: string) {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

export function formatRoomRanges(names: string[]) {
  const sorted = [...names].sort(compareRoomNames);
  const parts: string[] = [];
  let start: string | null = null;
  let previous: string | null = null;
  const flush = () => {
    if (start === null || previous === null) return;
    parts.push(start === previous ? start : `${start}–${previous}`);
  };
  for (const name of sorted) {
    const follows =
      previous !== null &&
      /^\d+$/.test(name) &&
      /^\d+$/.test(previous) &&
      name.length === previous.length &&
      Number(name) === Number(previous) + 1;
    if (!follows) {
      flush();
      start = name;
    }
    previous = name;
  }
  flush();
  return parts.join(", ");
}

export const maxRoomsPerBatch = 200;

export function expandRange(first: string, last: string) {
  const from = first.trim();
  const to = last.trim();
  if (!/^\d+$/.test(from) || !/^\d+$/.test(to)) return [];
  const start = Number(from);
  const end = Number(to);
  if (end < start || end - start >= maxRoomsPerBatch) return [];
  const width = from.length === to.length ? from.length : 0;
  return Array.from({ length: end - start + 1 }, (_, index) =>
    String(start + index).padStart(width, "0"),
  );
}

export function parseRoomList(text: string) {
  return [
    ...new Set(
      text
        .split(/[\n,]+/)
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  ].slice(0, maxRoomsPerBatch);
}

export function nextRoomNumber(names: string[]) {
  const numbers = names.filter((name) => /^\d+$/.test(name));
  if (!numbers.length) return "";
  const highest = numbers.sort(compareRoomNames).at(-1) as string;
  return String(Number(highest) + 1).padStart(highest.length, "0");
}

const shortMonth = new Intl.DateTimeFormat("en-GB", { month: "short" });
const longMonth = new Intl.DateTimeFormat("en-GB", { month: "long" });

function keyParts(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return { date: new Date(year, month - 1, day), year, day };
}

export function formatDayKey(key: string, month: "short" | "long" = "long") {
  const { date, day } = keyParts(key);
  return `${day} ${(month === "short" ? shortMonth : longMonth).format(date)}`;
}

export function formatNightRange(
  from: string,
  until: string,
  month: "short" | "long" = "short",
) {
  const end = lastNight(until);
  const format = month === "short" ? shortMonth : longMonth;
  const start = keyParts(from);
  const finish = keyParts(end);
  if (from >= end) return `${start.day} ${format.format(start.date)}`;
  if (format.format(start.date) === format.format(finish.date)) {
    return `${start.day}–${finish.day} ${format.format(finish.date)}`;
  }
  return `${start.day} ${format.format(start.date)}–${finish.day} ${format.format(finish.date)}`;
}

export function formatStayRange(checkIn: string, checkOut: string) {
  const start = keyParts(checkIn);
  const finish = keyParts(checkOut);
  if (shortMonth.format(start.date) === shortMonth.format(finish.date)) {
    return `${start.day}–${finish.day} ${shortMonth.format(finish.date)}`;
  }
  return `${start.day} ${shortMonth.format(start.date)}–${finish.day} ${shortMonth.format(finish.date)}`;
}

export function describeBlockedNights(from: string, until: string) {
  const nights = nightsBetween(from, until);
  const { year } = keyParts(lastNight(until));
  if (nights <= 1) return `the night of ${formatDayKey(from)} ${year}`;
  if (nights === 2) {
    const first = keyParts(from);
    const second = keyParts(lastNight(until));
    return first.date.getMonth() === second.date.getMonth()
      ? `the nights of ${first.day} and ${formatDayKey(lastNight(until))} ${year}`
      : `the nights of ${formatDayKey(from)} and ${formatDayKey(lastNight(until))} ${year}`;
  }
  return `the nights of ${formatNightRange(from, until, "long")} ${year}`;
}

export type BlockState = "scheduled" | "active" | "ended";

export function blockState(block: RoomBlock, today: string | null): BlockState {
  if (!today || block.from > today) return "scheduled";
  return block.until > today ? "active" : "ended";
}
