import { useSyncExternalStore } from "react";

export type PeriodPreset =
  | "yesterday"
  | "last-7"
  | "last-30"
  | "last-90"
  | "this-month"
  | "last-month"
  | "custom";

export type ReportFilters = {
  preset: PeriodPreset;
  start: string | null;
  end: string | null;
  typeId: string | null;
  compare: boolean;
  daily: boolean;
  upcomingDays: number;
  verified: string[];
};

const initialFilters: ReportFilters = {
  preset: "last-30",
  start: null,
  end: null,
  typeId: null,
  compare: true,
  daily: false,
  upcomingDays: 7,
  verified: [],
};

let filters = initialFilters;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function update(change: Partial<ReportFilters>) {
  filters = { ...filters, ...change };
  listeners.forEach((listener) => listener());
}

export function applyReportFilters(
  change: Pick<
    ReportFilters,
    "preset" | "start" | "end" | "typeId" | "compare" | "daily"
  >,
) {
  update(change);
}

export function resetReportFilters() {
  update({
    preset: initialFilters.preset,
    start: null,
    end: null,
    typeId: null,
    compare: initialFilters.compare,
    daily: false,
  });
}

export function setReportCompare(compare: boolean) {
  update({ compare });
}

export function setUpcomingDays(upcomingDays: number) {
  update({ upcomingDays });
}

export function markReportVerified(key: string) {
  update({ verified: [...filters.verified, key] });
}

export function useReportFilters() {
  return useSyncExternalStore(
    subscribe,
    () => filters,
    () => initialFilters,
  );
}

let generatedAt: Date | null = null;

function getGeneratedAt() {
  generatedAt ??= new Date();
  return generatedAt;
}

const noop = () => () => {};

export function useGeneratedAt() {
  return useSyncExternalStore(noop, getGeneratedAt, () => null);
}
