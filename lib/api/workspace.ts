import { request } from "./client";
import type { StaffProperty, StaffRole } from "./auth";
import type { Timestamp } from "./types";

export type HmsProperty = {
  id: string;
  reference: string;
  name: string;
  propertyKind: "HOTEL" | "SHORTLET";
  location: string;
  checkInTime: string;
  checkOutTime: string;
  setupStatus: string;
  publicationStatus: string;
  publishedAt: Timestamp | null;
  listingReference: string | null;
  bookingEligible: boolean;
  dashboardStage: "SETUP" | "OPERATIONS";
  operationalReady?: boolean;
  operationalReadyAt?: Timestamp | null;
};

export type HmsContext = {
  property: HmsProperty;
  actor: { id: string; name: string | null; type: string };
  roles: StaffRole[];
  permissions: string[];
  matrix: Record<string, string[]>;
};

export const roleLabels: Record<StaffRole, string> = {
  HOST: "Host",
  PROPERTY_MANAGER: "Property Manager",
  FRONT_DESK: "Front Desk",
  HOUSEKEEPING: "Housekeeping",
  MAINTENANCE: "Maintenance",
  ACCOUNTANT: "Accountant",
};

export function describeRoles(roles: StaffRole[]) {
  return roles.map((role) => roleLabels[role] ?? role).join(", ");
}

export function propertyRouteKey(
  property: Pick<StaffProperty, "propertyReference">,
) {
  return encodeURIComponent(property.propertyReference);
}

export function propertyHref(
  property: Pick<StaffProperty, "propertyReference">,
) {
  return `/properties/${propertyRouteKey(property)}`;
}

export function findProperty(properties: StaffProperty[], routeKey: string) {
  const key = decodeURIComponent(routeKey).toLowerCase();
  return properties.find(
    (property) => property.propertyReference.toLowerCase() === key,
  );
}

export const workspaceApi = {
  context: (propertyId: string) =>
    request<HmsContext>("hms/context", { propertyId }),
};

export const workspaceKeys = {
  context: (propertyId: string) => ["context", propertyId] as const,
};
