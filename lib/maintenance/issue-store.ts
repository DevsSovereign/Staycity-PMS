import { useSyncExternalStore } from "react";
import type { MaintenanceIssue } from "@/lib/data/maintenance-issues";

const empty: MaintenanceIssue[] = [];
const reported: Record<string, MaintenanceIssue[]> = {};
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function reportIssue(propertyId: string, issue: MaintenanceIssue) {
  reported[propertyId] = [issue, ...(reported[propertyId] ?? empty)];
  listeners.forEach((listener) => listener());
}

export function nextIssueReference(
  propertyId: string,
  issues: MaintenanceIssue[],
) {
  const numbers = [...(reported[propertyId] ?? empty), ...issues].map(
    (issue) => Number(issue.reference.replace(/\D/g, "")) || 0,
  );
  const next = Math.max(0, ...numbers) + 1;
  return `MNT-${String(next).padStart(4, "0")}`;
}

export function useIssues(propertyId: string, issues: MaintenanceIssue[]) {
  const added = useSyncExternalStore(
    subscribe,
    () => reported[propertyId] ?? empty,
    () => empty,
  );
  return added.length ? [...added, ...issues] : issues;
}
