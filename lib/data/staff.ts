export type StaffStatus = "Active" | "Pending" | "Suspended";

export type StaffRoleId =
  | "property-manager"
  | "front-desk"
  | "housekeeping"
  | "maintenance"
  | "finance";

export type StaffRole = {
  id: StaffRoleId;
  label: string;
  description: string;
};

export type StaffActivity = {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  actor: string;
};

export type StaffMember = {
  id: string;
  fullName: string;
  email: string;
  status: StaffStatus;
  roles: StaffRoleId[];
  invitedAt: string;
  activatedAt?: string;
  activities: StaffActivity[];
};

export const staffRoles: StaffRole[] = [
  {
    id: "property-manager",
    label: "Property Manager",
    description:
      "Oversee property operations and manage assigned operational activities.",
  },
  {
    id: "front-desk",
    label: "Front Desk",
    description:
      "Manage reservations, guest check-in and check-out, and room assignments.",
  },
  {
    id: "housekeeping",
    label: "Housekeeping",
    description:
      "Manage room cleanliness and update housekeeping readiness.",
  },
  {
    id: "maintenance",
    label: "Maintenance",
    description:
      "Report and manage maintenance issues and room blocks.",
  },
  {
    id: "finance",
    label: "Finance / Accountant",
    description:
      "Access permitted property financial records and reconciliation activities.",
  },
];

export const staffChangedEvent = "staycity:staff-changed";

export function getStaffRole(id: StaffRoleId) {
  return staffRoles.find((role) => role.id === id);
}

export function getStaffStorageKey(propertyId: string) {
  return `staycity-pms:staff:${propertyId}`;
}

function activity(
  id: string,
  title: string,
  description: string,
  createdAt: string,
  actor = "John Doe",
): StaffActivity {
  return {
    id,
    title,
    description,
    createdAt,
    actor,
  };
}

function getInitialStaff(propertyId: string): StaffMember[] {
  if (propertyId !== "grand-palace-hotel") return [];

  return [
    {
      id: "staff-amara-okafor",
      fullName: "Amara Okafor",
      email: "amara@example.com",
      status: "Active",
      roles: ["front-desk"],
      invitedAt: "2026-11-12T09:24:00.000Z",
      activatedAt: "2026-11-12T10:42:00.000Z",
      activities: [
        activity(
          "amara-activated",
          "Account activated",
          "Amara accepted the invitation and activated her account.",
          "2026-11-12T10:42:00.000Z",
        ),
        activity(
          "amara-invited",
          "Invitation sent",
          "Invitation sent by John Doe.",
          "2026-11-12T09:24:00.000Z",
        ),
      ],
    },
    {
      id: "staff-alexandra-johnson",
      fullName: "Alexandra Johnson",
      email: "alexandra.johnson@example.com",
      status: "Active",
      roles: ["front-desk"],
      invitedAt: "2026-11-19T09:15:00.000Z",
      activatedAt: "2026-11-19T10:42:00.000Z",
      activities: [
        activity(
          "alexandra-activated",
          "Account activated",
          "Alexandra accepted the invitation and activated her account.",
          "2026-11-19T10:42:00.000Z",
        ),
        activity(
          "alexandra-invited",
          "Invitation sent",
          "Invitation sent by John Doe.",
          "2026-11-19T09:15:00.000Z",
        ),
      ],
    },
    {
      id: "staff-chinedu-okeke",
      fullName: "Chinedu Okeke",
      email: "chinedu@example.com",
      status: "Active",
      roles: ["housekeeping", "maintenance"],
      invitedAt: "2026-11-10T14:10:00.000Z",
      activatedAt: "2026-11-10T15:05:00.000Z",
      activities: [
        activity(
          "chinedu-activated",
          "Account activated",
          "Chinedu accepted the invitation and activated his account.",
          "2026-11-10T15:05:00.000Z",
        ),
        activity(
          "chinedu-invited",
          "Invitation sent",
          "Invitation sent by John Doe.",
          "2026-11-10T14:10:00.000Z",
        ),
      ],
    },
    {
      id: "staff-funke-adebayo",
      fullName: "Funke Adebayo",
      email: "funke@example.com",
      status: "Pending",
      roles: ["housekeeping"],
      invitedAt: "2026-12-01T11:20:00.000Z",
      activities: [
        activity(
          "funke-invited",
          "Invitation sent",
          "Invitation sent by John Doe.",
          "2026-12-01T11:20:00.000Z",
        ),
      ],
    },
    {
      id: "staff-ibrahim-musa",
      fullName: "Ibrahim Musa",
      email: "ibrahim@example.com",
      status: "Pending",
      roles: ["front-desk"],
      invitedAt: "2026-12-02T08:45:00.000Z",
      activities: [
        activity(
          "ibrahim-invited",
          "Invitation sent",
          "Invitation sent by John Doe.",
          "2026-12-02T08:45:00.000Z",
        ),
      ],
    },
    {
      id: "staff-nkechi-eze",
      fullName: "Nkechi Eze",
      email: "nkechi@example.com",
      status: "Suspended",
      roles: ["finance"],
      invitedAt: "2026-10-05T09:00:00.000Z",
      activatedAt: "2026-10-05T10:30:00.000Z",
      activities: [
        activity(
          "nkechi-suspended",
          "Access suspended",
          "Access was suspended by John Doe.",
          "2026-11-28T16:00:00.000Z",
        ),
        activity(
          "nkechi-activated",
          "Account activated",
          "Nkechi accepted the invitation and activated her account.",
          "2026-10-05T10:30:00.000Z",
        ),
        activity(
          "nkechi-invited",
          "Invitation sent",
          "Invitation sent by John Doe.",
          "2026-10-05T09:00:00.000Z",
        ),
      ],
    },
  ];
}

export function getStaffSnapshot(propertyId: string) {
  if (typeof window === "undefined") {
    return JSON.stringify(getInitialStaff(propertyId));
  }
  return (
    window.localStorage.getItem(getStaffStorageKey(propertyId)) ??
    JSON.stringify(getInitialStaff(propertyId))
  );
}

export function parseStaffSnapshot(snapshot: string): StaffMember[] {
  const value: unknown = JSON.parse(snapshot);
  if (!Array.isArray(value) || !value.every(isStaffMember)) {
    throw new Error("Stored staff list has an invalid format.");
  }
  return value;
}

export function saveStaff(propertyId: string, staff: StaffMember[]) {
  if (typeof window === "undefined") {
    throw new Error("Staff can only be saved in the browser.");
  }
  window.localStorage.setItem(
    getStaffStorageKey(propertyId),
    JSON.stringify(staff),
  );
  window.dispatchEvent(new Event(staffChangedEvent));
}

function runtimeId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createStaffInvite(input: {
  fullName: string;
  email: string;
  roles: StaffRoleId[];
}): StaffMember {
  const now = new Date().toISOString();
  return {
    id: runtimeId("staff"),
    fullName: input.fullName.trim(),
    email: input.email.trim().toLowerCase(),
    status: "Pending",
    roles: input.roles,
    invitedAt: now,
    activities: [
      activity(
        runtimeId("activity"),
        "Invitation sent",
        `Invitation sent by Adeyemi John.`,
        now,
        "Adeyemi John",
      ),
    ],
  };
}

export function createStaffActivity(
  title: string,
  description: string,
  actor = "Adeyemi John",
): StaffActivity {
  return activity(
    runtimeId("activity"),
    title,
    description,
    new Date().toISOString(),
    actor,
  );
}

function isStaffRoleId(value: unknown): value is StaffRoleId {
  return staffRoles.some((role) => role.id === value);
}

function isStaffActivity(value: unknown): value is StaffActivity {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "string" &&
    typeof item.title === "string" &&
    typeof item.description === "string" &&
    typeof item.createdAt === "string" &&
    Number.isFinite(Date.parse(item.createdAt)) &&
    typeof item.actor === "string"
  );
}

function isStaffMember(value: unknown): value is StaffMember {
  if (typeof value !== "object" || value === null) return false;
  const member = value as Record<string, unknown>;
  return (
    typeof member.id === "string" &&
    typeof member.fullName === "string" &&
    typeof member.email === "string" &&
    (member.status === "Active" ||
      member.status === "Pending" ||
      member.status === "Suspended") &&
    Array.isArray(member.roles) &&
    member.roles.every(isStaffRoleId) &&
    typeof member.invitedAt === "string" &&
    Number.isFinite(Date.parse(member.invitedAt)) &&
    (!("activatedAt" in member) ||
      member.activatedAt === undefined ||
      (typeof member.activatedAt === "string" &&
        Number.isFinite(Date.parse(member.activatedAt)))) &&
    Array.isArray(member.activities) &&
    member.activities.every(isStaffActivity)
  );
}
