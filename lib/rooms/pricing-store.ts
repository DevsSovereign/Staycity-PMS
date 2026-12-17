import { useMemo, useSyncExternalStore } from "react";
import {
  getPricingSeeds,
  overrideDates,
  type Channel,
  type MinimumOverride,
  type MinimumStay,
  type PricingRecords,
  type RuleScope,
  type SpecialRate,
  type StandardRate,
} from "@/lib/data/pricing-records";
import type { BookingRestrictions } from "@/lib/data/property-setup";
import { useToday } from "./registration-store";

export type BookingRules = Record<Channel, BookingRestrictions>;

export type OverrideDraft = {
  roomTypeId: string;
  name: string;
  scope: RuleScope;
  from: string;
  to: string;
  nights: number;
  editing?: string;
};

type PropertyState = {
  standards: StandardRate[];
  specials: SpecialRate[];
  minimums: MinimumStay[];
  overrides: MinimumOverride[];
  standardPatches: Record<string, Partial<StandardRate>>;
  specialPatches: Record<string, Partial<SpecialRate>>;
  overridePatches: Record<string, Partial<MinimumOverride>>;
  previews: Record<string, string>;
  draft: OverrideDraft | null;
  bookingRules: BookingRules | null;
};

const emptyState: PropertyState = {
  standards: [],
  specials: [],
  minimums: [],
  overrides: [],
  standardPatches: {},
  specialPatches: {},
  overridePatches: {},
  previews: {},
  draft: null,
  bookingRules: null,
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

const emptyRecords: PricingRecords = {
  standards: [],
  specials: [],
  minimums: [],
  overrides: [],
};
const seedCache = new Map<string, PricingRecords>();

function seedsFor(propertyId: string, today: string): PricingRecords {
  if (propertyId !== "oceanview-apartments") return emptyRecords;
  const cached = seedCache.get(today);
  if (cached) return cached;
  const seeds = getPricingSeeds(today);
  seedCache.set(today, seeds);
  return seeds;
}

const standardKey = (rate: { roomTypeId: string; version: number }) =>
  `${rate.roomTypeId}-v${rate.version}`;

function merged(current: PropertyState, seeds: PricingRecords) {
  return {
    standards: [...seeds.standards, ...current.standards].map((item) => ({
      ...item,
      ...current.standardPatches[standardKey(item)],
    })),
    specials: [...seeds.specials, ...current.specials].map((item) => ({
      ...item,
      ...current.specialPatches[item.reference],
    })),
    minimums: [...seeds.minimums, ...current.minimums],
    overrides: [...seeds.overrides, ...current.overrides].map((item) => ({
      ...item,
      ...current.overridePatches[item.reference],
    })),
  };
}

export function usePricing(propertyId: string) {
  const current = usePropertyState(propertyId);
  const today = useToday();
  return useMemo(
    () => (today ? merged(current, seedsFor(propertyId, today)) : emptyRecords),
    [current, propertyId, today],
  );
}

function snapshot(propertyId: string, today: string) {
  return merged(state[propertyId] ?? emptyState, seedsFor(propertyId, today));
}

function nextNumber(references: string[], prefix: string) {
  const numbers = references
    .filter((reference) => reference.startsWith(`${prefix}-`))
    .map((reference) => Number(reference.slice(prefix.length + 1)));
  return `${prefix}-${String(Math.max(0, ...numbers) + 1).padStart(3, "0")}`;
}

export function scheduleStandardRate(
  propertyId: string,
  today: string,
  rate: Omit<StandardRate, "version">,
) {
  const all = snapshot(propertyId, today).standards.filter(
    (item) => item.roomTypeId === rate.roomTypeId,
  );
  const version = Math.max(0, ...all.map((item) => item.version)) + 1;
  const replaced = all.filter(
    (item) => !item.replaced && item.from === rate.from,
  );
  update(propertyId, (current) => ({
    ...current,
    standards: [...current.standards, { ...rate, version }],
    standardPatches: {
      ...current.standardPatches,
      ...Object.fromEntries(
        replaced.map((item) => [standardKey(item), { replaced: true }]),
      ),
    },
  }));
  return version;
}

export function saveSpecialRate(
  propertyId: string,
  today: string,
  special: Omit<SpecialRate, "reference" | "version" | "excluded">,
  editing?: string,
) {
  const all = snapshot(propertyId, today).specials;
  if (editing) {
    const existing = all.find((item) => item.reference === editing);
    update(propertyId, (current) => ({
      ...current,
      specialPatches: {
        ...current.specialPatches,
        [editing]: {
          ...current.specialPatches[editing],
          ...special,
          excluded: [],
          version: (existing?.version ?? 1) + 1,
        },
      },
    }));
    return editing;
  }
  const reference = nextNumber(
    all.map((item) => item.reference),
    "SP",
  );
  update(propertyId, (current) => ({
    ...current,
    specials: [
      ...current.specials,
      { ...special, reference, version: 1, excluded: [] },
    ],
  }));
  return reference;
}

export function excludeSpecialNights(
  propertyId: string,
  today: string,
  replacements: { reference: string; nights: string[] }[],
  replacedBy: string,
) {
  const all = snapshot(propertyId, today).specials;
  update(propertyId, (current) => {
    const patches = { ...current.specialPatches };
    for (const { reference, nights } of replacements) {
      const existing = all.find((item) => item.reference === reference);
      if (!existing) continue;
      patches[reference] = {
        ...patches[reference],
        excluded: [...new Set([...existing.excluded, ...nights])],
        version: existing.version + 1,
        replacedBy,
      };
    }
    return { ...current, specialPatches: patches };
  });
}

export function saveStandardMinimum(propertyId: string, minimum: MinimumStay) {
  update(propertyId, (current) => ({
    ...current,
    minimums: [...current.minimums, minimum],
  }));
}

export function saveOverride(
  propertyId: string,
  today: string,
  draft: OverrideDraft,
  by: string,
  replacements: {
    reference: string;
    dates: { date: string; channel: Channel }[];
  }[] = [],
) {
  const all = snapshot(propertyId, today).overrides;
  const at = new Date().toISOString();
  const { editing, ...fields } = draft;
  const reference =
    editing ??
    nextNumber(
      all.map((item) => item.reference),
      "MIN",
    );
  update(propertyId, (current) => {
    const patches = { ...current.overridePatches };
    for (const replacement of replacements) {
      const existing = all.find(
        (item) => item.reference === replacement.reference,
      );
      if (!existing) continue;
      const next = {
        ...existing,
        excluded: [...existing.excluded, ...replacement.dates],
      };
      patches[existing.reference] = {
        ...patches[existing.reference],
        excluded: next.excluded,
        activity: [
          {
            label: overrideDates(next).length
              ? `Arrival dates replaced by ${reference}`
              : `Replaced by ${reference}`,
            at,
            by,
          },
          ...existing.activity,
        ],
      };
    }
    if (editing) {
      const existing = all.find((item) => item.reference === editing);
      patches[editing] = {
        ...patches[editing],
        ...fields,
        excluded: [],
        activity: [
          { label: "Override edited", at, by },
          ...(existing?.activity ?? []),
        ],
      };
      return { ...current, overridePatches: patches };
    }
    return {
      ...current,
      overridePatches: patches,
      overrides: [
        ...current.overrides,
        {
          ...fields,
          reference,
          excluded: [],
          activity: [{ label: "Override created", at, by }],
          createdBy: by,
          createdAt: at,
        },
      ],
    };
  });
  return reference;
}

export function endOverride(
  propertyId: string,
  today: string,
  reference: string,
  by: string,
) {
  const existing = snapshot(propertyId, today).overrides.find(
    (item) => item.reference === reference,
  );
  if (!existing) return;
  const at = new Date().toISOString();
  update(propertyId, (current) => ({
    ...current,
    overridePatches: {
      ...current.overridePatches,
      [reference]: {
        ...current.overridePatches[reference],
        ended: { at, by },
        activity: [{ label: "Override ended", at, by }, ...existing.activity],
      },
    },
  }));
}

export function usePricingPreview(propertyId: string, key: string) {
  return usePropertyState(propertyId).previews[key];
}

export function setPricingPreview(
  propertyId: string,
  key: string,
  value: string | null,
) {
  update(propertyId, (current) => {
    const previews = { ...current.previews };
    if (value) previews[key] = value;
    else delete previews[key];
    return { ...current, previews };
  });
}

export function setOverrideDraft(
  propertyId: string,
  draft: OverrideDraft | null,
) {
  update(propertyId, (current) => ({ ...current, draft }));
}

export function useOverrideDraft(propertyId: string) {
  return usePropertyState(propertyId).draft;
}

export function useStoredBookingRules(propertyId: string) {
  return usePropertyState(propertyId).bookingRules;
}

export function setBookingRules(propertyId: string, rules: BookingRules) {
  update(propertyId, (current) => ({ ...current, bookingRules: rules }));
}
