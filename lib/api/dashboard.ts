import { request } from "./client";
import type { DeskStayRow } from "./front-desk";
import type { DateKey, SectionState, Timestamp } from "./types";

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

export type DashboardSection<T> = {
  state: SectionState;
  scope: string;
  asOf: Timestamp | null;
  data: T | null;
  unavailable: unknown[];
  note?: string | null;
};

export type MovementRow = Partial<DeskStayRow> & {
  stayId?: string;
  reservationId?: string;
  statusLabel?: string | null;
  sourceLabel?: string | null;
  expectedArrivalTime?: string | null;
  assignedRoom?: {
    id?: string;
    identifier?: string;
    condition?: string | null;
    conditionLabel?: string | null;
  } | null;
};

export type AttentionRoom = {
  id?: string;
  spaceId?: string;
  identifier?: string;
  roomIdentifier?: string;
  room?: { identifier?: string } | null;
  condition?: string | null;
  conditionLabel?: string | null;
  reason?: string | null;
  message?: string | null;
};

export type PreparationEntry = {
  id?: string;
  roomIdentifier?: string;
  identifier?: string;
  room?: { identifier?: string } | null;
  space?: { identifier?: string } | null;
  guestName?: string | null;
  reservationReference?: string | null;
  status?: string | null;
  statusLabel?: string | null;
  dueBy?: string | null;
  arrivalDate?: DateKey | null;
  expectedArrivalTime?: string | null;
};

export type MaintenanceItem = {
  id?: string;
  reference?: string | null;
  title?: string | null;
  severity?: string | null;
  severityLabel?: string | null;
  status?: string | null;
  statusLabel?: string | null;
  location?: string | null;
  facilityLocation?: string | null;
  room?: { identifier?: string } | null;
  space?: { identifier?: string } | null;
  roomIdentifier?: string | null;
};

export type DashboardAlert = {
  id?: string;
  code?: string;
  type?: string;
  severity?: string | null;
  severityLabel?: string | null;
  level?: string | null;
  title?: string | null;
  message?: string | null;
  description?: string | null;
};

export type DashboardSections = {
  occupancy: DashboardSection<{
    occupied: number;
    registered: number;
    occupancyRate: number | null;
    denominator: string;
    distribution: Record<string, number>;
    retired: number;
    sellableToday: number;
    readyNow: number;
  }>;
  readiness: DashboardSection<{
    notAssessed: number;
    dirty: number;
    clean: number;
    ready: number;
    awaitingReassessment: number;
    needingAttention: AttentionRoom[];
  }>;
  movements: DashboardSection<{
    date: DateKey;
    arrivals: {
      expected: number;
      arrived: number;
      outstanding: number;
      items: MovementRow[];
    };
    departures: {
      expected: number;
      departed: number;
      outstanding: number;
      items: MovementRow[];
    };
    overdue: { arrivals: MovementRow[]; departures: MovementRow[] };
    inHouse: number;
  }>;
  preparation: DashboardSection<{
    openEntries: number;
    completedToday: number;
    queue: PreparationEntry[];
    awaitingConfirmation: number;
  }>;
  maintenance: DashboardSection<{
    openIssues: number;
    urgentIssues: number;
    overdueIssues: number;
    activeBlocks: number;
    scheduledBlocks: number;
    items: MaintenanceItem[];
  }>;
  finance: DashboardSection<{
    currency: string;
    receipts: {
      direct: number;
      marketplace: number;
      other: number;
      total: number;
    };
    overdueBalances: { reservations: number; amount: number };
    unresolvedExceptions: unknown[];
    payoutsExcluded: boolean;
  }>;
  alerts: DashboardSection<{
    alerts: DashboardAlert[];
    counts: {
      URGENT: number;
      ATTENTION: number;
      INFORMATION: number;
      total: number;
      awaitingOversight: number;
    };
  }>;
  setup: DashboardSection<Record<string, unknown>>;
};

export type SectionName = keyof DashboardSections;

export type Dashboard = {
  property: {
    id: string;
    reference: string;
    name: string;
    propertyKind: string;
    vocabulary: string;
    stage: "SETUP" | "OPERATIONS";
    operationalReady: boolean;
    operationalReadyAt: Timestamp | null;
  };
  viewer: {
    actorType: string;
    roles: string[];
    permissions: string[];
    sections: string[];
  };
  generatedAt: Timestamp;
  timezone?: string;
  sections: Partial<DashboardSections>;
  recentActivity?: Activity[];
};

export const dashboardApi = {
  get: (propertyId: string) =>
    request<Dashboard>("hms/dashboard", { propertyId }),

  section: async <K extends SectionName>(propertyId: string, section: K) => {
    const data = await request<
      DashboardSections[K] | { section: DashboardSections[K] }
    >(`hms/dashboard/sections/${section}`, { propertyId });
    return "state" in data ? data : data.section;
  },
};

export const dashboardKeys = {
  get: (propertyId: string) => ["dashboard", propertyId] as const,
};
