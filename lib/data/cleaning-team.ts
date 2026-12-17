export type CleaningTeamStatus = "Active" | "Inactive";

export type CleaningTeamMember = {
  id: string;
  name: string;
  status: CleaningTeamStatus;
};

export const cleaningTeamChangedEvent = "staycity:cleaning-team-changed";

export function getCleaningTeamStorageKey(propertyId: string) {
  return `staycity-pms:cleaning-team:${propertyId}`;
}

export function getCleaningTeamSnapshot(propertyId: string) {
  if (typeof window === "undefined") return "[]";
  return (
    window.localStorage.getItem(getCleaningTeamStorageKey(propertyId)) ?? "[]"
  );
}

export function parseCleaningTeamSnapshot(snapshot: string) {
  const value: unknown = JSON.parse(snapshot);
  if (!Array.isArray(value) || !value.every(isCleaningTeamMember)) {
    throw new Error("Stored cleaning team has an invalid format.");
  }
  return value;
}

export function saveCleaningTeam(
  propertyId: string,
  cleaners: CleaningTeamMember[],
) {
  if (typeof window === "undefined") {
    throw new Error("The cleaning team can only be saved in the browser.");
  }

  window.localStorage.setItem(
    getCleaningTeamStorageKey(propertyId),
    JSON.stringify(cleaners),
  );
  window.dispatchEvent(new Event(cleaningTeamChangedEvent));
}

export function createCleaningTeamMember(name: string): CleaningTeamMember {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    name,
    status: "Active",
  };
}

function isCleaningTeamMember(value: unknown): value is CleaningTeamMember {
  if (typeof value !== "object" || value === null) return false;
  const cleaner = value as Record<string, unknown>;
  return (
    typeof cleaner.id === "string" &&
    typeof cleaner.name === "string" &&
    cleaner.name.trim().length > 0 &&
    (cleaner.status === "Active" || cleaner.status === "Inactive")
  );
}
