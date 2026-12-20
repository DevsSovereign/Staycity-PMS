import { humanize } from "@/lib/api/labels";
import type {
  BlockStatus,
  IssueRecord,
  IssueSeverity,
  IssueStatus,
  MaintenanceEvent,
} from "@/lib/api/operations";
import { addDays, parseDateKey, toDateKey } from "@/lib/utils/dates";

export type RoomBlock = BlockStatus | "NONE";

export const severityLabels: Record<IssueSeverity, string> = {
  CRITICAL: "Critical",
  HIGH: "High",
  MEDIUM: "Medium",
  LOW: "Low",
};

export const severityOptions: { value: IssueSeverity; label: string }[] = [
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
  { value: "CRITICAL", label: "Critical" },
];

export const statusLabels: Record<IssueStatus, string> = {
  REPORTED: "Reported",
  IN_PROGRESS: "In Progress",
  RESOLVED: "Resolved",
};

export type DatePreset = "all" | "today" | "7d" | "30d" | "custom";

export type DateReported = {
  preset: DatePreset;
  start?: Date;
  end?: Date;
};

export const datePresets: { value: DatePreset; label: string }[] = [
  { value: "all", label: "All time" },
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "custom", label: "Custom date range" },
];

export function dateRange(date: DateReported, today: Date) {
  if (date.preset === "today") return { start: today, end: today };
  if (date.preset === "7d") return { start: addDays(today, -6), end: today };
  if (date.preset === "30d") return { start: addDays(today, -29), end: today };
  if (date.preset === "custom" && date.start)
    return { start: date.start, end: date.end ?? date.start };
  return null;
}

export function dateKeyRange(date: DateReported, today: Date) {
  const range = dateRange(date, today);
  return range
    ? { from: toDateKey(range.start), to: toDateKey(range.end) }
    : {};
}

export function inRange(stamp: string, date: DateReported, today: Date) {
  const range = dateRange(date, today);
  if (!range) return true;
  const value = new Date(stamp);
  if (Number.isNaN(value.getTime())) return false;
  const day = new Date(value.getFullYear(), value.getMonth(), value.getDate());
  return day >= range.start && day <= range.end;
}

const hourFormat = (date: Date) => {
  const hours = date.getHours();
  const period = hours < 12 ? "am" : "pm";
  return `${hours % 12 || 12}:${String(date.getMinutes()).padStart(2, "0")} ${period}`;
};

const shortDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});

const longDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const fullDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

function parse(stamp: string | null | undefined) {
  if (!stamp) return null;
  const date = new Date(stamp);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatStamp(stamp: string | null | undefined) {
  const date = parse(stamp);
  return date ? `${shortDate.format(date)}, ${hourFormat(date)}` : "—";
}

export function formatLongStamp(stamp: string | null | undefined) {
  const date = parse(stamp);
  return date ? `${longDate.format(date)}, ${hourFormat(date)}` : "—";
}

export function formatFullStamp(stamp: string | null | undefined) {
  const date = parse(stamp);
  return date ? `${fullDate.format(date)} · ${hourFormat(date)}` : "—";
}

export function formatDay(dateKey: string | null | undefined) {
  if (!dateKey) return "—";
  return longDate.format(parseDateKey(dateKey.slice(0, 10)));
}

export function formatSize(bytes: number) {
  if (!bytes) return "—";
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1000))} KB`;
}

export function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export type IssueFilters = {
  status: string;
  location: string;
  severity: string;
  block: string;
  technician: string;
};

export const emptyIssueFilters: IssueFilters = {
  status: "all",
  location: "all",
  severity: "all",
  block: "all",
  technician: "all",
};

export type IssueFilterGroup = {
  key: keyof IssueFilters;
  label: string;
  allLabel: string;
  options: { value: string; label: string }[];
};

export function issueFilterGroups(
  technicians: { value: string; label: string }[],
): IssueFilterGroup[] {
  return [
    {
      key: "status",
      label: "Status",
      allLabel: "All statuses",
      options: [
        { value: "open", label: "Open" },
        { value: "REPORTED", label: statusLabels.REPORTED },
        { value: "IN_PROGRESS", label: statusLabels.IN_PROGRESS },
        { value: "RESOLVED", label: statusLabels.RESOLVED },
      ],
    },
    {
      key: "location",
      label: "Location",
      allLabel: "All locations",
      options: [
        { value: "SPACE", label: "Rooms" },
        { value: "FACILITY", label: "Facilities" },
      ],
    },
    {
      key: "severity",
      label: "Severity",
      allLabel: "All severities",
      options: [...severityOptions].reverse(),
    },
    {
      key: "block",
      label: "Room block",
      allLabel: "All blocks",
      options: [
        { value: "ACTIVE", label: "Active" },
        { value: "SCHEDULED", label: "Scheduled" },
        { value: "RELEASED", label: "Released" },
        { value: "NONE", label: "None" },
      ],
    },
    {
      key: "technician",
      label: "Technician",
      allLabel: "All technicians",
      options: [{ value: "unassigned", label: "Unassigned" }, ...technicians],
    },
  ];
}

export function blockState(issue: {
  locationType: "SPACE" | "FACILITY";
  block: { status: BlockStatus } | null;
}): RoomBlock | null {
  if (issue.locationType === "FACILITY") return null;
  if (!issue.block || issue.block.status === "CANCELLED") return "NONE";
  return issue.block.status;
}

export type EventKind =
  | "reported"
  | "block"
  | "assigned"
  | "started"
  | "note"
  | "resolved"
  | "released";

export type IssueEvent = {
  id: string;
  kind: EventKind;
  title: string;
  at: string;
  by: string | null;
};

export function issueEvents(issue: IssueRecord): IssueEvent[] {
  const events: IssueEvent[] = [
    {
      id: "reported",
      kind: "reported",
      title: "Issue reported",
      at: issue.reportedAt,
      by: issue.reportedBy,
    },
  ];
  if (issue.block?.startDate) {
    events.push({
      id: "block",
      kind: "block",
      title:
        issue.block.status === "SCHEDULED"
          ? "Maintenance block scheduled"
          : "Maintenance block activated",
      at: issue.block.startDate,
      by: null,
    });
  }
  if (issue.assignedAt && issue.technicianName) {
    events.push({
      id: "assigned",
      kind: "assigned",
      title: `Technician assigned to ${issue.technicianName}`,
      at: issue.assignedAt,
      by: null,
    });
  }
  if (issue.startedAt) {
    events.push({
      id: "started",
      kind: "started",
      title: "Work started",
      at: issue.startedAt,
      by: issue.startedBy,
    });
  }
  issue.notes.forEach((note) => {
    events.push({
      id: note.id,
      kind: "note",
      title: note.kind ? humanize(note.kind) : "Progress note added",
      at: note.at,
      by: note.by,
    });
  });
  if (issue.block?.releasedAt) {
    events.push({
      id: "released",
      kind: "released",
      title:
        issue.block.status === "CANCELLED"
          ? "Scheduled block cancelled"
          : "Maintenance block released",
      at: issue.block.releasedAt,
      by: null,
    });
  }
  if (issue.resolvedAt) {
    events.push({
      id: "resolved",
      kind: "resolved",
      title: "Issue resolved",
      at: issue.resolvedAt,
      by: issue.resolvedBy,
    });
  }
  return events.sort((a, b) => b.at.localeCompare(a.at));
}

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
  | "issue-resolved"
  | "housekeeping-handoff"
  | "other";

export const historyLabels: Record<Exclude<HistoryKind, "other">, string> = {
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
  "issue-resolved": "Issue resolved",
  "housekeeping-handoff": "Housekeeping handoff",
};

export function historyKind(type: string): HistoryKind {
  const kind = type.toUpperCase();
  if (kind.includes("HANDOFF")) return "housekeeping-handoff";
  if (kind.includes("BLOCK") || kind.includes("CLOSURE")) {
    if (kind.includes("CANCEL")) return "block-cancelled";
    if (kind.includes("RELEASE")) return "block-released";
    if (kind.includes("EXTEND") || kind.includes("UPDATE"))
      return "block-extended";
    if (kind.includes("SCHEDULE")) return "block-scheduled";
    return "block-activated";
  }
  if (kind.includes("REASSIGN")) return "technician-reassigned";
  if (kind.includes("ASSIGN") || kind.includes("TECHNICIAN"))
    return "technician-assigned";
  if (kind.includes("EVIDENCE")) return "evidence-added";
  if (kind.includes("NOTE")) return "progress-note";
  if (kind.includes("RESOLV")) return "issue-resolved";
  if (kind.includes("START") || kind.includes("IN_PROGRESS"))
    return "work-started";
  if (kind.includes("REPORT")) return "issue-reported";
  return "other";
}

export type HistoryEntry = MaintenanceEvent & {
  kind: HistoryKind;
  label: string;
};

export function toHistoryEntry(event: MaintenanceEvent): HistoryEntry {
  const kind = historyKind(event.type);
  return {
    ...event,
    kind,
    label:
      kind === "other"
        ? event.title && event.title !== event.type
          ? event.title
          : humanize(event.type)
        : historyLabels[kind],
  };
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
