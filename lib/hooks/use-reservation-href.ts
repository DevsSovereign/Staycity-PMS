"use client";

import { useWorkspace } from "@/components/workspace/workspace-provider";

export function useReservationHref() {
  const { routeKey } = useWorkspace();
  return (reservationId: string) =>
    `/properties/${routeKey}/reservations/${encodeURIComponent(reservationId)}`;
}
