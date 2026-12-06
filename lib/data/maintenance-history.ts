import type { IssueDetail, IssueEvent } from "./issue-details";
import { parseStamp } from "./issue-details";
import type { DateReported, Technician } from "./maintenance-issues";
import { addDays } from "@/lib/utils/dates";

export type HistoryKind =
  | "issue-reported"
  | "block-activated"
  | "block-scheduled"
  | "block-extended"
  | "block-released"
  | "block-cancelled"
  | "technician-assigned"
  | "technician-reassigned"
  | "work-started"
  | "progress-note"
  | "evidence-added"
  | "conflict-flagged"
  | "issue-resolved"
  | "housekeeping-handoff"
  | "technician-added"
  | "technician-deactivated"
  | "technician-reactivated";

export const historyLabels: Record<HistoryKind, string> = {
  "issue-reported": "Issue reported",
  "block-activated": "Room block activated",
  "block-scheduled": "Room block scheduled",
  "block-extended": "Room block extended",
  "block-released": "Room block released",
  "block-cancelled": "Scheduled block cancelled",
  "technician-assigned": "Technician assigned",
  "technician-reassigned": "Technician reassigned",
  "work-started": "Work started",
  "progress-note": "Progress note added",
  "evidence-added": "Evidence added",
  "conflict-flagged": "Conflict flagged for review",
  "issue-resolved": "Issue resolved",
  "housekeeping-handoff": "Housekeeping handoff",
  "technician-added": "Technician added",
  "technician-deactivated": "Technician deactivated",
  "technician-reactivated": "Technician reactivated",
};

export type HistoryEntry = {
  id: string;
  at: string;
  kind: HistoryKind;
  location: string | null;
  reference: string | null;
  issueTitle: string | null;
  technician: string | null;
  updatedBy: string;
  triggeredBy?: string;
  note?: string;
  block?: { start?: string; end?: string };
  fromStatus?: "reported" | "in-progress";
};

export type TechnicianRecord = {
  kind:
    "technician-added" | "technician-deactivated" | "technician-reactivated";
  technician: string;
  at: string;
  by: string;
};

const technicianRecordsByProperty: Record<string, TechnicianRecord[]> = {
  "oceanview-apartments": [
    {
      kind: "technician-added",
      technician: "femi",
      at: "2026-12-03T11:00",
      by: "Michael James",
    },
    {
      kind: "technician-deactivated",
      technician: "chidi",
      at: "2026-11-23T16:40",
      by: "Michael James",
    },
    {
      kind: "technician-added",
      technician: "chidi",
      at: "2026-11-18T10:15",
      by: "Michael James",
    },
    {
      kind: "technician-added",
      technician: "tunde",
      at: "2026-11-17T09:20",
      by: "Michael James",
    },
    {
      kind: "technician-added",
      technician: "emeka",
      at: "2026-11-17T09:05",
      by: "Michael James",
    },
  ],
};

export function getTechnicianRecords(propertyId: string) {
  return technicianRecordsByProperty[propertyId] ?? [];
}

function kindOf(event: IssueEvent): HistoryKind {
  switch (event.kind) {
    case "reported":
      return "issue-reported";
    case "block":
      if (event.title.includes("scheduled")) return "block-scheduled";
      if (event.title.includes("extended")) return "block-extended";
      return "block-activated";
    case "assigned":
      return event.title.includes("reassigned")
        ? "technician-reassigned"
        : "technician-assigned";
    case "started":
      return "work-started";
    case "note":
      return "progress-note";
    case "evidence":
      return "evidence-added";
    case "flagged":
      return "conflict-flagged";
    case "resolved":
      return "issue-resolved";
    case "released":
      return event.title.includes("cancelled")
        ? "block-cancelled"
        : "block-released";
    case "handoff":
      return "housekeeping-handoff";
  }
}

export function buildHistory(
  details: IssueDetail[],
  technicians: Technician[],
  records: TechnicianRecord[],
): HistoryEntry[] {
  const byShort = new Map(
    technicians.map((item) => [item.short.toLowerCase(), item.value]),
  );
  const entries: HistoryEntry[] = [];

  for (const detail of details) {
    let technician: string | null = null;
    let status: HistoryEntry["fromStatus"] = "reported";
    const ordered = [...detail.events].reverse();
    for (const event of ordered) {
      const kind = kindOf(event);
      if (kind === "technician-assigned" || kind === "technician-reassigned") {
        const short = event.title.split(" to ").pop()?.trim().toLowerCase();
        technician = (short && byShort.get(short)) ?? technician;
      }
      const resolver = ordered.find(
        (item) => item.kind === "resolved" && item.at === event.at,
      );
      entries.push({
        id: `${detail.reference}-${event.id}`,
        at: event.at,
        kind,
        location: detail.location,
        reference: detail.reference,
        issueTitle: detail.title,
        technician,
        updatedBy: event.by,
        triggeredBy: event.by === "System" ? resolver?.by : undefined,
        note: event.note,
        block:
          kind.startsWith("block-") && detail.block
            ? { start: detail.block.start, end: detail.block.end }
            : undefined,
        fromStatus: status,
      });
      if (kind === "work-started") status = "in-progress";
    }
  }

  for (const record of records) {
    entries.push({
      id: `${record.kind}-${record.technician}-${record.at}`,
      at: record.at,
      kind: record.kind,
      location: null,
      reference: null,
      issueTitle: null,
      technician: record.technician,
      updatedBy: record.by,
    });
  }

  const order: Record<string, number> = {
    "housekeeping-handoff": 0,
    "block-released": 1,
    "issue-resolved": 2,
  };
  return entries.sort(
    (a, b) =>
      b.at.localeCompare(a.at) || (order[a.kind] ?? 3) - (order[b.kind] ?? 3),
  );
}

export type HistoryFilters = {
  activity: string;
  location: string;
  technician: string;
  updatedBy: string;
};

export const emptyHistoryFilters: HistoryFilters = {
  activity: "all",
  location: "all",
  technician: "all",
  updatedBy: "all",
};

export function historyFilterGroups(
  entries: HistoryEntry[],
  technicians: Technician[],
) {
  const unique = (values: (string | null)[]) =>
    [
      ...new Set(values.filter((value): value is string => Boolean(value))),
    ].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  return [
    {
      key: "activity" as const,
      label: "Activity",
      allLabel: "All activities",
      options: (Object.keys(historyLabels) as HistoryKind[])
        .filter((kind) => entries.some((entry) => entry.kind === kind))
        .map((kind) => ({ value: kind, label: historyLabels[kind] })),
    },
    {
      key: "location" as const,
      label: "Location",
      allLabel: "All locations",
      options: unique(entries.map((entry) => entry.location)).map((value) => ({
        value,
        label: value,
      })),
    },
    {
      key: "technician" as const,
      label: "Technician",
      allLabel: "All technicians",
      options: technicians.map((item) => ({
        value: item.value,
        label: item.label,
      })),
    },
    {
      key: "updatedBy" as const,
      label: "Updated by",
      allLabel: "All users",
      options: unique(entries.map((entry) => entry.updatedBy)).map((value) => ({
        value,
        label: value,
      })),
    },
  ];
}

function rangeOf(date: DateReported, today: Date) {
  if (date.preset === "today") return { start: today, end: today };
  if (date.preset === "7d") return { start: addDays(today, -6), end: today };
  if (date.preset === "30d") return { start: addDays(today, -29), end: today };
  if (date.preset === "custom" && date.start)
    return { start: date.start, end: date.end ?? date.start };
  return null;
}

export function queryHistory(
  entries: HistoryEntry[],
  {
    search,
    filters,
    date,
    today,
    technicianName,
  }: {
    search: string;
    filters: HistoryFilters;
    date: DateReported;
    today: Date;
    technicianName: (value: string | null) => string;
  },
) {
  const term = search.trim().toLowerCase();
  const range = rangeOf(date, today);
  return entries.filter((entry) => {
    if (
      term &&
      ![
        entry.reference,
        entry.issueTitle,
        entry.location,
        historyLabels[entry.kind],
        entry.technician ? technicianName(entry.technician) : null,
      ].some((value) => value?.toLowerCase().includes(term))
    ) {
      return false;
    }
    if (filters.activity !== "all" && entry.kind !== filters.activity)
      return false;
    if (filters.location !== "all" && entry.location !== filters.location)
      return false;
    if (filters.technician !== "all" && entry.technician !== filters.technician)
      return false;
    if (filters.updatedBy !== "all" && entry.updatedBy !== filters.updatedBy)
      return false;
    if (range) {
      const day = parseStamp(entry.at);
      day.setHours(0, 0, 0, 0);
      if (day < range.start || day > range.end) return false;
    }
    return true;
  });
}
