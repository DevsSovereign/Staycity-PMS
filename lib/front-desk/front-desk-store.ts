import { useSyncExternalStore } from "react";
import {
  getDeskSeed,
  naira,
  roomName,
  stampOf,
  type Arrival,
  type CheckInOutcome,
  type DeskData,
  type DeskRole,
  type DeskScenario,
  type DeskType,
} from "@/lib/data/front-desk";
import { useToday } from "@/lib/rooms/registration-store";
import { toast } from "@/lib/toast/toast-store";

export type OverviewState = "initial" | "quiet" | "operating";

type Preview = {
  type: DeskType;
  role: DeskRole;
  scenario: DeskScenario;
  outcome: CheckInOutcome;
  overview: OverviewState;
};

let preview: Preview = {
  type: "hotel",
  role: "front-desk",
  scenario: "live",
  outcome: "complete",
  overview: "operating",
};
let data: Record<string, DeskData> = {};
const seedCache = new Map<string, DeskData>();
const listeners = new Set<() => void>();
let sequence = 0;

const actor = "Adeyemi John";

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notify() {
  listeners.forEach((listener) => listener());
}

function keyOf() {
  return `${preview.type}:${preview.scenario}`;
}

function seed(key: string, today: string) {
  const cacheKey = `${key}:${today}`;
  const cached = seedCache.get(cacheKey);
  if (cached) return cached;
  const [type, scenario] = key.split(":") as [DeskType, DeskScenario];
  const next = getDeskSeed(type, scenario, today);
  seedCache.set(cacheKey, next);
  return next;
}

function current(today: string) {
  return data[keyOf()] ?? seed(keyOf(), today);
}

function update(today: string, change: (value: DeskData) => DeskData) {
  data = { ...data, [keyOf()]: change(current(today)) };
  notify();
}

function patchArrival(
  value: DeskData,
  reference: string,
  change: (arrival: Arrival) => Arrival,
): DeskData {
  if (value.unresolved?.reference === reference) {
    return { ...value, unresolved: change(value.unresolved) };
  }
  return {
    ...value,
    arrivals: value.arrivals.map((item) =>
      item.reference === reference ? change(item) : item,
    ),
  };
}

function log(
  value: DeskData,
  activity: string,
  arrival: Arrival,
  room: string,
): DeskData {
  sequence += 1;
  return {
    ...value,
    activity: [
      {
        id: `log-${sequence}`,
        at: stampOf(new Date()),
        activity,
        guest: `${arrival.guest} · ${arrival.reference}`,
        room,
        by: actor,
      },
      ...value.activity,
    ],
  };
}

export function useDeskPreview() {
  return useSyncExternalStore(
    subscribe,
    () => preview,
    () => preview,
  );
}

export function setDeskPreview(next: Partial<Preview>) {
  const reseed =
    (next.scenario && next.scenario !== preview.scenario) ||
    (next.type && next.type !== preview.type);
  preview = { ...preview, ...next };
  if (reseed) {
    const key = keyOf();
    const rest = { ...data };
    delete rest[key];
    data = rest;
  }
  notify();
}

export function useDeskData() {
  const today = useToday();
  return useSyncExternalStore(
    subscribe,
    () => (today ? current(today) : null),
    () => null,
  );
}

export function findArrival(value: DeskData, reference: string) {
  if (value.unresolved?.reference === reference) return value.unresolved;
  return value.arrivals.find((item) => item.reference === reference) ?? null;
}

export function updateContact(
  today: string,
  reference: string,
  email: string,
  phone: string,
) {
  update(today, (value) =>
    patchArrival(value, reference, (arrival) => ({
      ...arrival,
      email,
      phone,
    })),
  );
}

export function recordPayment(
  today: string,
  reference: string,
  amount: number,
  method: string,
) {
  update(today, (value) => {
    const next = patchArrival(value, reference, (arrival) => ({
      ...arrival,
      received: arrival.received + amount,
    }));
    const arrival = findArrival(next, reference);
    return arrival ? log(next, "Payment recorded", arrival, "—") : next;
  });
  toast({
    title: `Payment recorded successfully · ${naira(amount)} received via ${method}.`,
  });
}

export function deferPayment(
  today: string,
  reference: string,
  amount: number,
  due: string,
) {
  update(today, (value) => {
    const next = patchArrival(value, reference, (arrival) => ({
      ...arrival,
      deferral: { amount, due, by: `${actor} · Property Manager` },
    }));
    const arrival = findArrival(next, reference);
    return arrival ? log(next, "Payment deferred", arrival, "—") : next;
  });
}

export type Assignment = { stayId: string; roomId: string };

export type CheckInResult =
  | { kind: "complete"; at: Date }
  | { kind: "taken"; roomId: string }
  | { kind: "interrupted"; roomId: string }
  | { kind: "cancelled" };

export function completeCheckIn(
  today: string,
  reference: string,
  assignments: Assignment[],
): CheckInResult {
  const outcome = preview.outcome;
  if (outcome !== "complete") {
    preview = { ...preview, outcome: "complete" };
  }
  const firstRoom = assignments[0]?.roomId ?? "";
  if (outcome === "taken") {
    update(today, (value) => ({
      ...value,
      rooms: value.rooms.map((item) =>
        item.id === firstRoom ? { ...item, occupiedBy: "RES-1099" } : item,
      ),
    }));
    return { kind: "taken", roomId: firstRoom };
  }
  if (outcome === "interrupted") {
    update(today, (value) =>
      patchArrival(value, reference, (arrival) => ({
        ...arrival,
        unconfirmed: { roomId: firstRoom, checks: 0 },
      })),
    );
    return { kind: "interrupted", roomId: firstRoom };
  }
  if (outcome === "cancelled") {
    update(today, (value) =>
      patchArrival(value, reference, (arrival) => ({
        ...arrival,
        cancelled: true,
      })),
    );
    return { kind: "cancelled" };
  }
  const at = new Date();
  update(today, (value) => {
    const roomFor = new Map(assignments.map((a) => [a.stayId, a.roomId]));
    const wasUnresolved = value.unresolved?.reference === reference;
    let next = patchArrival(value, reference, (arrival) => ({
      ...arrival,
      unconfirmed: null,
      lateRecorded: false,
      checkedInAt: stampOf(at),
      stays: arrival.stays.map((stay) =>
        roomFor.has(stay.id)
          ? { ...stay, roomId: roomFor.get(stay.id) ?? null, checkedIn: true }
          : stay,
      ),
    }));
    next = {
      ...next,
      rooms: next.rooms.map((item) =>
        [...roomFor.values()].includes(item.id)
          ? { ...item, occupiedBy: reference }
          : item,
      ),
    };
    const arrival = findArrival(next, reference);
    if (arrival) {
      next = log(
        next,
        "Check-in completed",
        arrival,
        assignments
          .map((a) => roomName(next, a.roomId).replace(/^Room /, ""))
          .join(", "),
      );
    }
    if (wasUnresolved && next.unresolved) {
      next = {
        ...next,
        arrivals: [...next.arrivals, next.unresolved],
        unresolved: null,
      };
    }
    return next;
  });
  return { kind: "complete", at };
}

export function checkStatus(today: string, reference: string) {
  const arrival = findArrival(current(today), reference);
  const checks = (arrival?.unconfirmed?.checks ?? 0) + 1;
  update(today, (value) =>
    patchArrival(value, reference, (item) =>
      item.unconfirmed
        ? { ...item, unconfirmed: { ...item.unconfirmed, checks } }
        : item,
    ),
  );
  return checks >= 2 ? "not-completed" : "unconfirmed";
}

export function resumeCheckIn(today: string, reference: string) {
  update(today, (value) =>
    patchArrival(value, reference, (arrival) => ({
      ...arrival,
      unconfirmed: null,
    })),
  );
}

export function recordLateArrival(today: string, reference: string) {
  update(today, (value) => {
    const isUnresolved = value.unresolved?.reference === reference;
    let next = patchArrival(value, reference, (arrival) => ({
      ...arrival,
      lateRecorded: true,
    }));
    const arrival = findArrival(next, reference);
    if (arrival) next = log(next, "Late arrival recorded", arrival, "—");
    if (isUnresolved && next.unresolved) {
      next = {
        ...next,
        arrivals: [...next.arrivals, next.unresolved],
        unresolved: null,
      };
    }
    return next;
  });
  toast({ title: "Late arrival recorded." });
}

export function markNoShow(today: string, reference: string) {
  update(today, (value) => {
    const arrival = findArrival(value, reference);
    if (!arrival) return value;
    const next = log(value, "Marked as no-show", arrival, "—");
    return value.unresolved?.reference === reference
      ? { ...next, unresolved: null }
      : {
          ...next,
          arrivals: next.arrivals.map((item) =>
            item.reference === reference ? { ...item, cancelled: true } : item,
          ),
        };
  });
  toast({ title: "Arrival marked as no-show." });
}

export function retryLoad() {
  setDeskPreview({ scenario: "live" });
}
