import { request } from "./client";
import type {
  DateKey,
  Operation,
  PageQuery,
  Paginated,
  Timestamp,
  Undocumented,
} from "./types";

export type GuestRelationship = "NOT_YET_STAYED" | "FIRST_TIME" | "RETURNING";

export type GuestRole = "BOOKING_CONTACT" | "ACTUAL_OCCUPANT";

export const guestRelationships: GuestRelationship[] = [
  "RETURNING",
  "FIRST_TIME",
  "NOT_YET_STAYED",
];

export const guestRoles: GuestRole[] = ["BOOKING_CONTACT", "ACTUAL_OCCUPANT"];

export const reservationSources = [
  "MARKETPLACE",
  "DIRECT",
  "WALK_IN",
  "OPENING_CALENDAR",
  "SPREADSHEET_IMPORT",
  "UNKNOWN",
] as const;

export type GuestQuery = PageQuery & {
  search?: string;
  relationship?: GuestRelationship;
  currentlyStaying?: boolean;
  stayedFrom?: DateKey;
  stayedTo?: DateKey;
};

export type GuestProfileQuery = {
  source?: string;
  role?: GuestRole;
  outcome?: string;
};

export type GuestLookup = {
  fullName?: string;
  email?: string;
  phone?: string;
  marketplaceGuestId?: string;
};

export type GuestCorrection = {
  fullName?: string;
  email?: string;
  phone?: string;
  reason: string;
};

export type GuestSummary = {
  id: string;
  reference: string | null;
  fullName: string;
  email: string | null;
  phone: string | null;
  relationship: GuestRelationship | null;
  visits: number | null;
  lastArrival: DateKey | null;
  currentlyStaying: boolean;
  marketplace: boolean;
};

export type GuestBooking = {
  key: string;
  associationId: string | null;
  reservationId: string | null;
  reference: string | null;
  checkInDate: DateKey | null;
  checkOutDate: DateKey | null;
  source: string | null;
  sourceLabel: string | null;
  role: string | null;
  outcome: string | null;
  outcomeLabel: string | null;
  accommodation: string | null;
};

export type GuestStatistics = {
  associatedReservations: number | null;
  visits: number | null;
  completedStays: number | null;
  latestArrival: DateKey | null;
  lastDeparture: DateKey | null;
};

export type GuestProfile = GuestSummary & {
  guestSince: Timestamp | null;
  statistics: GuestStatistics;
  currentStay: GuestBooking | null;
  bookings: GuestBooking[];
};

export type GuestDirectorySummary = {
  totalProfiles: number | null;
  returningGuests: number | null;
  firstTimeGuests: number | null;
  notYetStayed: number | null;
  currentlyStaying: number | null;
  firstTimeArrivalsThisMonth: number | null;
  monthStart: DateKey | null;
};

export type GuestDirectory = Paginated<GuestSummary> & {
  filteredCount: number | null;
  summary: GuestDirectorySummary | null;
  date: DateKey | null;
};

export type GuestNote = {
  id: string;
  body: string;
  category: string | null;
  author: string | null;
  authorRole: string | null;
  createdAt: Timestamp | null;
  corrected: boolean;
  correctionReason: string | null;
};

export type GuestCandidate = GuestSummary & {
  matchedOn: string[];
};

export type GuestRequestCategory =
  | "PRE_ARRIVAL"
  | "ACCESSIBILITY"
  | "CHECK_IN_ISSUE"
  | "ROOM_OR_SERVICE"
  | "COMPLAINT"
  | "SAFETY_INCIDENT";

export type GuestRequestPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export type GuestRequestStatus =
  | "NEW"
  | "IN_PROGRESS"
  | "AWAITING_GUEST"
  | "WAITING_FOR_SUPPORT"
  | "RESOLVED"
  | "CLOSED";

export type GuestRequestTeam =
  "HOUSEKEEPING" | "MAINTENANCE" | "FRONT_DESK" | "MANAGEMENT";

export type GuestRequestQuery = PageQuery & {
  status?: string;
  category?: string;
  priority?: string;
  history?: boolean;
  search?: string;
  reservationId?: string;
};

export type GuestRequestInput = {
  category: string;
  subject: string;
  description: string;
  priority?: string;
  origin?: string;
  guestProfileId?: string;
  guestName?: string;
  reservationId?: string;
  roomStayId?: string;
  spaceId?: string;
  receivedAt?: Timestamp;
};

export type GuestRequestUpdateInput = {
  body: string;
  status?: string;
  resolutionNote?: string;
  attachmentUrl?: string;
};

export type GuestRequestRouteInput = { team: string; note?: string };

export type GuestRequestEscalationReason =
  | "UNABLE_TO_FULFIL"
  | "REQUIRES_SUPPORT_INTERVENTION"
  | "GUEST_COMPLAINT_NEEDS_FOLLOW_UP"
  | "BOOKING_OR_PAYMENT_DECISION"
  | "OTHER";

export const guestRequestEscalationReasons: GuestRequestEscalationReason[] = [
  "UNABLE_TO_FULFIL",
  "REQUIRES_SUPPORT_INTERVENTION",
  "GUEST_COMPLAINT_NEEDS_FOLLOW_UP",
  "BOOKING_OR_PAYMENT_DECISION",
  "OTHER",
];

export type GuestRequestEscalationInput = {
  reason: string;
  detail?: string;
  supportCaseId?: string;
  supportCaseReference?: string;
};

export type Option = {
  value: string;
  label: string;
  suggestedTeam?: string | null;
  note?: string | null;
};

export type GuestRequestOptions = {
  categories: Option[];
  priorities: Option[];
  teams: Option[];
  escalationReasons: Option[];
  statuses: Option[];
  origins: Option[];
};

export type GuestRequestEntry = {
  id: string;
  body: string;
  status: string | null;
  resolutionNote: string | null;
  author: string | null;
  createdAt: Timestamp | null;
};

export type GuestRequestSummary = {
  id: string;
  reference: string | null;
  subject: string;
  description: string | null;
  category: string | null;
  priority: string | null;
  status: string | null;
  team: string | null;
  guestName: string | null;
  guestProfileId: string | null;
  reservationReference: string | null;
  room: string | null;
  receivedAt: Timestamp | null;
  escalated: boolean;
};

export type GuestRequestDetail = GuestRequestSummary & {
  updates: GuestRequestEntry[];
  notice: string | null;
};

type Raw = Undocumented;

function record(value: unknown): Raw {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Raw)
    : {};
}

function text(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value;
    if (typeof value === "number") return String(value);
  }
  return null;
}

function count(...values: unknown[]): number | null {
  for (const value of values) {
    if (value === null || value === undefined || value === "") continue;
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function list(...values: unknown[]): Raw[] {
  for (const value of values) {
    if (Array.isArray(value)) return value.map(record);
  }
  return [];
}

function relationshipOf(value: unknown): GuestRelationship | null {
  return value === "NOT_YET_STAYED" ||
    value === "FIRST_TIME" ||
    value === "RETURNING"
    ? value
    : null;
}

function readSummary(raw: Raw): GuestSummary {
  const stats = record(raw.statistics ?? raw.stats);
  const contact = record(raw.contact);
  const source = text(raw.identitySource, raw.source, raw.origin);
  return {
    id: text(raw.profileId, raw.id, raw.guestProfileId) ?? "",
    reference: text(raw.reference, raw.guestReference),
    fullName: text(raw.fullName, raw.name, contact.fullName) ?? "",
    email: text(raw.email, contact.email),
    phone: text(raw.phone, contact.phone),
    relationship: relationshipOf(raw.relationship ?? stats.relationship),
    visits: count(
      raw.visits,
      raw.visitCount,
      raw.actualVisits,
      stats.visits,
      stats.actualVisits,
    ),
    lastArrival: text(
      raw.lastArrival,
      raw.latestArrival,
      raw.lastArrivalDate,
      stats.latestArrival,
      stats.lastArrival,
    ),
    currentlyStaying: Boolean(raw.currentlyStaying ?? stats.currentlyStaying),
    marketplace:
      Boolean(raw.marketplaceGuestId) ||
      raw.isMarketplace === true ||
      source === "MARKETPLACE",
  };
}

function readBooking(raw: Raw, index: number): GuestBooking {
  const reservation = record(raw.reservation);
  const offer = record(raw.offer);
  const room = record(raw.room ?? raw.space);
  const associationId = text(raw.associationId);
  const reservationId = text(raw.reservationId, reservation.id);
  return {
    key: associationId ?? reservationId ?? String(index),
    associationId,
    reservationId,
    reference: text(
      raw.reservationReference,
      raw.reference,
      reservation.reference,
    ),
    checkInDate: text(raw.checkInDate, reservation.checkInDate),
    checkOutDate: text(raw.checkOutDate, reservation.checkOutDate),
    source: text(raw.source, reservation.source),
    sourceLabel: text(raw.sourceLabel, reservation.sourceLabel),
    role: text(raw.role),
    outcome: text(raw.outcome, raw.status, reservation.status),
    outcomeLabel: text(
      raw.outcomeLabel,
      raw.statusLabel,
      reservation.statusLabel,
    ),
    accommodation: text(
      raw.accommodation,
      raw.offerName,
      offer.name,
      room.identifier,
    ),
  };
}

export function readGuestProfile(data: Raw): GuestProfile {
  const raw = record(data.guest ?? data.profile ?? data);
  const stats = record(data.statistics ?? raw.statistics ?? data.stats);
  const summary = readSummary({ ...raw, statistics: stats });
  const bookings = list(
    data.bookings,
    data.history,
    data.reservations,
    raw.bookings,
    raw.history,
  ).map(readBooking);
  const current = data.currentStay ?? data.nextStay ?? raw.currentStay;
  return {
    ...summary,
    relationship: relationshipOf(data.relationship) ?? summary.relationship,
    guestSince: text(raw.guestSince, raw.createdAt),
    statistics: {
      associatedReservations: count(
        stats.associatedReservations,
        stats.reservations,
        stats.bookings,
      ),
      visits: count(stats.visits, stats.actualVisits, summary.visits),
      completedStays: count(stats.completedStays, stats.completed),
      latestArrival: text(
        stats.latestArrival,
        stats.lastArrival,
        summary.lastArrival,
      ),
      lastDeparture: text(stats.lastDeparture, stats.latestDeparture),
    },
    currentStay: current ? readBooking(record(current), 0) : null,
    bookings,
  };
}

function readNote(raw: Raw): GuestNote {
  const author = record(raw.author ?? raw.createdBy);
  return {
    id: text(raw.id, raw.noteId) ?? "",
    body: text(raw.body) ?? "",
    category: text(raw.category),
    author: text(raw.authorName, author.name, author.fullName, author.email),
    authorRole: text(raw.authorRole, author.role),
    createdAt: text(raw.createdAt),
    corrected:
      Boolean(raw.correctedAt ?? raw.supersededAt ?? raw.replacedById) ||
      raw.status === "CORRECTED" ||
      raw.corrected === true,
    correctionReason: text(raw.correctionReason, raw.reason),
  };
}

function readCandidate(raw: Raw): GuestCandidate {
  const matched = raw.matchedOn ?? raw.matches ?? raw.matchedFields;
  return {
    ...readSummary(record(raw.guest ?? raw.profile ?? raw)),
    matchedOn: Array.isArray(matched)
      ? matched.filter((item): item is string => typeof item === "string")
      : [],
  };
}

function readOptions(value: unknown): Option[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item): Option[] => {
    if (typeof item === "string") return [{ value: item, label: item }];
    const raw = record(item);
    const code = text(
      raw.value,
      raw.category,
      raw.code,
      raw.key,
      raw.id,
      raw.team,
      raw.status,
      raw.priority,
      raw.reason,
    );
    if (!code) return [];
    return [
      {
        value: code,
        label: text(raw.label, raw.name) ?? code,
        suggestedTeam: text(raw.suggestedTeam),
        note: text(raw.note),
      },
    ];
  });
}

export function readGuestRequestOptions(data: unknown): GuestRequestOptions {
  const raw = record(data);
  return {
    categories: readOptions(raw.categories),
    priorities: readOptions(raw.priorities),
    teams: readOptions(raw.teams),
    escalationReasons: readOptions(
      raw.escalationReasons ?? raw.reasons ?? guestRequestEscalationReasons,
    ),
    statuses: readOptions(raw.statuses),
    origins: readOptions(raw.origins),
  };
}

function readRequestSummary(raw: Raw): GuestRequestSummary {
  const guest = record(raw.guest);
  const reservation = record(raw.reservation);
  const room = record(raw.room ?? raw.space);
  return {
    id: text(raw.id, raw.requestId) ?? "",
    reference: text(raw.reference),
    subject: text(raw.subject) ?? "",
    description: text(raw.description),
    category: text(raw.category),
    priority: text(raw.priority),
    status: text(raw.status),
    team: text(raw.team, raw.routedTo, raw.assignedTeam),
    guestName: text(raw.guestName, guest.fullName, guest.name),
    guestProfileId: text(raw.guestProfileId, guest.id),
    reservationReference: text(raw.reservationReference, reservation.reference),
    room: text(raw.roomIdentifier, room.identifier),
    receivedAt: text(raw.receivedAt, raw.createdAt),
    escalated: Boolean(
      raw.escalated ?? raw.escalatedAt ?? raw.escalation ?? false,
    ),
  };
}

function readEntry(raw: Raw, index: number): GuestRequestEntry {
  const author = record(raw.author ?? raw.createdBy);
  return {
    id: text(raw.id) ?? String(index),
    body: text(raw.body, raw.note, raw.message) ?? "",
    status: text(raw.status),
    resolutionNote: text(raw.resolutionNote),
    author: text(raw.authorName, author.name, author.fullName, author.email),
    createdAt: text(raw.createdAt),
  };
}

export function readGuestRequestDetail(data: unknown): GuestRequestDetail {
  const raw = record(data);
  const inner = record(raw.request ?? raw);
  return {
    ...readRequestSummary(inner),
    updates: list(raw.updates, inner.updates).map(readEntry),
    notice: text(raw.notice, inner.notice),
  };
}

function readPage<T>(data: unknown, read: (raw: Raw) => T): Paginated<T> {
  const raw = record(data);
  const items = list(raw.items, data).map(read);
  const pagination = record(raw.pagination);
  return {
    items,
    pagination: {
      page: count(pagination.page) ?? 1,
      pageSize: count(pagination.pageSize) ?? items.length,
      total: count(pagination.total) ?? items.length,
      totalPages: count(pagination.totalPages) ?? 1,
    },
  };
}

function readDirectory(data: unknown): GuestDirectory {
  const raw = record(data);
  const summary =
    raw.summary && typeof raw.summary === "object" ? record(raw.summary) : null;
  return {
    ...readPage(data, readSummary),
    filteredCount: count(raw.filteredCount),
    date: text(raw.date),
    summary: summary
      ? {
          totalProfiles: count(summary.totalProfiles),
          returningGuests: count(summary.returningGuests),
          firstTimeGuests: count(summary.firstTimeGuests),
          notYetStayed: count(summary.notYetStayed),
          currentlyStaying: count(summary.currentlyStaying),
          firstTimeArrivalsThisMonth: count(summary.firstTimeArrivalsThisMonth),
          monthStart: text(summary.monthStart),
        }
      : null,
  };
}

const guest = (profileId: string) =>
  `hms/guests/${encodeURIComponent(profileId)}`;
const guestRequest = (requestId: string) =>
  `hms/guest-requests/${encodeURIComponent(requestId)}`;

export const guestsApi = {
  list: async (propertyId: string, query: GuestQuery = {}) =>
    readDirectory(await request<unknown>("hms/guests", { propertyId, query })),

  lookup: async (propertyId: string, body: GuestLookup) => {
    const data = await request<unknown>("hms/guests/lookup", {
      method: "POST",
      propertyId,
      body,
    });
    const raw = record(data);
    return list(raw.candidates, raw.items, raw.matches, data).map(
      readCandidate,
    );
  },

  get: async (
    propertyId: string,
    profileId: string,
    query: GuestProfileQuery = {},
  ) =>
    readGuestProfile(
      record(await request<unknown>(guest(profileId), { propertyId, query })),
    ),

  correct: (
    propertyId: string,
    profileId: string,
    body: GuestCorrection & Operation,
  ) =>
    request<Undocumented>(guest(profileId), {
      method: "PATCH",
      propertyId,
      body,
    }),

  notes: async (
    propertyId: string,
    profileId: string,
    query: PageQuery & { includeCorrected?: boolean } = {},
  ) =>
    readPage(
      await request<unknown>(`${guest(profileId)}/notes`, {
        propertyId,
        query,
      }),
      readNote,
    ),

  addNote: (
    propertyId: string,
    profileId: string,
    body: { body: string; category?: string } & Operation,
  ) =>
    request<Undocumented>(`${guest(profileId)}/notes`, {
      method: "POST",
      propertyId,
      body,
    }),

  correctNote: (
    propertyId: string,
    noteId: string,
    body: { body: string; reason: string },
  ) =>
    request<Undocumented>(`hms/guests/notes/${encodeURIComponent(noteId)}`, {
      method: "PATCH",
      propertyId,
      body,
    }),

  correctAssociation: (
    propertyId: string,
    associationId: string,
    body: { guestProfileId: string; reason: string } & Operation,
  ) =>
    request<Undocumented>(
      `hms/guests/associations/${encodeURIComponent(associationId)}/correction`,
      { method: "POST", propertyId, body },
    ),
};

export const guestRequestsApi = {
  categories: async (propertyId: string) =>
    readGuestRequestOptions(
      await request<unknown>("hms/guest-requests/categories", { propertyId }),
    ),

  list: async (propertyId: string, query: GuestRequestQuery = {}) =>
    readPage(
      await request<unknown>("hms/guest-requests", { propertyId, query }),
      readRequestSummary,
    ),

  get: async (propertyId: string, requestId: string) =>
    readGuestRequestDetail(
      await request<unknown>(guestRequest(requestId), { propertyId }),
    ),

  create: async (propertyId: string, body: GuestRequestInput & Operation) =>
    readGuestRequestDetail(
      await request<unknown>("hms/guest-requests", {
        method: "POST",
        propertyId,
        body,
      }),
    ),

  update: (
    propertyId: string,
    requestId: string,
    body: GuestRequestUpdateInput,
  ) =>
    request<Undocumented>(`${guestRequest(requestId)}/updates`, {
      method: "POST",
      propertyId,
      body,
    }),

  route: (
    propertyId: string,
    requestId: string,
    body: GuestRequestRouteInput,
  ) =>
    request<Undocumented>(`${guestRequest(requestId)}/route`, {
      method: "POST",
      propertyId,
      body,
    }),

  escalate: (
    propertyId: string,
    requestId: string,
    body: GuestRequestEscalationInput,
  ) =>
    request<Undocumented>(`${guestRequest(requestId)}/escalation`, {
      method: "POST",
      propertyId,
      body,
    }),
};

export const guestKeys = {
  all: (propertyId: string) => ["guests", propertyId] as const,
  list: (propertyId: string, query: GuestQuery) =>
    ["guests", propertyId, "list", query] as const,
  profile: (propertyId: string, profileId: string, query: GuestProfileQuery) =>
    ["guests", propertyId, "profile", profileId, query] as const,
  notes: (propertyId: string, profileId: string, query: object) =>
    ["guests", propertyId, "notes", profileId, query] as const,
  lookup: (propertyId: string, body: GuestLookup) =>
    ["guests", propertyId, "lookup", body] as const,
};

export const guestRequestKeys = {
  all: (propertyId: string) => ["guest-requests", propertyId] as const,
  categories: (propertyId: string) =>
    ["guest-requests", propertyId, "categories"] as const,
  list: (propertyId: string, query: GuestRequestQuery) =>
    ["guest-requests", propertyId, "list", query] as const,
  detail: (propertyId: string, requestId: string) =>
    ["guest-requests", propertyId, "detail", requestId] as const,
};
