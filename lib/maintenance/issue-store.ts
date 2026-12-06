import { useMemo, useSyncExternalStore } from "react";
import { buildIssueDetail, type IssueDetail } from "@/lib/data/issue-details";
import type { MaintenanceIssue } from "@/lib/data/maintenance-issues";

const empty: MaintenanceIssue[] = [];
const reported: Record<string, MaintenanceIssue[]> = {};
const details: Record<string, IssueDetail> = {};
let version = 0;
const listeners = new Set<() => void>();

const keyOf = (propertyId: string, reference: string) =>
  `${propertyId}:${reference.toUpperCase()}`;

function emit() {
  version += 1;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getVersion = () => version;
const getServerVersion = () => 0;

export function reportIssue(propertyId: string, issue: MaintenanceIssue) {
  reported[propertyId] = [issue, ...(reported[propertyId] ?? empty)];
  details[keyOf(propertyId, issue.reference)] = buildIssueDetail(issue);
  emit();
}

export function saveIssueDetail(propertyId: string, detail: IssueDetail) {
  details[keyOf(propertyId, detail.reference)] = detail;
  emit();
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
  const current = useSyncExternalStore(subscribe, getVersion, getServerVersion);
  return useMemo(() => {
    if (!current) return issues;
    return [...(reported[propertyId] ?? empty), ...issues].map((issue) => {
      const detail = details[keyOf(propertyId, issue.reference)];
      return detail
        ? {
            ...issue,
            status: detail.status,
            technician: detail.technician,
            block: detail.block?.status ?? null,
          }
        : issue;
    });
  }, [current, propertyId, issues]);
}

export function useIssueDetail(
  propertyId: string,
  reference: string,
  base: IssueDetail | null,
) {
  const current = useSyncExternalStore(subscribe, getVersion, getServerVersion);
  return current ? (details[keyOf(propertyId, reference)] ?? base) : base;
}

export function useIssueDetailsList(propertyId: string, bases: IssueDetail[]) {
  const current = useSyncExternalStore(subscribe, getVersion, getServerVersion);
  return useMemo(() => {
    if (!current) return bases;
    const added = (reported[propertyId] ?? empty).map(
      (issue) =>
        details[keyOf(propertyId, issue.reference)] ?? buildIssueDetail(issue),
    );
    return [
      ...added,
      ...bases.map(
        (detail) => details[keyOf(propertyId, detail.reference)] ?? detail,
      ),
    ];
  }, [current, propertyId, bases]);
}
