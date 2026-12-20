"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { humanize } from "@/lib/api/labels";
import type { SpaceCondition } from "@/lib/api/inventory";
import {
  contractReadinessChecks,
  housekeepingApi,
  housekeepingKeys,
  maintenanceKeys,
  toWorkloadEntry,
  type ReadinessCheck,
} from "@/lib/api/operations";

export const conditionLabels: Record<SpaceCondition, string> = {
  NOT_ASSESSED: "Not assessed",
  DIRTY: "Dirty",
  CLEAN: "Clean",
  READY: "Ready",
};

const checkLabels: Record<ReadinessCheck, string> = {
  CLEANED: "Room and surfaces cleaned",
  BATHROOM_AND_SURFACES: "Bathroom checked",
  LINEN_AND_AMENITIES: "Linen and amenities checked",
  READY_FOR_ASSIGNMENT: "Ready for guest assignment",
};

export function checkLabel(check: ReadinessCheck) {
  return checkLabels[check] ?? humanize(check);
}

export const listPageSize = 100;

export function formatActivityDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function useCleaners() {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: housekeepingKeys.cleaners(propertyId),
    queryFn: () => housekeepingApi.cleaners(propertyId),
  });
}

export function useWorkload() {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: housekeepingKeys.workload(propertyId),
    queryFn: () => housekeepingApi.workload(propertyId),
    select: (data) => ({
      outstanding: Number(data.outstanding ?? 0),
      unassigned: Number(data.unassigned ?? 0),
      cleaners: (data.cleaners ?? []).map(toWorkloadEntry),
    }),
  });
}

export function useReadinessChecks() {
  const { propertyId } = useWorkspace();
  const query = useQuery({
    queryKey: housekeepingKeys.readinessChecks(propertyId),
    queryFn: () => housekeepingApi.readinessChecks(propertyId),
    retry: false,
    staleTime: Infinity,
  });
  return {
    checks:
      query.data?.checks?.length && !query.isError
        ? query.data.checks
        : contractReadinessChecks,
    required: query.data?.required ?? false,
  };
}

export function useRefreshHousekeeping() {
  const queryClient = useQueryClient();
  const { propertyId } = useWorkspace();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({
        queryKey: housekeepingKeys.all(propertyId),
      }),
      queryClient.invalidateQueries({
        queryKey: maintenanceKeys.all(propertyId),
      }),
      queryClient.invalidateQueries({ queryKey: ["inventory", propertyId] }),
      queryClient.invalidateQueries({ queryKey: ["activities", propertyId] }),
    ]);
}
