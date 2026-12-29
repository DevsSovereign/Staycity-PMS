import { request } from "./client";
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

export type ReservationStatus =
  "ENQUIRY" | "DRAFT" | "CONFIRMED" | "COMPLETED" | "CANCELLED";

export type ReservationSource =
  | "MARKETPLACE"
  | "DIRECT"
  | "WALK_IN"
  | "OPENING_CALENDAR"
  | "SPREADSHEET_IMPORT"
  | "UNKNOWN";

export type EntryMethod =
  "GUEST_SELF_SERVICE" | "STAFF_DIRECT" | "STAFF_IMPORT" | "OPENING_CALENDAR";

export type PaymentTerm = "PAY_ON_ARRIVAL" | "DEPOSIT" | "FULL_PAYMENT";

export type LedgerEntryType =
  "PAYMENT" | "DEFERRAL" | "CHARGE" | "REFUND" | "WRITE_OFF";

export type PaymentInput = {
  amount: number;
  method?: string;
  reference?: string;
};

export type ReservationRoomInput = {
  offerId: string;
  quantity: number;
  checkInDate: DateKey;
  checkOutDate: DateKey;
  adults: number;
  children: number;
  spaceId?: string;
  nightlyRate?: number;
};

export type ReservationInput = {
  status?: ReservationStatus;
  source: ReservationSource;
  entryMethod: EntryMethod;
  leadGuestName: string;
  leadGuestEmail?: string;
  leadGuestPhone?: string;
  expectedArrivalTime?: string | null;
  paymentTerm: PaymentTerm;
  rooms: ReservationRoomInput[];
  payments?: (PaymentInput & { type: "PAYMENT" | "DEFERRAL" })[];
  agreedTerms?: Record<string, unknown>;
  notes?: string;
  marketplaceGuestId?: string | null;
  holdIds?: string[];
  sendConfirmation?: boolean;
};

export type ReservationQuery = PageQuery &
  DateRange & {
    status?: ReservationStatus;
    source?: ReservationSource;
    search?: string;
  };

export type CalendarStay = {
  stayId: string;
  reservationId: string;
  reference: string;
  guestName: string;
  reservationStatus: ReservationStatus;
  statusLabel?: string | null;
  source: ReservationSource;
  sourceLabel?: string | null;
  stayStatus: string;
  offerId: string;
  room: { id: string; identifier: string } | null;
  from: DateKey;
  until: DateKey;
  nights: number;
};

export type ReservationCalendar = {
  from: DateKey;
  until: DateKey;
  dates: DateKey[];
  rows: {
    offerId: string;
    name: string;
    kind: string;
    approvedQuantity: number;
    stays: CalendarStay[];
  }[];
  total: number;
};

export type LedgerEntry = {
  id: string;
  type: LedgerEntryType;
  amount: number;
  description: string | null;
  method: string | null;
  reference: string | null;
  dueDate: DateKey | null;
  reason: string | null;
  recordedByName: string;
  correctsEntryId: string | null;
  recordedAt: Timestamp;
};

export type Ledger = {
  currency: string;
  totalAmount: number;
  paidAmount: number;
  balance: number;
  paymentDueDate: DateKey | null;
  entries: LedgerEntry[];
};

export type TimelineItem = {
  id: string;
  module: string;
  category: string;
  type: string;
  title: string;
  description: string | null;
  actorName: string;
  occurredAt: Timestamp;
};

export type AmendmentInput = {
  reason?: string;
  stays: {
    stayId: string;
    offerId?: string;
    checkInDate?: DateKey;
    checkOutDate?: DateKey;
    adults?: number;
    children?: number;
  }[];
  payments?: PaymentInput[];
};

export type AmendmentPreview = {
  reservation: {
    id: string;
    reference: string;
    status: ReservationStatus;
    source: ReservationSource;
    currency: string;
  };
  currentTotal: number;
  paid: number;
  newTotal: number;
  difference: number;
  additionalAmount: number;
  refundAmount: number;
  requiresGuestAcceptance: boolean;
  stays: {
    stayId: string;
    from: Undocumented;
    to: Undocumented;
    keepsRoomAssignment: boolean;
  }[];
  applicable: boolean;
  blockers: (string | { code?: string; message?: string })[];
};

export type ContactUpdate = {
  leadGuestName?: string;
  leadGuestEmail?: string;
  leadGuestPhone?: string;
  expectedArrivalTime?: string | null;
  notes?: string;
};

export type LedgerEntryInput = {
  type: LedgerEntryType;
  amount: number;
  description?: string;
  method?: string;
  reference?: string;
  dueDate?: DateKey | null;
};

const reservation = (reservationId: string) =>
  `hms/reservations/${encodeURIComponent(reservationId)}`;
const proposal = (proposalId: string) =>
  `hms/proposals/${encodeURIComponent(proposalId)}`;

export const reservationsApi = {
  list: (propertyId: string, query: ReservationQuery = {}) =>
    request<Paginated<Undocumented>>("hms/reservations", { propertyId, query }),

  calendar: (
    propertyId: string,
    from: DateKey,
    to: DateKey,
    offerId?: string,
  ) =>
    request<ReservationCalendar>("hms/reservations/calendar", {
      propertyId,
      query: { from, to, offerId },
    }),

  events: (
    propertyId: string,
    query: PageQuery &
      DateRange & { kind?: "all" | "cancellations" | "no-shows" } = {},
  ) =>
    request<Paginated<Undocumented>>("hms/reservations/events", {
      propertyId,
      query,
    }),

  validate: (propertyId: string, body: ReservationInput) =>
    request<Undocumented>("hms/reservations/validate", {
      method: "POST",
      propertyId,
      body,
    }),

  create: (propertyId: string, body: ReservationInput & Operation) =>
    request<Replayable<Undocumented>>("hms/reservations", {
      method: "POST",
      propertyId,
      body,
    }),

  get: (propertyId: string, reservationId: string) =>
    request<Undocumented>(reservation(reservationId), { propertyId }),

  timeline: (
    propertyId: string,
    reservationId: string,
    query: PageQuery = {},
  ) =>
    request<{
      reservation: { id: string; reference: string };
      items: TimelineItem[];
      pagination: Paginated<TimelineItem>["pagination"];
    }>(`${reservation(reservationId)}/timeline`, { propertyId, query }),

  ledger: (propertyId: string, reservationId: string) =>
    request<Ledger>(`${reservation(reservationId)}/ledger`, { propertyId }),

  updateContact: (
    propertyId: string,
    reservationId: string,
    body: ContactUpdate,
  ) =>
    request<Undocumented>(`${reservation(reservationId)}/contact`, {
      method: "PATCH",
      propertyId,
      body,
    }),

  recordEntry: (
    propertyId: string,
    reservationId: string,
    body: LedgerEntryInput,
  ) =>
    request<Undocumented>(`${reservation(reservationId)}/payments`, {
      method: "POST",
      propertyId,
      body,
    }),

  previewAmendment: (
    propertyId: string,
    reservationId: string,
    body: AmendmentInput,
  ) =>
    request<AmendmentPreview>(
      `${reservation(reservationId)}/amendments/preview`,
      {
        method: "POST",
        propertyId,
        body,
      },
    ),

  amend: (
    propertyId: string,
    reservationId: string,
    body: AmendmentInput & Operation,
  ) =>
    request<Replayable<Undocumented>>(
      `${reservation(reservationId)}/amendments`,
      {
        method: "POST",
        propertyId,
        body,
      },
    ),

  proposals: (propertyId: string, reservationId: string) =>
    request<Undocumented[]>(`${reservation(reservationId)}/proposals`, {
      propertyId,
    }),

  propose: (
    propertyId: string,
    reservationId: string,
    body: AmendmentInput & Operation,
  ) =>
    request<Undocumented>(`${reservation(reservationId)}/proposals`, {
      method: "POST",
      propertyId,
      body,
    }),

  proposalPaymentStarted: (propertyId: string, proposalId: string) =>
    request<Undocumented>(`${proposal(proposalId)}/payment-started`, {
      method: "POST",
      propertyId,
    }),

  acceptProposal: (
    propertyId: string,
    proposalId: string,
    body: { paymentConfirmed: boolean; paymentReference?: string } & Operation,
  ) =>
    request<Undocumented>(`${proposal(proposalId)}/accept`, {
      method: "POST",
      propertyId,
      body,
    }),

  declineProposal: (propertyId: string, proposalId: string, reason: string) =>
    request<Undocumented>(`${proposal(proposalId)}/decline`, {
      method: "POST",
      propertyId,
      body: { reason },
    }),

  cancelProposal: (propertyId: string, proposalId: string, reason: string) =>
    request<Undocumented>(`${proposal(proposalId)}/cancel`, {
      method: "POST",
      propertyId,
      body: { reason },
    }),

  cancel: (
    propertyId: string,
    reservationId: string,
    body: { reason: string; note?: string },
  ) =>
    request<Undocumented>(`${reservation(reservationId)}/cancellations`, {
      method: "POST",
      propertyId,
      body,
    }),

  lateArrival: (
    propertyId: string,
    reservationId: string,
    body: { until: Timestamp; note?: string },
  ) =>
    request<Undocumented>(`${reservation(reservationId)}/late-arrival`, {
      method: "POST",
      propertyId,
      body,
    }),

  noShow: (
    propertyId: string,
    reservationId: string,
    body: { note?: string; confirmOutsideGrace?: boolean },
  ) =>
    request<Undocumented>(`${reservation(reservationId)}/no-show`, {
      method: "POST",
      propertyId,
      body,
    }),

  reinstate: (propertyId: string, reservationId: string, note?: string) =>
    request<Undocumented>(`${reservation(reservationId)}/reinstatement`, {
      method: "POST",
      propertyId,
      body: { note },
    }),

  resendConfirmation: (propertyId: string, reservationId: string) =>
    request<{
      reservationId: string;
      reference: string;
      sentTo: string;
      requestedAt: Timestamp;
      queued: boolean;
    }>(`${reservation(reservationId)}/confirmation-email`, {
      method: "POST",
      propertyId,
    }),
};

export const reservationKeys = {
  all: (propertyId: string) => ["reservations", propertyId] as const,
  list: (propertyId: string, query: ReservationQuery) =>
    ["reservations", propertyId, "list", query] as const,
  calendar: (
    propertyId: string,
    from: DateKey,
    to: DateKey,
    offerId?: string,
  ) =>
    [
      "reservations",
      propertyId,
      "calendar",
      from,
      to,
      offerId ?? "all",
    ] as const,
  events: (propertyId: string, query: object) =>
    ["reservations", propertyId, "events", query] as const,
  detail: (propertyId: string, reservationId: string) =>
    ["reservations", propertyId, "detail", reservationId] as const,
  timeline: (propertyId: string, reservationId: string, query: PageQuery) =>
    ["reservations", propertyId, "timeline", reservationId, query] as const,
  ledger: (propertyId: string, reservationId: string) =>
    ["reservations", propertyId, "ledger", reservationId] as const,
  proposals: (propertyId: string, reservationId: string) =>
    ["reservations", propertyId, "proposals", reservationId] as const,
};

export const reservationStatuses: ReservationStatus[] = [
  "ENQUIRY",
  "DRAFT",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
];

export const reservationSources: ReservationSource[] = [
  "MARKETPLACE",
  "DIRECT",
  "WALK_IN",
  "OPENING_CALENDAR",
  "SPREADSHEET_IMPORT",
  "UNKNOWN",
];

export const staffBookingSources: ReservationSource[] = [
  "DIRECT",
  "WALK_IN",
  "OPENING_CALENDAR",
];

export const paymentTerms: PaymentTerm[] = [
  "PAY_ON_ARRIVAL",
  "DEPOSIT",
  "FULL_PAYMENT",
];

export function entryMethodFor(source: ReservationSource): EntryMethod {
  if (source === "OPENING_CALENDAR") return "OPENING_CALENDAR";
  if (source === "SPREADSHEET_IMPORT") return "STAFF_IMPORT";
  return "STAFF_DIRECT";
}

type Loose = Record<string, unknown>;

function record(value: unknown): Loose | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Loose)
    : null;
}

function list(value: unknown): Loose[] {
  return Array.isArray(value)
    ? value.map(record).filter((item): item is Loose => item !== null)
    : [];
}

function text(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === "string" && value.trim() !== "") return value;
    if (typeof value === "number") return String(value);
  }
  return null;
}

function amount(...values: unknown[]): number | null {
  for (const value of values) {
    if (value === null || value === undefined || value === "") continue;
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function dateKey(...values: unknown[]): DateKey | null {
  const value = text(...values);
  return value ? value.slice(0, 10) : null;
}

function roomOf(...values: unknown[]) {
  for (const value of values) {
    const room = record(value);
    if (!room) continue;
    const identifier = text(room.identifier, room.name, room.number);
    if (identifier)
      return { id: text(room.id, room.spaceId) ?? "", identifier };
  }
  return null;
}

export type ReservationStay = {
  stayId: string;
  offerId: string | null;
  offerName: string | null;
  status: string | null;
  statusLabel: string | null;
  checkInDate: DateKey | null;
  checkOutDate: DateKey | null;
  adults: number;
  children: number;
  nightlyRate: number | null;
  totalAmount: number | null;
  room: { id: string; identifier: string } | null;
};

export type ReservationRecord = {
  id: string;
  reference: string;
  status: string;
  statusLabel: string | null;
  source: string | null;
  sourceLabel: string | null;
  entryMethod: string | null;
  paymentTerm: string | null;
  leadGuestName: string;
  leadGuestEmail: string | null;
  leadGuestPhone: string | null;
  expectedArrivalTime: string | null;
  notes: string | null;
  currency: string;
  totalAmount: number | null;
  paidAmount: number | null;
  balance: number | null;
  createdAt: Timestamp | null;
  checkInDate: DateKey | null;
  checkOutDate: DateKey | null;
  nights: number | null;
  roomCount: number | null;
  roomTypes: string[];
  contactEditable: boolean | null;
  noShow: boolean;
  lateArrivalUntil: Timestamp | null;
  date: DateKey | null;
  stays: ReservationStay[];
  proposals: Loose[];
};

function readStay(raw: Loose): ReservationStay {
  const offer = record(raw.offer);
  return {
    stayId: text(raw.stayId, raw.id) ?? "",
    offerId: text(raw.offerId, offer?.id),
    offerName: text(
      raw.offerName,
      offer?.name,
      offer?.displayName,
      offer?.approvedName,
    ),
    status: text(raw.status, raw.stayStatus),
    statusLabel: text(raw.statusLabel, raw.stayStatusLabel),
    checkInDate: dateKey(raw.checkInDate, raw.from),
    checkOutDate: dateKey(raw.checkOutDate, raw.until),
    adults: amount(raw.adults) ?? 0,
    children: amount(raw.children) ?? 0,
    nightlyRate: amount(raw.nightlyRate),
    totalAmount: amount(raw.totalAmount),
    room: roomOf(raw.room, raw.space, raw.assignedRoom),
  };
}

export function readReservation(raw: unknown): ReservationRecord {
  const data = record(raw) ?? {};
  const ledger = record(data.ledger);
  const lateArrival = record(data.lateArrival);
  const stays = list(data.roomStays ?? data.stays ?? data.rooms).map(readStay);
  const checkIns = stays
    .map((stay) => stay.checkInDate)
    .filter((value): value is DateKey => Boolean(value))
    .sort();
  const checkOuts = stays
    .map((stay) => stay.checkOutDate)
    .filter((value): value is DateKey => Boolean(value))
    .sort();
  return {
    id: text(data.id, data.reservationId) ?? "",
    reference: text(data.reference, data.reservationReference) ?? "",
    status: text(data.status, data.reservationStatus) ?? "",
    statusLabel: text(data.statusLabel, data.reservationStatusLabel),
    source: text(data.source),
    sourceLabel: text(data.sourceLabel),
    entryMethod: text(data.entryMethod),
    paymentTerm: text(data.paymentTerm),
    leadGuestName: text(data.leadGuestName, data.guestName) ?? "",
    leadGuestEmail: text(data.leadGuestEmail, data.guestEmail),
    leadGuestPhone: text(data.leadGuestPhone, data.guestPhone),
    expectedArrivalTime: text(data.expectedArrivalTime)?.slice(0, 5) ?? null,
    notes: text(data.notes),
    currency: text(data.currency, ledger?.currency) ?? "NGN",
    totalAmount: amount(data.totalAmount, ledger?.totalAmount),
    paidAmount: amount(data.paidAmount, ledger?.paidAmount),
    balance: amount(data.balance, ledger?.balance),
    createdAt: text(data.createdAt, data.bookedAt),
    checkInDate: dateKey(data.checkInDate) ?? checkIns[0] ?? null,
    checkOutDate:
      dateKey(data.checkOutDate) ?? checkOuts[checkOuts.length - 1] ?? null,
    nights: amount(data.nights),
    roomCount: typeof data.rooms === "number" ? data.rooms : null,
    roomTypes: Array.isArray(data.roomTypes)
      ? data.roomTypes.filter(
          (name): name is string => typeof name === "string" && name !== "",
        )
      : [],
    contactEditable:
      typeof data.contactEditable === "boolean" ? data.contactEditable : null,
    noShow:
      data.noShow === true ||
      Boolean(text(data.noShowAt, data.noShowRecordedAt)) ||
      (stays.length > 0 && stays.every((stay) => stay.status === "NO_SHOW")),
    lateArrivalUntil: text(lateArrival?.until, data.lateArrivalUntil),
    date: dateKey(data.date),
    stays,
    proposals: list(data.proposals ?? data.openProposals),
  };
}

export type ReservationEvent = {
  id: string;
  kind: "cancellation" | "no-show" | "other";
  type: string;
  title: string | null;
  description: string | null;
  occurredAt: Timestamp | null;
  actorName: string | null;
  actorType: string | null;
  reservationId: string | null;
  reference: string | null;
  guestName: string | null;
  checkInDate: DateKey | null;
  source: string | null;
  sourceLabel: string | null;
  offerName: string | null;
  reservationStatus: string | null;
  reservationStatusLabel: string | null;
};

export function readReservationEvent(raw: unknown): ReservationEvent {
  const data = record(raw) ?? {};
  const context = record(data.context) ?? {};
  const reservation = record(data.reservation) ?? {};
  const type = text(data.type, data.kind) ?? "";
  const kind = /CANCEL/i.test(type)
    ? "cancellation"
    : /NO.?SHOW/i.test(type)
      ? "no-show"
      : "other";
  return {
    id: text(data.id) ?? "",
    kind,
    type,
    title: text(data.title),
    description: text(data.description),
    occurredAt: text(data.occurredAt, data.recordedAt, data.createdAt),
    actorName: text(data.actorName),
    actorType: text(data.actorType),
    reservationId: text(
      data.reservationId,
      reservation.id,
      context.reservationId,
      data.relatedRecordType === "RESERVATION" ? data.relatedRecordId : null,
    ),
    reference: text(
      data.reference,
      data.reservationReference,
      reservation.reference,
      context.reference,
      context.reservationReference,
    ),
    guestName: text(
      data.guestName,
      data.leadGuestName,
      reservation.leadGuestName,
      context.guestName,
      context.leadGuestName,
    ),
    checkInDate: dateKey(
      data.checkInDate,
      reservation.checkInDate,
      context.checkInDate,
      context.scheduledArrival,
    ),
    source: text(data.source, reservation.source, context.source),
    sourceLabel: text(
      data.sourceLabel,
      reservation.sourceLabel,
      context.sourceLabel,
    ),
    offerName: text(data.offerName, context.offerName),
    reservationStatus: text(
      data.reservationStatus,
      reservation.status,
      context.reservationStatus,
    ),
    reservationStatusLabel: text(
      data.reservationStatusLabel,
      reservation.statusLabel,
      context.reservationStatusLabel,
    ),
  };
}

export type OfferOption = {
  id: string;
  name: string;
  maxGuests: number | null;
  nightlyRate: number | null;
  currency: string;
  approvedQuantity: number | null;
};

export function readOffer(raw: unknown): OfferOption {
  const data = record(raw) ?? {};
  return {
    id: text(data.id, data.offerId) ?? "",
    name:
      text(data.displayName, data.approvedName, data.name, data.internalName) ??
      "",
    maxGuests: amount(data.maximumGuests, data.maxGuests),
    nightlyRate: amount(data.nightlyRate),
    currency: text(data.currency) ?? "NGN",
    approvedQuantity: amount(data.approvedQuantity),
  };
}

export type QuoteFigures = {
  currency: string;
  nights: number | null;
  roomCharges: number | null;
  discount: number | null;
  taxes: number | null;
  total: number | null;
};

export function readQuote(raw: unknown): QuoteFigures {
  const data = record(raw) ?? {};
  const totals = record(data.totals) ?? record(data.summary) ?? {};
  const nights = list(data.nights ?? data.breakdown);
  const nightSum = nights.length
    ? nights.reduce(
        (sum, night) =>
          sum + (amount(night.amount, night.rate, night.nightlyRate) ?? 0),
        0,
      )
    : null;
  return {
    currency: text(data.currency, totals.currency) ?? "NGN",
    nights:
      amount(data.nightCount, data.numberOfNights) ?? (nights.length || null),
    roomCharges: amount(
      data.subtotal,
      data.subTotal,
      data.roomTotal,
      data.baseAmount,
      totals.subtotal,
      totals.roomCharges,
      nightSum,
    ),
    discount: amount(
      data.discountAmount,
      data.discount,
      totals.discount,
      totals.discountAmount,
    ),
    taxes: amount(
      data.taxAmount,
      data.taxesAndFees,
      data.taxes,
      totals.taxes,
      totals.taxAmount,
    ),
    total: amount(
      data.totalAmount,
      data.total,
      data.grandTotal,
      totals.total,
      totals.totalAmount,
    ),
  };
}
