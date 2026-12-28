"use client";

import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import {
  housekeepingKeys,
  maintenanceApi,
  maintenanceKeys,
  toIssue,
  type IssueQuery,
} from "@/lib/api/operations";

export const listPageSize = 100;

export function useTechnicians() {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: maintenanceKeys.technicians(propertyId),
    queryFn: () => maintenanceApi.technicians(propertyId),
  });
}

export function useIssueList(query: IssueQuery = {}) {
  const { propertyId } = useWorkspace();
  const fullQuery = { page: 1, pageSize: listPageSize, ...query };
  return useQuery({
    queryKey: maintenanceKeys.issues(propertyId, fullQuery),
    queryFn: () => maintenanceApi.issues(propertyId, fullQuery),
    placeholderData: keepPreviousData,
    select: (data) => ({
      items: (data.items ?? []).map(toIssue),
      total: Number(data.pagination?.total ?? 0),
      totalPages: Math.max(1, Number(data.pagination?.totalPages ?? 1)),
      date: data.date ?? null,
    }),
  });
}

export function useMaintenanceOverview() {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: maintenanceKeys.overview(propertyId),
    queryFn: () => maintenanceApi.overview(propertyId),
  });
}

export function useRefreshMaintenance() {
  const queryClient = useQueryClient();
  const { propertyId } = useWorkspace();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({
        queryKey: maintenanceKeys.all(propertyId),
      }),
      queryClient.invalidateQueries({
        queryKey: housekeepingKeys.all(propertyId),
      }),
      queryClient.invalidateQueries({ queryKey: ["inventory", propertyId] }),
      queryClient.invalidateQueries({ queryKey: ["activities", propertyId] }),
    ]);
}
