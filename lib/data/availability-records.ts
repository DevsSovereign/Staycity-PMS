export type SalesChannel = "direct" | "marketplace";

export const channelLabels: Record<SalesChannel, string> = {
  direct: "Direct",
  marketplace: "Marketplace",
};

export const channelOptions = [
  { value: "direct", label: "Direct sales" },
  { value: "marketplace", label: "Marketplace sales" },
];

const confirmedSeeds: Record<string, number[]> = {
  "standard-room": [7, 7, 6, 5, 6, 8],
  "deluxe-room": [6, 6, 7, 6, 9, 10],
  "executive-suite": [4, 3, 5, 4, 3, 5],
};

const holdSeeds: Record<string, Record<number, number>> = {
  "deluxe-room": { 2: 1, 5: 1 },
};

export type SalesPause = {
  roomTypeId: string;
  channel: SalesChannel;
  from: number;
  until: number;
};

const salesPauses: SalesPause[] = [
  { roomTypeId: "standard-room", channel: "marketplace", from: 1, until: 3 },
];

export function confirmedOn(
  roomTypeId: string,
  offset: number,
  registered: number,
) {
  if (offset < 1 || registered === 0) return 0;
  const seeded = confirmedSeeds[roomTypeId]?.[offset - 1];
  if (seeded !== undefined) return Math.min(seeded, registered);
  const seed = [...roomTypeId].reduce(
    (sum, char) => sum + char.charCodeAt(0),
    0,
  );
  const ratio = 0.35 + ((seed + offset * 7) % 5) * 0.1;
  return Math.min(registered, Math.round(registered * ratio));
}

export function holdsOn(roomTypeId: string, offset: number) {
  return holdSeeds[roomTypeId]?.[offset] ?? 0;
}

export function pausesFor(channel: SalesChannel) {
  return salesPauses.filter((pause) => pause.channel === channel);
}

export function pausedOn(
  roomTypeId: string,
  offset: number,
  channel: SalesChannel,
) {
  return pausesFor(channel).some(
    (pause) =>
      pause.roomTypeId === roomTypeId &&
      pause.from <= offset &&
      offset < pause.until,
  );
}

export type ReservationInView = {
  guest: string;
  reference: string;
  roomTypeId: string;
  rooms: number;
  from: number;
  until: number;
};

export const reservationsInView: ReservationInView[] = [
  {
    guest: "Amara Okafor",
    reference: "RES-1046",
    roomTypeId: "deluxe-room",
    rooms: 1,
    from: -2,
    until: 3,
  },
  {
    guest: "Chidi Eze",
    reference: "RES-1072",
    roomTypeId: "standard-room",
    rooms: 2,
    from: 1,
    until: 4,
  },
  {
    guest: "Grace Williams",
    reference: "RES-1080",
    roomTypeId: "executive-suite",
    rooms: 1,
    from: 3,
    until: 5,
  },
];
