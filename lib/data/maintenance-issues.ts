import { addDays } from "@/lib/utils/dates";
import type { IssueStatus, Severity } from "./maintenance";

export type RoomBlock = "active" | "scheduled" | "released" | "none";

export type LocationKind = "rooms" | "facilities";

export type MaintenanceIssue = {
  reference: string;
  title: string;
  location: string;
  locationKind: LocationKind;
  roomType?: string;
  severity: Severity;
  status: IssueStatus;
  technician: string | null;
  block: RoomBlock | null;
  reportedAt: string;
  description?: string;
  blockStart?: string;
  blockEnd?: string;
  evidence?: { name: string; size: number; type?: string; url?: string }[];
};

export type IssueFilters = {
  status: string;
  location: string;
  severity: string;
  block: string;
  technician: string;
};

export type DatePreset = "all" | "today" | "7d" | "30d" | "custom";

export type DateReported = {
  preset: DatePreset;
  start?: Date;
  end?: Date;
};

export type TechnicianStatus = "active" | "inactive";

export type Technician = {
  value: string;
  label: string;
  short: string;
  specialty: string;
  countryCode: string;
  phone: string;
  status: TechnicianStatus;
};

export const technicians: Technician[] = [
  {
    value: "emeka",
    label: "Emeka Okafor",
    short: "Emeka",
    specialty: "Electrical",
    countryCode: "+234",
    phone: "8035550101",
    status: "active",
  },
  {
    value: "femi",
    label: "Femi Adewale",
    short: "Femi",
    specialty: "Plumbing",
    countryCode: "+234",
    phone: "8035550102",
    status: "active",
  },
  {
    value: "tunde",
    label: "Tunde Balogun",
    short: "Tunde",
    specialty: "General maintenance",
    countryCode: "+234",
    phone: "",
    status: "active",
  },
  {
    value: "chidi",
    label: "Chidi Nwosu",
    short: "Chidi",
    specialty: "General maintenance",
    countryCode: "+234",
    phone: "",
    status: "inactive",
  },
];

const techniciansByProperty: Record<string, Technician[]> = {
  "oceanview-apartments": technicians,
};

export function getTechnicians(propertyId: string) {
  return techniciansByProperty[propertyId] ?? [];
}

export function isOpenIssue(issue: MaintenanceIssue) {
  return issue.status !== "resolved";
}

export const issueFilterGroups: {
  key: keyof IssueFilters;
  label: string;
  allLabel: string;
  options: { value: string; label: string }[];
}[] = [
  {
    key: "status",
    label: "Status",
    allLabel: "All statuses",
    options: [
      { value: "open", label: "Open" },
      { value: "reported", label: "Reported" },
      { value: "in-progress", label: "In Progress" },
      { value: "resolved", label: "Resolved" },
    ],
  },
  {
    key: "location",
    label: "Location",
    allLabel: "All locations",
    options: [
      { value: "rooms", label: "Rooms" },
      { value: "facilities", label: "Facilities" },
    ],
  },
  {
    key: "severity",
    label: "Severity",
    allLabel: "All severities",
    options: [
      { value: "critical", label: "Critical" },
      { value: "high", label: "High" },
      { value: "medium", label: "Medium" },
      { value: "low", label: "Low" },
    ],
  },
  {
    key: "block",
    label: "Room block",
    allLabel: "All blocks",
    options: [
      { value: "active", label: "Active" },
      { value: "scheduled", label: "Scheduled" },
      { value: "released", label: "Released" },
      { value: "none", label: "None" },
    ],
  },
  {
    key: "technician",
    label: "Technician",
    allLabel: "All technicians",
    options: [
      { value: "unassigned", label: "Unassigned" },
      ...technicians
        .filter((item) => item.status === "active")
        .map(({ value, label }) => ({ value, label })),
    ],
  },
];

export const emptyIssueFilters: IssueFilters = {
  status: "all",
  location: "all",
  severity: "all",
  block: "all",
  technician: "all",
};

export const datePresets: { value: DatePreset; label: string }[] = [
  { value: "all", label: "All time" },
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "custom", label: "Custom date range" },
];

type Row = [
  number,
  string,
  string,
  Severity,
  IssueStatus,
  string | null,
  RoomBlock | null,
  string,
  string?,
];

const rows: Row[] = [
  [
    24,
    "AC fault",
    "Room 201",
    "high",
    "in-progress",
    "emeka",
    "active",
    "2026-12-03T10:35",
    "Deluxe King",
  ],
  [
    23,
    "Bathroom leak",
    "Room 305",
    "medium",
    "reported",
    "femi",
    "active",
    "2026-12-03T09:30",
    "Standard",
  ],
  [
    22,
    "Damaged door lock",
    "Room 402",
    "high",
    "reported",
    null,
    "active",
    "2026-12-03T09:15",
    "Executive",
  ],
  [
    21,
    "Faulty light fitting",
    "Room 403",
    "low",
    "resolved",
    "emeka",
    "released",
    "2026-12-02T16:15",
  ],
  [
    20,
    "Generator servicing",
    "Generator room",
    "medium",
    "in-progress",
    "tunde",
    null,
    "2026-12-02T14:10",
  ],
  [
    19,
    "TV remote fault",
    "Room 208",
    "low",
    "reported",
    null,
    "none",
    "2026-12-02T11:00",
  ],
  [
    18,
    "Water heater not heating",
    "Boiler room",
    "critical",
    "in-progress",
    null,
    null,
    "2026-12-01T18:40",
  ],
  [
    17,
    "Blocked sink",
    "Room 106",
    "medium",
    "reported",
    null,
    "scheduled",
    "2026-12-01T15:20",
  ],
  [
    16,
    "Wi-Fi dropping",
    "Lobby",
    "low",
    "in-progress",
    "emeka",
    null,
    "2026-12-01T11:05",
  ],
  [
    15,
    "Low shower pressure",
    "Room 304",
    "medium",
    "in-progress",
    "femi",
    "scheduled",
    "2026-11-30T17:45",
  ],
  [
    14,
    "Broken window latch",
    "Room 210",
    "medium",
    "reported",
    null,
    "none",
    "2026-11-30T13:10",
  ],
  [
    13,
    "Elevator noise",
    "Elevator 2",
    "high",
    "in-progress",
    null,
    null,
    "2026-11-30T09:00",
  ],
  [
    12,
    "Minibar not cooling",
    "Room 401",
    "low",
    "resolved",
    "emeka",
    "released",
    "2026-11-29T16:30",
  ],
  [
    11,
    "Pool pump inspection",
    "Pool area",
    "medium",
    "in-progress",
    null,
    null,
    "2026-11-29T10:15",
  ],
  [
    10,
    "Ceiling stain",
    "Room 307",
    "low",
    "reported",
    null,
    "none",
    "2026-11-28T14:50",
  ],
  [
    9,
    "Kitchen extractor fan",
    "Kitchen",
    "high",
    "resolved",
    "tunde",
    null,
    "2026-11-28T09:40",
  ],
  [
    8,
    "Toilet running",
    "Room 202",
    "medium",
    "in-progress",
    null,
    "scheduled",
    "2026-11-27T18:20",
  ],
  [
    7,
    "In-room safe not locking",
    "Room 405",
    "high",
    "reported",
    "emeka",
    "none",
    "2026-11-27T12:30",
  ],
  [
    6,
    "Car park light out",
    "Car park",
    "low",
    "resolved",
    "emeka",
    null,
    "2026-11-26T20:15",
  ],
  [
    5,
    "Smoke detector beeping",
    "Room 109",
    "high",
    "in-progress",
    "emeka",
    "none",
    "2026-11-26T10:00",
  ],
  [
    4,
    "Treadmill fault",
    "Gym",
    "medium",
    "in-progress",
    null,
    null,
    "2026-11-25T15:35",
  ],
  [
    3,
    "Loose curtain rail",
    "Room 301",
    "low",
    "resolved",
    "femi",
    "released",
    "2026-11-25T11:20",
  ],
  [
    2,
    "Faulty door closer",
    "Room 204",
    "low",
    "reported",
    null,
    "none",
    "2026-11-24T16:45",
  ],
  [
    1,
    "Water dispenser leak",
    "Restaurant",
    "medium",
    "resolved",
    "femi",
    null,
    "2026-11-24T09:10",
  ],
];

const toIssue = ([
  id,
  title,
  location,
  severity,
  status,
  technician,
  block,
  reportedAt,
  roomType,
]: Row): MaintenanceIssue => ({
  reference: `MNT-${String(id).padStart(4, "0")}`,
  title,
  location,
  locationKind: location.startsWith("Room ") ? "rooms" : "facilities",
  roomType,
  severity,
  status,
  technician,
  block,
  reportedAt,
});

const issuesByProperty: Record<string, MaintenanceIssue[]> = {
  "oceanview-apartments": rows.map(toIssue),
};

export function getMaintenanceIssues(propertyId: string) {
  return issuesByProperty[propertyId] ?? [];
}

export function technicianName(value: string | null) {
  return (
    technicians.find((item) => item.value === value)?.short ?? "Unassigned"
  );
}

export function formatReportedAt(value: string) {
  const [date, time] = value.split("T");
  const [, month, day] = date.split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);
  const monthName = new Intl.DateTimeFormat("en-GB", { month: "short" }).format(
    new Date(2026, month - 1, 1),
  );
  const period = hours < 12 ? "am" : "pm";
  return `${day} ${monthName}, ${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${period}`;
}

function dateRange(date: DateReported, today: Date) {
  if (date.preset === "today") return { start: today, end: today };
  if (date.preset === "7d") return { start: addDays(today, -6), end: today };
  if (date.preset === "30d") return { start: addDays(today, -29), end: today };
  if (date.preset === "custom" && date.start)
    return { start: date.start, end: date.end ?? date.start };
  return null;
}

export function queryIssues(
  issues: MaintenanceIssue[],
  {
    search,
    filters,
    date,
    today,
  }: {
    search: string;
    filters: IssueFilters;
    date: DateReported;
    today: Date;
  },
) {
  const term = search.trim().toLowerCase();
  const range = dateRange(date, today);

  return issues
    .filter((issue) => {
      if (
        term &&
        ![issue.title, issue.reference, issue.location].some((value) =>
          value.toLowerCase().includes(term),
        )
      ) {
        return false;
      }
      if (filters.status === "open") {
        if (!isOpenIssue(issue)) return false;
      } else if (filters.status !== "all" && issue.status !== filters.status)
        return false;
      if (filters.location !== "all" && issue.locationKind !== filters.location)
        return false;
      if (filters.severity !== "all" && issue.severity !== filters.severity)
        return false;
      if (filters.block !== "all" && issue.block !== filters.block)
        return false;
      if (filters.technician !== "all") {
        const technician = issue.technician ?? "unassigned";
        if (technician !== filters.technician) return false;
      }
      if (range) {
        const [year, month, day] = issue.reportedAt
          .slice(0, 10)
          .split("-")
          .map(Number);
        const reported = new Date(year, month - 1, day);
        if (reported < range.start || reported > range.end) return false;
      }
      return true;
    })
    .sort((a, b) => b.reportedAt.localeCompare(a.reportedAt));
}
