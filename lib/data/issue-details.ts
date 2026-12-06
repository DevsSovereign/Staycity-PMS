import type { IssueStatus, Severity } from "./maintenance";
import type {
  LocationKind,
  MaintenanceIssue,
  RoomBlock,
} from "./maintenance-issues";
import { addDays, parseDateKey, toDateKey } from "@/lib/utils/dates";

export type EventKind =
  | "reported"
  | "block"
  | "assigned"
  | "started"
  | "note"
  | "evidence"
  | "flagged"
  | "resolved"
  | "released"
  | "handoff";

export type IssueEvent = {
  id: string;
  kind: EventKind;
  title: string;
  at: string;
  by: string;
  note?: string;
};

export type Attachment = {
  id: string;
  name: string;
  size: number;
  type: string;
  url?: string;
};

export type BlockInfo = {
  status: RoomBlock;
  start?: string;
  end?: string;
  releasedAt?: string;
  handoff?: boolean;
};

export type IssueDetail = {
  reference: string;
  title: string;
  location: string;
  locationKind: LocationKind;
  roomType?: string;
  floor?: number;
  severity: Severity;
  status: IssueStatus;
  reportedBy: { name: string; role: string };
  reportedAt: string;
  description: string;
  evidence: Attachment[];
  block: BlockInfo | null;
  technician: string | null;
  assignedAt?: string;
  assignedBy?: string;
  work?: {
    startedAt: string;
    startedBy: string;
    note?: string;
    progressNote?: boolean;
  };
  resolution?: {
    resolvedAt: string;
    resolvedBy: string;
    note: string;
    evidence: Attachment[];
  };
  events: IssueEvent[];
};

export const maintenanceLead = "Michael James";

export const conflictDates = ["2026-12-12", "2026-12-13"];

export const conflictInventory = { before: 8, booked: 8 };

const roomTypeNames: Record<string, string> = {
  "Deluxe King": "Deluxe King Room",
  Standard: "Standard Room",
  Executive: "Executive Suite",
};

const roomTypeByNumber: Record<string, string> = {
  "106": "Standard Room",
  "109": "Standard Room",
  "202": "Deluxe King Room",
  "204": "Deluxe King Room",
  "208": "Standard Room",
  "210": "Deluxe King Room",
  "301": "Standard Room",
  "304": "Standard Room",
  "307": "Standard Room",
  "401": "Executive Suite",
  "403": "Executive Suite",
  "405": "Executive Suite",
};

const reporters = [
  { name: "Jane Williams", role: "Housekeeping" },
  { name: "Mark Evans", role: "Front Desk" },
  { name: "Grace Bello", role: "Housekeeping" },
  { name: "Samuel Okoro", role: "Front Desk" },
];

const descriptions: Record<string, string> = {
  "MNT-0024":
    "The air conditioning unit is running but is not cooling the room properly.",
  "MNT-0023":
    "Water is leaking from under the bathroom sink and pooling on the floor.",
  "MNT-0022":
    "The door lock does not engage fully and the key card is not always accepted.",
  "MNT-0021": "The ceiling light flickers and switches off intermittently.",
  "MNT-0020":
    "The backup generator needs servicing. Unusual vibration was noticed during operation.",
  "MNT-0019":
    "The television remote is not responding. Batteries may need replacement.",
  "MNT-0018":
    "The main water heater is not heating. Guests on upper floors report cold water.",
  "MNT-0017": "The bathroom sink drains very slowly.",
  "MNT-0016":
    "Guests in the lobby report the Wi-Fi dropping every few minutes.",
  "MNT-0015": "Shower pressure is very low on both hot and cold settings.",
  "MNT-0014": "The window latch is broken and the window cannot be secured.",
  "MNT-0013": "Elevator 2 makes a grinding noise between floors.",
  "MNT-0012": "The minibar is not keeping drinks cold.",
  "MNT-0011": "The pool pump is due for its routine inspection.",
  "MNT-0010": "A water stain has appeared on the ceiling above the bed.",
  "MNT-0009": "The kitchen extractor fan is not running at full speed.",
  "MNT-0008": "The toilet keeps running after flushing.",
  "MNT-0007": "The in-room safe does not lock after the code is entered.",
  "MNT-0006": "One of the car park lights is out near the entrance.",
  "MNT-0005": "The smoke detector beeps every few minutes.",
  "MNT-0004": "The treadmill stops suddenly during use.",
  "MNT-0003": "The curtain rail is loose and coming away from the wall.",
  "MNT-0002": "The door closer slams the door shut.",
  "MNT-0001": "The water dispenser is leaking onto the restaurant floor.",
};

const progressNotes: Record<string, string> = {
  "MNT-0020": "Inspecting generator mounts and servicing the unit.",
};

const timings: Record<string, { assigned: number; started: number }> = {
  "MNT-0020": { assigned: 15, started: 25 },
};

const reporterOverrides: Record<string, { name: string; role: string }> = {
  "MNT-0020": { name: "Michael James", role: "Maintenance" },
};

const workNotes: Record<string, string> = {
  "MNT-0024": "Technician is checking the capacitor and thermostat.",
};

const resolutionNotes: Record<string, string> = {
  "MNT-0021": "Replaced the light fitting and tested the circuit.",
  "MNT-0012": "Replaced the thermostat and confirmed the minibar is cooling.",
  "MNT-0009": "Cleaned the fan blades and replaced the motor belt.",
  "MNT-0006": "Replaced the bulb and checked the timer.",
  "MNT-0003": "Refixed the curtain rail with new wall plugs.",
  "MNT-0001": "Replaced the dispenser seal and tested for leaks.",
};

const seededEvidence: Record<string, Attachment[]> = {
  "MNT-0024": [
    { id: "ac-unit", name: "ac-unit.jpg", size: 2_400_000, type: "image/jpeg" },
  ],
  "MNT-0020": [
    {
      id: "generator",
      name: "generator.jpg",
      size: 1_800_000,
      type: "image/jpeg",
    },
  ],
  "MNT-0023": [
    {
      id: "sink-leak",
      name: "sink-leak.jpg",
      size: 1_900_000,
      type: "image/jpeg",
    },
  ],
};

export function stampOf(date: Date) {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${toDateKey(date)}T${hours}:${minutes}`;
}

export function parseStamp(stamp: string) {
  const [date, time = "00:00"] = stamp.split("T");
  const [hours, minutes] = time.split(":").map(Number);
  const day = parseDateKey(date);
  day.setHours(hours, minutes);
  return day;
}

export function addMinutes(stamp: string, minutes: number) {
  return stampOf(new Date(parseStamp(stamp).getTime() + minutes * 60_000));
}

function shiftDate(stamp: string, days: number) {
  return toDateKey(addDays(parseDateKey(stamp.split("T")[0]), days));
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

export function formatStamp(stamp: string) {
  const date = parseStamp(stamp);
  return `${shortDate.format(date)}, ${hourFormat(date)}`;
}

export function formatLongStamp(stamp: string) {
  const date = parseStamp(stamp);
  return `${longDate.format(date)}, ${hourFormat(date)}`;
}

export function formatDay(dateKey: string) {
  return longDate.format(parseDateKey(dateKey));
}

export function roomTypeFor(issue: MaintenanceIssue) {
  if (issue.locationKind !== "rooms") return undefined;
  if (issue.roomType) return roomTypeNames[issue.roomType] ?? issue.roomType;
  return roomTypeByNumber[issue.location.replace(/\D/g, "")] ?? "Standard Room";
}

export function issueSubtitle(detail: IssueDetail) {
  return [detail.reference, detail.title, detail.location].join(" · ");
}

export function buildIssueDetail(issue: MaintenanceIssue): IssueDetail {
  const number = Number(issue.reference.replace(/\D/g, "")) || 0;
  const isRoom = issue.locationKind === "rooms";
  const reportedBy =
    reporterOverrides[issue.reference] ??
    (number === 24 || number === 19 ? reporters[0] : reporters[number % 4]);
  const timing = timings[issue.reference] ?? { assigned: 10, started: 15 };
  const events: IssueEvent[] = [];
  const event = (
    kind: EventKind,
    title: string,
    at: string,
    by: string,
    note?: string,
  ) =>
    events.unshift({
      id: `${kind}-${at}-${events.length}`,
      kind,
      title,
      at,
      by,
      note,
    });

  event("reported", "Issue reported", issue.reportedAt, reportedBy.name);

  let block: BlockInfo | null = null;
  if (isRoom) {
    const status = issue.block ?? "none";
    block = { status };
    if (status === "active" || status === "released") {
      block.start = issue.blockStart ?? shiftDate(issue.reportedAt, 0);
      block.end = issue.blockEnd ?? shiftDate(issue.reportedAt, 2);
      event(
        "block",
        "Maintenance block activated",
        addMinutes(issue.reportedAt, 7),
        maintenanceLead,
      );
    }
    if (status === "scheduled") {
      block.start = issue.blockStart ?? shiftDate(issue.reportedAt, 9);
      block.end = issue.blockEnd ?? shiftDate(issue.reportedAt, 11);
      event(
        "block",
        "Maintenance block scheduled",
        addMinutes(issue.reportedAt, 7),
        maintenanceLead,
      );
    }
  }

  const technician = issue.technician;
  const assignedAt = technician
    ? addMinutes(issue.reportedAt, timing.assigned)
    : undefined;
  if (technician && assignedAt) {
    const name = technician.charAt(0).toUpperCase() + technician.slice(1);
    event(
      "assigned",
      `Technician assigned to ${name}`,
      assignedAt,
      maintenanceLead,
    );
  }

  let work: IssueDetail["work"];
  if (issue.status !== "reported") {
    work = {
      startedAt: addMinutes(issue.reportedAt, timing.started),
      startedBy: maintenanceLead,
      note: progressNotes[issue.reference] ?? workNotes[issue.reference],
      progressNote: Boolean(progressNotes[issue.reference]),
    };
    event(
      "started",
      "Work started",
      work.startedAt,
      maintenanceLead,
      work.progressNote ? undefined : work.note,
    );
  }

  let resolution: IssueDetail["resolution"];
  if (issue.status === "resolved") {
    const resolvedAt = addMinutes(issue.reportedAt, 24 * 60 - 25);
    resolution = {
      resolvedAt,
      resolvedBy: maintenanceLead,
      note:
        resolutionNotes[issue.reference] ??
        "Repair completed and tested successfully.",
      evidence: [],
    };
    event(
      "resolved",
      "Issue resolved",
      resolvedAt,
      maintenanceLead,
      resolution.note,
    );
    if (block?.status === "released") {
      block.releasedAt = resolvedAt;
      block.handoff = true;
      event(
        "released",
        "Maintenance block released",
        resolvedAt,
        "System",
        "The linked maintenance issue was resolved.",
      );
      event("handoff", "Housekeeping handoff", resolvedAt, "System");
    }
  }

  return {
    reference: issue.reference,
    title:
      issue.reference === "MNT-0024" ? "Air conditioning fault" : issue.title,
    location: issue.location,
    locationKind: issue.locationKind,
    roomType: roomTypeFor(issue),
    floor: isRoom
      ? Number(issue.location.replace(/\D/g, "").charAt(0))
      : undefined,
    severity: issue.severity,
    status: issue.status,
    reportedBy,
    reportedAt: issue.reportedAt,
    description:
      issue.description ??
      descriptions[issue.reference] ??
      `${issue.title} reported at ${issue.location}.`,
    evidence: issue.evidence
      ? issue.evidence.map((item, index) => ({
          id: `${issue.reference}-${index}`,
          type: "",
          ...item,
        }))
      : (seededEvidence[issue.reference] ?? []),
    block,
    technician,
    assignedAt,
    assignedBy: technician ? maintenanceLead : undefined,
    work,
    resolution,
    events,
  };
}

export function rangeHitsConflict(start: string, end: string) {
  return conflictDates.find((date) => date >= start && date <= end) ?? null;
}

export function formatFullStamp(stamp: string) {
  const date = parseStamp(stamp);
  const day = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
  return `${day} · ${hourFormat(date)}`;
}
