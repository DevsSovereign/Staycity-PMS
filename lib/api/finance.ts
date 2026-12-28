import { request } from "./client";
import type {
  DateKey,
  DateRange,
  Operation,
  OperationStatus,
  PageQuery,
  Paginated,
  Replayable,
  Timestamp,
} from "./types";

export type FinanceSource = "DIRECT" | "MARKETPLACE";

export type PaymentStatus =
  | "RECEIVED"
  | "CORRECTED"
  | "SUCCEEDED"
  | "PROCESSING"
  | "FAILED"
  | "NEEDS_REVIEW";

export type ReceiptMethod =
  "CASH" | "BANK_TRANSFER" | "POS" | "CARD" | "CHEQUE" | "MOBILE_MONEY";

export type BalanceView =
  "OPEN" | "CHECKED_OUT_OWING" | "DEFERRED" | "CREDIT" | "ALL";

export type DueStatus = "DUE" | "OVERDUE" | "NOT_YET_DUE";

export type RefundStatus =
  | "DUE"
  | "PENDING_APPROVAL"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED"
  | "REVERSED";

export type RefundBasis =
  | "BOOKED_TERMS"
  | "CANCELLATION"
  | "AMENDMENT"
  | "AUTHORISED_DECISION"
  | "EARLY_DEPARTURE"
  | "NO_SHOW"
  | "DEFERRED_PAYMENT";

export type CommissionStatus = "APPLIED" | "PART_REVERSED" | "REVERSED";

export type PayoutStatus =
  "PROCESSING" | "PAID" | "FAILED" | "REVERSED" | "HELD";

export type EligibilityState =
  "NOT_YET_ELIGIBLE" | "ELIGIBLE" | "HELD" | "PROCESSING" | "PAID";

export type IssueStatus = "ACTION_REQUIRED" | "UNDER_REVIEW" | "RESOLVED";

export type IssueOwner =
  "PROPERTY_MANAGEMENT" | "HOST" | "STAYCITY_FINANCE" | "STAYCITY_SUPPORT";

export const financeSources: FinanceSource[] = ["DIRECT", "MARKETPLACE"];
export const paymentStatuses: PaymentStatus[] = [
  "RECEIVED",
  "CORRECTED",
  "SUCCEEDED",
  "PROCESSING",
  "FAILED",
  "NEEDS_REVIEW",
];
export const receiptMethods: ReceiptMethod[] = [
  "CASH",
  "BANK_TRANSFER",
  "POS",
  "CARD",
  "CHEQUE",
  "MOBILE_MONEY",
];
export const balanceViews: BalanceView[] = [
  "OPEN",
  "CHECKED_OUT_OWING",
  "DEFERRED",
  "CREDIT",
  "ALL",
];
export const dueStatuses: DueStatus[] = ["DUE", "OVERDUE", "NOT_YET_DUE"];
export const refundStatuses: RefundStatus[] = [
  "DUE",
  "PENDING_APPROVAL",
  "PROCESSING",
  "COMPLETED",
  "FAILED",
  "REVERSED",
];
export const refundBases: RefundBasis[] = [
  "BOOKED_TERMS",
  "CANCELLATION",
  "AMENDMENT",
  "AUTHORISED_DECISION",
  "EARLY_DEPARTURE",
  "NO_SHOW",
  "DEFERRED_PAYMENT",
];
export const commissionStatuses: CommissionStatus[] = [
  "APPLIED",
  "PART_REVERSED",
  "REVERSED",
];
export const payoutStatuses: PayoutStatus[] = [
  "PROCESSING",
  "PAID",
  "FAILED",
  "REVERSED",
  "HELD",
];
export const eligibilityStates: EligibilityState[] = [
  "NOT_YET_ELIGIBLE",
  "ELIGIBLE",
  "HELD",
  "PROCESSING",
  "PAID",
];
export const issueStatuses: IssueStatus[] = [
  "ACTION_REQUIRED",
  "UNDER_REVIEW",
  "RESOLVED",
];
export const issueOwners: IssueOwner[] = [
  "PROPERTY_MANAGEMENT",
  "HOST",
  "STAYCITY_FINANCE",
  "STAYCITY_SUPPORT",
];

export type FinancePeriod = DateRange;

export type FinanceSection = {
  key: string;
  label: string;
  path: string;
};

export type AttentionLink = { module: string } & Record<string, unknown>;

export type AttentionItem = {
  kind: string;
  title: string;
  amount: number;
  link: AttentionLink;
} & Record<string, unknown>;

export type FinanceOverview = {
  property: {
    id: string;
    name: string;
    reference: string;
    currency: string;
    publicationStatus: string;
    marketplaceActive: boolean;
  };
  period: { from: Timestamp; to: Timestamp; days: number; label?: string };
  asOf: Timestamp;
  paymentsReceived: {
    scope: "PERIOD";
    total: number;
    direct: number;
    marketplace: number;
    note?: string;
  };
  refundsCompleted: {
    scope: "PERIOD";
    total: number;
    direct?: number;
    marketplace?: number;
    count: number;
  };
  marketplacePayoutsPaid: {
    scope: "PERIOD";
    total: number;
    transfers: number;
    note?: string;
  };
  commission: {
    scope: "PERIOD";
    applied: number;
    reversed: number;
    net: number;
    reservations: number;
  };
  outstandingBalances: {
    scope: "CURRENT";
    total: number;
    reservations: number;
    dueOrOverdue: number;
    notYetDue: number;
    checkedOutOwing: number;
    credit: number;
    note?: string;
  };
  marketplaceSettlement: {
    scope: "CURRENT";
    eligible: number;
    processing: number;
    held: number;
    eligibleReservations?: number;
    note?: string;
  };
  refundsAwaitingCompletion: {
    scope: "CURRENT";
    total: number;
    due?: number;
    pendingApproval?: number;
    processing?: number;
    count: number;
  };
  paymentsBySource: {
    scope: "PERIOD";
    total: number;
    empty: boolean;
    sources: {
      source: FinanceSource;
      collector: string;
      amount: number;
      percentage: number | null;
    }[];
  };
  attempts: { scope: "PERIOD"; count: number; amount: number; note?: string };
  requiresAttention: {
    scope: "CURRENT";
    count: number;
    items: AttentionItem[];
  };
  sections: FinanceSection[];
  permissions: string[];
};

type Loose = Record<string, unknown>;

function readOverview(raw: unknown): FinanceOverview {
  const data = (record(raw) ?? {}) as Loose & Partial<FinanceOverview>;
  const commission = record(data.commission) ?? {};
  const sections = list(data.manageFinance ?? data.sections).map((item) => ({
    key: text(item.key) ?? "",
    label: text(item.label, item.key) ?? "",
    path: text(item.path) ?? "",
  }));
  return {
    ...(data as FinanceOverview),
    commission: {
      scope: "PERIOD",
      applied: amount(commission.applied, commission.total) ?? 0,
      reversed: amount(commission.reversed) ?? 0,
      net: amount(commission.net) ?? 0,
      reservations: amount(commission.reservations) ?? 0,
    },
    sections,
    permissions: Array.isArray(data.permissions)
      ? data.permissions.filter(
          (item): item is string => typeof item === "string",
        )
      : [],
  };
}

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

function flag(...values: unknown[]): boolean | null {
  for (const value of values) {
    if (typeof value === "boolean") return value;
  }
  return null;
}

function strings(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (typeof item === "string") return item;
      const entry = record(item);
      return entry
        ? text(entry.message, entry.reason, entry.label, entry.code)
        : null;
    })
    .filter((item): item is string => Boolean(item));
}

function options(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (typeof item === "string") return item;
      const entry = record(item);
      return entry ? text(entry.value, entry.key, entry.code) : null;
    })
    .filter((item): item is string => Boolean(item));
}

function readPage<T>(raw: unknown, read: (item: Loose) => T): Paginated<T> {
  const data = record(raw) ?? {};
  const pagination = record(data.pagination) ?? {};
  const items = list(data.items).map(read);
  return {
    items,
    pagination: {
      page: amount(pagination.page) ?? 1,
      pageSize: amount(pagination.pageSize) ?? items.length,
      total: amount(pagination.total) ?? items.length,
      totalPages: amount(pagination.totalPages) ?? 1,
    },
  };
}

export type BookingLink = {
  reservationId: string | null;
  reservationReference: string | null;
  guestName: string | null;
};

function readBooking(data: Loose): BookingLink {
  const reservation = record(data.reservation) ?? {};
  const guest = record(data.guest) ?? record(reservation.guest) ?? {};
  return {
    reservationId: text(data.reservationId, reservation.id),
    reservationReference: text(
      data.reservationReference,
      reservation.reference,
      data.bookingReference,
    ),
    guestName: text(
      data.guestName,
      data.leadGuestName,
      reservation.guestName,
      reservation.leadGuestName,
      guest.name,
      guest.fullName,
    ),
  };
}

function actorName(data: Loose) {
  const actor = record(data.actor) ?? record(data.recordedBy) ?? {};
  return text(
    data.actorName,
    actor.name,
    actor.displayName,
    typeof data.recordedBy === "string" ? data.recordedBy : null,
    data.recordedByName,
    data.authorName,
  );
}

export type FinanceActivity = {
  id: string;
  title: string;
  description: string | null;
  occurredAt: Timestamp | null;
  actorName: string | null;
  amount: number | null;
};

export function readActivity(raw: Loose, index = 0): FinanceActivity {
  return {
    id: text(raw.id, raw.eventId) ?? String(index),
    title:
      text(raw.title, raw.label, raw.summary, raw.type, raw.kind, raw.event) ??
      "",
    description: text(raw.description, raw.detail, raw.note, raw.message),
    occurredAt: text(raw.occurredAt, raw.createdAt, raw.recordedAt, raw.at),
    actorName: actorName(raw),
    amount: amount(raw.amount),
  };
}

function readActivities(raw: unknown): FinanceActivity[] {
  const data = record(raw);
  const items = Array.isArray(raw)
    ? list(raw)
    : list(data?.items ?? data?.activity ?? data?.events ?? data?.history);
  return items.map(readActivity);
}

function linkedIssue(data: Loose) {
  const issue = record(data.issue) ?? record(data.financialIssue) ?? {};
  const id = text(data.issueId, issue.id);
  const reference = text(data.issueReference, issue.reference);
  return id || reference ? { id, reference } : null;
}

export type PaymentRecord = BookingLink & {
  id: string;
  reference: string;
  source: FinanceSource | null;
  method: string | null;
  amount: number | null;
  currency: string;
  status: PaymentStatus | null;
  receivedAt: Timestamp | null;
  collector: string | null;
  provider: string | null;
  providerReference: string | null;
  transactionReference: string | null;
  recordedBy: string | null;
  originalAmount: number | null;
  correctedAmount: number | null;
  correctionAmount: number | null;
  correctionReference: string | null;
  correctionReason: string | null;
  stayStatus: string | null;
  reservationStatus: string | null;
  outstandingBalance: number | null;
  note: string | null;
  safeReason: string | null;
  nextAction: string | null;
  issue: { id: string | null; reference: string | null } | null;
};

export function readPayment(raw: unknown): PaymentRecord {
  const data = record(raw) ?? {};
  const correction = record(data.correction) ?? record(data.latestCorrection);
  const reservation = record(data.reservation) ?? {};
  const balance = record(data.balance);
  return {
    ...readBooking(data),
    id: text(data.id, data.paymentId) ?? "",
    reference:
      text(data.reference, data.paymentReference, data.receiptReference) ??
      text(data.id, data.paymentId) ??
      "",
    source: text(data.source) as FinanceSource | null,
    method: text(data.method, data.paymentMethod),
    amount: amount(
      data.amount,
      data.actualAmount,
      correction?.actualAmount,
      data.recordedAmount,
    ),
    currency: text(data.currency) ?? "NGN",
    status: text(data.status) as PaymentStatus | null,
    receivedAt: text(
      data.receivedAt,
      data.recordedAt,
      data.verifiedAt,
      data.occurredAt,
      data.createdAt,
    ),
    collector: text(data.collector),
    provider: text(data.provider),
    providerReference: text(data.providerReference),
    transactionReference: text(data.transactionReference),
    recordedBy: actorName(data),
    originalAmount: amount(
      data.originalAmount,
      data.recordedAmount,
      correction?.originalAmount,
    ),
    correctedAmount: amount(data.actualAmount, correction?.actualAmount),
    correctionAmount: amount(
      data.correctionAmount,
      correction?.difference,
      correction?.amount,
    ),
    correctionReference: text(
      data.correctionReference,
      correction?.reference,
      correction?.id,
    ),
    correctionReason: text(correction?.reason, data.correctionReason),
    stayStatus: text(data.stayStatus, reservation.stayStatus),
    reservationStatus: text(data.reservationStatus, reservation.status),
    outstandingBalance: amount(
      data.outstandingBalance,
      reservation.balance,
      reservation.outstanding,
      balance?.outstanding,
      balance?.amount,
    ),
    note: text(data.note),
    safeReason: text(data.safeReason),
    nextAction: text(data.nextAction),
    issue: linkedIssue(data),
  };
}

export type FilterOption = {
  value: string;
  label: string | null;
  appliesTo: string | null;
};

export type PaymentFilters = {
  methods: FilterOption[];
  statuses: FilterOption[];
  sources: FilterOption[];
  defaultPeriodDays: number | null;
};

function filterOptions(value: unknown): FilterOption[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item): FilterOption | null => {
      const entry = record(item);
      const key = entry
        ? text(entry.value, entry.key, entry.code)
        : options([item])[0];
      if (!key) return null;
      return {
        value: key,
        label: entry ? text(entry.label) : null,
        appliesTo: entry ? text(entry.appliesTo) : null,
      };
    })
    .filter((item): item is FilterOption => item !== null);
}

function readPaymentFilters(raw: unknown): PaymentFilters {
  const data = record(raw) ?? {};
  return {
    methods: filterOptions(data.methods ?? data.method),
    statuses: filterOptions(data.statuses ?? data.status),
    sources: filterOptions(data.sources ?? data.source),
    defaultPeriodDays: amount(data.defaultPeriodDays),
  };
}

export type PaymentReceipt = BookingLink & {
  reference: string;
  paymentId: string | null;
  propertyName: string | null;
  collector: string | null;
  amount: number | null;
  currency: string;
  method: string | null;
  transactionReference: string | null;
  receivedAt: Timestamp | null;
  recordedBy: string | null;
  source: string | null;
};

function readReceipt(raw: unknown): PaymentReceipt {
  const data = record(raw) ?? {};
  const property = record(data.property) ?? {};
  const payment = record(data.payment) ?? {};
  return {
    ...readBooking({ ...payment, ...data }),
    reference:
      text(
        data.receiptNumber,
        data.receiptReference,
        data.reference,
        payment.reference,
      ) ?? "",
    paymentId: text(data.paymentId, payment.id),
    propertyName: text(property.name, data.propertyName),
    collector: text(data.collector, payment.collector),
    amount: amount(data.amount, payment.amount),
    currency: text(data.currency, payment.currency) ?? "NGN",
    method: text(data.method, payment.method),
    transactionReference: text(
      data.transactionReference,
      payment.transactionReference,
      data.providerReference,
    ),
    receivedAt: text(
      data.receivedAt,
      data.issuedAt,
      payment.receivedAt,
      data.recordedAt,
    ),
    recordedBy: actorName(data) ?? actorName(payment),
    source: text(data.source, payment.source),
  };
}

export type CorrectionPreview = {
  originalAmount: number | null;
  actualAmount: number | null;
  difference: number | null;
  balanceBefore: number | null;
  balanceAfter: number | null;
  requiresReview: boolean | null;
  message: string | null;
};

function readCorrectionPreview(raw: unknown): CorrectionPreview {
  const data = record(raw) ?? {};
  const balance = record(data.balance) ?? record(data.balanceImpact) ?? {};
  return {
    originalAmount: amount(data.originalAmount, data.recordedAmount),
    actualAmount: amount(data.actualAmount),
    difference: amount(data.difference, data.correctionAmount),
    balanceBefore: amount(data.balanceBefore, balance.before, balance.current),
    balanceAfter: amount(data.balanceAfter, balance.after, balance.resulting),
    requiresReview: flag(
      data.requiresReview,
      data.needsReview,
      data.requiresCentralReview,
    ),
    message: text(data.message, data.note, data.safeReason),
  };
}

export type PayableReservation = BookingLink & {
  source: string | null;
  stayStatus: string | null;
  outstanding: number | null;
  currency: string;
};

function readPayable(raw: Loose): PayableReservation {
  return {
    ...readBooking(raw),
    reservationId: text(raw.reservationId, raw.id),
    reservationReference: text(raw.reservationReference, raw.reference),
    source: text(raw.source),
    stayStatus: text(raw.stayStatus, raw.status),
    outstanding: amount(raw.outstanding, raw.balance, raw.amountDue),
    currency: text(raw.currency) ?? "NGN",
  };
}

function readPayables(raw: unknown): PayableReservation[] {
  const data = record(raw);
  const items = Array.isArray(raw) ? list(raw) : list(data?.items);
  return items.map(readPayable);
}

export type BalanceEntry = {
  id: string;
  label: string;
  amount: number | null;
  occurredAt: Timestamp | null;
  kind: string | null;
};

export type BalanceRecord = BookingLink & {
  source: FinanceSource | null;
  stayStatus: string | null;
  outstanding: number | null;
  dueNow: number | null;
  dueDate: DateKey | null;
  dueStatus: DueStatus | null;
  currency: string;
  totalCharges: number | null;
  paymentsReceived: number | null;
  room: string | null;
  checkedOutAt: Timestamp | null;
  deferral: {
    amount: number | null;
    dueDate: DateKey | null;
    note: string | null;
  } | null;
  entries: BalanceEntry[];
  note: string | null;
};

export function readBalance(raw: unknown): BalanceRecord {
  const data = record(raw) ?? {};
  const reservation = record(data.reservation) ?? {};
  const deferral = record(data.deferral) ?? record(data.latestDeferral);
  const room = record(data.room);
  return {
    ...readBooking(data),
    reservationId: text(data.reservationId, reservation.id, data.id),
    source: text(data.source, reservation.source) as FinanceSource | null,
    stayStatus: text(data.stayStatus, reservation.stayStatus),
    outstanding: amount(data.outstanding, data.balance, data.outstandingAmount),
    dueNow: amount(data.dueNow, data.amountDueNow, data.dueAmount),
    dueDate: text(data.dueDate, deferral?.dueDate),
    dueStatus: text(data.dueStatus) as DueStatus | null,
    currency: text(data.currency) ?? "NGN",
    totalCharges: amount(data.totalCharges, data.charges, data.totalAmount),
    paymentsReceived: amount(
      data.paymentsReceived,
      data.received,
      data.paidAmount,
    ),
    room: text(data.roomName, room?.identifier, room?.name, data.room),
    checkedOutAt: text(data.checkedOutAt, data.actualCheckOutAt),
    deferral: deferral
      ? {
          amount: amount(deferral.amount),
          dueDate: text(deferral.dueDate),
          note: text(deferral.note),
        }
      : null,
    entries: list(data.entries ?? data.ledger).map((entry, index) => ({
      id: text(entry.id) ?? String(index),
      label:
        text(entry.label, entry.description, entry.title, entry.type) ?? "",
      amount: amount(entry.amount),
      occurredAt: text(entry.occurredAt, entry.postedAt, entry.createdAt),
      kind: text(entry.kind, entry.type, entry.direction),
    })),
    note: text(data.note, data.safeReason),
  };
}

export type ReceiptResult = {
  paymentId: string | null;
  reference: string | null;
  outstanding: number | null;
  operationReference: string | null;
  replayed: boolean;
};

function readReceiptResult(raw: unknown): ReceiptResult {
  const data = record(raw) ?? {};
  const payment = record(data.payment) ?? record(data.receipt) ?? {};
  const balance = record(data.balance) ?? {};
  return {
    paymentId: text(data.paymentId, payment.id, data.id),
    reference: text(
      data.receiptReference,
      payment.reference,
      data.reference,
      payment.id,
    ),
    outstanding: amount(
      data.outstanding,
      balance.outstanding,
      balance.amount,
      data.balanceAfter,
    ),
    operationReference: text(data.operationReference),
    replayed: data.replayed === true,
  };
}

export type RefundPayment = {
  paymentId: string;
  reference: string | null;
  method: string | null;
  amount: number | null;
};

export type RefundRecord = BookingLink & {
  id: string;
  reference: string;
  source: FinanceSource | null;
  status: RefundStatus | null;
  basis: string | null;
  currency: string;
  amountDue: number | null;
  retainedAmount: number | null;
  amountReturned: number | null;
  originalAmount: number | null;
  remaining: number | null;
  reason: string | null;
  requiresCentralReview: boolean;
  updatedAt: Timestamp | null;
  stayStatus: string | null;
  payments: RefundPayment[];
  history: FinanceActivity[];
  documentUrl: string | null;
  safeReason: string | null;
  nextAction: string | null;
  issue: { id: string | null; reference: string | null } | null;
};

export function readRefund(raw: unknown): RefundRecord {
  const data = record(raw) ?? {};
  const document = record(data.recordDocument) ?? record(data.document);
  return {
    ...readBooking(data),
    id: text(data.id, data.refundId) ?? "",
    reference: text(data.reference, data.refundReference) ?? "",
    source: text(data.source) as FinanceSource | null,
    status: text(data.status) as RefundStatus | null,
    basis: text(data.basis),
    currency: text(data.currency) ?? "NGN",
    amountDue: amount(data.amountDue, data.amount),
    retainedAmount: amount(data.retainedAmount),
    amountReturned: amount(data.amountReturned, data.returnedAmount),
    originalAmount: amount(data.originalAmount, data.amountPaid),
    remaining: amount(data.remaining, data.remainingAmount, data.outstanding),
    reason: text(data.reason),
    requiresCentralReview: data.requiresCentralReview === true,
    updatedAt: text(data.updatedAt, data.completedAt, data.createdAt),
    stayStatus: text(data.stayStatus),
    payments: list(data.payments ?? data.originalPayments).map(
      (payment, index) => ({
        paymentId: text(payment.paymentId, payment.id) ?? String(index),
        reference: text(payment.reference, payment.paymentReference),
        method: text(payment.method),
        amount: amount(payment.amount, payment.refundable),
      }),
    ),
    history: readActivities(data.history ?? data.activity ?? data.events),
    documentUrl: text(document?.url, document?.href, data.recordDocumentUrl),
    safeReason: text(data.safeReason),
    nextAction: text(data.nextAction),
    issue: linkedIssue(data),
  };
}

export type RefundPolicyPreview = {
  basis: string | null;
  amountPaid: number | null;
  entitled: number | null;
  retained: number | null;
  alreadyRefunded: number | null;
  remaining: number | null;
  policyName: string | null;
  explanation: string | null;
  currency: string;
};

function readPolicyPreview(raw: unknown): RefundPolicyPreview {
  const data = record(raw) ?? {};
  const policy = record(data.policy) ?? {};
  return {
    basis: text(data.basis, data.suggestedBasis),
    amountPaid: amount(data.amountPaid, data.paid, data.received),
    entitled: amount(
      data.entitledAmount,
      data.refundable,
      data.amountDue,
      data.entitlement,
    ),
    retained: amount(data.retainedAmount, data.retained),
    alreadyRefunded: amount(data.alreadyRefunded, data.refunded),
    remaining: amount(data.remainingRefundable, data.remaining),
    policyName: text(policy.name, policy.label, data.policyName),
    explanation: text(
      data.explanation,
      policy.description,
      data.summary,
      data.note,
    ),
    currency: text(data.currency) ?? "NGN",
  };
}

export type CommissionRecord = BookingLink & {
  id: string;
  reference: string;
  status: CommissionStatus | null;
  currency: string;
  accommodation: number | null;
  discount: number | null;
  finalAccommodation: number | null;
  rate: number | null;
  applied: number | null;
  reversed: number | null;
  netEarnings: number | null;
  appliedAt: Timestamp | null;
  note: string | null;
};

export function readCommission(raw: unknown): CommissionRecord {
  const data = record(raw) ?? {};
  return {
    ...readBooking(data),
    id: text(data.id, data.commissionId) ?? "",
    reference: text(data.reference, data.commissionReference) ?? "",
    status: text(data.status) as CommissionStatus | null,
    currency: text(data.currency) ?? "NGN",
    accommodation: amount(
      data.accommodationAmount,
      data.accommodation,
      data.bookedAccommodation,
    ),
    discount: amount(data.propertyFundedDiscount, data.discount),
    finalAccommodation: amount(
      data.finalAccommodationAmount,
      data.finalAccommodation,
      data.commissionableAmount,
    ),
    rate: amount(data.rate, data.ratePercent, data.commissionRate),
    applied: amount(data.appliedAmount, data.applied, data.amount),
    reversed: amount(data.reversedAmount, data.reversed),
    netEarnings: amount(data.netEarnings, data.netAccommodationEarnings),
    appliedAt: text(data.appliedAt, data.createdAt),
    note: text(data.note, data.safeReason),
  };
}

export type PayoutBooking = BookingLink & { amount: number | null };

export type PayoutRecord = {
  id: string;
  reference: string;
  status: PayoutStatus | null;
  currency: string;
  netAmount: number | null;
  eligibleAccommodation: number | null;
  commission: number | null;
  adjustments: number | null;
  bookingCount: number | null;
  initiatedAt: Timestamp | null;
  paidAt: Timestamp | null;
  bankReference: string | null;
  bookings: PayoutBooking[];
  history: FinanceActivity[];
  safeReason: string | null;
  nextAction: string | null;
  issue: { id: string | null; reference: string | null } | null;
};

export function readPayout(raw: unknown): PayoutRecord {
  const data = record(raw) ?? {};
  const breakdown = record(data.breakdown) ?? {};
  const bookings = list(
    data.bookings ?? data.reservations ?? breakdown.bookings,
  ).map((booking) => ({
    ...readBooking(booking),
    amount: amount(booking.amount, booking.netAmount, booking.netEarnings),
  }));
  return {
    id: text(data.id, data.payoutId) ?? "",
    reference: text(data.reference, data.payoutReference) ?? "",
    status: text(data.status) as PayoutStatus | null,
    currency: text(data.currency) ?? "NGN",
    netAmount: amount(data.netAmount, data.amount, breakdown.net),
    eligibleAccommodation: amount(
      breakdown.eligibleAccommodation,
      breakdown.gross,
      data.grossAmount,
    ),
    commission: amount(breakdown.commission, data.commission),
    adjustments: amount(breakdown.adjustments, data.adjustments),
    bookingCount:
      amount(data.bookingCount, data.reservationCount, data.includedBookings) ??
      (bookings.length > 0 ? bookings.length : null),
    initiatedAt: text(
      data.initiatedAt,
      data.heldAt,
      data.createdAt,
      data.scheduledAt,
    ),
    paidAt: text(data.paidAt, data.confirmedAt),
    bankReference: text(data.bankReference, data.transferReference),
    bookings,
    history: readActivities(data.history ?? data.activity ?? data.events),
    safeReason: text(data.safeReason, data.holdReason),
    nextAction: text(data.nextAction),
    issue: linkedIssue(data),
  };
}

export type EligibilityRecord = BookingLink & {
  state: EligibilityState | null;
  currency: string;
  netEarnings: number | null;
  accommodation: string | null;
  stayOutcome: string | null;
  reasons: string[];
  rooms: { name: string; status: string | null }[];
  payoutId: string | null;
  payoutReference: string | null;
  eligibleAt: Timestamp | null;
};

export function readEligibility(raw: unknown): EligibilityRecord {
  const data = record(raw) ?? {};
  const payout = record(data.payout) ?? {};
  return {
    ...readBooking(data),
    reservationId: text(data.reservationId, data.id),
    state: text(
      data.state,
      data.eligibility,
      data.status,
    ) as EligibilityState | null,
    currency: text(data.currency) ?? "NGN",
    netEarnings: amount(data.netEarnings, data.netAmount, data.amount),
    accommodation: text(
      data.accommodationLabel,
      data.offerName,
      data.accommodation,
    ),
    stayOutcome: text(data.stayOutcome, data.outcome, data.stayStatus),
    reasons: strings(data.reasons ?? data.blockers ?? data.conditions),
    rooms: list(data.rooms ?? data.stays).map((room) => ({
      name:
        text(room.name, room.identifier, room.roomName, room.offerName) ?? "",
      status: text(room.status, room.stayStatus),
    })),
    payoutId: text(data.payoutId, payout.id),
    payoutReference: text(data.payoutReference, payout.reference),
    eligibleAt: text(data.eligibleAt, data.eligibleFrom),
  };
}

export type IssueNote = {
  id: string;
  note: string;
  authorName: string | null;
  createdAt: Timestamp | null;
};

export type IssueRecord = BookingLink & {
  id: string;
  reference: string;
  type: string | null;
  summary: string | null;
  detail: string | null;
  status: IssueStatus | null;
  owner: IssueOwner | null;
  currency: string;
  amount: number | null;
  linkedReference: string | null;
  safeReason: string | null;
  nextAction: string | null;
  blocksSettlement: boolean;
  detectedAt: Timestamp | null;
  notes: IssueNote[];
  history: FinanceActivity[];
};

export function readIssue(raw: unknown): IssueRecord {
  const data = record(raw) ?? {};
  return {
    ...readBooking(data),
    id: text(data.id, data.issueId) ?? "",
    reference: text(data.reference, data.issueReference) ?? "",
    type: text(data.type, data.issueType, data.kind),
    summary: text(data.summary, data.title),
    detail: text(data.detail, data.description),
    status: text(data.status) as IssueStatus | null,
    owner: text(data.owner) as IssueOwner | null,
    currency: text(data.currency) ?? "NGN",
    amount: amount(data.affectedAmount, data.amount),
    linkedReference: text(
      data.linkedReference,
      data.linkedRecord,
      data.subjectReference,
    ),
    safeReason: text(data.safeReason),
    nextAction: text(data.nextAction),
    blocksSettlement: data.blocksSettlement === true,
    detectedAt: text(data.detectedAt, data.createdAt, data.raisedAt),
    notes: list(data.notes).map((note, index) => ({
      id: text(note.id) ?? String(index),
      note: text(note.note, note.body, note.text) ?? "",
      authorName: actorName(note),
      createdAt: text(note.createdAt, note.at),
    })),
    history: readActivities(data.history ?? data.activity ?? data.events),
  };
}

export type ReceiptInput = {
  amount: number;
  currency: string;
  method: ReceiptMethod;
  transactionReference?: string;
  note?: string;
};

export type RefundEntitlementInput = {
  reservationId: string;
  basis: RefundBasis;
  amountDue: number;
  retainedAmount?: number;
  reason: string;
  evidenceReference?: string;
};

export type RefundReturnInput = {
  amount: number;
  method: ReceiptMethod;
  reference: string;
  note?: string;
  evidenceReference?: string;
  allocations?: { paymentId: string; amount: number }[];
  accommodationPortion?: number;
  confirmedReturned: true;
};

export type DiscrepancyInput = {
  reportedAmount: number;
  note: string;
  evidenceReference?: string;
};

export type IssueInput = {
  summary: string;
  detail: string;
  affectedAmount?: number;
  reservationId?: string;
  linkedReference?: string;
};

const payment = (paymentId: string) =>
  `finance/payments/${encodeURIComponent(paymentId)}`;
const balance = (reservationId: string) =>
  `finance/balances/${encodeURIComponent(reservationId)}`;
const refund = (refundId: string) =>
  `finance/refunds/${encodeURIComponent(refundId)}`;

export type PaymentQuery = PageQuery &
  FinancePeriod & {
    search?: string;
    source?: FinanceSource;
    status?: string;
    method?: string;
  };

export type BalanceQuery = PageQuery & {
  view?: BalanceView;
  search?: string;
  source?: FinanceSource;
  dueStatus?: DueStatus;
};

export type RefundQuery = PageQuery &
  FinancePeriod & {
    search?: string;
    source?: FinanceSource;
    status?: RefundStatus;
  };

export type CommissionQuery = PageQuery &
  FinancePeriod & { status?: CommissionStatus; search?: string };

export type PayoutQuery = PageQuery &
  FinancePeriod & { status?: PayoutStatus; search?: string };

export type EligibilityQuery = PageQuery & {
  state?: EligibilityState;
  search?: string;
};

export type IssueQuery = PageQuery & {
  status?: IssueStatus;
  owner?: IssueOwner;
  search?: string;
};

export const financeApi = {
  overview: async (propertyId: string, period: FinancePeriod = {}) =>
    readOverview(
      await request<unknown>("finance/overview", {
        propertyId,
        query: period,
      }),
    ),

  operation: (propertyId: string, reference: string) =>
    request<OperationStatus>(
      `finance/operations/${encodeURIComponent(reference)}`,
      { propertyId },
    ),

  payments: async (propertyId: string, query: PaymentQuery = {}) =>
    readPage(
      await request<unknown>("finance/payments", { propertyId, query }),
      readPayment,
    ),

  paymentFilters: async (propertyId: string) =>
    readPaymentFilters(
      await request<unknown>("finance/payments/filters", { propertyId }),
    ),

  payableReservations: async (propertyId: string, search?: string) =>
    readPayables(
      await request<unknown>("finance/payments/reservations", {
        propertyId,
        query: { search },
      }),
    ),

  payment: async (propertyId: string, paymentId: string) =>
    readPayment(await request<unknown>(payment(paymentId), { propertyId })),

  receipt: async (propertyId: string, paymentId: string) =>
    readReceipt(
      await request<unknown>(`${payment(paymentId)}/receipt`, { propertyId }),
    ),

  paymentActivity: async (propertyId: string, paymentId: string) =>
    readActivities(
      await request<unknown>(`${payment(paymentId)}/activity`, {
        propertyId,
      }),
    ),

  previewCorrection: async (
    propertyId: string,
    paymentId: string,
    actualAmount: number,
  ) =>
    readCorrectionPreview(
      await request<unknown>(`${payment(paymentId)}/correction-preview`, {
        method: "POST",
        propertyId,
        body: { actualAmount },
      }),
    ),

  correctPayment: (
    propertyId: string,
    paymentId: string,
    body: {
      actualAmount: number;
      reason: string;
      evidenceReference?: string;
    } & Operation,
  ) =>
    request<Replayable<Loose>>(`${payment(paymentId)}/corrections`, {
      method: "POST",
      propertyId,
      body,
    }),

  reportDiscrepancy: (
    propertyId: string,
    paymentId: string,
    body: DiscrepancyInput,
  ) =>
    request<Loose>(`${payment(paymentId)}/discrepancy-reports`, {
      method: "POST",
      propertyId,
      body,
    }),

  balances: async (propertyId: string, query: BalanceQuery = {}) =>
    readPage(
      await request<unknown>("finance/balances", { propertyId, query }),
      readBalance,
    ),

  balance: async (propertyId: string, reservationId: string) =>
    readBalance(await request<unknown>(balance(reservationId), { propertyId })),

  recordReceipt: async (
    propertyId: string,
    reservationId: string,
    body: ReceiptInput & Operation,
  ) =>
    readReceiptResult(
      await request<unknown>(`${balance(reservationId)}/receipts`, {
        method: "POST",
        propertyId,
        body,
      }),
    ),

  deferBalance: (
    propertyId: string,
    reservationId: string,
    body: { amount: number; dueDate: DateKey; note?: string },
  ) =>
    request<Loose>(`${balance(reservationId)}/deferrals`, {
      method: "POST",
      propertyId,
      body,
    }),

  balanceActivity: async (propertyId: string, reservationId: string) =>
    readActivities(
      await request<unknown>(`${balance(reservationId)}/activity`, {
        propertyId,
      }),
    ),

  refunds: async (propertyId: string, query: RefundQuery = {}) =>
    readPage(
      await request<unknown>("finance/refunds", { propertyId, query }),
      readRefund,
    ),

  refundPolicyPreview: async (
    propertyId: string,
    reservationId: string,
    cancelledAt?: Timestamp,
  ) =>
    readPolicyPreview(
      await request<unknown>("finance/refunds/policy-preview", {
        propertyId,
        query: { reservationId, cancelledAt },
      }),
    ),

  refund: async (propertyId: string, refundId: string) =>
    readRefund(await request<unknown>(refund(refundId), { propertyId })),

  recordEntitlement: async (
    propertyId: string,
    body: RefundEntitlementInput & Operation,
  ) =>
    readRefund(
      await request<unknown>("finance/refunds", {
        method: "POST",
        propertyId,
        body,
      }),
    ),

  recordReturn: (
    propertyId: string,
    refundId: string,
    body: RefundReturnInput & Operation,
  ) =>
    request<Replayable<Loose>>(`${refund(refundId)}/returns`, {
      method: "POST",
      propertyId,
      body,
    }),

  escalateRefund: (propertyId: string, refundId: string, note: string) =>
    request<Loose>(`${refund(refundId)}/escalations`, {
      method: "POST",
      propertyId,
      body: { note },
    }),

  commission: async (propertyId: string, query: CommissionQuery = {}) =>
    readPage(
      await request<unknown>("finance/commission", { propertyId, query }),
      readCommission,
    ),

  commissionRecord: async (propertyId: string, commissionId: string) =>
    readCommission(
      await request<unknown>(
        `finance/commission/${encodeURIComponent(commissionId)}`,
        { propertyId },
      ),
    ),

  payouts: async (propertyId: string, query: PayoutQuery = {}) =>
    readPage(
      await request<unknown>("finance/payouts", { propertyId, query }),
      readPayout,
    ),

  payout: async (propertyId: string, payoutId: string) =>
    readPayout(
      await request<unknown>(
        `finance/payouts/${encodeURIComponent(payoutId)}`,
        { propertyId },
      ),
    ),

  reportPayoutIssue: (propertyId: string, payoutId: string, note: string) =>
    request<Loose>(`finance/payouts/${encodeURIComponent(payoutId)}/issues`, {
      method: "POST",
      propertyId,
      body: { note },
    }),

  eligibility: async (propertyId: string, query: EligibilityQuery = {}) =>
    readPage(
      await request<unknown>("finance/payouts/eligibility", {
        propertyId,
        query,
      }),
      readEligibility,
    ),

  eligibilityRecord: async (propertyId: string, reservationId: string) =>
    readEligibility(
      await request<unknown>(
        `finance/payouts/eligibility/${encodeURIComponent(reservationId)}`,
        { propertyId },
      ),
    ),

  issues: async (propertyId: string, query: IssueQuery = {}) =>
    readPage(
      await request<unknown>("finance/issues", { propertyId, query }),
      readIssue,
    ),

  issue: async (propertyId: string, issueId: string) =>
    readIssue(
      await request<unknown>(`finance/issues/${encodeURIComponent(issueId)}`, {
        propertyId,
      }),
    ),

  addIssueNote: (propertyId: string, issueId: string, note: string) =>
    request<Loose>(`finance/issues/${encodeURIComponent(issueId)}/notes`, {
      method: "POST",
      propertyId,
      body: { note },
    }),

  raiseIssue: async (propertyId: string, body: IssueInput & Operation) =>
    readIssue(
      await request<unknown>("finance/issues", {
        method: "POST",
        propertyId,
        body,
      }),
    ),
};

export const financeKeys = {
  all: (propertyId: string) => ["finance", propertyId] as const,
  overview: (propertyId: string, period: FinancePeriod) =>
    ["finance", propertyId, "overview", period] as const,
  list: (propertyId: string, section: string, query: object) =>
    ["finance", propertyId, section, "list", query] as const,
  detail: (propertyId: string, section: string, id: string) =>
    ["finance", propertyId, section, "detail", id] as const,
  filters: (propertyId: string) =>
    ["finance", propertyId, "payments", "filters"] as const,
  payables: (propertyId: string, search: string) =>
    ["finance", propertyId, "payables", search] as const,
  policyPreview: (propertyId: string, reservationId: string, at: string) =>
    ["finance", propertyId, "policy-preview", reservationId, at] as const,
  operation: (propertyId: string, reference: string) =>
    ["finance", propertyId, "operation", reference] as const,
};
