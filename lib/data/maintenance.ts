import { getMaintenanceIssues } from "./maintenance-issues";

export type Severity = "critical" | "high" | "medium" | "low";

export type IssueStatus = "reported" | "in-progress" | "resolved";

export type ActivityKind =
  "housekeeping-handoff" | "block-released" | "work-started" | "issue-reported";

export type MaintenanceBlock = {
  reference: string;
  room: string;
  roomType: string;
  issue: string;
  severity: Severity;
  status: IssueStatus;
};

export type AttentionIssue = {
  reference: string;
  issue: string;
  location: string;
  severity: Severity;
  status: IssueStatus;
  assignedTo: string | null;
  reportedOn: string;
};

export type MaintenanceActivity = {
  at: string;
  location: string;
  kind: ActivityKind;
  activity: string;
  reference: string;
  updatedBy: string;
};

export type MaintenanceData = {
  counts: Record<IssueStatus, number>;
  blockedRooms: number;
  blocks: MaintenanceBlock[];
  attention: AttentionIssue[];
  activity: MaintenanceActivity[];
};

export const severityLabels: Record<Severity, string> = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
};

export const statusLabels: Record<IssueStatus, string> = {
  reported: "Reported",
  "in-progress": "In Progress",
  resolved: "Resolved",
};

const oceanview: Pick<MaintenanceData, "attention" | "activity"> = {
  attention: [
    {
      reference: "MNT-0022",
      issue: "Damaged door lock",
      location: "Room 402",
      severity: "high",
      status: "reported",
      assignedTo: null,
      reportedOn: "3 Dec, 9:15 am",
    },
    {
      reference: "MNT-0024",
      issue: "AC fault",
      location: "Room 201",
      severity: "high",
      status: "in-progress",
      assignedTo: "Emeka",
      reportedOn: "3 Dec, 10:35 am",
    },
    {
      reference: "MNT-0023",
      issue: "Bathroom leak",
      location: "Room 305",
      severity: "medium",
      status: "reported",
      assignedTo: "Femi",
      reportedOn: "3 Dec, 9:30 am",
    },
  ],
  activity: [
    {
      at: "3 Dec, 11:20 am",
      location: "Room 403",
      kind: "housekeeping-handoff",
      activity: "Housekeeping handoff",
      reference: "MNT-0021",
      updatedBy: "System",
    },
    {
      at: "3 Dec, 11:20 am",
      location: "Room 403",
      kind: "block-released",
      activity: "Block released",
      reference: "MNT-0021",
      updatedBy: "System",
    },
    {
      at: "3 Dec, 10:50 am",
      location: "Room 201",
      kind: "work-started",
      activity: "Work started",
      reference: "MNT-0024",
      updatedBy: "Michael James",
    },
    {
      at: "3 Dec, 10:35 am",
      location: "Room 201",
      kind: "issue-reported",
      activity: "Issue reported",
      reference: "MNT-0024",
      updatedBy: "Jane Williams",
    },
  ],
};

const maintenanceByProperty: Record<
  string,
  Pick<MaintenanceData, "attention" | "activity">
> = {
  "oceanview-apartments": oceanview,
};

export function getMaintenance(propertyId: string): MaintenanceData {
  const issues = getMaintenanceIssues(propertyId);
  const active = issues.filter((issue) => issue.block === "active");
  const count = (status: IssueStatus) =>
    issues.filter((issue) => issue.status === status).length;

  return {
    counts: {
      reported: count("reported"),
      "in-progress": count("in-progress"),
      resolved: count("resolved"),
    },
    blockedRooms: active.length,
    blocks: active.map((issue) => ({
      reference: issue.reference,
      room: issue.location.replace("Room ", ""),
      roomType: issue.roomType ?? "",
      issue: issue.title,
      severity: issue.severity,
      status: issue.status,
    })),
    attention: maintenanceByProperty[propertyId]?.attention ?? [],
    activity: maintenanceByProperty[propertyId]?.activity ?? [],
  };
}
