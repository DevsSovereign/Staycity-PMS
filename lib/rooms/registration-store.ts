import { useMemo, useSyncExternalStore } from "react";
import {
  getSeededBlocks,
  getSeededBookings,
  getExpectedRooms,
  getSeededRooms,
  initialHousekeeping,
  isOccupied,
  type ExistingBooking,
  type HousekeepingState,
  type RegisteredRoom,
  type RoomBlock,
  type RoomDetails,
} from "@/lib/data/room-registration";

export type RegistrationBatch = {
  id: string;
  roomTypeId: string;
  names: string[];
};

export type CalendarConfirmation = {
  by: string;
  at: string;
};

export type RoomEdit = Partial<
  Pick<
    RegisteredRoom,
    | "name"
    | "floor"
    | "building"
    | "notes"
    | "roomTypeId"
    | "housekeeping"
    | "retired"
  >
>;

type PropertyState = {
  edits: Record<string, RoomEdit>;
  added: RegisteredRoom[];
  blocks: Record<string, RoomBlock | null>;
  batches: Record<string, RegistrationBatch>;
  bookings: ExistingBooking[];
  confirmation: CalendarConfirmation | null;
};

const emptyState: PropertyState = {
  edits: {},
  added: [],
  blocks: {},
  batches: {},
  bookings: [],
  confirmation: null,
};
const state: Record<string, PropertyState> = {};
const listeners = new Set<() => void>();
let sequence = 1000;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function update(
  propertyId: string,
  change: (current: PropertyState) => PropertyState,
) {
  state[propertyId] = change(state[propertyId] ?? emptyState);
  listeners.forEach((listener) => listener());
}

function usePropertyState(propertyId: string) {
  return useSyncExternalStore(
    subscribe,
    () => state[propertyId] ?? emptyState,
    () => emptyState,
  );
}

const noop = () => () => {};

function todayKey() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function useToday() {
  return useSyncExternalStore(noop, todayKey, () => null);
}

export function registerRooms(
  propertyId: string,
  roomTypeId: string,
  names: string[],
  details: RoomDetails = {},
) {
  const id = `batch-${Date.now()}`;
  const rooms = names.map((name) => {
    sequence += 1;
    return {
      id: `${roomTypeId}-${name}-${sequence}`,
      name,
      roomTypeId,
      housekeeping: initialHousekeeping(propertyId, roomTypeId, name),
      block: null,
      addedAt: sequence,
      ...details,
    };
  });
  update(propertyId, (current) => ({
    ...current,
    added: [...rooms, ...current.added],
    batches: { ...current.batches, [id]: { id, roomTypeId, names } },
  }));
  return id;
}

export function assessRooms(
  propertyId: string,
  roomIds: string[],
  housekeeping: HousekeepingState,
) {
  update(propertyId, (current) => ({
    ...current,
    edits: {
      ...current.edits,
      ...Object.fromEntries(
        roomIds.map((id) => [id, { ...current.edits[id], housekeeping }]),
      ),
    },
  }));
}

export function resetRegistration(propertyId: string) {
  update(propertyId, () => emptyState);
}

export function completeRegistration(
  propertyId: string,
  roomTypes: { id: string; approved: number }[],
) {
  const { added } = state[propertyId] ?? emptyState;
  const rooms = [...added, ...getSeededRooms(propertyId)];
  const taken = new Set(rooms.map((room) => room.name));
  roomTypes.forEach((type, index) => {
    const registered = rooms.filter(
      (room) => room.roomTypeId === type.id,
    ).length;
    const needed = type.approved - registered;
    if (needed <= 0) return;
    const floor = String(index + 1);
    const candidates = [
      ...getExpectedRooms(propertyId, type.id),
      ...Array.from(
        { length: type.approved + needed },
        (_, offset) => `${floor}${String(offset + 1).padStart(2, "0")}`,
      ),
    ];
    const names: string[] = [];
    for (const name of candidates) {
      if (names.length === needed) break;
      if (taken.has(name)) continue;
      taken.add(name);
      names.push(name);
    }
    registerRooms(propertyId, type.id, names);
  });
}

export function setRoomBlocks(
  propertyId: string,
  roomIds: string[],
  block: RoomBlock | null,
) {
  update(propertyId, (current) => ({
    ...current,
    blocks: {
      ...current.blocks,
      ...Object.fromEntries(roomIds.map((roomId) => [roomId, block])),
    },
  }));
}

export function recordBooking(
  propertyId: string,
  booking: Omit<ExistingBooking, "id">,
) {
  sequence += 1;
  update(propertyId, (current) => ({
    ...current,
    bookings: [...current.bookings, { ...booking, id: `booking-${sequence}` }],
  }));
}

export function confirmCalendar(
  propertyId: string,
  confirmation: CalendarConfirmation,
) {
  update(propertyId, (current) => ({ ...current, confirmation }));
}

export function useAllRooms(propertyId: string) {
  const { added, blocks, edits } = usePropertyState(propertyId);
  const today = useToday();
  const seeded = useMemo(() => getSeededRooms(propertyId), [propertyId]);
  const seededBlocks = useMemo(
    () => getSeededBlocks(propertyId, today),
    [propertyId, today],
  );
  return useMemo(
    () =>
      [...added, ...seeded].map((room): RegisteredRoom => {
        const key = `${room.roomTypeId}-${room.name}`;
        const block =
          room.id in blocks
            ? blocks[room.id]
            : key in seededBlocks
              ? seededBlocks[key]
              : room.block;
        return {
          ...room,
          block,
          originalTypeId: room.roomTypeId,
          originalHousekeeping: room.housekeeping,
          occupied: isOccupied(propertyId, room),
          ...edits[room.id],
        };
      }),
    [added, seeded, blocks, seededBlocks, edits, propertyId],
  );
}

export function useRegisteredRooms(propertyId: string) {
  const all = useAllRooms(propertyId);
  return useMemo(() => all.filter((room) => !room.retired), [all]);
}

export function useSetupComplete(
  propertyId: string,
  roomTypes: { id: string; approved: number }[],
) {
  const all = useAllRooms(propertyId);
  return (
    roomTypes.length > 0 &&
    roomTypes.every(
      (type) =>
        all.filter(
          (room) => (room.originalTypeId ?? room.roomTypeId) === type.id,
        ).length >= type.approved,
    )
  );
}

export function updateRoomRecord(
  propertyId: string,
  roomId: string,
  patch: RoomEdit,
) {
  update(propertyId, (current) => ({
    ...current,
    edits: {
      ...current.edits,
      [roomId]: { ...current.edits[roomId], ...patch },
    },
  }));
}

export function useExistingBookings(propertyId: string) {
  const { bookings } = usePropertyState(propertyId);
  const today = useToday();
  const seeded = useMemo(
    () => getSeededBookings(propertyId, today),
    [propertyId, today],
  );
  return useMemo(
    () =>
      [...seeded, ...bookings].sort((a, b) =>
        a.checkIn === b.checkIn
          ? a.checkOut.localeCompare(b.checkOut)
          : a.checkIn.localeCompare(b.checkIn),
      ),
    [seeded, bookings],
  );
}

export function useCalendarConfirmation(propertyId: string) {
  return usePropertyState(propertyId).confirmation;
}

export function useRegistrationBatch(propertyId: string, id: string | null) {
  const { batches } = usePropertyState(propertyId);
  return id ? batches[id] : undefined;
}
