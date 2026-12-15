import type { BlockReason, RegisteredRoom } from "@/lib/data/room-registration";

export type RestrictionKind = "block" | "sale" | "admin";
export type RestrictionChannel = "marketplace" | "direct" | "all";
export type RestrictionSource = "inventory" | "maintenance" | "staycity";
export type RestrictionStatus =
  "scheduled" | "active" | "end-due" | "ended" | "cancelled";

export type RestrictionClosure = {
  status: "ended" | "cancelled";
  at: string;
  note?: string;
};

export type Restriction = {
  reference: string;
  kind: RestrictionKind;
  roomKey?: string;
  roomTypeId: string;
  reason: string;
  blockReason?: BlockReason;
  note?: string;
  from: string;
  until: string | null;
  channel: RestrictionChannel;
  source: RestrictionSource;
  issue?: string;
  createdBy: string;
  createdAt: string;
  closed?: RestrictionClosure;
};

export const blockReasonLabels: Record<BlockReason, string> = {
  maintenance: "Maintenance",
  "owner-use": "Owner / private use",
  renovation: "Renovation",
  closure: "Other closure",
  temporary: "Temporary closure",
  operational: "Operational closure",
};

export const blockReasonOptions: { value: BlockReason; label: string }[] = [
  { value: "owner-use", label: "Owner / private use" },
  { value: "temporary", label: "Temporary closure" },
  { value: "operational", label: "Operational closure" },
  { value: "renovation", label: "Renovation" },
];

export const saleReasonOptions = [
  "Operational sales pause",
  "Rate or content update",
  "Overbooking protection",
  "Group or event hold",
].map((value) => ({ value, label: value }));

export const channelScopeLabels: Record<RestrictionChannel, string> = {
  marketplace: "Marketplace only",
  direct: "Direct only",
  all: "All channels",
};

export const channelColumnLabels: Record<RestrictionChannel, string> = {
  marketplace: "Marketplace",
  direct: "Direct",
  all: "Both",
};

export const channelNames: Record<RestrictionChannel, string> = {
  marketplace: "Marketplace",
  direct: "Direct",
  all: "all-channel",
};

export const statusLabels: Record<RestrictionStatus, string> = {
  scheduled: "Scheduled",
  active: "Active",
  "end-due": "End confirmation due",
  ended: "Ended",
  cancelled: "Cancelled",
};

export const sourceLabels: Record<RestrictionSource, string> = {
  inventory: "Inventory",
  maintenance: "Maintenance",
  staycity: "StayCity",
};

export function shiftDay(key: string, offset: number) {
  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(year, month - 1, day + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function stamp(today: string, offset: number, time: string) {
  const [year, month, day] = shiftDay(today, offset).split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(year, month - 1, day, hours, minutes).toISOString();
}

export function getSeedRestrictions(today: string): Restriction[] {
  const block = (
    reference: string,
    roomKey: string,
    roomTypeId: string,
    blockReason: BlockReason,
    from: number,
    until: number,
    extra: Partial<Restriction> = {},
  ): Restriction => ({
    reference,
    kind: "block",
    roomKey,
    roomTypeId,
    blockReason,
    reason: blockReasonLabels[blockReason],
    from: shiftDay(today, from),
    until: shiftDay(today, until),
    channel: "all",
    source: "inventory",
    createdBy: "Adeyemi John",
    createdAt: stamp(today, Math.min(from, 0) - 1, "10:15"),
    ...extra,
  });
  return [
    block("BLK-014", "deluxe-room-209", "deluxe-room", "maintenance", 0, 4, {
      source: "maintenance",
      issue: "MNT-023",
      createdBy: "Tolu Adeyemi",
      createdAt: stamp(today, 0, "08:20"),
    }),
    block(
      "BLK-015",
      "standard-room-112",
      "standard-room",
      "maintenance",
      0,
      2,
      {
        source: "maintenance",
        issue: "MNT-022",
        createdBy: "Tolu Adeyemi",
        createdAt: stamp(today, 0, "08:20"),
      },
    ),
    block("BLK-016", "standard-room-109", "standard-room", "temporary", 7, 9),
    block("BLK-012", "deluxe-room-207", "deluxe-room", "owner-use", -4, -2, {
      closed: { status: "ended", at: stamp(today, -2, "11:30") },
    }),
    {
      reference: "SALE-003",
      kind: "sale",
      roomTypeId: "executive-suite",
      reason: "Operational sales pause",
      from: shiftDay(today, -8),
      until: shiftDay(today, -6),
      channel: "marketplace",
      source: "inventory",
      createdBy: "Adeyemi John",
      createdAt: stamp(today, -9, "10:00"),
      closed: { status: "ended", at: stamp(today, -6, "00:00") },
    },
    block(
      "BLK-009",
      "executive-suite-308",
      "executive-suite",
      "operational",
      -6,
      -4,
      {
        closed: { status: "cancelled", at: stamp(today, -7, "16:40") },
      },
    ),
    {
      reference: "ADM-001",
      kind: "admin",
      roomTypeId: "deluxe-room",
      reason: "Listing reassessment required",
      from: shiftDay(today, -1),
      until: null,
      channel: "marketplace",
      source: "staycity",
      createdBy: "StayCity Administration",
      createdAt: stamp(today, -1, "09:00"),
      closed: { status: "ended", at: stamp(today, 0, "09:30") },
    },
  ];
}

export function restrictionStatus(
  restriction: Restriction,
  asOf: string,
): RestrictionStatus {
  if (restriction.closed) return restriction.closed.status;
  if (restriction.kind === "admin") return "active";
  if (asOf < restriction.from) return "scheduled";
  if (!restriction.until || asOf < restriction.until) return "active";
  if (restriction.kind === "block" && restriction.blockReason === "owner-use")
    return "end-due";
  if (restriction.source === "maintenance") return "active";
  return "ended";
}

export function matchesRoom(room: RegisteredRoom, key: string | undefined) {
  if (!key) return false;
  return (
    room.id === key ||
    `${room.originalTypeId ?? room.roomTypeId}-${room.name}` === key
  );
}

const dayMonth = new Intl.DateTimeFormat("en-GB", {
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

export function parseKey(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function nightCount(from: string, until: string) {
  return Math.round(
    (parseKey(until).getTime() - parseKey(from).getTime()) / 86_400_000,
  );
}

export function nightSpan(from: string, until: string) {
  const first = parseKey(from);
  const last = parseKey(shiftDay(until, -1));
  if (first.getTime() === last.getTime()) return dayMonth.format(first);
  return first.getMonth() === last.getMonth()
    ? `${first.getDate()}–${dayMonth.format(last)}`
    : `${dayMonth.format(first)} – ${dayMonth.format(last)}`;
}

export function dayLabel(key: string) {
  return dayMonth.format(parseKey(key));
}

export function longDayLabel(key: string) {
  return longDay.format(parseKey(key));
}

export function timeLabel(iso: string) {
  return clock.format(new Date(iso)).toLowerCase();
}

export function shortStamp(iso: string) {
  return `${dayMonth.format(new Date(iso))} · ${timeLabel(iso)}`;
}

export function longStamp(iso: string) {
  return `${longDay.format(new Date(iso))} · ${timeLabel(iso)}`;
}

export function stayRange(from: string, until: string) {
  const first = parseKey(from);
  const last = parseKey(until);
  const range =
    first.getMonth() === last.getMonth()
      ? `${first.getDate()}–${dayMonth.format(last)}`
      : `${dayMonth.format(first)} – ${dayMonth.format(last)}`;
  return `${range} ${last.getFullYear()}`;
}

const numberWords = [
  "No",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
];

export function countWord(count: number) {
  return numberWords[count] ?? String(count);
}

export function joinAnd(items: string[]) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}
