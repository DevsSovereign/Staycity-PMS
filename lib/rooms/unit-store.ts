import { useMemo, useSyncExternalStore } from "react";
import type { RoomTypeActivity } from "@/lib/data/room-type-details";
import {
  getUnitSeed,
  type InventoryModel,
  type PhysicalUnit,
  type UnitBlock,
  type UnitData,
  type UnitModel,
  type UnitOffer,
} from "@/lib/data/unit-records";
import { useToday } from "./registration-store";

let model: InventoryModel = "hotel";
let data: Partial<Record<UnitModel, UnitData>> = {};
let notices: Record<string, string> = {};
const listeners = new Set<() => void>();
const seedCache = new Map<string, UnitData>();
let sequence = 0;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notify() {
  listeners.forEach((listener) => listener());
}

function seed(target: UnitModel, today: string) {
  const key = `${target}:${today}`;
  const cached = seedCache.get(key);
  if (cached) return cached;
  const next = getUnitSeed(target, today);
  seedCache.set(key, next);
  return next;
}

function current(target: UnitModel, today: string) {
  return data[target] ?? seed(target, today);
}

function update(
  target: UnitModel,
  today: string,
  change: (value: UnitData) => UnitData,
) {
  data = { ...data, [target]: change(current(target, today)) };
  notify();
}

export function useInventoryModel() {
  return useSyncExternalStore(
    subscribe,
    () => model,
    () => "hotel" as InventoryModel,
  );
}

export function setInventoryModel(next: InventoryModel) {
  model = next;
  notify();
}

export function useUnitData(target: UnitModel) {
  const stored = useSyncExternalStore(
    subscribe,
    () => data[target] ?? null,
    () => null,
  );
  const today = useToday();
  return useMemo(
    () => stored ?? (today ? seed(target, today) : null),
    [stored, target, today],
  );
}

export function useUnitNotice(target: UnitModel, offerId: string) {
  return useSyncExternalStore(
    subscribe,
    () => notices[`${target}:${offerId}`] ?? null,
    () => null,
  );
}

function activity(
  kind: RoomTypeActivity["kind"],
  title: string,
  summary: string,
  by: string,
  changes: RoomTypeActivity["changes"] = [],
): RoomTypeActivity {
  sequence += 1;
  return {
    id: `unit-activity-${sequence}`,
    kind,
    title,
    summary,
    at: new Date().toISOString(),
    by,
    changes,
  };
}

function withActivity(
  value: UnitData,
  offerId: string,
  entry: RoomTypeActivity,
): UnitData {
  return {
    ...value,
    activity: {
      ...value.activity,
      [offerId]: [entry, ...(value.activity[offerId] ?? [])],
    },
  };
}

function slug(name: string, taken: string[]) {
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "unit-offer";
  let candidate = base;
  let index = 2;
  while (taken.includes(candidate)) {
    candidate = `${base}-${index}`;
    index += 1;
  }
  return candidate;
}

export function createOffer(
  target: UnitModel,
  today: string,
  offer: UnitOffer,
  by: string,
) {
  const value = current(target, today);
  const id = slug(
    offer.name,
    value.offers.map((item) => item.id),
  );
  const reference =
    target === "distinct"
      ? offer.reference
      : `UT-${String(value.offers.length + 1).padStart(3, "0")}`;
  update(target, today, (state) =>
    withActivity(
      {
        ...state,
        offers: [
          ...state.offers,
          {
            ...offer,
            id,
            reference,
            status: "draft",
            accommodationType:
              target === "distinct"
                ? "Distinct shortlet"
                : "Identical-unit pool",
          },
        ],
      },
      id,
      activity(
        "registered",
        "Accommodation registered",
        "Draft created in Rooms & Inventory.",
        by,
      ),
    ),
  );
  return id;
}

export function saveOffer(
  target: UnitModel,
  today: string,
  next: UnitOffer,
  changes: RoomTypeActivity["changes"],
  by: string,
  notice: string,
) {
  update(target, today, (state) => {
    const previous = state.offers.find((item) => item.id === next.id);
    const renamed =
      target === "distinct" && previous && previous.reference !== next.reference
        ? { from: previous.reference, to: next.reference }
        : null;
    const photosOnly = changes.every(
      (change) => change.field === "Listing photos",
    );
    return withActivity(
      {
        ...state,
        offers: state.offers.map((item) => (item.id === next.id ? next : item)),
        units: renamed
          ? state.units.map((unit) =>
              unit.id === renamed.from ? { ...unit, id: renamed.to } : unit,
            )
          : state.units,
        stays: renamed
          ? state.stays.map((stay) =>
              stay.unitId === renamed.from
                ? { ...stay, unitId: renamed.to }
                : stay,
            )
          : state.stays,
      },
      next.id,
      activity(
        photosOnly ? "photos" : "details",
        photosOnly ? "Photos updated" : "Listing details updated",
        photosOnly
          ? "Listing photos updated."
          : `${changes.length} ${changes.length === 1 ? "field" : "fields"} updated.`,
        by,
        changes,
      ),
    );
  });
  notices = { ...notices, [`${target}:${next.id}`]: notice };
  notify();
}

export function registerUnits(
  target: UnitModel,
  today: string,
  offerId: string,
  ids: string[],
  details: Pick<PhysicalUnit, "floor" | "location" | "note">,
  by: string,
) {
  update(target, today, (state) =>
    withActivity(
      {
        ...state,
        units: [
          ...state.units,
          ...ids.map((id) => ({
            id,
            offerId,
            ...details,
            condition: "not-assessed" as const,
            blocks: [],
            issue: null,
          })),
        ],
      },
      offerId,
      activity(
        "rooms",
        ids.length === 1 ? "Unit registered" : "Units registered",
        `${ids.join(", ")} registered · awaiting housekeeping assessment.`,
        by,
      ),
    ),
  );
}

export function assessUnits(target: UnitModel, today: string, ids: string[]) {
  update(target, today, (state) => ({
    ...state,
    units: state.units.map((unit) =>
      ids.includes(unit.id) ? { ...unit, condition: "ready" } : unit,
    ),
  }));
}

export function activateOffer(
  target: UnitModel,
  today: string,
  offerId: string,
  by: string,
) {
  update(target, today, (state) =>
    withActivity(
      {
        ...state,
        offers: state.offers.map((item) =>
          item.id === offerId ? { ...item, status: "active" } : item,
        ),
      },
      offerId,
      activity(
        "details",
        "Offer activated",
        "Now available for eligible new bookings.",
        by,
      ),
    ),
  );
}

export function updateUnit(
  target: UnitModel,
  today: string,
  unitId: string,
  patch: Pick<PhysicalUnit, "id" | "floor" | "location" | "note">,
) {
  update(target, today, (state) => ({
    ...state,
    units: state.units.map((unit) =>
      unit.id === unitId ? { ...unit, ...patch } : unit,
    ),
    stays: state.stays.map((stay) =>
      stay.unitId === unitId ? { ...stay, unitId: patch.id } : stay,
    ),
    offers:
      target === "distinct"
        ? state.offers.map((offer) =>
            offer.reference === unitId
              ? { ...offer, reference: patch.id }
              : offer,
          )
        : state.offers,
  }));
}

export function blockUnit(
  target: UnitModel,
  today: string,
  unitId: string,
  block: UnitBlock,
) {
  update(target, today, (state) => ({
    ...state,
    units: state.units.map((unit) =>
      unit.id === unitId
        ? {
            ...unit,
            blocks: [...unit.blocks, block].sort((a, b) =>
              a.from.localeCompare(b.from),
            ),
          }
        : unit,
    ),
  }));
}
