"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import {
  activityApi,
  inventoryApi,
  inventoryKeys,
  type ActivityQuery,
  type InventoryOverview,
  type InventoryOverviewOffer,
  type Offer,
  type OfferKind,
  type RestrictionQuery,
  type SellingState,
  type Space,
  type SpaceCondition,
  type SpaceQuery,
} from "@/lib/api/inventory";
import { maintenanceKeys, maintenanceApi } from "@/lib/api/operations";
import type { BlockQuery } from "@/lib/api/operations";
import { availabilityKeys } from "@/lib/api/rates";
import { setupApi, setupKeys } from "@/lib/api/setup";
import type { Block } from "@/lib/api/inventory";
import type { Paginated } from "@/lib/api/types";
import { usePropertyToday } from "@/lib/api/use-options";
import { useWorkspace } from "@/components/workspace/workspace-provider";

export function useOffers(includeRetired = false) {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: [...inventoryKeys.offers(propertyId), { includeRetired }],
    queryFn: () => inventoryApi.offers(propertyId, includeRetired),
  });
}

export function useOffer(offerId: string) {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: inventoryKeys.offer(propertyId, offerId),
    queryFn: () => inventoryApi.offer(propertyId, offerId),
    enabled: Boolean(offerId),
  });
}

export function useActivationChecklist(offerId: string, enabled = true) {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: inventoryKeys.checklist(propertyId, offerId),
    queryFn: () => inventoryApi.activationChecklist(propertyId, offerId),
    enabled: enabled && Boolean(offerId),
  });
}

export function useAmenities() {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: inventoryKeys.amenities(propertyId),
    queryFn: () => inventoryApi.amenities(propertyId),
    staleTime: 10 * 60 * 1000,
  });
}

export function useSpaces(query: SpaceQuery = {}, enabled = true) {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: inventoryKeys.spaces(propertyId, query),
    queryFn: () => inventoryApi.spaces(propertyId, query),
    enabled,
  });
}

const allPageSize = 100;

async function collect<T>(
  load: (page: number) => Promise<Paginated<T>>,
): Promise<T[]> {
  const first = await load(1);
  const items = [...first.items];
  for (let page = 2; page <= first.pagination.totalPages; page += 1) {
    const next = await load(page);
    items.push(...next.items);
  }
  return items;
}

export function useAllSpaces(
  query: Omit<SpaceQuery, "page" | "pageSize"> = {},
) {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: [...inventoryKeys.spaces(propertyId, query), "all"],
    queryFn: () =>
      collect((page) =>
        inventoryApi.spaces(propertyId, {
          ...query,
          page,
          pageSize: allPageSize,
        }),
      ),
  });
}

export function useSpace(spaceId: string) {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: inventoryKeys.space(propertyId, spaceId),
    queryFn: () => inventoryApi.space(propertyId, spaceId),
    enabled: Boolean(spaceId),
  });
}

export function useInventoryOverview() {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: inventoryKeys.overview(propertyId),
    queryFn: () => inventoryApi.overview(propertyId),
  });
}

export function useSetupProgress() {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: setupKeys.progress(propertyId),
    queryFn: () => setupApi.progress(propertyId),
  });
}

export function useSetupRecords() {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: setupKeys.records(propertyId),
    queryFn: () => setupApi.records(propertyId),
  });
}

export function useActivities(query: ActivityQuery, enabled = true) {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: inventoryKeys.activities(propertyId, query),
    queryFn: () => activityApi.list(propertyId, query),
    enabled,
  });
}

export function useRestrictions(query: RestrictionQuery = {}) {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: inventoryKeys.restrictions(propertyId, query),
    queryFn: () => inventoryApi.restrictions(propertyId, query),
  });
}

export function useAllRestrictions(
  query: Omit<RestrictionQuery, "page" | "pageSize"> = {},
) {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: [...inventoryKeys.restrictions(propertyId, query), "all"],
    queryFn: () =>
      collect((page) =>
        inventoryApi.restrictions(propertyId, {
          ...query,
          page,
          pageSize: allPageSize,
        }),
      ),
  });
}

export function useAllBlocks(
  query: Omit<BlockQuery, "page" | "pageSize"> = {},
) {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: [...maintenanceKeys.blocks(propertyId, query), "all"],
    queryFn: () =>
      collect(
        (page) =>
          maintenanceApi.blocks(propertyId, {
            ...query,
            page,
            pageSize: allPageSize,
          }) as Promise<Paginated<Block>>,
      ),
  });
}

export function useInventoryRefresh() {
  const queryClient = useQueryClient();
  const { propertyId } = useWorkspace();
  return useCallback(
    () =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: inventoryKeys.all(propertyId),
        }),
        queryClient.invalidateQueries({
          queryKey: setupKeys.progress(propertyId),
        }),
        queryClient.invalidateQueries({
          queryKey: availabilityKeys.all(propertyId),
        }),
        queryClient.invalidateQueries({
          queryKey: maintenanceKeys.all(propertyId),
        }),
      ]),
    [queryClient, propertyId],
  );
}

export function offerName(
  offer: Pick<Offer, "displayName" | "internalName" | "approvedName">,
) {
  return offer.displayName ?? offer.internalName ?? offer.approvedName ?? "";
}

export function publicName(
  offer: Pick<Offer, "approvedName" | "displayName" | "internalName">,
) {
  return offer.approvedName ?? offer.displayName ?? offer.internalName ?? "";
}

export function amount(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatMoney(
  value: string | number | null | undefined,
  currency = "NGN",
) {
  const parsed = amount(value);
  if (parsed === null) return null;
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(parsed);
}

export function offerImages(offer: Pick<Offer, "images">) {
  return [...(offer.images ?? [])].sort((a, b) => a.position - b.position);
}

export function isUnitKind(kind: OfferKind | string | undefined) {
  return kind === "SHORTLET_UNIT" || kind === "IDENTICAL_UNIT_POOL";
}

export function isRetiredSpace(space: Pick<Space, "status" | "retiredAt">) {
  return space.status === "RETIRED" || Boolean(space.retiredAt);
}

export function isRetiredOffer(offer: Pick<Offer, "status">) {
  return offer.status === "RETIRED";
}

export function isOccupiedSpace(
  space: Pick<Space, "sellingState" | "occupancy">,
) {
  return space.sellingState === "OCCUPIED" || space.occupancy === "OCCUPIED";
}

export const conditionLabels: Record<SpaceCondition, string> = {
  NOT_ASSESSED: "Not assessed",
  DIRTY: "Dirty",
  CLEAN: "Clean",
  READY: "Ready",
};

export function conditionLabel(
  condition: string | null | undefined,
  label?: string | null,
) {
  if (label) return label;
  if (!condition) return "";
  return conditionLabels[condition as SpaceCondition] ?? condition;
}

export function spaceConditionLabel(space: {
  condition: string | null | undefined;
  conditionLabel?: string | null;
}) {
  return conditionLabel(space.condition, space.conditionLabel);
}

export function spaceOccupancyLabel(
  space: Pick<Space, "sellingState" | "occupancy"> & {
    occupancyLabel?: string | null;
  },
) {
  if (space.occupancyLabel) return space.occupancyLabel;
  return isOccupiedSpace(space) ? "Occupied" : "Vacant";
}

export type DispositionCounts = {
  occupied: number;
  ready: number;
  notReady: number;
  blocked: number;
};

export function overviewCounts(overview: InventoryOverview) {
  const counts = overview.counts;
  return {
    occupied: Number(counts?.occupied ?? 0),
    ready: Number(counts?.vacantReady ?? 0),
    notReady: Number(counts?.vacantNotReady ?? 0),
    blocked: Number(counts?.vacantBlocked ?? 0),
  } satisfies DispositionCounts;
}

export function overviewTotal(overview: InventoryOverview) {
  const counts = overviewCounts(overview);
  return Number(
    overview.counts?.registered ??
      counts.occupied + counts.ready + counts.notReady + counts.blocked,
  );
}

export function overviewOfferCounts(
  row: InventoryOverviewOffer,
  spaces: Space[],
) {
  const own = spaces.filter(
    (space) => space.offerId === row.offerId && !isRetiredSpace(space),
  );
  const count = (state: SellingState) =>
    own.filter((space) => space.sellingState === state).length;
  return {
    occupied: Number(row.occupied ?? count("OCCUPIED")),
    ready: Number(row.ready ?? count("VACANT_READY")),
    notReady: count("VACANT_NOT_READY"),
    blocked: count("VACANT_BLOCKED"),
  } satisfies DispositionCounts;
}

export function itemText(item: unknown): string {
  if (typeof item === "string") return item;
  if (item && typeof item === "object") {
    const record = item as Record<string, unknown>;
    for (const key of ["message", "description", "label", "reason", "title"]) {
      if (typeof record[key] === "string") return record[key] as string;
    }
    if (typeof record.reference === "string") return record.reference;
  }
  return "";
}

export function useToday() {
  const overview = useInventoryOverview();
  const propertyToday = usePropertyToday();
  return overview.data?.date ?? propertyToday;
}
