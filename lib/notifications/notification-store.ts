import { useSyncExternalStore } from "react";

export type NotificationKind =
  | "reservation"
  | "arrival-risk"
  | "housekeeping-done"
  | "maintenance"
  | "payment"
  | "cancellation"
  | "checkout"
  | "rate";

export const notificationCategories = [
  "Reservations",
  "Housekeeping",
  "Maintenance",
  "Finance",
  "Rooms & Inventory",
] as const;

export type NotificationTag = "new" | "urgent" | "done" | "due";

export type PmsNotification = {
  id: string;
  kind: NotificationKind;
  title: string;
  message: string;
  at: string;
  module: string;
  tag: NotificationTag;
  actionRequired: boolean;
  read: boolean;
  link: { label: string; path: string };
};

type Seed = Omit<PmsNotification, "id" | "at" | "read"> & {
  daysAgo: number;
  time: [number, number];
  read?: boolean;
};

const seeds: Seed[] = [
  {
    kind: "reservation",
    title: "New reservation received",
    message: "A new reservation has been received for Room 204.",
    module: "Reservations",
    tag: "new",
    actionRequired: false,
    daysAgo: 0,
    time: [10, 42],
    link: { label: "View reservations", path: "reservations" },
  },
  {
    kind: "arrival-risk",
    title: "Room not ready for arrival",
    message:
      "Room 108 is still marked as being cleaned. Guest arrival is scheduled for 12:00 PM",
    module: "Housekeeping",
    tag: "urgent",
    actionRequired: true,
    daysAgo: 0,
    time: [9, 55],
    link: { label: "View Rooms & Inventory", path: "rooms" },
  },
  {
    kind: "housekeeping-done",
    title: "Housekeeping task completed",
    message: "Room 305 has been cleaned and submitted for inspection.",
    module: "Housekeeping",
    tag: "done",
    actionRequired: false,
    daysAgo: 0,
    time: [10, 42],
    link: { label: "View task", path: "housekeeping" },
  },
  {
    kind: "payment",
    title: "Payment requires attention",
    message: "A payment could not be verified. Please review the transaction.",
    module: "Finance",
    tag: "due",
    actionRequired: true,
    daysAgo: 0,
    time: [10, 42],
    read: true,
    link: { label: "View Finance", path: "finance" },
  },
  {
    kind: "maintenance",
    title: "Maintenance issue reported",
    message: "An air-conditioning issue has been reported in Room 212",
    module: "Maintenance",
    tag: "due",
    actionRequired: true,
    daysAgo: 1,
    time: [16, 35],
    link: { label: "View Maintenance", path: "maintenance" },
  },
];

const history: Omit<Seed, "daysAgo" | "time">[] = [
  {
    kind: "reservation",
    title: "New reservation received",
    message: "A new reservation has been received for a Deluxe Room.",
    module: "Reservations",
    tag: "new",
    actionRequired: false,
    link: { label: "View reservations", path: "reservations" },
  },
  {
    kind: "checkout",
    title: "Guest checked out",
    message:
      "The guest in Room 203 has checked out. Housekeeping has been notified.",
    module: "Reservations",
    tag: "done",
    actionRequired: false,
    link: { label: "View reservations", path: "reservations" },
  },
  {
    kind: "maintenance",
    title: "Maintenance issue resolved",
    message: "The plumbing issue in Room 110 has been resolved.",
    module: "Maintenance",
    tag: "done",
    actionRequired: false,
    link: { label: "View Maintenance", path: "maintenance" },
  },
  {
    kind: "cancellation",
    title: "Reservation cancelled",
    message: "A reservation for an Executive Suite was cancelled by the guest.",
    module: "Reservations",
    tag: "new",
    actionRequired: false,
    link: { label: "View reservations", path: "reservations" },
  },
  {
    kind: "housekeeping-done",
    title: "Housekeeping task completed",
    message: "Room 207 has been cleaned and submitted for inspection.",
    module: "Housekeeping",
    tag: "done",
    actionRequired: false,
    link: { label: "View task", path: "housekeeping" },
  },
  {
    kind: "payment",
    title: "Payment received",
    message: "A deposit payment has been recorded for an upcoming stay.",
    module: "Finance",
    tag: "done",
    actionRequired: false,
    link: { label: "View Finance", path: "finance" },
  },
  {
    kind: "rate",
    title: "Rate proposal update",
    message:
      "StayCity Administration reviewed a rate proposal for this property.",
    module: "Rooms & Inventory",
    tag: "new",
    actionRequired: false,
    link: { label: "View Rooms & Inventory", path: "rooms/rates" },
  },
];

function buildHistory(): Seed[] {
  return Array.from({ length: 22 }, (_, index) => ({
    ...history[index % history.length],
    daysAgo: 2 + Math.floor(index / 2),
    time: index % 2 === 0 ? [16, 50] : [10, 15],
    read: true,
  }));
}

function buildSeeds(): PmsNotification[] {
  return [...seeds, ...buildHistory()].map(
    ({ daysAgo, time, read = false, ...seed }, index) => {
      const date = new Date();
      date.setDate(date.getDate() - daysAgo);
      date.setHours(time[0], time[1], 0, 0);
      return {
        ...seed,
        id: `notification-${index + 1}`,
        at: date.toISOString(),
        read,
      };
    },
  );
}

const empty: PmsNotification[] = [];
const state: Record<string, PmsNotification[]> = {};
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function current(propertyId: string) {
  state[propertyId] ??= buildSeeds();
  return state[propertyId];
}

function update(
  propertyId: string,
  change: (items: PmsNotification[]) => PmsNotification[],
) {
  state[propertyId] = change(current(propertyId));
  listeners.forEach((listener) => listener());
}

export function markNotificationRead(propertyId: string, id: string) {
  update(propertyId, (items) =>
    items.map((item) => (item.id === id ? { ...item, read: true } : item)),
  );
}

export function markAllNotificationsRead(propertyId: string) {
  update(propertyId, (items) => items.map((item) => ({ ...item, read: true })));
}

export function useNotifications(propertyId: string) {
  return useSyncExternalStore(
    subscribe,
    () => current(propertyId),
    () => empty,
  );
}
