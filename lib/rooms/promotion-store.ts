import { useMemo, useSyncExternalStore } from "react";
import {
  getPromotionSeeds,
  type PromotionActivity,
  type PromotionDraft,
  type PromotionRecord,
  type PromotionTerms,
} from "@/lib/data/promotion-records";
import { longDayLabel } from "@/lib/data/restriction-records";
import { useToday } from "./registration-store";

type PropertyState = {
  created: PromotionRecord[];
  patches: Record<string, Partial<PromotionRecord>>;
  draft: PromotionDraft | null;
};

const emptyState: PropertyState = { created: [], patches: {}, draft: null };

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

const noPromotions: PromotionRecord[] = [];
const seedCache = new Map<string, PromotionRecord[]>();

function seedsFor(propertyId: string, today: string) {
  if (propertyId !== "oceanview-apartments") return noPromotions;
  const cached = seedCache.get(today);
  if (cached) return cached;
  const seeds = getPromotionSeeds(today);
  seedCache.set(today, seeds);
  return seeds;
}

function merged(current: PropertyState, seeds: PromotionRecord[]) {
  return [...current.created, ...seeds].map((item) => ({
    ...item,
    ...current.patches[item.reference],
  }));
}

export function usePromotionRecords(propertyId: string) {
  const current = usePropertyState(propertyId);
  const today = useToday();
  return useMemo(
    () => (today ? merged(current, seedsFor(propertyId, today)) : noPromotions),
    [current, propertyId, today],
  );
}

function find(propertyId: string, today: string, reference: string) {
  return merged(
    state[propertyId] ?? emptyState,
    seedsFor(propertyId, today),
  ).find((item) => item.reference === reference);
}

function patch(
  propertyId: string,
  reference: string,
  change: Partial<PromotionRecord>,
) {
  update(propertyId, (current) => ({
    ...current,
    patches: {
      ...current.patches,
      [reference]: { ...current.patches[reference], ...change },
    },
  }));
}

function entry(label: string, by: string): PromotionActivity {
  return { label, at: new Date().toISOString(), by };
}

export function savePromotion(
  propertyId: string,
  today: string,
  terms: PromotionTerms,
  by: string,
  options: { editing?: string; activate: boolean },
) {
  const at = new Date().toISOString();
  const label = options.activate
    ? terms.bookingFrom > today
      ? "Promotion scheduled"
      : "Promotion activated"
    : "Draft saved";
  const existing = options.editing
    ? find(propertyId, today, options.editing)
    : undefined;
  if (existing) {
    patch(propertyId, existing.reference, {
      draft: !options.activate,
      activatedAt: options.activate ? at : undefined,
      versions: [
        {
          version: 1,
          from: terms.bookingFrom,
          terms,
          createdBy: existing.createdBy,
          createdAt: at,
        },
      ],
      activity: [entry(label, by), ...existing.activity],
    });
    return existing.reference;
  }
  const all = merged(
    state[propertyId] ?? emptyState,
    seedsFor(propertyId, today),
  );
  const number =
    Math.max(
      0,
      ...all.map((item) => Number(item.reference.replace(/\D/g, "")) || 0),
    ) + 1;
  const reference = `PROM-${String(number).padStart(3, "0")}`;
  update(propertyId, (current) => ({
    ...current,
    created: [
      {
        reference,
        draft: !options.activate,
        activatedAt: options.activate ? at : undefined,
        versions: [
          {
            version: 1,
            from: terms.bookingFrom,
            terms,
            createdBy: by,
            createdAt: at,
          },
        ],
        activity: [entry(label, by)],
        createdBy: by,
        createdAt: at,
      },
      ...current.created,
    ],
  }));
  return reference;
}

export function revisePromotion(
  propertyId: string,
  today: string,
  reference: string,
  terms: PromotionTerms,
  from: string,
  by: string,
) {
  const existing = find(propertyId, today, reference);
  if (!existing) return;
  const at = new Date().toISOString();
  const started = existing.versions[0].terms.bookingFrom <= today;
  if (!started) {
    patch(propertyId, reference, {
      versions: [
        {
          ...existing.versions[0],
          from: terms.bookingFrom,
          terms,
          createdAt: at,
        },
      ],
      activity: [entry("Scheduled terms updated", by), ...existing.activity],
    });
    return 1;
  }
  const kept = existing.versions.filter((version) => version.from < from);
  const version = Math.max(...kept.map((item) => item.version)) + 1;
  patch(propertyId, reference, {
    versions: [...kept, { version, from, terms, createdBy: by, createdAt: at }],
    activity: [
      entry(`Version v${version} scheduled from ${longDayLabel(from)}`, by),
      ...existing.activity,
    ],
  });
  return version;
}

export function endPromotion(
  propertyId: string,
  today: string,
  reference: string,
  reason: string,
  by: string,
) {
  const existing = find(propertyId, today, reference);
  if (!existing) return;
  patch(propertyId, reference, {
    ended: { at: new Date().toISOString(), on: today, by, reason },
    activity: [entry("Promotion ended early", by), ...existing.activity],
  });
}

export function setPromotionDraft(
  propertyId: string,
  draft: PromotionDraft | null,
) {
  update(propertyId, (current) => ({ ...current, draft }));
}

export function usePromotionDraft(propertyId: string) {
  return usePropertyState(propertyId).draft;
}
