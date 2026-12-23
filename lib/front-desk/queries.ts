"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import {
  frontDeskApi,
  frontDeskKeys,
  type DayQuery,
  type DeskStayRow,
} from "@/lib/api/front-desk";
import { guestRequestKeys } from "@/lib/api/guests";
import { reservationKeys } from "@/lib/api/reservations";
import { setupApi } from "@/lib/api/setup";
import type { Paginated } from "@/lib/api/types";

export type DayKind = "arrivals" | "departures" | "in-house" | "awaiting";

const fetchers: Record<
  DayKind,
  (propertyId: string, query: DayQuery) => Promise<Paginated<DeskStayRow>>
> = {
  arrivals: frontDeskApi.arrivals,
  departures: frontDeskApi.departures,
  "in-house": frontDeskApi.inHouse,
  awaiting: frontDeskApi.awaitingAssignment,
};

async function everyPage(
  load: (page: number) => Promise<Paginated<DeskStayRow>>,
) {
  const first = await load(1);
  const items = [...first.items];
  for (let page = 2; page <= first.pagination.totalPages; page += 1) {
    const next = await load(page);
    items.push(...next.items);
  }
  return items;
}

export function useDeskOverview(poll = false) {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: frontDeskKeys.overview(propertyId),
    queryFn: () => frontDeskApi.overview(propertyId),
    refetchInterval: poll ? 45000 : false,
  });
}

export function useDayList(kind: DayKind, date: string | undefined) {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: frontDeskKeys.list(propertyId, kind, { date }),
    queryFn: () =>
      everyPage((page) =>
        fetchers[kind](propertyId, { date, page, pageSize: 100 }),
      ),
    enabled: Boolean(date),
  });
}

export function useStay(stayId: string) {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: frontDeskKeys.stay(propertyId, stayId),
    queryFn: () => frontDeskApi.stay(propertyId, stayId),
    enabled: Boolean(stayId),
  });
}

export function refreshDesk(queryClient: QueryClient, propertyId: string) {
  return Promise.all([
    queryClient.invalidateQueries({
      queryKey: frontDeskKeys.all(propertyId),
    }),
    queryClient.invalidateQueries({
      queryKey: reservationKeys.all(propertyId),
    }),
    queryClient.invalidateQueries({
      queryKey: guestRequestKeys.all(propertyId),
    }),
  ]);
}

export function useRefreshDesk() {
  const queryClient = useQueryClient();
  const { propertyId } = useWorkspace();
  return () => refreshDesk(queryClient, propertyId);
}

export function useOperationCheck() {
  const { propertyId } = useWorkspace();
  return useMutation({
    mutationFn: (reference: string) =>
      setupApi.operation(propertyId, reference),
  });
}
