import { useMemo, useSyncExternalStore } from "react";
import type { BlockReason } from "@/lib/data/room-registration";
import {
  getSeedRestrictions,
  type Restriction,
} from "@/lib/data/restriction-records";
import { useToday } from "./registration-store";

export type BlockDraft = {
  roomTypeId: string;
  roomIds: string[];
  from: string;
  until: string;
  reason: BlockReason;
  note: string;
  editing?: string;
};

type PropertyState = {
  created: Restriction[];
  patches: Record<string, Partial<Restriction>>;
  previews: Record<string, string>;
  draft: BlockDraft | null;
};

const emptyState: PropertyState = {
  created: [],
  patches: {},
  previews: {},
  draft: null,
};

let state: Record<string, PropertyState> = {};
const listeners = new Set<() => void>();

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
  state = {
    ...state,
    [propertyId]: change(state[propertyId] ?? emptyState),
  };
  listeners.forEach((listener) => listener());
}

function usePropertyState(propertyId: string) {
  return useSyncExternalStore(
    subscribe,
    () => state[propertyId] ?? emptyState,
    () => emptyState,
  );
}

const seedCache = new Map<string, Restriction[]>();

function seedsFor(propertyId: string, today: string) {
  if (propertyId !== "oceanview-apartments") return [];
  const cached = seedCache.get(today);
  if (cached) return cached;
  const seeds = getSeedRestrictions(today);
  seedCache.set(today, seeds);
  return seeds;
}

export function useRestrictions(propertyId: string) {
  const { created, patches } = usePropertyState(propertyId);
  const today = useToday();
  return useMemo(
    () =>
      today
        ? [...created, ...seedsFor(propertyId, today)].map((item) => ({
            ...item,
            ...patches[item.reference],
          }))
        : [],
    [created, patches, propertyId, today],
  );
}

export function usePreviewDate(propertyId: string, reference: string) {
  return usePropertyState(propertyId).previews[reference];
}

export function usePreviews(propertyId: string) {
  return usePropertyState(propertyId).previews;
}

export function setPreviewDate(
  propertyId: string,
  reference: string,
  key: string | null,
) {
  update(propertyId, (current) => {
    const previews = { ...current.previews };
    if (key) previews[reference] = key;
    else delete previews[reference];
    return { ...current, previews };
  });
}

function nextNumber(propertyId: string, prefix: string, today: string) {
  const current = state[propertyId] ?? emptyState;
  const numbers = [...current.created, ...seedsFor(propertyId, today)]
    .map((item) => item.reference)
    .filter((reference) => reference.startsWith(`${prefix}-`))
    .map((reference) => Number(reference.slice(prefix.length + 1)));
  return `${prefix}-${String(Math.max(0, ...numbers) + 1).padStart(3, "0")}`;
}

export function createRestriction(
  propertyId: string,
  prefix: "BLK" | "SALE",
  today: string,
  restriction: Omit<Restriction, "reference">,
) {
  const reference = nextNumber(propertyId, prefix, today);
  update(propertyId, (current) => ({
    ...current,
    created: [{ ...restriction, reference }, ...current.created],
  }));
  return reference;
}

export function updateRestriction(
  propertyId: string,
  reference: string,
  patch: Partial<Restriction>,
) {
  update(propertyId, (current) => ({
    ...current,
    patches: {
      ...current.patches,
      [reference]: { ...current.patches[reference], ...patch },
    },
  }));
}

export function setBlockDraft(propertyId: string, draft: BlockDraft | null) {
  update(propertyId, (current) => ({ ...current, draft }));
}

export function useBlockDraft(propertyId: string) {
  return usePropertyState(propertyId).draft;
}
