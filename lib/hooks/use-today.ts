"use client";

import { useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { dashboardApi, dashboardKeys } from "@/lib/api/dashboard";
import { toDateKey } from "@/lib/utils/dates";

const subscribe = () => () => {};

export function useToday() {
  const { propertyId } = useWorkspace();
  const browserToday = useSyncExternalStore(
    subscribe,
    () => toDateKey(new Date()),
    () => null,
  );
  const dashboard = useQuery({
    queryKey: dashboardKeys.get(propertyId),
    queryFn: () => dashboardApi.get(propertyId),
    staleTime: 5 * 60_000,
  });
  return dashboard.data?.date ?? browserToday;
}
