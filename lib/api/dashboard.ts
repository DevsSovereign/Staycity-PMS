import { request } from "./client";
import type { DeskStayRow } from "./front-desk";
import type { DateKey, Timestamp } from "./types";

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
  relatedRecordType: string | null;
  relatedRecordId: string | null;
};

export type Dashboard = {
  date: DateKey;
  stage: "SETUP" | "OPERATIONS";
  publication: {
    status: string;
    publishedAt: Timestamp | null;
    listingReference: string | null;
    listingUrl: string | null;
    bookingEligible: boolean;
  };
  occupancy: {
    rate: number | null;
    totalRooms: number;
    sellable: number;
    occupied: number;
    available: number;
  };
  movements: {
    arrivals: number;
    departures: number;
    inHouse: number;
    today: DeskStayRow[];
  };
  readiness: {
    ready: number;
    dirty: number;
    clean: number;
    notAssessed: number;
    maintenance: number;
  };
  alerts: { type: string; message: string }[];
  recentActivity: Activity[];
};

export const dashboardApi = {
  get: (propertyId: string) =>
    request<Dashboard>("hms/dashboard", { propertyId }),
};

export const dashboardKeys = {
  get: (propertyId: string) => ["dashboard", propertyId] as const,
};
