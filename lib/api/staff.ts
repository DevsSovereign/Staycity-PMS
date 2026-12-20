import { request } from "./client";
import type { PageQuery, Timestamp } from "./types";

export type AssignableRole =
  | "PROPERTY_MANAGER"
  | "FRONT_DESK"
  | "HOUSEKEEPING"
  | "MAINTENANCE"
  | "ACCOUNTANT";

export type GrantStatus = "PENDING" | "ACTIVE" | "SUSPENDED";

export type StaffQuery = PageQuery & { search?: string; status?: GrantStatus };

export type StaffRoleOption = {
  id: AssignableRole;
  label: string;
  description: string;
};

export type StaffCoverage = {
  available: boolean;
  activeStaff?: number;
  pendingInvitations?: number;
  roles?: AssignableRole[];
  emptyState?: string | { title?: string; message?: string } | null;
  message?: string;
};

export type StaffGrant = {
  id: string;
  fullName: string;
  email: string;
  property?: { id: string; reference: string; title: string } | null;
  roles: AssignableRole[];
  status: GrantStatus;
  invitationId?: string | null;
  date: Timestamp;
};

export type StaffSummary = {
  totalStaff: number;
  activeStaff: number;
  pendingInvitations: number;
  suspendedStaff: number;
};

export type StaffPagination = {
  page: number;
  pageSize?: number;
  limit?: number;
  total: number;
  totalPages: number;
};

export type StaffList = {
  summary?: StaffSummary;
  items: StaffGrant[];
  pagination: StaffPagination;
};

export function pageSizeOf(pagination: StaffPagination, fallback: number) {
  return pagination.pageSize ?? pagination.limit ?? fallback;
}

const grant = (grantId: string) => `hms/staff/${encodeURIComponent(grantId)}`;

export const staffApi = {
  roles: (propertyId: string) =>
    request<{ items: StaffRoleOption[] }>("hms/staff/roles", { propertyId }),

  coverage: (propertyId: string) =>
    request<StaffCoverage>("hms/staff/coverage", { propertyId }),

  list: (propertyId: string, query: StaffQuery = {}) =>
    request<StaffList>("hms/staff", { propertyId, query }),

  get: (propertyId: string, grantId: string) =>
    request<StaffGrant>(grant(grantId), { propertyId }),

  invite: (
    propertyId: string,
    body: { fullName: string; email: string; roles: AssignableRole[] },
  ) =>
    request<StaffGrant>("hms/staff/invitations", {
      method: "POST",
      propertyId,
      body,
    }),

  update: (
    propertyId: string,
    grantId: string,
    body: { fullName?: string; roles?: AssignableRole[] },
  ) =>
    request<StaffGrant>(grant(grantId), {
      method: "PATCH",
      propertyId,
      body,
    }),

  setStatus: (
    propertyId: string,
    grantId: string,
    status: Exclude<GrantStatus, "PENDING">,
  ) =>
    request<StaffGrant>(`${grant(grantId)}/status`, {
      method: "PATCH",
      propertyId,
      body: { status },
    }),

  resend: (propertyId: string, grantId: string) =>
    request<unknown>(`${grant(grantId)}/resend`, {
      method: "POST",
      propertyId,
    }),

  revoke: (propertyId: string, grantId: string) =>
    request<unknown>(grant(grantId), { method: "DELETE", propertyId }),
};

export const staffKeys = {
  all: (propertyId: string) => ["staff", propertyId] as const,
  roles: (propertyId: string) => ["staff", propertyId, "roles"] as const,
  coverage: (propertyId: string) => ["staff", propertyId, "coverage"] as const,
  list: (propertyId: string, query: StaffQuery) =>
    ["staff", propertyId, "list", query] as const,
  detail: (propertyId: string, grantId: string) =>
    ["staff", propertyId, "detail", grantId] as const,
};
