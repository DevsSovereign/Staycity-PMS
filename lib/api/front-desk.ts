import { download, request } from "./client";
import type {
  Ledger,
  ReservationSource,
  ReservationStatus,
} from "./reservations";
import type {
  DateKey,
  DateRange,
  Operation,
  PageQuery,
  Paginated,
  Replayable,
  Timestamp,
  Undocumented,
} from "./types";

export type DeskStayRow = {
  stayId: string;
  reservationId: string;
  reservationReference: string;
  guestName: string;
  offerName: string;
  checkInDate: DateKey;
  checkOutDate: DateKey;
  status: string;
  statusLabel?: string | null;
  source?: string | null;
  sourceLabel?: string | null;
  currency?: string | null;
  balance?: number | null;
  balanceOutstanding?: boolean | null;
  expectedArrivalTime?: string | null;
  assignedRoom: {
    id: string;
    identifier: string;
    condition?: string | null;
    conditionLabel?: string | null;
  } | null;
  expectedCheckOutTime: string | null;
  actualCheckInAt: Timestamp | null;
  actualCheckOutAt: Timestamp | null;
};

export type DeskActivity = {
  id: string;
  module?: string;
  category?: string;
  type?: string;
  title: string;
  description: string | null;
  occurredAt: Timestamp;
  actorType?: string | null;
  actorName: string | null;
  relatedRecordType?: string | null;
  relatedRecordId?: string | null;
  context?: Record<string, unknown> | null;
};

export type DeskOverview = {
  date: DateKey;
  countedForUtcDate?: DateKey;
  totals: {
    expectedArrivals: number;
    expectedDepartures: number;
    inHouse: number;
    readyRooms: number;
  };
  arrivals: DeskStayRow[];
  departures: DeskStayRow[];
  alerts: { type: string; message: string }[];
  recentActivity: DeskActivity[];
};

export type DeskList = Paginated<DeskStayRow> & { date?: DateKey };

export type StayDetails = {
  stayId: string;
  status: string;
  statusLabel?: string | null;
  reservation: {
    id: string;
    reference: string;
    status: ReservationStatus;
    statusLabel?: string | null;
    source: ReservationSource;
    sourceLabel?: string | null;
    entryMethod: string;
    paymentTerm: string;
    leadGuestName: string;
    leadGuestEmail: string | null;
    leadGuestPhone: string | null;
    expectedArrivalTime?: string | null;
    notes: string | null;
    contactEditable: boolean;
  };
  offer: { id: string; name: string; kind: string };
  room: {
    id: string;
    identifier: string;
    floor: string | null;
    condition: string;
    conditionLabel?: string | null;
    occupancy: string;
    occupancyLabel?: string | null;
  } | null;
  dates: {
    checkInDate: DateKey;
    checkOutDate: DateKey;
    nights: number;
    expectedCheckOutTime: string | null;
    actualCheckInAt: Timestamp | null;
    actualCheckOutAt: Timestamp | null;
  };
  guests: {
    adults: number;
    children: number;
    occupants: Undocumented[];
    linked: {
      associationId: string;
      guestProfileId: string;
      role: string;
      fullName: string;
    }[];
  };
  money: Pick<Ledger, "currency"> & {
    total: number;
    paid: number;
    balance: number;
    paymentDueDate: DateKey | null;
    recentEntries: Ledger["entries"];
  };
  requests: Undocumented[];
  activity: DeskActivity[];
  openProposals: Undocumented[];
  can: {
    changeRoom: boolean;
    lateCheckOut: boolean;
    extend: boolean;
    checkIn: boolean;
    checkOut: boolean;
  };
  notice: string | null;
};

export type CandidateRoom = {
  spaceId: string;
  identifier: string;
  floor: string | null;
  condition: string;
  conditionLabel?: string | null;
  occupancy: string;
  occupancyLabel?: string | null;
  eligible: boolean;
  reason: string | null;
};

export type LateCheckOutAvailability = {
  stayId: string;
  standardTime: string;
  latestAllowed: string;
  preparationMinutes: number;
  options: { time: string; fee: number }[];
  outcome: "available" | "unavailable" | "none";
  conflict: { reason: string } | null;
  reason: string | null;
};

export type ExtensionAvailability = {
  stayId: string;
  reservationReference: string;
  from: DateKey;
  to: DateKey;
  extraNights: number;
  currency: string;
  requiresGuestAcceptance: boolean;
  currentRoom: {
    spaceId: string;
    identifier: string;
    keepsRoom: boolean;
    reason: string | null;
  };
  alternatives: { spaceId: string; identifier: string; floor: string | null }[];
  quote: Undocumented;
  quoteAvailable: boolean;
  outcome: "available" | "room-change-required" | "unavailable";
};

export type PaymentLine = {
  amount: number;
  method?: string;
  reference?: string;
};

export type CheckInInput = {
  reservationId: string;
  stays: {
    stayId: string;
    spaceId?: string;
    occupants?: { fullName: string; email?: string; phone?: string }[];
  }[];
  earlyArrivalApproved?: boolean;
  payments?: PaymentLine[];
  deferPayment?: { amount: number; dueDate: DateKey; note?: string };
};

export type CheckOutInput = {
  reservationId: string;
  stayIds: string[];
  confirmVacated: true;
  outstandingBalanceReason?: string;
  departureNote?: string;
};

export type ExtensionResult =
  | ({ extended: true } & Undocumented)
  | { extended: false; requiresGuestAcceptance: true; proposal: Undocumented }
  | {
      extended: false;
      reason: string;
      alternatives: ExtensionAvailability["alternatives"];
    };

export type DayQuery = PageQuery & { date?: DateKey };

const stay = (stayId: string) =>
  `hms/front-desk/stays/${encodeURIComponent(stayId)}`;

export const frontDeskApi = {
  overview: (propertyId: string) =>
    request<DeskOverview>("hms/front-desk/overview", { propertyId }),

  arrivals: (propertyId: string, query: DayQuery = {}) =>
    request<DeskList>("hms/front-desk/arrivals", {
      propertyId,
      query,
    }),

  departures: (propertyId: string, query: DayQuery = {}) =>
    request<DeskList>("hms/front-desk/departures", {
      propertyId,
      query,
    }),

  inHouse: (propertyId: string, query: DayQuery = {}) =>
    request<DeskList>("hms/front-desk/in-house", {
      propertyId,
      query,
    }),

  awaitingAssignment: (propertyId: string, query: DayQuery = {}) =>
    request<DeskList>("hms/front-desk/awaiting-assignment", {
      propertyId,
      query,
    }),

  roomAssignment: (propertyId: string, date?: DateKey) =>
    request<Undocumented>("hms/front-desk/room-assignment", {
      propertyId,
      query: { date },
    }),

  stay: (propertyId: string, stayId: string) =>
    request<StayDetails>(stay(stayId), { propertyId }),

  candidateRooms: (propertyId: string, stayId: string) =>
    request<{
      stayId: string;
      offerName: string;
      currentSpaceId: string | null;
      rooms: CandidateRoom[];
    }>(`${stay(stayId)}/rooms`, { propertyId }),

  checkIn: (propertyId: string, body: CheckInInput & Operation) =>
    request<Replayable<Undocumented>>("hms/front-desk/check-in", {
      method: "POST",
      propertyId,
      body,
    }),

  checkOut: (propertyId: string, body: CheckOutInput & Operation) =>
    request<Replayable<Undocumented>>("hms/front-desk/check-out", {
      method: "POST",
      propertyId,
      body,
    }),

  changeRoom: (
    propertyId: string,
    body: {
      stayId: string;
      newSpaceId: string;
      reason: string;
      note?: string;
      confirmTransferred: true;
    } & Operation,
  ) =>
    request<Replayable<Undocumented>>("hms/front-desk/room-change", {
      method: "POST",
      propertyId,
      body,
    }),

  lateCheckOutAvailability: (propertyId: string, stayId: string) =>
    request<LateCheckOutAvailability>(
      `${stay(stayId)}/late-check-out/availability`,
      { propertyId },
    ),

  lateCheckOut: (
    propertyId: string,
    body: {
      stayId: string;
      expectedCheckOutTime: string;
      chargeAmount?: number;
      reason?: string;
      note?: string;
    } & Operation,
  ) =>
    request<Replayable<Undocumented>>("hms/front-desk/late-check-out", {
      method: "POST",
      propertyId,
      body,
    }),

  extensionAvailability: (
    propertyId: string,
    stayId: string,
    newCheckOutDate: DateKey,
  ) =>
    request<ExtensionAvailability>(`${stay(stayId)}/extension/availability`, {
      method: "POST",
      propertyId,
      body: { newCheckOutDate },
    }),

  extend: (
    propertyId: string,
    body: {
      stayId: string;
      newCheckOutDate: DateKey;
      reason?: string;
      note?: string;
      payments?: PaymentLine[];
    } & Operation,
  ) =>
    request<Replayable<ExtensionResult>>("hms/front-desk/extensions", {
      method: "POST",
      propertyId,
      body,
    }),

  history: (propertyId: string, query: PageQuery & DateRange = {}) =>
    request<Paginated<DeskActivity>>("hms/front-desk/history", {
      propertyId,
      query,
    }),

  exportHistory: (propertyId: string, query: DateRange = {}) =>
    download("hms/front-desk/history/export", { propertyId, query }),
};

export const frontDeskKeys = {
  all: (propertyId: string) => ["front-desk", propertyId] as const,
  overview: (propertyId: string) =>
    ["front-desk", propertyId, "overview"] as const,
  list: (
    propertyId: string,
    kind: "arrivals" | "departures" | "in-house" | "awaiting",
    query: DayQuery,
  ) => ["front-desk", propertyId, kind, query] as const,
  stay: (propertyId: string, stayId: string) =>
    ["front-desk", propertyId, "stay", stayId] as const,
  candidates: (propertyId: string, stayId: string) =>
    ["front-desk", propertyId, "stay", stayId, "rooms"] as const,
  lateCheckOut: (propertyId: string, stayId: string) =>
    ["front-desk", propertyId, "stay", stayId, "late"] as const,
  history: (propertyId: string, query: object) =>
    ["front-desk", propertyId, "history", query] as const,
};
