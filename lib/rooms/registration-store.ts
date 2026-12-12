import { useMemo, useSyncExternalStore } from "react";
import {
  getSeededBlocks,
  getSeededBookings,
  getSeededRooms,
  initialHousekeeping,
  type ExistingBooking,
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

type PropertyState = {
  added: RegisteredRoom[];
  blocks: Record<string, RoomBlock | null>;
  batches: Record<string, RegistrationBatch>;
  bookings: ExistingBooking[];
  confirmation: CalendarConfirmation | null;
};

const emptyState: PropertyState = {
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

export function useRegisteredRooms(propertyId: string) {
  const { added, blocks } = usePropertyState(propertyId);
  const today = useToday();
  const seeded = useMemo(() => getSeededRooms(propertyId), [propertyId]);
  const seededBlocks = useMemo(
    () => getSeededBlocks(propertyId, today),
    [propertyId, today],
  );
  return useMemo(
    () =>
      [...added, ...seeded].map((room) => {
        if (room.id in blocks) return { ...room, block: blocks[room.id] };
        if (room.id in seededBlocks)
          return { ...room, block: seededBlocks[room.id] };
        return room;
      }),
    [added, seeded, blocks, seededBlocks],
  );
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
