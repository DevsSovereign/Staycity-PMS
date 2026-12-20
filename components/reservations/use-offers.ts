"use client";

import { useQuery } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { inventoryApi, inventoryKeys } from "@/lib/api/inventory";
import { readOffer } from "@/lib/api/reservations";

export function useOffers() {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: inventoryKeys.offers(propertyId),
    queryFn: () => inventoryApi.offers(propertyId),
    select: (rows) => rows.map(readOffer),
  });
}
