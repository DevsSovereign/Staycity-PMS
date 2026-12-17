export type HousekeepingCondition = "Dirty" | "Clean" | "Ready";

export type RoomActivityRecord = {
  id: string;
  activity: string;
  cleaner: string | null;
  updatedBy: string;
  createdAt: string;
  note?: string;
};

export type MaintenanceIssueRecord = {
  id: string;
  title: string;
  description: string;
  photoName: string | null;
  status: "Reported";
  reportedAt: string;
};

export type HousekeepingChecks = {
  roomAndSurfaces: boolean;
  bathroom: boolean;
  linenAndAmenities: boolean;
};

export type RoomInventoryRecord = {
  number: string;
  roomType: string;
  floor: number;
  condition: HousekeepingCondition | null;
  cleaner: string | null;
  blocker: string | null;
  occupancy: "Vacant" | "Occupied";
  sendBackReason?: string | null;
  housekeepingChecks?: HousekeepingChecks;
  maintenanceIssues?: MaintenanceIssueRecord[];
  activities?: RoomActivityRecord[];
};

export const roomInventoryChangedEvent = "staycity:room-inventory-changed";

const grandPalaceSeed: RoomInventoryRecord[] = [
  { number: "201", roomType: "Deluxe King Room", floor: 2 },
  { number: "205", roomType: "Standard Room", floor: 2 },
  { number: "210", roomType: "Deluxe Room", floor: 2 },
  { number: "211", roomType: "Deluxe Room", floor: 2 },
  { number: "302", roomType: "Executive Suite", floor: 3 },
  { number: "405", roomType: "Standard Room", floor: 4 },
  { number: "410", roomType: "Family Room", floor: 4 },
  { number: "412", roomType: "Deluxe Twin Room", floor: 1 },
].map((room) => ({
  ...room,
  condition: null,
  cleaner: null,
  blocker: null,
  occupancy: "Vacant" as const,
}));

export const roomTypes = [
  "Standard Room",
  "Deluxe Room",
  "Deluxe King Room",
  "Deluxe Twin Room",
  "Executive Suite",
  "Family Room",
] as const;

export function getInitialRoomInventory(propertyId: string) {
  return propertyId === "grand-palace-hotel"
    ? grandPalaceSeed
    : ([] as RoomInventoryRecord[]);
}

export function getRoomInventoryStorageKey(propertyId: string) {
  return `staycity-pms:room-inventory:${propertyId}`;
}

export function getRoomInventorySnapshot(propertyId: string) {
  const initial = JSON.stringify(getInitialRoomInventory(propertyId));
  if (typeof window === "undefined") return initial;

  return (
    window.localStorage.getItem(getRoomInventoryStorageKey(propertyId)) ??
    initial
  );
}

export function parseRoomInventorySnapshot(snapshot: string) {
  const value: unknown = JSON.parse(snapshot);
  if (!Array.isArray(value) || !value.every(isRoomInventoryRecord)) {
    throw new Error("Stored room inventory has an invalid format.");
  }
  return value;
}

export function saveRoomInventory(
  propertyId: string,
  rooms: RoomInventoryRecord[],
) {
  if (typeof window === "undefined") {
    throw new Error("Room inventory can only be saved in the browser.");
  }

  window.localStorage.setItem(
    getRoomInventoryStorageKey(propertyId),
    JSON.stringify(rooms),
  );
  window.dispatchEvent(new Event(roomInventoryChangedEvent));
}

export function createRoomActivity(
  activity: string,
  cleaner: string | null,
  note?: string,
): RoomActivityRecord {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    activity,
    cleaner,
    updatedBy: "Jane Williams",
    createdAt: new Date().toISOString(),
    ...(note ? { note } : {}),
  };
}

function isRoomInventoryRecord(value: unknown): value is RoomInventoryRecord {
  if (typeof value !== "object" || value === null) return false;

  const room = value as Record<string, unknown>;
  return (
    typeof room.number === "string" &&
    typeof room.roomType === "string" &&
    typeof room.floor === "number" &&
    (room.condition === null ||
      room.condition === "Dirty" ||
      room.condition === "Clean" ||
      room.condition === "Ready") &&
    (room.cleaner === null || typeof room.cleaner === "string") &&
    (room.blocker === null || typeof room.blocker === "string") &&
    (room.occupancy === "Vacant" || room.occupancy === "Occupied") &&
    (!("sendBackReason" in room) ||
      room.sendBackReason === null ||
      typeof room.sendBackReason === "string") &&
    (!("housekeepingChecks" in room) ||
      isHousekeepingChecks(room.housekeepingChecks)) &&
    (!("maintenanceIssues" in room) ||
      (Array.isArray(room.maintenanceIssues) &&
        room.maintenanceIssues.every(isMaintenanceIssue))) &&
    (!("activities" in room) ||
      (Array.isArray(room.activities) && room.activities.every(isRoomActivity)))
  );
}

function isHousekeepingChecks(value: unknown): value is HousekeepingChecks {
  if (typeof value !== "object" || value === null) return false;
  const checks = value as Record<string, unknown>;
  return (
    typeof checks.roomAndSurfaces === "boolean" &&
    typeof checks.bathroom === "boolean" &&
    typeof checks.linenAndAmenities === "boolean"
  );
}

function isMaintenanceIssue(value: unknown): value is MaintenanceIssueRecord {
  if (typeof value !== "object" || value === null) return false;
  const issue = value as Record<string, unknown>;
  return (
    typeof issue.id === "string" &&
    typeof issue.title === "string" &&
    typeof issue.description === "string" &&
    (issue.photoName === null || typeof issue.photoName === "string") &&
    issue.status === "Reported" &&
    typeof issue.reportedAt === "string" &&
    Number.isFinite(Date.parse(issue.reportedAt))
  );
}

function isRoomActivity(value: unknown): value is RoomActivityRecord {
  if (typeof value !== "object" || value === null) return false;
  const activity = value as Record<string, unknown>;
  return (
    typeof activity.id === "string" &&
    typeof activity.activity === "string" &&
    (activity.cleaner === null || typeof activity.cleaner === "string") &&
    typeof activity.updatedBy === "string" &&
    typeof activity.createdAt === "string" &&
    Number.isFinite(Date.parse(activity.createdAt)) &&
    (!("note" in activity) || typeof activity.note === "string")
  );
}
