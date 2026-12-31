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
  toReadinessChecks,
  toWorkloadEntry,
  type ReadinessCheck,
  type ReadinessCheckOption,
} from "@/lib/api/operations";

export function useCanAssignCleaners() {
  const { can } = useWorkspace();
  return can("housekeeping.write") && can("staff.read");
}

export function conditionLabel(room: {
  condition: SpaceCondition;
  conditionLabel?: string | null;
}) {
  return room.conditionLabel || conditionLabels[room.condition];
}

export function occupancyLabel(room: {
  occupancy: string | null;
  occupancyLabel?: string | null;
}) {
  return (
    room.occupancyLabel || (room.occupancy ? humanize(room.occupancy) : "—")
  );
}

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

export function checkLabel(check: ReadinessCheckOption) {
  return check.label || checkLabels[check.key] || humanize(check.key);
}

const contractChecks: ReadinessCheckOption[] = contractReadinessChecks.map(
  (key) => ({ key, label: null }),
);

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
    select: (data) => ({
      checks: toReadinessChecks(data.checks),
      required: data.required,
    }),
  });
  return {
    checks:
      query.data?.checks.length && !query.isError
        ? query.data.checks
        : contractChecks,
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
