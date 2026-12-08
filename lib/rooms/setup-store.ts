import { useSyncExternalStore } from "react";
import type { BookingRestrictions, Promotion } from "@/lib/data/property-setup";

export type ChargesConfirmation = {
  by: string;
  at: string;
};

type SetupState = {
  restrictions: BookingRestrictions | null;
  promotions: Promotion[];
  charges: ChargesConfirmation | null;
};

const emptyState: SetupState = {
  restrictions: null,
  promotions: [],
  charges: null,
};
const state: Record<string, SetupState> = {};
const listeners = new Set<() => void>();
let sequence = 0;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function update(
  propertyId: string,
  change: (current: SetupState) => SetupState,
) {
  state[propertyId] = change(state[propertyId] ?? emptyState);
  listeners.forEach((listener) => listener());
}

function useSetupState(propertyId: string) {
  return useSyncExternalStore(
    subscribe,
    () => state[propertyId] ?? emptyState,
    () => emptyState,
  );
}

export function saveRestrictions(
  propertyId: string,
  restrictions: BookingRestrictions,
) {
  update(propertyId, (current) => ({ ...current, restrictions }));
}

export function addPromotion(
  propertyId: string,
  promotion: Omit<Promotion, "id" | "createdAt">,
) {
  sequence += 1;
  const id = `promotion-${sequence}`;
  update(propertyId, (current) => ({
    ...current,
    promotions: [
      { ...promotion, id, createdAt: new Date().toISOString() },
      ...current.promotions,
    ],
  }));
  return id;
}

export function confirmCharges(
  propertyId: string,
  confirmation: ChargesConfirmation,
) {
  update(propertyId, (current) => ({ ...current, charges: confirmation }));
}

export function useSavedRestrictions(propertyId: string) {
  return useSetupState(propertyId).restrictions;
}

export function usePromotions(propertyId: string) {
  return useSetupState(propertyId).promotions;
}

export function useChargesConfirmation(propertyId: string) {
  return useSetupState(propertyId).charges;
}
