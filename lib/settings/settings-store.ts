import { useSyncExternalStore } from "react";
import { currentUser } from "@/lib/data/current-user";
import { localStamp } from "./format";

export type Flexibility = "When available" | "By arrangement" | "Not offered";

export type StayPolicies = {
  checkIn: string;
  checkOut: string;
  cutoff: string;
  preparation: number | null;
  earlyCheckIn: Flexibility;
  lateArrival: Flexibility;
  lateCheckout: Flexibility;
};

export type HouseRules = {
  smoking: string;
  pets: string;
  parties: string;
  quietHours: string;
  additional: string;
};

export type ContactDetails = {
  displayName: string;
  phone: string;
  email: string;
};

export type ChangeKind = "Policy update" | "Profile update";

export type ChangeRecord = {
  id: string;
  at: string;
  kind: ChangeKind;
  setting: string;
  before: string;
  after: string;
  by: string;
};

export type ChangeRow = {
  setting: string;
  before: string;
  after: string;
  record?: string;
};

const basePolicies: StayPolicies = {
  checkIn: "14:00",
  checkOut: "12:00",
  cutoff: "22:00",
  preparation: 90,
  earlyCheckIn: "When available",
  lateArrival: "By arrangement",
  lateCheckout: "When available",
};

const policyDefaults: Record<string, StayPolicies> = {
  "oceanview-apartments": { ...basePolicies, preparation: null },
};

function defaultPolicies(propertyId: string) {
  return policyDefaults[propertyId] ?? basePolicies;
}

export const defaultHouseRules: HouseRules = {
  smoking: "Not permitted indoors",
  pets: "Not permitted",
  parties: "Not permitted",
  quietHours: "10 PM – 7 AM",
  additional:
    "Please respect shared areas and keep noise to a minimum during quiet hours.",
};

const seededHistory: Record<string, ChangeRecord[]> = {
  "oceanview-apartments": [
    {
      id: "seed-2",
      at: "2026-12-11T10:30:00",
      kind: "Policy update",
      setting: "Standard check-in",
      before: "1:00 PM",
      after: "2:00 PM",
      by: currentUser.name,
    },
    {
      id: "seed-1",
      at: "2026-12-10T16:20:00",
      kind: "Profile update",
      setting: "Reception phone",
      before: "08023465781",
      after: "08023465780",
      by: currentUser.name,
    },
  ],
  "grand-palace-hotel": [
    {
      id: "seed-3",
      at: "2026-12-11T10:30:00",
      kind: "Policy update",
      setting: "Standard check-in",
      before: "1:00 PM",
      after: "2:00 PM",
      by: currentUser.name,
    },
    {
      id: "seed-2",
      at: "2026-12-11T10:30:00",
      kind: "Policy update",
      setting: "Room preparation window",
      before: "60 minutes",
      after: "90 minutes",
      by: currentUser.name,
    },
    {
      id: "seed-1",
      at: "2026-12-10T16:20:00",
      kind: "Profile update",
      setting: "Reception phone",
      before: "08091234568",
      after: "08091234567",
      by: currentUser.name,
    },
  ],
};

const noHistory: ChangeRecord[] = [];

export type NotificationCategory =
  "reservations" | "housekeeping" | "maintenance" | "property";

export type NotificationPreferences = Record<
  NotificationCategory,
  { inApp: boolean; email: boolean }
>;

export type Session = {
  id: string;
  device: string;
  lastActive: string;
  current: boolean;
};

export type SecurityEvent = {
  id: string;
  activity: string;
  at: string;
  result: "Successful";
};

export type AccountState = {
  name: string;
  email: string;
  passwordChangedAt: string;
  sessions: Session[];
  events: SecurityEvent[];
  notifications: NotificationPreferences;
};

const defaultAccount: AccountState = {
  name: currentUser.name,
  email: currentUser.email,
  passwordChangedAt: "2026-11-21T09:15:00",
  sessions: [
    {
      id: "chrome-windows",
      device: "Chrome on Windows",
      lastActive: "2026-12-11T10:24:00",
      current: true,
    },
    {
      id: "safari-iphone",
      device: "Safari on iPhone",
      lastActive: "2026-12-10T18:45:00",
      current: false,
    },
  ],
  events: [
    {
      id: "seed-event-3",
      activity: "Signed in",
      at: "2026-12-11T10:24:00",
      result: "Successful",
    },
    {
      id: "seed-event-2",
      activity: "Password changed",
      at: "2026-11-21T09:15:00",
      result: "Successful",
    },
    {
      id: "seed-event-1",
      activity: "Signed out of session",
      at: "2026-11-20T17:40:00",
      result: "Successful",
    },
  ],
  notifications: {
    reservations: { inApp: true, email: true },
    housekeeping: { inApp: true, email: false },
    maintenance: { inApp: true, email: false },
    property: { inApp: true, email: true },
  },
};

let stayPolicies: Record<string, StayPolicies> = {};
let houseRules: Record<string, HouseRules> = {};
let contacts: Record<string, ContactDetails> = {};
let history: Record<string, ChangeRecord[]> = {};
let account = defaultAccount;
let settingsLoaded = false;
let confirmAttempts = 0;
let operationNumber = 1041;
let counter = 0;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emit() {
  listeners.forEach((listener) => listener());
}

function nextId(prefix: string) {
  counter += 1;
  return `${prefix}-${counter}`;
}

function historyFor(propertyId: string) {
  return history[propertyId] ?? seededHistory[propertyId] ?? noHistory;
}

function record(propertyId: string, kind: ChangeKind, changes: ChangeRow[]) {
  const at = localStamp();
  const entries = changes.map((change) => ({
    id: nextId("change"),
    at,
    kind,
    setting: change.record ?? change.setting,
    before: change.before,
    after: change.after,
    by: account.name,
  }));
  history = {
    ...history,
    [propertyId]: [...entries, ...historyFor(propertyId)],
  };
}

export function saveStayPolicies(
  propertyId: string,
  value: StayPolicies,
  changes: ChangeRow[],
) {
  stayPolicies = { ...stayPolicies, [propertyId]: value };
  record(propertyId, "Policy update", changes);
  emit();
}

export function useStayPolicies(propertyId: string) {
  return useSyncExternalStore(
    subscribe,
    () => stayPolicies[propertyId] ?? defaultPolicies(propertyId),
    () => defaultPolicies(propertyId),
  );
}

export function saveHouseRules(
  propertyId: string,
  value: HouseRules,
  changes: ChangeRow[],
) {
  houseRules = { ...houseRules, [propertyId]: value };
  record(propertyId, "Policy update", changes);
  emit();
}

export function useHouseRules(propertyId: string) {
  return useSyncExternalStore(
    subscribe,
    () => houseRules[propertyId] ?? defaultHouseRules,
    () => defaultHouseRules,
  );
}

export function saveContactDetails(
  propertyId: string,
  value: ContactDetails,
  changes: ChangeRow[],
) {
  contacts = { ...contacts, [propertyId]: value };
  record(propertyId, "Profile update", changes);
  emit();
}

export function useContactDetails(
  propertyId: string,
  fallback: ContactDetails,
) {
  return useSyncExternalStore(
    subscribe,
    () => contacts[propertyId] ?? fallback,
    () => fallback,
  );
}

export function useChangeHistory(propertyId: string) {
  return useSyncExternalStore(
    subscribe,
    () => historyFor(propertyId),
    () => seededHistory[propertyId] ?? noHistory,
  );
}

export function useSettingsLoaded() {
  return useSyncExternalStore(
    subscribe,
    () => settingsLoaded,
    () => false,
  );
}

export function markSettingsLoaded() {
  settingsLoaded = true;
  emit();
}

export function createOperationReference() {
  operationNumber += 1;
  return `SET-${String(operationNumber).padStart(5, "0")}`;
}

export function confirmationVerified() {
  confirmAttempts += 1;
  return confirmAttempts > 1;
}

export function useAccount() {
  return useSyncExternalStore(
    subscribe,
    () => account,
    () => defaultAccount,
  );
}

export function updateAccountName(name: string) {
  account = { ...account, name };
  emit();
}

export function saveNotificationPreferences(value: NotificationPreferences) {
  account = { ...account, notifications: value };
  emit();
}

function securityEvent(activity: string, at: string): SecurityEvent {
  return { id: nextId("event"), activity, at, result: "Successful" };
}

export function changePassword() {
  const at = localStamp();
  account = {
    ...account,
    passwordChangedAt: at,
    events: [securityEvent("Password changed", at), ...account.events],
  };
  emit();
}

export function signOutSessions(ids: string[]) {
  const at = localStamp();
  account = {
    ...account,
    sessions: account.sessions.filter((session) => !ids.includes(session.id)),
    events: [securityEvent("Signed out of session", at), ...account.events],
  };
  emit();
}
