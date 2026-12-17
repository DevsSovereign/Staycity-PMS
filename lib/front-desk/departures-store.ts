import { useSyncExternalStore } from "react";
import { naira, stampOf } from "@/lib/data/front-desk";
import {
  getDepartureSeed,
  timeMinutes,
  type CheckOutOutcome,
  type Departure,
  type DepartureData,
  type DepartureScenario,
  type DepartureRoom,
  type ExtensionOutcome,
  type GuestResponse,
  type InHouseScenario,
  type LateCheckOutOutcome,
  type RoomChangeOutcome,
  type RoomState,
} from "@/lib/data/front-desk-departures";
import { toast } from "@/lib/toast/toast-store";

type DeparturePreview = {
  scenario: DepartureScenario;
  outcome: CheckOutOutcome;
  inHouse: InHouseScenario;
  roomChange: RoomChangeOutcome;
  late: LateCheckOutOutcome;
  extension: ExtensionOutcome;
  guestResponse: GuestResponse;
  history: "live" | "empty";
};

let preview: DeparturePreview = {
  scenario: "live",
  outcome: "complete",
  inHouse: "live",
  roomChange: "complete",
  late: "available",
  extension: "complete",
  guestResponse: "awaiting",
  history: "live",
};
let sequence = 0;
let requestSequence = 205;
let paymentSequence = 181;
let data: Record<string, DepartureData> = {};
const seedCache = new Map<string, DepartureData>();
const listeners = new Set<() => void>();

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

function keyOf(date: string) {
  return `${preview.scenario}:${preview.inHouse}:${date}`;
}

function current(date: string, today: string) {
  const key = keyOf(date);
  if (data[key]) return data[key];
  const cacheKey = `${key}:${today}`;
  const cached = seedCache.get(cacheKey);
  if (cached) return cached;
  const next = getDepartureSeed(preview.scenario, preview.inHouse, date, today);
  seedCache.set(cacheKey, next);
  return next;
}

function patch(
  date: string,
  today: string,
  reference: string,
  change: (departure: Departure) => Departure,
) {
  const value = current(date, today);
  const map = (list: Departure[]) =>
    list.map((item) => (item.reference === reference ? change(item) : item));
  data = {
    ...data,
    [keyOf(date)]: {
      ...value,
      departures: map(value.departures),
      unresolved: map(value.unresolved),
      inHouse: map(value.inHouse),
    },
  };
  notify();
}

function patchStates(
  date: string,
  today: string,
  states: Record<string, RoomState>,
) {
  const value = current(date, today);
  const roomStates = { ...value.roomStates };
  Object.entries(states).forEach(([number, state]) => {
    roomStates[number] = { ...roomStates[number], ...state };
  });
  data = { ...data, [keyOf(date)]: { ...value, roomStates } };
  notify();
}

function entry(text: string, by = actor, at = new Date(), note?: string) {
  sequence += 1;
  return {
    id: `activity-${sequence}`,
    at: stampOf(at),
    text,
    by,
    ...(note ? { note } : {}),
  };
}

function nextRequestId() {
  const id = `GS-${String(requestSequence).padStart(4, "0")}`;
  requestSequence += 1;
  return id;
}

function setRequest(
  departure: Departure,
  title: string,
  status: Departure["requests"][number]["status"],
  details: string,
) {
  const existing = departure.requests.find(
    (request) => request.title === title && request.status !== "completed",
  );
  if (existing) {
    return departure.requests.map((request) =>
      request === existing ? { ...request, status } : request,
    );
  }
  return [
    {
      id: nextRequestId(),
      title,
      summary: title,
      details,
      department: "Front Desk",
      room: departure.rooms[0].number,
      status,
      createdAt: stampOf(new Date()),
      by: actor,
    },
    ...departure.requests,
  ];
}

function resolveProposals(response: GuestResponse) {
  if (response === "awaiting") return;
  const resolve = (stay: Departure): Departure => {
    const notice = stay.notice;
    if (notice?.kind !== "proposal" || notice.status !== "awaiting")
      return stay;
    if (response === "declined") {
      return withActivity(
        {
          ...stay,
          notice: { ...notice, status: "declined" },
          requests: setRequest(
            stay,
            "Stay extension",
            "declined",
            "Extension proposal declined by guest.",
          ),
        },
        entry("Extension proposal not accepted"),
      );
    }
    return withActivity(
      {
        ...stay,
        checkOut: notice.checkOut,
        accommodation: stay.accommodation + notice.amount,
        received: stay.received + notice.amount,
        overdue: false,
        notice: { ...notice, status: "accepted", seen: false },
        requests: setRequest(
          stay,
          "Stay extension",
          "confirmed",
          "Guest accepted and paid through StayCity.",
        ),
      },
      entry("Stay extension confirmed"),
    );
  };
  data = Object.fromEntries(
    Object.entries(data).map(([key, value]) => [
      key,
      {
        ...value,
        departures: value.departures.map(resolve),
        unresolved: value.unresolved.map(resolve),
        inHouse: value.inHouse.map(resolve),
      },
    ]),
  );
}

function withActivity(
  departure: Departure,
  ...items: ReturnType<typeof entry>[]
) {
  return {
    ...departure,
    activity: [...items, ...departure.activity],
  };
}

function stayNumbers(departure: Departure, rooms: DepartureRoom[]) {
  const numbers = rooms.map((room) => departure.rooms.indexOf(room) + 1);
  if (numbers.length === 1) return `Room stay ${numbers[0]}`;
  return `Room stays ${numbers.slice(0, -1).join(", ")} and ${numbers[numbers.length - 1]}`;
}

export function useDeparturePreview() {
  return useSyncExternalStore(
    subscribe,
    () => preview,
    () => preview,
  );
}

export function setDeparturePreview(next: Partial<DeparturePreview>) {
  const reseed =
    (next.scenario && next.scenario !== preview.scenario) ||
    (next.inHouse && next.inHouse !== preview.inHouse);
  const respond =
    next.guestResponse && next.guestResponse !== preview.guestResponse;
  preview = { ...preview, ...next };
  if (respond) resolveProposals(preview.guestResponse);
  if (reseed) {
    const prefix = `${preview.scenario}:${preview.inHouse}:`;
    data = Object.fromEntries(
      Object.entries(data).filter(([key]) => !key.startsWith(prefix)),
    );
  }
  notify();
}

export function useDepartureData(date: string | null, today: string | null) {
  return useSyncExternalStore(
    subscribe,
    () => (date && today ? current(date, today) : null),
    () => null,
  );
}

export function findDeparture(value: DepartureData, reference: string) {
  return (
    [...value.departures, ...value.unresolved, ...value.inHouse].find(
      (item) => item.reference === reference,
    ) ?? null
  );
}

export function recordDeparturePayment(
  date: string,
  today: string,
  reference: string,
  amount: number,
  method = "POS",
  transaction = "",
) {
  const at = new Date();
  const id = `PAY-${String(paymentSequence).padStart(4, "0")}`;
  paymentSequence += 1;
  patch(date, today, reference, (departure) =>
    withActivity(
      {
        ...departure,
        received: departure.received + amount,
        payments: [
          {
            id,
            at: stampOf(at),
            amount,
            method,
            reference: transaction || id,
            by: actor,
          },
          ...departure.payments,
        ],
      },
      entry(`Payment recorded · ${naira(amount)}`, actor, at),
    ),
  );
}

export function deferDeparturePayment(
  date: string,
  today: string,
  reference: string,
  amount: number,
  due: string,
) {
  patch(date, today, reference, (departure) => ({
    ...departure,
    deferred: { amount, due },
  }));
}

export type CheckOutResult =
  | { kind: "complete"; at: Date }
  | { kind: "taken" }
  | { kind: "payment-changed"; before: number; after: number }
  | { kind: "stay-changed"; before: string; after: string }
  | { kind: "interrupted" };

export function completeCheckOut(
  date: string,
  today: string,
  reference: string,
  roomIds: string[],
  unsettled: string | null,
  balance: number,
): CheckOutResult {
  const outcome = preview.outcome;
  if (outcome !== "complete") {
    preview = { ...preview, outcome: "complete" };
  }
  const at = new Date();
  if (outcome === "taken") {
    patch(date, today, reference, (departure) => ({
      ...departure,
      rooms: departure.rooms.map((room) => ({ ...room, checkedOut: true })),
      checkedOutAt: stampOf(at),
      checkedOutBy: "Tolu Adeyemi",
      activity: [
        entry("Guest checked out", "Tolu Adeyemi", at),
        ...departure.activity,
      ],
    }));
    return { kind: "taken" };
  }
  if (outcome === "payment-changed") {
    patch(date, today, reference, (departure) => ({
      ...departure,
      additional: departure.additional + 15000,
    }));
    return { kind: "payment-changed", before: balance, after: balance + 15000 };
  }
  if (outcome === "stay-changed") {
    const value = findDeparture(current(date, today), reference);
    const room = value?.rooms.find((item) => item.id === roomIds[0]);
    const before = room?.number ?? "";
    const after = String(Number(before) + 2);
    patch(date, today, reference, (departure) => ({
      ...departure,
      rooms: departure.rooms.map((item) =>
        item.id === roomIds[0] ? { ...item, number: after } : item,
      ),
    }));
    return { kind: "stay-changed", before, after };
  }
  if (outcome === "interrupted") {
    patch(date, today, reference, (departure) => ({
      ...departure,
      unconfirmed: { checks: 0 },
    }));
    return { kind: "interrupted" };
  }
  patch(date, today, reference, (departure) => {
    const rooms = departure.rooms.map((room) =>
      roomIds.includes(room.id) ? { ...room, checkedOut: true } : room,
    );
    const done = rooms.every((room) => room.checkedOut);
    const leaving = departure.rooms.filter((room) => roomIds.includes(room.id));
    const text =
      departure.rooms.length === 1
        ? "Guest checked out"
        : `${stayNumbers(departure, leaving)} checked out`;
    return {
      ...withActivity(departure, entry(text, actor, at)),
      rooms,
      unconfirmed: null,
      unsettled: unsettled ?? departure.unsettled,
      checkedOutAt: done ? stampOf(at) : departure.checkedOutAt,
      checkedOutBy: done ? actor : departure.checkedOutBy,
    };
  });
  return { kind: "complete", at };
}

export function checkCheckOutStatus(
  date: string,
  today: string,
  reference: string,
) {
  const value = findDeparture(current(date, today), reference);
  const checks = (value?.unconfirmed?.checks ?? 0) + 1;
  patch(date, today, reference, (departure) =>
    departure.unconfirmed
      ? { ...departure, unconfirmed: { checks } }
      : departure,
  );
  return checks >= 2 ? "not-completed" : "unconfirmed";
}

export function resumeCheckOut(date: string, today: string, reference: string) {
  patch(date, today, reference, (departure) => ({
    ...departure,
    unconfirmed: null,
  }));
}

export function retryDepartures() {
  setDeparturePreview({ scenario: "live" });
}

export function retryInHouse() {
  setDeparturePreview({ inHouse: "live" });
}

export function updateGuestDetails(
  date: string,
  today: string,
  reference: string,
  details: { name: string; email: string; phone: string },
) {
  patch(date, today, reference, (departure) =>
    withActivity(
      {
        ...departure,
        guest: details.name,
        email: details.email,
        phone: details.phone,
      },
      entry("Guest contact details updated"),
    ),
  );
  toast({
    title: "Guest details updated",
    description: "Contact correction saved on the same reservation.",
  });
}

export function createGuestRequest(
  date: string,
  today: string,
  reference: string,
  request: { type: string; room: string; title: string; details: string },
) {
  const id = `GS-${String(requestSequence).padStart(4, "0")}`;
  requestSequence += 1;
  const at = new Date();
  patch(date, today, reference, (departure) =>
    withActivity(
      {
        ...departure,
        requests: [
          {
            id,
            title: request.title,
            summary: request.title,
            details: request.details,
            department: request.type,
            room: request.room,
            status: "pending",
            createdAt: stampOf(at),
            by: actor,
          },
          ...departure.requests,
        ],
      },
      entry(`Guest request created · ${request.title}`, actor, at),
    ),
  );
  toast({
    title: "Guest request created",
    description: `Shared request ${id} is now pending.`,
  });
  return id;
}

export function openRoomChangeGate() {
  const outcome = preview.roomChange;
  if (outcome === "no-rooms" || outcome === "no-permission") {
    preview = { ...preview, roomChange: "complete" };
    notify();
    return outcome;
  }
  return null;
}

export type RoomChangeResult =
  | { kind: "complete" }
  | { kind: "not-eligible" }
  | { kind: "interrupted" }
  | { kind: "checked-out" };

export function changeRoom(
  date: string,
  today: string,
  reference: string,
  roomId: string,
  to: string,
  reason = "",
): RoomChangeResult {
  const outcome = preview.roomChange;
  if (outcome !== "complete") {
    preview = { ...preview, roomChange: "complete" };
  }
  const stay = findDeparture(current(date, today), reference);
  const room = stay?.rooms.find((item) => item.id === roomId);
  if (!stay || !room) return { kind: "complete" };
  const from = room.number;
  if (outcome === "not-eligible") {
    patchStates(date, today, { [to]: { housekeeping: "cleaning" } });
    return { kind: "not-eligible" };
  }
  if (outcome === "interrupted") {
    patch(date, today, reference, (departure) => ({
      ...departure,
      roomChange: { roomId, from, to, checks: 0 },
    }));
    return { kind: "interrupted" };
  }
  if (outcome === "checked-out") {
    const at = new Date();
    patch(date, today, reference, (departure) =>
      withActivity(
        {
          ...departure,
          rooms: departure.rooms.map((item) => ({ ...item, checkedOut: true })),
          checkedOutAt: stampOf(at),
          checkedOutBy: "Tolu Adeyemi",
        },
        entry("Guest checked out", actor, at),
      ),
    );
    return { kind: "checked-out" };
  }
  const index = stay.rooms.indexOf(room);
  const multi = stay.rooms.length > 1;
  const at = new Date();
  patch(date, today, reference, (departure) =>
    withActivity(
      {
        ...departure,
        roomChange: null,
        rooms: departure.rooms.map((item) =>
          item.id === roomId
            ? { ...item, number: to, blocked: false, housekeeping: "ready" }
            : item,
        ),
      },
      entry(
        multi
          ? `Room stay ${index + 1} reassigned · ${from} → ${to}`
          : `Room changed · ${from} → ${to}`,
        actor,
        at,
        reason,
      ),
      entry(`Room ${from} added to Cleaning Queue`, "System", at),
    ),
  );
  patchStates(date, today, {
    [from]: { availability: "available", housekeeping: "dirty" },
    [to]: { availability: "occupied" },
  });
  toast({
    title: "Room changed successfully",
    description: multi
      ? `Room stay ${index + 1}: ${from} → ${to}. Other room stays unchanged.`
      : `Room ${from} → ${to}. Previous room added to Cleaning Queue.`,
  });
  return { kind: "complete" };
}

export function checkRoomChangeStatus(
  date: string,
  today: string,
  reference: string,
) {
  const stay = findDeparture(current(date, today), reference);
  const checks = (stay?.roomChange?.checks ?? 0) + 1;
  patch(date, today, reference, (departure) =>
    departure.roomChange
      ? {
          ...departure,
          roomChange: checks >= 2 ? null : { ...departure.roomChange, checks },
        }
      : departure,
  );
  return checks >= 2 ? "not-completed" : "unconfirmed";
}

export function setRoomState(
  date: string,
  today: string,
  number: string,
  state: RoomState,
) {
  patchStates(date, today, { [number]: state });
}

export function recordFollowUp(
  date: string,
  today: string,
  reference: string,
  input: { method: string; outcome: string; note: string },
) {
  patch(date, today, reference, (departure) =>
    withActivity(
      departure,
      entry(
        `Departure follow-up recorded · ${input.outcome}`,
        actor,
        new Date(),
        input.note,
      ),
    ),
  );
  toast({
    title: "Follow-up recorded",
    description: "Stay remains overdue; no check-out was performed.",
  });
}

export function confirmLateCheckOut(
  date: string,
  today: string,
  reference: string,
  input: { time: string; fee: number; reason: string; note: string },
) {
  patch(date, today, reference, (departure) =>
    withActivity(
      {
        ...departure,
        time: input.time,
        minutes: timeMinutes(input.time),
        overdue: false,
        additional: departure.additional + input.fee,
        notice: { kind: "late", time: input.time, from: departure.time },
        requests: setRequest(
          departure,
          "Late check-out",
          "confirmed",
          input.note || `Late check-out until ${input.time}.`,
        ),
      },
      entry("Late check-out confirmed", actor, new Date(), input.note),
    ),
  );
}

export function checkExtensionAvailability() {
  const outcome = preview.extension;
  if (outcome === "room-unavailable" || outcome === "no-rooms") {
    preview = { ...preview, extension: "complete" };
    notify();
    return outcome;
  }
  return "available" as const;
}

export type ExtensionResult =
  "complete" | "availability-changed" | "interrupted";

export function extendStay(
  date: string,
  today: string,
  reference: string,
  input: { checkOut: string; roomIds: string[] | null; amount: number },
): ExtensionResult {
  const outcome = preview.extension;
  if (outcome === "availability-changed" || outcome === "interrupted") {
    preview = { ...preview, extension: "complete" };
    if (outcome === "interrupted") {
      patch(date, today, reference, (departure) => ({
        ...departure,
        notice: { kind: "unconfirmed", requested: input.checkOut, checks: 0 },
      }));
    } else notify();
    return outcome;
  }
  patch(date, today, reference, (departure) => {
    const all =
      !input.roomIds ||
      departure.rooms
        .filter((room) => !room.checkedOut)
        .every((room) => input.roomIds?.includes(room.id));
    return withActivity(
      {
        ...departure,
        checkOut: all ? input.checkOut : departure.checkOut,
        accommodation: departure.accommodation + input.amount,
        overdue: all ? false : departure.overdue,
        rooms: all
          ? departure.rooms.map((room) => ({ ...room, checkOut: null }))
          : departure.rooms.map((room) =>
              input.roomIds?.includes(room.id)
                ? { ...room, checkOut: input.checkOut }
                : room,
            ),
        notice: {
          kind: "extended",
          checkOut: input.checkOut,
          time: departure.time,
        },
      },
      entry("Stay extension confirmed"),
    );
  });
  return "complete";
}

export function sendExtensionProposal(
  date: string,
  today: string,
  reference: string,
  input: { checkOut: string; amount: number; nights: number },
) {
  const stay = findDeparture(current(date, today), reference);
  patch(date, today, reference, (departure) =>
    withActivity(
      {
        ...departure,
        notice: {
          kind: "proposal",
          status: "awaiting",
          checkOut: input.checkOut,
          original: departure.checkOut,
          amount: input.amount,
          paidBefore: departure.received,
          sentAt: stampOf(new Date()),
          nights: input.nights,
          seen: false,
        },
        requests: setRequest(
          departure,
          "Stay extension",
          "awaiting",
          "Extension proposal sent to the guest through StayCity.",
        ),
      },
      entry("Extension proposal sent · awaiting guest"),
    ),
  );
  if (preview.guestResponse !== "awaiting") {
    resolveProposals(preview.guestResponse);
    notify();
  }
  toast({
    title: "Extension proposal sent",
    description: `${stay?.stayingGuest ?? "The guest"} must accept and pay through StayCity.`,
  });
}

export function acknowledgeProposal(
  date: string,
  today: string,
  reference: string,
) {
  patch(date, today, reference, (departure) =>
    departure.notice?.kind === "proposal" &&
    departure.notice.status === "accepted"
      ? {
          ...departure,
          notice: {
            kind: "extended",
            checkOut: departure.notice.checkOut,
            time: departure.time,
          },
        }
      : departure,
  );
}

export function checkExtensionStatus(
  date: string,
  today: string,
  reference: string,
) {
  const stay = findDeparture(current(date, today), reference);
  const notice = stay?.notice;
  const checks = notice?.kind === "unconfirmed" ? notice.checks + 1 : 2;
  patch(date, today, reference, (departure) =>
    departure.notice?.kind === "unconfirmed"
      ? {
          ...departure,
          notice: checks >= 2 ? null : { ...departure.notice, checks },
        }
      : departure,
  );
  return checks >= 2 ? "not-completed" : "unconfirmed";
}
