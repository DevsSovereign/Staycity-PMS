import { request } from "./client";
import type {
  DateKey,
  PageQuery,
  Paginated,
  Timestamp,
  Undocumented,
} from "./types";

export type Money = number | string;

export type RateScheduleKind = "STANDARD" | "SPECIAL";

export type RateScheduleInput = {
  offerId: string;
  kind: RateScheduleKind;
  name?: string;
  nightlyRate: number;
  weekendRate?: number;
  startDate: DateKey;
  endDate?: DateKey;
  weekdays?: number[];
  reason?: string;
  replaceOverlapping?: boolean;
};

export type RateSchedule = {
  id: string;
  offerId: string;
  offerName?: string | null;
  kind: RateScheduleKind;
  name: string | null;
  nightlyRate: Money;
  weekendRate?: Money | null;
  currency?: string;
  startDate: DateKey;
  endDate: DateKey | null;
  weekdays?: number[] | null;
  reason?: string | null;
  status?: string | null;
  createdAt?: Timestamp | null;
  createdByName?: string | null;
  createdBy?: { name?: string | null } | null;
  endedAt?: Timestamp | null;
  endReason?: string | null;
  endedReason?: string | null;
  endedByName?: string | null;
};

export type RecordStatus = "scheduled" | "effective" | "ended" | "replaced";

export type RateSource = {
  kind: "SPECIAL_RATE" | "SCHEDULED_RATE" | "STANDARD_RATE";
  id: string | null;
  name: string | null;
};

export type RateCalendarDay = {
  date: DateKey;
  weekend: boolean;
  baseAmount: Money;
  source: RateSource;
  promotion: {
    id: string;
    name: string;
    discountPercent: number;
    discountAmount: Money;
    minimumNights: number | null;
  } | null;
  amount: Money;
};

export type RateCalendarRow = {
  offerId: string;
  offerName: string;
  currency: string;
  status: string;
  days: RateCalendarDay[];
};

export type BookingRules = {
  sameDayBookingAllowed: boolean;
  sameDayCutOffTime: string;
  minimumStayNights: number;
  advanceWindowDays: number;
  timezone: string;
};

export type BookingRulesUpdate = Partial<Omit<BookingRules, "timezone">>;

export type OpeningRateProposal = {
  id?: string;
  nightlyRate: Money;
  weekendRate?: Money | null;
  reason?: string | null;
  status?: string | null;
  submittedAt?: Timestamp | null;
  createdAt?: Timestamp | null;
  submittedByName?: string | null;
  decidedAt?: Timestamp | null;
  reviewedAt?: Timestamp | null;
  reviewNote?: string | null;
  decisionNote?: string | null;
  effectiveFrom?: DateKey | Timestamp | null;
};

export type OpeningRate = {
  offerId: string;
  name: string;
  approvedName: string | null;
  kind: string;
  currency: string;
  nightlyRate: Money;
  weekendRate: Money | null;
  effective: boolean;
  confirmed?: boolean;
  confirmedAt?: Timestamp | null;
  approvedQuantity?: number | null;
  bookingRules: {
    minStayNights: number | null;
    maxStayNights: number | null;
    stopSell: boolean;
  } | null;
  pendingProposal: OpeningRateProposal | null;
};

export type OpeningRates = {
  currency: string;
  confirmed: boolean;
  confirmedAt: Timestamp | null;
  confirmedById: string | null;
  rates: OpeningRate[];
};

export type QuoteInput = {
  offerId: string;
  checkInDate: DateKey;
  checkOutDate: DateKey;
  quantity: number;
  bookedAt?: Timestamp | null;
};

export type QuoteNight = {
  date: DateKey;
  baseAmount: number;
  amount: number;
  discountAmount: number;
  source: RateSource | null;
  promotion: { id?: string; name: string; discountPercent: number } | null;
};

export type QuoteRule = {
  key: string;
  label: string;
  passed: boolean;
  message: string | null;
};

export type Quote = {
  currency: string;
  nights: QuoteNight[];
  baseTotal: number;
  discountTotal: number;
  total: number;
  rules: QuoteRule[];
  bookable: boolean;
};

export type PromotionStatus = "DRAFT" | "SCHEDULED" | "ACTIVE" | "ENDED";

export type PromotionInput = {
  name: string;
  description?: string;
  discountPercent: number;
  bookingStartDate: DateKey;
  bookingEndDate: DateKey;
  stayStartDate: DateKey;
  stayEndDate: DateKey;
  minimumNights?: number | null;
  offerIds: string[];
};

export type PromotionTerms = {
  name: string;
  description?: string | null;
  discountPercent: number;
  bookingStartDate: DateKey;
  bookingEndDate: DateKey;
  stayStartDate: DateKey;
  stayEndDate: DateKey;
  minimumNights: number | null;
  offerIds: string[];
};

export type PromotionRevision = Partial<PromotionTerms> & {
  id?: string;
  version?: number;
  revision?: number;
  reason?: string | null;
  effectiveFrom?: DateKey | Timestamp | null;
  createdAt?: Timestamp | null;
  createdByName?: string | null;
};

export type Promotion = PromotionTerms & {
  id: string;
  reference?: string | null;
  status: PromotionStatus;
  offers?: { id: string; name: string }[] | null;
  version?: number | null;
  publishedAt?: Timestamp | null;
  endedAt?: Timestamp | null;
  endReason?: string | null;
  endedReason?: string | null;
  endedByName?: string | null;
  createdAt?: Timestamp | null;
  createdByName?: string | null;
  revisions?: PromotionRevision[] | null;
  versions?: PromotionRevision[] | null;
};

export type PromotionQuery = PageQuery & {
  status?: PromotionStatus;
  offerId?: string;
};

export type RateActivity = {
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

export type ActivityQuery = PageQuery & {
  module?: string;
  category?: string;
  relatedRecordType?: string;
  relatedRecordId?: string;
  sort?: "asc" | "desc";
};

export type AvailabilityDay = {
  date: DateKey;
  registered: number;
  booked: number;
  held: number;
  blocked: number;
  sellable: number;
  readyNow: number;
  closedTo: ("DIRECT" | "MARKETPLACE")[];
  sellableDirect: number;
  sellableMarketplace: number;
};

export type AvailabilityRow = {
  offerId: string;
  offerName: string;
  days: AvailabilityDay[];
};

export type NightBreakdown = {
  offerId: string;
  offerName: string;
  night: DateKey;
  summary: AvailabilityDay;
  stays: {
    stayId: string;
    reservationId: string;
    reference: string;
    guestName: string;
    reservationStatus: string;
    source: string;
    stayStatus: string;
    room: { id: string; identifier: string } | null;
    checkInDate: DateKey;
    checkOutDate: DateKey;
  }[];
  holds: {
    id: string;
    quantity: number;
    purpose: string;
    expiresAt: Timestamp;
  }[];
  blocks: {
    blockId: string;
    reference: string;
    room: { id: string; identifier: string };
    reason: string;
    startDate: DateKey;
    expectedEndDate: DateKey | null;
    isSafetyBlock: boolean;
    status: string;
  }[];
  restrictions: {
    id: string;
    kind: string;
    channel: string;
    source: string;
    reason: string;
    nights: number | null;
    startDate: DateKey;
    endDate: DateKey;
  }[];
};

export type HoldInput = {
  offerId: string;
  quantity: number;
  checkInDate: DateKey;
  checkOutDate: DateKey;
  purpose?: string;
};

const promotion = (promotionId: string) =>
  `hms/rates/promotions/${encodeURIComponent(promotionId)}`;

export const ratesApi = {
  openingRates: (propertyId: string) =>
    request<OpeningRates>("hms/inventory/rates", { propertyId }),

  schedules: (propertyId: string, offerId?: string) =>
    request<RateSchedule[]>("hms/rates/schedules", {
      propertyId,
      query: { offerId },
    }),

  createSchedule: (propertyId: string, body: RateScheduleInput) =>
    request<RateSchedule>("hms/rates/schedules", {
      method: "POST",
      propertyId,
      body,
    }),

  endSchedule: (propertyId: string, scheduleId: string, reason: string) =>
    request<RateSchedule>(
      `hms/rates/schedules/${encodeURIComponent(scheduleId)}/end`,
      { method: "POST", propertyId, body: { reason } },
    ),

  calendar: (
    propertyId: string,
    from: DateKey,
    to: DateKey,
    offerId?: string,
  ) =>
    request<RateCalendarRow[]>("hms/rates/calendar", {
      propertyId,
      query: { from, to, offerId },
    }),

  bookingRules: (propertyId: string) =>
    request<BookingRules>("hms/rates/booking-rules", { propertyId }),

  updateBookingRules: (propertyId: string, body: BookingRulesUpdate) =>
    request<BookingRules>("hms/rates/booking-rules", {
      method: "PATCH",
      propertyId,
      body,
    }),

  quote: (propertyId: string, body: QuoteInput) =>
    request<Undocumented>("hms/rates/quotes/preview", {
      method: "POST",
      propertyId,
      body,
    }).then(readQuote),

  promotions: (propertyId: string, query: PromotionQuery = {}) =>
    request<Paginated<Promotion>>("hms/rates/promotions", {
      propertyId,
      query,
    }),

  promotion: (propertyId: string, promotionId: string) =>
    request<Promotion>(promotion(promotionId), { propertyId }),

  createPromotion: (propertyId: string, body: PromotionInput) =>
    request<Promotion>("hms/rates/promotions", {
      method: "POST",
      propertyId,
      body,
    }),

  publishPromotion: (propertyId: string, promotionId: string) =>
    request<Promotion>(`${promotion(promotionId)}/publish`, {
      method: "POST",
      propertyId,
    }),

  revisePromotion: (
    propertyId: string,
    promotionId: string,
    body: Partial<PromotionInput> & { reason: string },
  ) =>
    request<Promotion>(promotion(promotionId), {
      method: "PATCH",
      propertyId,
      body,
    }),

  endPromotion: (propertyId: string, promotionId: string, reason: string) =>
    request<Promotion>(`${promotion(promotionId)}/end`, {
      method: "POST",
      propertyId,
      body: { reason },
    }),

  activities: (propertyId: string, query: ActivityQuery) =>
    request<Paginated<RateActivity>>("hms/activities", { propertyId, query }),
};

const recordStatuses: Record<string, RecordStatus> = {
  SCHEDULED: "scheduled",
  UPCOMING: "scheduled",
  PENDING: "scheduled",
  EFFECTIVE: "effective",
  ACTIVE: "effective",
  CURRENT: "effective",
  ENDED: "ended",
  EXPIRED: "ended",
  HISTORICAL: "ended",
  SUPERSEDED: "ended",
  REPLACED: "replaced",
  CANCELLED: "replaced",
};

export function scheduleStatus(
  schedule: RateSchedule,
  today: DateKey,
): RecordStatus {
  const known = schedule.status
    ? recordStatuses[schedule.status.toUpperCase()]
    : undefined;
  if (known) return known;
  if (schedule.endedAt) {
    return schedule.startDate > today ? "replaced" : "ended";
  }
  if (schedule.startDate > today) return "scheduled";
  if (schedule.endDate && schedule.endDate < today) return "ended";
  return "effective";
}

export function scheduleAuthor(schedule: RateSchedule) {
  return schedule.createdByName ?? schedule.createdBy?.name ?? null;
}

export function promotionTerms(
  promotion: Promotion,
  revision?: PromotionRevision,
): PromotionTerms {
  return {
    name: revision?.name ?? promotion.name,
    description: revision?.description ?? promotion.description ?? null,
    discountPercent: Number(
      revision?.discountPercent ?? promotion.discountPercent,
    ),
    bookingStartDate: revision?.bookingStartDate ?? promotion.bookingStartDate,
    bookingEndDate: revision?.bookingEndDate ?? promotion.bookingEndDate,
    stayStartDate: revision?.stayStartDate ?? promotion.stayStartDate,
    stayEndDate: revision?.stayEndDate ?? promotion.stayEndDate,
    minimumNights:
      revision?.minimumNights !== undefined
        ? revision.minimumNights
        : (promotion.minimumNights ?? null),
    offerIds:
      revision?.offerIds ??
      promotion.offerIds ??
      promotion.offers?.map((item) => item.id) ??
      [],
  };
}

export function promotionRevisions(promotion: Promotion) {
  const list = promotion.revisions ?? promotion.versions ?? [];
  return list
    .map((revision, index) => ({
      revision,
      number: revision.version ?? revision.revision ?? index + 1,
    }))
    .sort((a, b) => b.number - a.number);
}

function toNumber(value: unknown) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function pick<T>(record: Undocumented, ...keys: string[]) {
  for (const key of keys) {
    if (record[key] !== undefined && record[key] !== null)
      return record[key] as T;
  }
  return undefined;
}

function readRule(raw: unknown, index: number): QuoteRule {
  const rule = (raw ?? {}) as Undocumented;
  const passed = pick<boolean>(rule, "passed", "ok", "met", "satisfied");
  const status = pick<string>(rule, "status", "result");
  return {
    key: String(pick(rule, "code", "key", "rule") ?? index),
    label: String(pick(rule, "label", "name", "rule", "code") ?? ""),
    passed:
      passed ??
      (status ? !/fail|block|violat|not/i.test(String(status)) : true),
    message: pick<string>(rule, "message", "detail", "reason") ?? null,
  };
}

export function readQuote(raw: Undocumented): Quote {
  const list =
    pick<unknown[]>(raw, "nightly", "breakdown", "lines", "days") ??
    (Array.isArray(raw.nights) ? (raw.nights as unknown[]) : []);
  const nights = list.map((entry) => {
    const night = (entry ?? {}) as Undocumented;
    const baseAmount = toNumber(
      pick(night, "baseAmount", "rate", "nightlyRate", "base"),
    );
    const amount = toNumber(
      pick(night, "amount", "total", "finalAmount") ?? baseAmount,
    );
    const promotion = pick<Undocumented>(night, "promotion", "campaign");
    return {
      date: String(pick(night, "date", "night", "stayDate") ?? ""),
      baseAmount,
      amount,
      discountAmount: toNumber(
        pick(night, "discountAmount", "discount") ??
          promotion?.discountAmount ??
          baseAmount - amount,
      ),
      source: pick<RateSource>(night, "source") ?? null,
      promotion: promotion
        ? {
            id: promotion.id as string | undefined,
            name: String(promotion.name ?? ""),
            discountPercent: toNumber(promotion.discountPercent),
          }
        : null,
    };
  });
  const rules = (
    pick<unknown[]>(raw, "rules", "checks", "ruleChecks", "violations") ?? []
  ).map(readRule);
  const sum = (key: "baseAmount" | "discountAmount" | "amount") =>
    nights.reduce((total, night) => total + night[key], 0);
  const bookable = pick<boolean>(raw, "bookable", "eligible", "allowed");
  return {
    currency: String(pick(raw, "currency") ?? "NGN"),
    nights,
    baseTotal: toNumber(
      pick(raw, "baseTotal", "subtotal", "grossTotal") ?? sum("baseAmount"),
    ),
    discountTotal: toNumber(
      pick(raw, "discountTotal", "totalDiscount", "savings") ??
        sum("discountAmount"),
    ),
    total: toNumber(
      pick(raw, "total", "totalAmount", "accommodationTotal") ?? sum("amount"),
    ),
    rules,
    bookable: bookable ?? rules.every((rule) => rule.passed),
  };
}

export const availabilityApi = {
  range: (propertyId: string, from: DateKey, to: DateKey, offerId?: string) =>
    request<AvailabilityRow[]>("hms/availability", {
      propertyId,
      query: { from, to, offerId },
    }),

  night: (propertyId: string, offerId: string, night: DateKey) =>
    request<NightBreakdown>(
      `hms/availability/${encodeURIComponent(offerId)}/${night}`,
      { propertyId },
    ),

  hold: (propertyId: string, body: HoldInput) =>
    request<{ id: string; expiresAt: Timestamp }>("hms/availability/holds", {
      method: "POST",
      propertyId,
      body,
    }),

  releaseHold: (propertyId: string, holdId: string) =>
    request<Undocumented>(
      `hms/availability/holds/${encodeURIComponent(holdId)}`,
      { method: "DELETE", propertyId },
    ),
};

export const rateKeys = {
  all: (propertyId: string) => ["rates", propertyId] as const,
  openingRates: (propertyId: string) =>
    ["inventory", propertyId, "rates"] as const,
  schedules: (propertyId: string, offerId?: string) =>
    ["rates", propertyId, "schedules", offerId ?? "all"] as const,
  calendar: (
    propertyId: string,
    from: DateKey,
    to: DateKey,
    offerId?: string,
  ) => ["rates", propertyId, "calendar", from, to, offerId ?? "all"] as const,
  bookingRules: (propertyId: string) =>
    ["rates", propertyId, "booking-rules"] as const,
  quote: (propertyId: string, input: QuoteInput) =>
    ["rates", propertyId, "quote", input] as const,
  promotions: (propertyId: string, query: PromotionQuery) =>
    ["rates", propertyId, "promotions", query] as const,
  promotion: (propertyId: string, promotionId: string) =>
    ["rates", propertyId, "promotion", promotionId] as const,
  activities: (propertyId: string, query: ActivityQuery) =>
    ["rates", propertyId, "activities", query] as const,
};

export const availabilityKeys = {
  all: (propertyId: string) => ["availability", propertyId] as const,
  range: (propertyId: string, from: DateKey, to: DateKey, offerId?: string) =>
    ["availability", propertyId, from, to, offerId ?? "all"] as const,
  night: (propertyId: string, offerId: string, night: DateKey) =>
    ["availability", propertyId, "night", offerId, night] as const,
};
