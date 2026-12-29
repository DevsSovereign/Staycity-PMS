import { download, request } from "./client";
import type { SpaceCondition } from "./inventory";
import type {
  DateKey,
  DateRange,
  Operation,
  PageQuery,
  Paginated,
  Pagination,
  Replayable,
  Timestamp,
  Undocumented,
} from "./types";

export type ReadinessCheck =
  | "CLEANED"
  | "BATHROOM_AND_SURFACES"
  | "LINEN_AND_AMENITIES"
  | "READY_FOR_ASSIGNMENT";

export type ReadinessCheckOption = {
  key: ReadinessCheck;
  label: string | null;
};

export const contractReadinessChecks: ReadinessCheck[] = [
  "CLEANED",
  "BATHROOM_AND_SURFACES",
  "LINEN_AND_AMENITIES",
  "READY_FOR_ASSIGNMENT",
];

export type RosterMember = {
  staffIdentityId: string;
  fullName: string;
  roles: string[];
  status: string;
  assignable: boolean;
};

export type Roster<K extends string> = { available: boolean } & Record<
  K,
  RosterMember[]
>;

export type IssueStatus = "REPORTED" | "IN_PROGRESS" | "RESOLVED";

export type IssueSeverity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type BlockStatus = "SCHEDULED" | "ACTIVE" | "RELEASED" | "CANCELLED";

export type EvidenceFile = {
  name: string;
  size: number;
  type: string;
  url?: string;
  stage?: "REPORT" | "PROGRESS" | "RESOLUTION";
};

export type IssueEvidence = { files: EvidenceFile[] };

export type IssueInput = {
  title: string;
  description: string;
  locationType: "SPACE" | "FACILITY";
  spaceId?: string;
  facilityLocation?: string | null;
  severity?: IssueSeverity;
  blockRoom?: boolean;
  blockReason?: string;
  isSafetyBlock?: boolean;
  evidence?: IssueEvidence;
};

export type IssueUpdate = {
  severity?: IssueSeverity;
  technicianId?: string | null;
  technicianName?: string;
  note?: string;
  evidence?: IssueEvidence;
};

export type MaintenanceFilters = {
  search?: string;
  technicianId?: string;
  blockId?: string;
};

export type IssueQuery = PageQuery &
  MaintenanceFilters & {
    status?: IssueStatus;
    severity?: IssueSeverity;
    spaceId?: string;
    locationType?: "SPACE" | "FACILITY";
  };

export type MaintenanceHistoryQuery = DateRange & MaintenanceFilters;

export type BlockInput = {
  spaceId: string;
  issueId?: string;
  reason: string;
  startDate: DateKey;
  expectedEndDate?: DateKey | null;
  isSafetyBlock?: boolean;
};

export type BlockQuery = PageQuery & {
  status?: BlockStatus;
  spaceId?: string;
  offerId?: string;
  reference?: string;
};

export type BlockedDatesInput = {
  offerId?: string;
  spaceIds?: string[];
  startDate: DateKey;
  endDate: DateKey;
  reason: string;
  isPrivateUse?: boolean;
  plannedReleaseAt?: DateKey;
};

export type BlockedDatesImpact = {
  from: DateKey;
  until: DateKey;
  nights: number;
  rooms: {
    spaceId: string;
    identifier: string;
    offerId: string;
    condition: string;
    occupancy: string;
    alreadyClosed: boolean;
  }[];
  roomCount: number;
  alreadyClosedCount: number;
  bookedRooms: { spaceId: string; identifier: string; references: string[] }[];
  shortfalls: string[];
  conflicts: string[];
  canClose: boolean;
  privateUseWouldOverride: boolean;
};

export type Activity = {
  id: string;
  module: string;
  category: string;
  type: string;
  title: string;
  description: string | null;
  occurredAt: Timestamp;
  actorType: string;
  actorId: string | null;
  actorName: string | null;
  context: Undocumented | null;
  relatedRecordType: string | null;
  relatedRecordId: string | null;
};

export type ActivityQuery = PageQuery & {
  module?: string;
  type?: string;
  category?: string;
  actorId?: string;
  relatedRecordType?: string;
  relatedRecordId?: string;
  from?: DateKey;
  to?: DateKey;
  search?: string;
  sort?: "asc" | "desc";
};

export type HousekeepingTotals = {
  rooms: number;
  notAssessed: number;
  dirty: number;
  clean: number;
  ready: number;
  blocked: number;
};

export type HousekeepingOverview = {
  date?: DateKey;
  totals: HousekeepingTotals;
  roomsNeedingAttention: Undocumented[];
  recentActivity: Undocumented[];
};

export type AssessmentList = {
  progress: { assessed: number; total: number; outstanding: number };
  items: Undocumented[];
  pagination: Pagination;
};

export type CleaningQueueData = {
  summary: {
    awaitingCleaning: number;
    unassigned: number;
    awaitingFinalCheck: number;
  };
  items: Undocumented[];
  pagination: Pagination;
};

export type Workload = {
  outstanding: number;
  unassigned: number;
  cleaners: Undocumented[];
};

export type MaintenanceTotals = {
  issues: number;
  reported: number;
  inProgress: number;
  resolved: number;
  roomsWithBlockers: number;
};

export type MaintenanceOverview = {
  date?: DateKey;
  totals: MaintenanceTotals;
  roomsWithActiveBlockers: Undocumented[];
  issuesRequiringAttention: Undocumented[];
  recentActivity: Undocumented[];
};

type Raw = Record<string, unknown>;

function asRecord(value: unknown): Raw | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Raw)
    : null;
}

function pick(raw: unknown, ...paths: string[]): unknown {
  for (const path of paths) {
    let current: unknown = raw;
    for (const key of path.split(".")) {
      current = asRecord(current)?.[key];
    }
    if (current !== undefined && current !== null && current !== "")
      return current;
  }
  return null;
}

function text(raw: unknown, ...paths: string[]) {
  const value = pick(raw, ...paths);
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return null;
}

function amount(raw: unknown, ...paths: string[]) {
  const value = Number(pick(raw, ...paths));
  return Number.isFinite(value) ? value : 0;
}

function records(value: unknown): Raw[] {
  return Array.isArray(value)
    ? value.map(asRecord).filter((item): item is Raw => item !== null)
    : [];
}

const conditions: SpaceCondition[] = [
  "NOT_ASSESSED",
  "DIRTY",
  "CLEAN",
  "READY",
];

function condition(value: string | null): SpaceCondition {
  return conditions.find((item) => item === value) ?? "NOT_ASSESSED";
}

export type HkRoom = {
  spaceId: string;
  taskId: string | null;
  identifier: string;
  roomType: string;
  floor: string | null;
  condition: SpaceCondition;
  conditionLabel: string | null;
  occupancy: string | null;
  occupancyLabel: string | null;
  blocked: boolean;
  blocker: string | null;
  assigneeId: string | null;
  assigneeName: string | null;
  reason: string | null;
};

export function toHkRoom(value: unknown): HkRoom {
  const raw = asRecord(value) ?? {};
  const isTask = Boolean(pick(raw, "spaceId", "space.id"));
  const block = pick(raw, "block", "activeBlock");
  return {
    spaceId: text(raw, "spaceId", "space.id", "id") ?? "",
    taskId:
      text(raw, "taskId", "task.id", "openTask.id", "cleaningTask.id") ??
      (isTask ? text(raw, "id") : null),
    identifier:
      text(
        raw,
        "identifier",
        "spaceIdentifier",
        "space.identifier",
        "roomNumber",
      ) ?? "",
    roomType:
      text(
        raw,
        "offerName",
        "offer.publicName",
        "offer.name",
        "space.offerName",
        "space.offer.publicName",
        "publicName",
        "roomType",
      ) ?? "",
    floor: text(raw, "floor", "space.floor"),
    condition: condition(text(raw, "condition", "space.condition")),
    conditionLabel: text(raw, "conditionLabel", "space.conditionLabel"),
    occupancy: text(raw, "occupancy", "space.occupancy"),
    occupancyLabel: text(raw, "occupancyLabel", "space.occupancyLabel"),
    blocked:
      pick(raw, "blocked", "isBlocked", "space.blocked") === true ||
      Boolean(asRecord(block)) ||
      text(raw, "sellingState", "space.sellingState") === "VACANT_BLOCKED",
    blocker: text(
      raw,
      "blockReason",
      "block.reason",
      "activeBlock.reason",
      "blocker",
    ),
    assigneeId: text(
      raw,
      "assignedToId",
      "task.assignedToId",
      "openTask.assignedToId",
      "assignedTo.id",
      "task.assignedTo.id",
      "openTask.assignedTo.id",
      "assignee.id",
    ),
    assigneeName: text(
      raw,
      "assignedToName",
      "task.assignedToName",
      "openTask.assignedToName",
      "assignedTo.name",
      "task.assignedTo.name",
      "openTask.assignedTo.name",
      "assignee.fullName",
      "assignee.name",
    ),
    reason: text(raw, "reason", "task.reason", "openTask.reason", "lastReason"),
  };
}

export type HkEvent = {
  id: string;
  at: Timestamp;
  type: string;
  title: string;
  note: string | null;
  room: string | null;
  roomType: string | null;
  spaceId: string | null;
  cleaner: string | null;
  updatedBy: string | null;
  from: string | null;
  to: string | null;
};

export function toHkEvent(value: unknown, index = 0): HkEvent {
  const raw = asRecord(value) ?? {};
  const type =
    text(raw, "type", "action", "event", "activity", "context.type") ?? "";
  const at =
    text(raw, "occurredAt", "createdAt", "at", "timestamp", "date") ?? "";
  return {
    id: text(raw, "id") ?? `${type}-${at}-${index}`,
    at,
    type,
    title: text(raw, "title", "label") ?? type,
    note: text(
      raw,
      "reason",
      "note",
      "context.reason",
      "context.note",
      "description",
    ),
    room: text(
      raw,
      "spaceIdentifier",
      "identifier",
      "space.identifier",
      "context.spaceIdentifier",
      "context.identifier",
      "roomNumber",
    ),
    roomType: text(
      raw,
      "offerName",
      "space.offerName",
      "context.offerName",
      "roomType",
    ),
    spaceId: text(
      raw,
      "spaceId",
      "space.id",
      "context.spaceId",
      "relatedRecordId",
    ),
    cleaner: text(
      raw,
      "assignedToName",
      "cleanerName",
      "context.assignedToName",
      "assignedTo.name",
      "context.assignedTo.name",
      "context.cleanerName",
    ),
    updatedBy:
      text(raw, "actorName", "actor.name", "performedByName", "byName") ??
      (text(raw, "actorType") === "SYSTEM" ? "System" : null),
    from: text(raw, "from", "fromCondition", "context.from"),
    to: text(raw, "to", "toCondition", "context.to"),
  };
}

export type WorkloadEntry = {
  staffIdentityId: string;
  name: string;
  open: number;
  rooms: HkRoom[];
};

export function toWorkloadEntry(value: unknown): WorkloadEntry {
  const raw = asRecord(value) ?? {};
  const rooms = records(pick(raw, "tasks", "rooms", "items")).map(toHkRoom);
  return {
    staffIdentityId:
      text(raw, "staffIdentityId", "assignedToId", "cleanerId", "id") ?? "",
    name: text(raw, "fullName", "assignedToName", "name", "cleanerName") ?? "",
    open:
      pick(raw, "open", "openTasks", "outstanding", "count", "tasksCount") ===
      null
        ? rooms.length
        : amount(
            raw,
            "open",
            "openTasks",
            "outstanding",
            "count",
            "tasksCount",
          ),
    rooms,
  };
}

export type BlockRecord = {
  id: string;
  reference: string | null;
  status: BlockStatus;
  spaceId: string | null;
  identifier: string | null;
  roomType: string | null;
  issueId: string | null;
  issueTitle: string | null;
  issueReference: string | null;
  severity: IssueSeverity | null;
  severityLabel: string | null;
  issueStatus: IssueStatus | null;
  issueStatusLabel: string | null;
  reason: string | null;
  startDate: DateKey | null;
  expectedEndDate: DateKey | null;
  releasedAt: Timestamp | null;
};

const blockStatuses: BlockStatus[] = [
  "SCHEDULED",
  "ACTIVE",
  "RELEASED",
  "CANCELLED",
];
const severities: IssueSeverity[] = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
const statuses: IssueStatus[] = ["REPORTED", "IN_PROGRESS", "RESOLVED"];

const oneOf = <T extends string>(options: T[], value: string | null) =>
  options.find((item) => item === value) ?? null;

export function toBlock(value: unknown): BlockRecord {
  const raw = asRecord(value) ?? {};
  return {
    id: text(raw, "id", "blockId") ?? "",
    reference: text(raw, "reference"),
    status: oneOf(blockStatuses, text(raw, "status")) ?? "ACTIVE",
    spaceId: text(raw, "spaceId", "space.id"),
    identifier: text(
      raw,
      "spaceIdentifier",
      "identifier",
      "space.identifier",
      "roomNumber",
    ),
    roomType: text(raw, "offerName", "space.offerName", "roomType"),
    issueId: text(raw, "issueId", "issue.id"),
    issueTitle: text(raw, "issueTitle", "issue.title", "title"),
    issueReference: text(raw, "issueReference", "issue.reference"),
    severity: oneOf(severities, text(raw, "severity", "issue.severity")),
    severityLabel: text(raw, "severityLabel", "issue.severityLabel"),
    issueStatus: oneOf(statuses, text(raw, "issueStatus", "issue.status")),
    issueStatusLabel: text(raw, "issueStatusLabel", "issue.statusLabel"),
    reason: text(raw, "reason"),
    startDate: text(raw, "startDate"),
    expectedEndDate: text(raw, "expectedEndDate", "endDate"),
    releasedAt: text(raw, "releasedAt", "cancelledAt"),
  };
}

export type IssueNote = {
  id: string;
  body: string;
  at: Timestamp;
  by: string | null;
  kind: string | null;
};

export type IssueRecord = {
  id: string;
  reference: string;
  title: string;
  description: string;
  locationType: "SPACE" | "FACILITY";
  spaceId: string | null;
  identifier: string | null;
  facilityLocation: string | null;
  location: string;
  roomType: string | null;
  floor: string | null;
  severity: IssueSeverity | null;
  severityLabel: string | null;
  status: IssueStatus;
  statusLabel: string | null;
  technicianId: string | null;
  technicianName: string | null;
  assignedAt: Timestamp | null;
  reportedAt: Timestamp;
  reportedBy: string | null;
  reportedByRole: string | null;
  startedAt: Timestamp | null;
  startedBy: string | null;
  resolvedAt: Timestamp | null;
  resolvedBy: string | null;
  resolutionNote: string | null;
  block: BlockRecord | null;
  evidence: EvidenceFile[];
  notes: IssueNote[];
};

const evidenceStages: NonNullable<EvidenceFile["stage"]>[] = [
  "REPORT",
  "PROGRESS",
  "RESOLUTION",
];

export function toReadinessChecks(value: unknown): ReadinessCheckOption[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const key = typeof item === "string" ? item : text(item, "key", "value");
    return key
      ? [
          {
            key: key as ReadinessCheck,
            label: typeof item === "string" ? null : text(item, "label"),
          },
        ]
      : [];
  });
}

function toEvidence(value: unknown): EvidenceFile[] {
  const files = Array.isArray(value)
    ? value
    : (pick(value, "files", "attachments", "items") ?? []);
  return records(files).map((file) => ({
    name: text(file, "name", "fileName", "filename") ?? "",
    size: amount(file, "size", "bytes"),
    type: text(file, "type", "contentType", "mimeType") ?? "",
    url: text(file, "url", "dataUrl", "href") ?? undefined,
    stage: oneOf(evidenceStages, text(file, "stage")) ?? undefined,
  }));
}

export function toIssue(value: unknown): IssueRecord {
  const raw = asRecord(value) ?? {};
  const facilityLocation = text(raw, "facilityLocation");
  const spaceId = text(raw, "spaceId", "space.id");
  const locationType =
    text(raw, "locationType") === "FACILITY" || (!spaceId && facilityLocation)
      ? "FACILITY"
      : "SPACE";
  const identifier = text(
    raw,
    "spaceIdentifier",
    "space.identifier",
    "identifier",
    "roomNumber",
  );
  const blockRaw = pick(raw, "block", "activeBlock", "roomBlock");
  const block = asRecord(blockRaw)
    ? toBlock(blockRaw)
    : text(raw, "blockStatus")
      ? toBlock({ status: text(raw, "blockStatus"), id: text(raw, "blockId") })
      : null;
  return {
    id: text(raw, "id", "issueId") ?? "",
    reference: text(raw, "reference") ?? "",
    title: text(raw, "title") ?? "",
    description: text(raw, "description") ?? "",
    locationType,
    spaceId,
    identifier,
    facilityLocation,
    location:
      locationType === "FACILITY"
        ? (facilityLocation ?? "")
        : identifier
          ? `Room ${identifier}`
          : "",
    roomType: text(
      raw,
      "offerName",
      "space.offerName",
      "space.offer.publicName",
      "roomType",
    ),
    floor: text(raw, "floor", "space.floor"),
    severity: oneOf(severities, text(raw, "severity")),
    severityLabel: text(raw, "severityLabel"),
    status: oneOf(statuses, text(raw, "status")) ?? "REPORTED",
    statusLabel: text(raw, "statusLabel"),
    technicianId: text(
      raw,
      "technicianId",
      "technician.id",
      "technician.staffIdentityId",
    ),
    technicianName: text(
      raw,
      "technicianName",
      "technician.fullName",
      "technician.name",
    ),
    assignedAt: text(raw, "assignedAt", "technicianAssignedAt"),
    reportedAt: text(raw, "reportedAt", "createdAt") ?? "",
    reportedBy: text(
      raw,
      "reportedByName",
      "reportedBy.fullName",
      "reportedBy.name",
      "reporterName",
    ),
    reportedByRole: text(raw, "reportedByRole", "reportedBy.role"),
    startedAt: text(raw, "startedAt", "workStartedAt"),
    startedBy: text(raw, "startedByName", "startedBy.name"),
    resolvedAt: text(raw, "resolvedAt"),
    resolvedBy: text(raw, "resolvedByName", "resolvedBy.name"),
    resolutionNote: text(raw, "resolutionNote"),
    block,
    evidence: toEvidence(pick(raw, "evidence", "attachments")),
    notes: records(pick(raw, "notes", "progressNotes", "updates")).map(
      (note, index) => ({
        id: text(note, "id") ?? `note-${index}`,
        body: text(note, "body", "note", "text", "message") ?? "",
        at: text(note, "createdAt", "at", "occurredAt") ?? "",
        by: text(
          note,
          "authorName",
          "actorName",
          "createdByName",
          "author.name",
        ),
        kind: text(note, "kind", "type"),
      }),
    ),
  };
}

export type MaintenanceEvent = {
  id: string;
  at: Timestamp;
  type: string;
  title: string;
  location: string | null;
  issueId: string | null;
  reference: string | null;
  issueTitle: string | null;
  technician: string | null;
  updatedBy: string | null;
  note: string | null;
  blockEnd: DateKey | null;
};

export function toMaintenanceEvent(
  value: unknown,
  index = 0,
): MaintenanceEvent {
  const raw = asRecord(value) ?? {};
  const type = text(raw, "type", "action", "event", "kind") ?? "";
  const at = text(raw, "occurredAt", "createdAt", "at", "timestamp") ?? "";
  const identifier = text(
    raw,
    "spaceIdentifier",
    "space.identifier",
    "context.spaceIdentifier",
    "identifier",
  );
  const relatedIssue =
    text(raw, "relatedRecordType") === "MAINTENANCE_ISSUE"
      ? text(raw, "relatedRecordId")
      : null;
  return {
    id: text(raw, "id") ?? `${type}-${at}-${index}`,
    at,
    type,
    title: text(raw, "title", "label") ?? type,
    location:
      text(raw, "location", "facilityLocation", "context.facilityLocation") ??
      (identifier ? `Room ${identifier}` : null),
    issueId:
      text(raw, "issueId", "issue.id", "context.issueId") ?? relatedIssue,
    reference: text(
      raw,
      "issueReference",
      "reference",
      "issue.reference",
      "context.issueReference",
    ),
    issueTitle: text(raw, "issueTitle", "issue.title", "context.issueTitle"),
    technician: text(
      raw,
      "technicianName",
      "context.technicianName",
      "technician.fullName",
    ),
    updatedBy:
      text(raw, "actorName", "actor.name", "performedByName") ??
      (text(raw, "actorType") === "SYSTEM" ? "System" : null),
    note: text(
      raw,
      "note",
      "reason",
      "resolutionNote",
      "context.note",
      "context.reason",
      "description",
    ),
    blockEnd: text(raw, "expectedEndDate", "context.expectedEndDate"),
  };
}

const hkSpace = (spaceId: string) =>
  `hms/housekeeping/spaces/${encodeURIComponent(spaceId)}`;
const issue = (issueId: string) =>
  `hms/maintenance/issues/${encodeURIComponent(issueId)}`;
const block = (blockId: string) =>
  `hms/maintenance/blocks/${encodeURIComponent(blockId)}`;

export const activitiesApi = {
  list: (propertyId: string, query: ActivityQuery = {}) =>
    request<Paginated<Activity>>("hms/activities", { propertyId, query }),
};

export const housekeepingApi = {
  overview: (propertyId: string) =>
    request<HousekeepingOverview>("hms/housekeeping/overview", { propertyId }),

  assessments: (propertyId: string, query: PageQuery = {}) =>
    request<AssessmentList>("hms/housekeeping/assessments", {
      propertyId,
      query,
    }),

  assess: (
    propertyId: string,
    spaceId: string,
    body: { condition: SpaceCondition } | { defer: true },
  ) =>
    request<Undocumented>(`${hkSpace(spaceId)}/assessment`, {
      method: "POST",
      propertyId,
      body,
    }),

  readinessChecks: (propertyId: string) =>
    request<{ checks: unknown[]; required: boolean }>(
      "hms/housekeeping/readiness-checks",
      { propertyId },
    ),

  queue: (propertyId: string, query: PageQuery = {}) =>
    request<CleaningQueueData>("hms/housekeeping/queue", {
      propertyId,
      query,
    }),

  transition: (
    propertyId: string,
    spaceId: string,
    body: {
      to: Exclude<SpaceCondition, "NOT_ASSESSED">;
      note?: string;
      reason?: string;
      checks?: ReadinessCheck[];
    },
  ) =>
    request<Undocumented>(`${hkSpace(spaceId)}/transition`, {
      method: "POST",
      propertyId,
      body,
    }),

  assignTask: (
    propertyId: string,
    taskId: string,
    body: { assignedToId: string | null; assignedToName?: string },
  ) =>
    request<Undocumented>(
      `hms/housekeeping/tasks/${encodeURIComponent(taskId)}/assignment`,
      { method: "PATCH", propertyId, body },
    ),

  cleaners: (propertyId: string) =>
    request<Roster<"cleaners">>("hms/housekeeping/cleaners", { propertyId }),

  workload: (propertyId: string) =>
    request<Workload>("hms/housekeeping/workload", { propertyId }),

  history: (propertyId: string, query: PageQuery = {}) =>
    request<Paginated<Undocumented>>("hms/housekeeping/history", {
      propertyId,
      query,
    }),

  exportHistory: (propertyId: string) =>
    download("hms/housekeeping/history/export", { propertyId }),
};

export const maintenanceApi = {
  overview: (propertyId: string) =>
    request<MaintenanceOverview>("hms/maintenance/overview", { propertyId }),

  issues: (propertyId: string, query: IssueQuery = {}) =>
    request<Paginated<Undocumented> & { date?: DateKey }>(
      "hms/maintenance/issues",
      {
        propertyId,
        query,
      },
    ),

  issue: (propertyId: string, issueId: string) =>
    request<Undocumented>(issue(issueId), { propertyId }),

  report: (propertyId: string, body: IssueInput & Operation) =>
    request<Replayable<Undocumented>>("hms/maintenance/issues", {
      method: "POST",
      propertyId,
      body,
    }),

  updateIssue: (propertyId: string, issueId: string, body: IssueUpdate) =>
    request<Undocumented>(issue(issueId), {
      method: "PATCH",
      propertyId,
      body,
    }),

  setStatus: (
    propertyId: string,
    issueId: string,
    body: {
      status: Exclude<IssueStatus, "REPORTED">;
      note?: string;
      resolutionNote?: string;
    } & Operation,
  ) =>
    request<Replayable<Undocumented>>(`${issue(issueId)}/status`, {
      method: "POST",
      propertyId,
      body,
    }),

  blocks: (propertyId: string, query: BlockQuery = {}) =>
    request<Paginated<Undocumented>>("hms/maintenance/blocks", {
      propertyId,
      query,
    }),

  createBlock: (propertyId: string, body: BlockInput & Operation) =>
    request<Replayable<Undocumented>>("hms/maintenance/blocks", {
      method: "POST",
      propertyId,
      body,
    }),

  updateBlock: (
    propertyId: string,
    blockId: string,
    body: { startDate?: DateKey; expectedEndDate?: DateKey; reason?: string },
  ) =>
    request<Undocumented>(block(blockId), {
      method: "PATCH",
      propertyId,
      body,
    }),

  releaseBlock: (propertyId: string, blockId: string, note?: string) =>
    request<Undocumented>(`${block(blockId)}/release`, {
      method: "POST",
      propertyId,
      body: { note },
    }),

  blockedDatesImpact: (propertyId: string, body: BlockedDatesInput) =>
    request<BlockedDatesImpact>("hms/maintenance/blocked-dates/impact", {
      method: "POST",
      propertyId,
      body,
    }),

  blockDates: (propertyId: string, body: BlockedDatesInput & Operation) =>
    request<Replayable<Undocumented>>("hms/maintenance/blocked-dates", {
      method: "POST",
      propertyId,
      body,
    }),

  releaseBlockedDates: (
    propertyId: string,
    reference: string,
    body: { spaceIds?: string[]; reason?: string },
  ) =>
    request<Undocumented>(
      `hms/maintenance/blocked-dates/${encodeURIComponent(reference)}/release`,
      { method: "POST", propertyId, body },
    ),

  technicians: (propertyId: string) =>
    request<Roster<"technicians">>("hms/maintenance/technicians", {
      propertyId,
    }),

  history: (
    propertyId: string,
    query: PageQuery & MaintenanceHistoryQuery = {},
  ) =>
    request<Paginated<Undocumented>>("hms/maintenance/history", {
      propertyId,
      query,
    }),

  exportHistory: (propertyId: string, query: MaintenanceHistoryQuery = {}) =>
    download("hms/maintenance/history/export", { propertyId, query }),
};

export const activityKeys = {
  list: (propertyId: string, query: ActivityQuery) =>
    ["activities", propertyId, query] as const,
};

export const housekeepingKeys = {
  all: (propertyId: string) => ["housekeeping", propertyId] as const,
  overview: (propertyId: string) =>
    ["housekeeping", propertyId, "overview"] as const,
  assessments: (propertyId: string, query: PageQuery = {}) =>
    ["housekeeping", propertyId, "assessments", query] as const,
  readinessChecks: (propertyId: string) =>
    ["housekeeping", propertyId, "readiness-checks"] as const,
  queue: (propertyId: string, query: PageQuery = {}) =>
    ["housekeeping", propertyId, "queue", query] as const,
  cleaners: (propertyId: string) =>
    ["housekeeping", propertyId, "cleaners"] as const,
  workload: (propertyId: string) =>
    ["housekeeping", propertyId, "workload"] as const,
  history: (propertyId: string, query: PageQuery) =>
    ["housekeeping", propertyId, "history", query] as const,
};

export const maintenanceKeys = {
  all: (propertyId: string) => ["maintenance", propertyId] as const,
  overview: (propertyId: string) =>
    ["maintenance", propertyId, "overview"] as const,
  issues: (propertyId: string, query: IssueQuery) =>
    ["maintenance", propertyId, "issues", query] as const,
  issue: (propertyId: string, issueId: string) =>
    ["maintenance", propertyId, "issue", issueId] as const,
  blocks: (propertyId: string, query: BlockQuery) =>
    ["maintenance", propertyId, "blocks", query] as const,
  technicians: (propertyId: string) =>
    ["maintenance", propertyId, "technicians"] as const,
  history: (propertyId: string, query: object) =>
    ["maintenance", propertyId, "history", query] as const,
};
