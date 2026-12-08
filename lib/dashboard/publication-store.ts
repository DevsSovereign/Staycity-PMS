import { useSyncExternalStore } from "react";
import { toast } from "@/lib/toast/toast-store";

export type PayoutStatus = "awaiting-host" | "verified";
export type FinalChecksStatus = "waiting" | "checking" | "passed" | "failed";

export type PublicationState = {
  payout: PayoutStatus;
  finalChecks: FinalChecksStatus;
  attempts: number;
};

const defaults: PublicationState = {
  payout: "awaiting-host",
  finalChecks: "waiting",
  attempts: 0,
};

const payoutDelay = 12000;
const checkDelay = 9000;
const recoveryDelay = 18000;

const state: Record<string, PublicationState> = {};
const running = new Set<string>();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function current(propertyId: string) {
  return state[propertyId] ?? defaults;
}

function update(propertyId: string, change: Partial<PublicationState>) {
  state[propertyId] = { ...current(propertyId), ...change };
  listeners.forEach((listener) => listener());
}

function runFinalChecks(propertyId: string) {
  update(propertyId, { finalChecks: "checking" });
  window.setTimeout(() => {
    const attempts = current(propertyId).attempts + 1;
    if (attempts === 1) {
      update(propertyId, { finalChecks: "failed", attempts });
      toast({
        title: "Publication is delayed",
        description: "StayCity could not verify the Marketplace connection.",
        tone: "danger",
      });
      window.setTimeout(() => runFinalChecks(propertyId), recoveryDelay);
      return;
    }
    update(propertyId, { finalChecks: "passed", attempts });
    running.delete(propertyId);
    toast({
      title: "All readiness checks passed",
      description: "StayCity is publishing your listing to the Marketplace.",
    });
  }, checkDelay);
}

export function advancePublication(propertyId: string, setupComplete: boolean) {
  if (running.has(propertyId)) return;
  const { payout, finalChecks } = current(propertyId);
  if (finalChecks === "passed") return;

  if (payout === "awaiting-host") {
    running.add(propertyId);
    window.setTimeout(() => {
      running.delete(propertyId);
      update(propertyId, { payout: "verified" });
      toast({
        title: "Payout verified",
        description: "The Host has completed payout verification.",
      });
    }, payoutDelay);
    return;
  }

  if (!setupComplete) return;
  running.add(propertyId);
  runFinalChecks(propertyId);
}

export function usePublication(propertyId: string) {
  return useSyncExternalStore(
    subscribe,
    () => current(propertyId),
    () => defaults,
  );
}
