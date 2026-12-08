import { useSyncExternalStore } from "react";
import {
  decideProposal,
  emptyRate,
  formatNaira,
  getVerifiedRate,
  reviewerName,
  type RateActivityKind,
  type RoomTypeRate,
} from "@/lib/data/room-rates";
import { toast } from "@/lib/toast/toast-store";

type PropertyRates = Record<string, RoomTypeRate>;

const emptyRates: PropertyRates = {};
const state: Record<string, PropertyRates> = {};
const listeners = new Set<() => void>();
const reviewDelay = 15000;
let sequence = 0;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function update(
  propertyId: string,
  roomTypeId: string,
  change: (current: RoomTypeRate) => RoomTypeRate,
) {
  const rates = state[propertyId] ?? emptyRates;
  state[propertyId] = {
    ...rates,
    [roomTypeId]: change(rates[roomTypeId] ?? emptyRate),
  };
  listeners.forEach((listener) => listener());
}

function activity(kind: RateActivityKind, at: string, by: string) {
  sequence += 1;
  return { id: `activity-${sequence}`, kind, at, by };
}

export function confirmRate(
  propertyId: string,
  roomTypeId: string,
  minStay: number,
  by: string,
) {
  update(propertyId, roomTypeId, (current) => ({
    ...current,
    confirmed: { minStay, at: new Date().toISOString(), by },
  }));
}

export function submitProposal(
  propertyId: string,
  roomType: { id: string; name: string },
  amount: number,
  minStay: number,
  by: string,
) {
  const submittedAt = new Date().toISOString();
  update(propertyId, roomType.id, (current) => ({
    ...current,
    proposal: {
      amount,
      minStay,
      submittedAt,
      submittedBy: by,
      status: "pending",
    },
    activity: [
      activity(current.proposal ? "resubmitted" : "submitted", submittedAt, by),
      ...current.activity,
    ],
  }));

  window.setTimeout(() => {
    const proposal = state[propertyId]?.[roomType.id]?.proposal;
    if (!proposal || proposal.submittedAt !== submittedAt) return;
    const status = decideProposal(amount, getVerifiedRate(roomType.id));
    const decidedAt = new Date().toISOString();
    const effective = new Date(submittedAt);
    effective.setDate(effective.getDate() + 5);
    update(propertyId, roomType.id, (current) => ({
      ...current,
      proposal: {
        ...proposal,
        status,
        decidedAt,
        effectiveFrom:
          status === "approved" ? effective.toISOString() : undefined,
      },
      activity: [
        activity(status, decidedAt, reviewerName),
        ...current.activity,
      ],
    }));
    toast({
      title: {
        approved: "Rate proposal approved",
        returned: "Rate proposal returned for correction",
        rejected: "Rate proposal rejected",
      }[status],
      description: `${roomType.name} · ${formatNaira(amount)} per night.`,
      tone: status === "approved" ? "success" : "info",
    });
  }, reviewDelay);
}

export function useRoomTypeRates(propertyId: string) {
  return useSyncExternalStore(
    subscribe,
    () => state[propertyId] ?? emptyRates,
    () => emptyRates,
  );
}
