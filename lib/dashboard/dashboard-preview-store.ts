import { useSyncExternalStore } from "react";

export type DashboardRole =
  "manager" | "front-desk" | "housekeeping" | "maintenance" | "accountant";

export type DashboardPersona = { name: string; role: string };

export const dashboardRoles: { value: DashboardRole; label: string }[] = [
  { value: "manager", label: "Property manager" },
  { value: "front-desk", label: "Front desk" },
  { value: "housekeeping", label: "Housekeeping" },
  { value: "maintenance", label: "Maintenance" },
  { value: "accountant", label: "Accountant" },
];

export const dashboardPersonas: Record<
  Exclude<DashboardRole, "manager">,
  DashboardPersona
> = {
  "front-desk": { name: "Chinwe Okafor", role: "Front Desk" },
  housekeeping: { name: "Grace Bello", role: "Housekeeping" },
  maintenance: { name: "David Ade", role: "Maintenance" },
  accountant: { name: "Tolu Adeyemi", role: "Accountant" },
};

type State = {
  complete: Record<string, boolean>;
  role: DashboardRole;
  asOf: number | null;
};

let state: State = { complete: {}, role: "manager", asOf: null };
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

export function useDashboardComplete(propertyId: string, published: boolean) {
  return useSyncExternalStore(
    subscribe,
    () => state.complete[propertyId] ?? published,
    () => published,
  );
}

export function setDashboardComplete(propertyId: string, complete: boolean) {
  set({
    complete: { ...state.complete, [propertyId]: complete },
    role: complete ? state.role : "manager",
  });
}

export function useDashboardRole() {
  return useSyncExternalStore(
    subscribe,
    () => state.role,
    () => "manager" as DashboardRole,
  );
}

export function setDashboardRole(role: DashboardRole) {
  set({ role });
}

export function useDashboardPersona() {
  const role = useDashboardRole();
  return role === "manager" ? null : dashboardPersonas[role];
}

function asOfSnapshot() {
  if (state.asOf === null) state = { ...state, asOf: Date.now() };
  return state.asOf;
}

export function useAsOf() {
  return useSyncExternalStore(subscribe, asOfSnapshot, () => null);
}

export function refreshAsOf() {
  set({ asOf: Date.now() });
}
