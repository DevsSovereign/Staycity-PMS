import { useMemo, useSyncExternalStore } from "react";
import {
  describeAreas,
  diffRoomType,
  getRoomTypeSeed,
  getSeedActivity,
  type RoomTypeActivity,
  type RoomTypeDetails,
} from "@/lib/data/room-type-details";

type Entry = {
  saved: RoomTypeDetails | null;
  draft: RoomTypeDetails | null;
  activity: RoomTypeActivity[];
  notice: string | null;
};

const emptyEntry: Entry = {
  saved: null,
  draft: null,
  activity: [],
  notice: null,
};
const state: Record<string, Entry> = {};
const customTypes: Record<string, { id: string; name: string }[]> = {};
const noCustomTypes: { id: string; name: string }[] = [];
const seedCache = new Map<string, RoomTypeDetails>();
const listeners = new Set<() => void>();
let sequence = 0;

const keyOf = (propertyId: string, roomTypeId: string) =>
  `${propertyId}:${roomTypeId}`;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function seedOf(roomTypeId: string, fallbackName: string) {
  const cached = seedCache.get(roomTypeId);
  if (cached) return cached;
  const seed = getRoomTypeSeed(roomTypeId, fallbackName);
  seedCache.set(roomTypeId, seed);
  return seed;
}

function update(
  propertyId: string,
  roomTypeId: string,
  change: (entry: Entry) => Entry,
) {
  const key = keyOf(propertyId, roomTypeId);
  state[key] = change(state[key] ?? emptyEntry);
  listeners.forEach((listener) => listener());
}

export function useRoomTypeList<T extends { id: string; name: string }>(
  propertyId: string,
  approved: T[],
) {
  const custom = useSyncExternalStore(
    subscribe,
    () => customTypes[propertyId] ?? noCustomTypes,
    () => noCustomTypes,
  );
  const snapshot = useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
  return useMemo(
    () => [
      ...approved.map((type) => ({
        ...type,
        name: snapshot[keyOf(propertyId, type.id)]?.saved?.name ?? type.name,
        custom: false,
      })),
      ...custom.map((type) => ({
        ...type,
        approved: 0,
        name: snapshot[keyOf(propertyId, type.id)]?.saved?.name ?? type.name,
        custom: true,
      })),
    ],
    [approved, custom, snapshot, propertyId],
  );
}

export function createRoomType(
  propertyId: string,
  details: RoomTypeDetails,
  by: string,
) {
  const list = customTypes[propertyId] ?? [];
  const base =
    details.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "room-type";
  let id = base;
  let suffix = 2;
  while (list.some((item) => item.id === id) || seedCache.has(id)) {
    id = `${base}-${suffix}`;
    suffix += 1;
  }
  customTypes[propertyId] = [...list, { id, name: details.name }];
  sequence += 1;
  const saved = {
    ...details,
    status: "draft" as const,
    reference: `RT-${String(100 + list.length + 4).padStart(3, "0")}`,
  };
  update(propertyId, id, () => ({
    saved,
    draft: null,
    notice: null,
    activity: [
      {
        id: `activity-${sequence}`,
        kind: "registered",
        title: "Draft created",
        summary: "Public details saved as a draft offer.",
        at: new Date().toISOString(),
        by,
        changes: [],
      },
    ],
  }));
  return id;
}

export function activateRoomType(
  propertyId: string,
  roomType: { id: string; name: string },
  by: string,
) {
  const current = currentOf(propertyId, roomType.id, roomType.name);
  sequence += 1;
  update(propertyId, roomType.id, (entry) => ({
    ...entry,
    saved: { ...current, status: "active" },
    notice: `${current.name} is now active. New sales follow channel eligibility and availability.`,
    activity: [
      {
        id: `activity-${sequence}`,
        kind: "registered",
        title: "Accommodation activated",
        summary: "Offer activated after the checklist was confirmed.",
        at: new Date().toISOString(),
        by,
        changes: [{ field: "Offer status", before: "Draft", after: "Active" }],
      },
      ...entry.activity,
    ],
  }));
}

export function useIsCustomRoomType(propertyId: string, roomTypeId: string) {
  const custom = useSyncExternalStore(
    subscribe,
    () => customTypes[propertyId] ?? noCustomTypes,
    () => noCustomTypes,
  );
  return custom.some((item) => item.id === roomTypeId);
}

function useEntry(propertyId: string, roomTypeId: string) {
  const key = keyOf(propertyId, roomTypeId);
  return useSyncExternalStore(
    subscribe,
    () => state[key] ?? emptyEntry,
    () => emptyEntry,
  );
}

function currentOf(propertyId: string, roomTypeId: string, name: string) {
  return (
    state[keyOf(propertyId, roomTypeId)]?.saved ?? seedOf(roomTypeId, name)
  );
}

export function useRoomTypeDetails(
  propertyId: string,
  roomType: { id: string; name: string },
) {
  const entry = useEntry(propertyId, roomType.id);
  return entry.saved ?? seedOf(roomType.id, roomType.name);
}

export function useAllRoomTypeDetails(
  propertyId: string,
  roomTypes: { id: string; name: string }[],
) {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
  return roomTypes.map(
    (type) =>
      snapshot[keyOf(propertyId, type.id)]?.saved ?? seedOf(type.id, type.name),
  );
}

export function useRoomTypeDraft(
  propertyId: string,
  roomType: { id: string; name: string },
) {
  return useEntry(propertyId, roomType.id).draft;
}

export function updateDraft(
  propertyId: string,
  roomType: { id: string; name: string },
  change: (draft: RoomTypeDetails) => RoomTypeDetails,
) {
  const current = currentOf(propertyId, roomType.id, roomType.name);
  update(propertyId, roomType.id, (entry) => ({
    ...entry,
    draft: change(entry.draft ?? current),
  }));
}

export function discardDraft(propertyId: string, roomTypeId: string) {
  update(propertyId, roomTypeId, (entry) => ({ ...entry, draft: null }));
}

export function resetDraftPhotos(
  propertyId: string,
  roomType: { id: string; name: string },
) {
  const current = currentOf(propertyId, roomType.id, roomType.name);
  updateDraft(propertyId, roomType, (draft) => ({
    ...draft,
    photos: current.photos,
  }));
}

export function recordRoomTypeActivity(
  propertyId: string,
  roomTypeId: string,
  activity: Omit<RoomTypeActivity, "id" | "at">,
) {
  sequence += 1;
  const item = {
    ...activity,
    id: `activity-${sequence}`,
    at: new Date().toISOString(),
  };
  update(propertyId, roomTypeId, (entry) => ({
    ...entry,
    activity: [item, ...entry.activity],
  }));
}

export function applyDraft(
  propertyId: string,
  roomType: { id: string; name: string },
  by: string,
) {
  const entry = state[keyOf(propertyId, roomType.id)];
  const current = currentOf(propertyId, roomType.id, roomType.name);
  const draft = entry?.draft;
  if (!draft) return [];
  const changes = diffRoomType(current, draft);
  if (!changes.length) return [];
  const photoChanges = changes.filter((change) => change.area === "gallery");
  const detailChanges = changes.filter((change) => change.area !== "gallery");
  const stamp = new Date().toISOString();
  const items: RoomTypeActivity[] = [];
  if (photoChanges.length) {
    sequence += 1;
    items.push({
      id: `activity-${sequence}`,
      kind: "photos",
      title: "Photos updated",
      summary: "Listing gallery updated.",
      at: stamp,
      by,
      changes: photoChanges,
    });
  }
  if (detailChanges.length) {
    sequence += 1;
    items.push({
      id: `activity-${sequence}`,
      kind: "details",
      title: "Listing details updated",
      summary:
        detailChanges.length === 1
          ? `${detailChanges[0].field} updated.`
          : `${detailChanges.length} listing fields updated.`,
      at: stamp,
      by,
      changes: detailChanges,
    });
  }
  const notice = `${draft.name} now shows the updated ${describeAreas(changes.map((change) => change.area))}. Existing booking terms are protected.`;
  update(propertyId, roomType.id, (value) => ({
    ...value,
    saved: draft,
    draft: null,
    notice,
    activity: [...items, ...value.activity],
  }));
  return changes;
}

export function useSaveNotice(propertyId: string, roomTypeId: string) {
  return useEntry(propertyId, roomTypeId).notice;
}

export function useRoomTypeActivity(
  propertyId: string,
  roomType: { id: string; name: string },
) {
  const entry = useEntry(propertyId, roomType.id);
  const custom = useIsCustomRoomType(propertyId, roomType.id);
  const seed = seedOf(roomType.id, roomType.name);
  return useMemo(
    () =>
      custom
        ? entry.activity
        : [...entry.activity, ...getSeedActivity(roomType.id, seed)],
    [entry.activity, roomType.id, seed, custom],
  );
}
