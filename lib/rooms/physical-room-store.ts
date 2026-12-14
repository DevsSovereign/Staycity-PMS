import { useMemo, useSyncExternalStore } from "react";
import {
  getSeedRoomEvents,
  type RoomEvent,
} from "@/lib/data/physical-room-records";
import type { RegisteredRoom } from "@/lib/data/room-registration";

export type TypeChangeDraft = { to: string; reason: string };
export type RetireDraft = { reason: string; note: string };
export type TypeChangeResult = {
  from: string;
  to: string;
  name: string;
  fromCount: number;
  toCount: number;
  total: number;
};
export type CapacityConflict = {
  roomId: string;
  typeId: string;
  current: number;
  source: "retire" | "change-type";
};

type State = {
  events: Record<string, RoomEvent[]>;
  typeDrafts: Record<string, TypeChangeDraft>;
  retireDrafts: Record<string, RetireDraft>;
  results: Record<string, TypeChangeResult>;
  conflicts: Record<string, CapacityConflict>;
  checked: Record<string, boolean>;
};

let state: State = {
  events: {},
  typeDrafts: {},
  retireDrafts: {},
  results: {},
  conflicts: {},
  checked: {},
};
const listeners = new Set<() => void>();
const noEvents: RoomEvent[] = [];
let sequence = 0;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function update(change: (current: State) => State) {
  state = change(state);
  listeners.forEach((listener) => listener());
}

function useStore() {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
}

const keyOf = (propertyId: string, roomId: string) => `${propertyId}:${roomId}`;

export function recordRoomEvent(
  propertyId: string,
  roomId: string,
  event: Omit<RoomEvent, "id" | "at">,
) {
  sequence += 1;
  const key = keyOf(propertyId, roomId);
  const item = {
    ...event,
    id: `room-event-${sequence}`,
    at: new Date().toISOString(),
  };
  update((current) => ({
    ...current,
    events: {
      ...current.events,
      [key]: [item, ...(current.events[key] ?? [])],
    },
  }));
}

export function useRoomEvents(
  propertyId: string,
  room: RegisteredRoom | undefined,
  today: string | null,
  typeName: string,
) {
  const { events } = useStore();
  const recorded = room
    ? (events[keyOf(propertyId, room.id)] ?? noEvents)
    : noEvents;
  return useMemo(
    () =>
      room
        ? [
            ...recorded,
            ...getSeedRoomEvents(
              {
                ...room,
                roomTypeId: room.originalTypeId ?? room.roomTypeId,
                housekeeping: room.originalHousekeeping ?? room.housekeeping,
              },
              today,
              typeName,
            ),
          ].sort((a, b) => b.at.localeCompare(a.at))
        : [],
    [recorded, room, today, typeName],
  );
}

export function setTypeChangeDraft(
  propertyId: string,
  roomId: string,
  draft: TypeChangeDraft,
) {
  update((current) => ({
    ...current,
    typeDrafts: { ...current.typeDrafts, [keyOf(propertyId, roomId)]: draft },
  }));
}

export function useTypeChangeDraft(propertyId: string, roomId: string) {
  return useStore().typeDrafts[keyOf(propertyId, roomId)];
}

export function setRetireDraft(
  propertyId: string,
  roomId: string,
  draft: RetireDraft,
) {
  update((current) => ({
    ...current,
    retireDrafts: {
      ...current.retireDrafts,
      [keyOf(propertyId, roomId)]: draft,
    },
  }));
}

export function useRetireDraft(propertyId: string, roomId: string) {
  return useStore().retireDrafts[keyOf(propertyId, roomId)];
}

export function setTypeChangeResult(
  propertyId: string,
  roomId: string,
  result: TypeChangeResult,
) {
  update((current) => ({
    ...current,
    results: { ...current.results, [keyOf(propertyId, roomId)]: result },
  }));
}

export function useTypeChangeResult(propertyId: string, roomId: string) {
  return useStore().results[keyOf(propertyId, roomId)];
}

export function checkCapacity(propertyId: string, conflict: CapacityConflict) {
  if (state.checked[propertyId]) return true;
  update((current) => ({
    ...current,
    checked: { ...current.checked, [propertyId]: true },
    conflicts: { ...current.conflicts, [propertyId]: conflict },
  }));
  return false;
}

export function useCapacityConflict(propertyId: string) {
  return useStore().conflicts[propertyId];
}
