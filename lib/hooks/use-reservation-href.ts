"use client";

import { useParams } from "next/navigation";

export function useReservationHref() {
  const { propertyId } = useParams<{ propertyId: string }>();
  return (reference: string) =>
    `/properties/${propertyId}/reservations/${reference}`;
}
