import { request } from "./client";
import type { DateKey, OperationStatus, Timestamp } from "./types";

export type SetupProgress = {
  property: {
    id: string;
    name: string;
    setupStatus: string;
    publishedAt: Timestamp | null;
  };
  inventory: {
    approved: number;
    registered: number;
    remaining: number;
    byOffer: {
      offerId: string;
      name: string;
      kind: string;
      approvedQuantity: number;
      registered: number;
      remaining: number;
    }[];
  };
  assessments: {
    total: number;
    assessed: number;
    outstanding: number;
    complete: boolean;
  };
  readyForPublication: boolean;
};

export type ResponsibleParty = "PMS_STAFF" | "HOST" | "ADMINISTRATION";

export type Requirement = {
  code: string;
  label: string;
  status: string;
  responsibleParty: ResponsibleParty | string;
  destination: string;
  nextAction: string | null;
};

export type ReadinessArea = {
  code: string;
  name: string;
  status: string;
  progress: number;
  requirements: Requirement[];
  outstanding: Requirement[];
};

export type SetupReadiness = {
  property: {
    id: string;
    reference: string;
    name: string;
    setupStatus: string;
    publicationStatus: string;
  };
  overallProgress: number;
  status: string;
  areas: ReadinessArea[];
  outstanding: Requirement[];
  recommendedNextStep: Requirement | null;
  readyToPublish: boolean;
};

export type Publication = {
  publicationStatus: string;
  published: boolean;
  bookingEligible: boolean;
  restriction: unknown;
  liveListing: unknown;
  firstPublishedAt: Timestamp | null;
  initialSetupCompletedAt: Timestamp | null;
  dashboardStage: "SETUP" | "OPERATIONS";
  finalChecks: Requirement[];
  blockers: Requirement[];
  recommendedNextStep: Requirement | null;
  overallProgress: number;
  attempts: number;
  lastFailure: { message?: string } | string | null;
  banner: unknown;
  history: unknown[];
};

export type SetupRecords = {
  terms: {
    currency: string;
    fees: TermsCharge[];
    taxes: TermsCharge[];
    depositRequired: boolean;
    depositPolicy: string | null;
    cancellationPolicy: string;
    checkInTime: string;
    checkOutTime: string;
    confirmedAt: Timestamp | null;
  } | null;
  openingCalendar: {
    openingDate: Timestamp;
    closingDate: Timestamp | null;
    note: string | null;
    confirmedAt: Timestamp | null;
  } | null;
};

export type OpeningCalendarInput = {
  openingDate: DateKey;
  closingDate: DateKey | null;
  note?: string;
  confirm: true;
};

export type TermsCharge = {
  name: string;
  basis: "FIXED" | "PERCENTAGE";
  value: number;
  appliesTo: "PER_STAY" | "PER_NIGHT" | "PER_GUEST";
};

export type TermsInput = {
  currency?: string;
  fees: TermsCharge[];
  taxes: TermsCharge[];
  depositRequired: boolean;
  depositPolicy?: string;
  cancellationPolicy: string;
  checkInTime: string;
  checkOutTime: string;
  confirm: boolean;
};

export type ChargeBasis = "FIXED" | "PERCENTAGE";

export type ChargeAppliesTo =
  "PER_STAY" | "PER_NIGHT" | "PER_GUEST" | "PER_GUEST_PER_NIGHT";

export type ChargeCollection = "PAY_NOW" | "PAY_AT_PROPERTY";

export type PropertyChargeInput = {
  name: string;
  basis: ChargeBasis;
  amount: number;
  appliesTo: ChargeAppliesTo;
  collection: ChargeCollection;
};

export type PropertyCharge = {
  id: string;
  name: string;
  basis: string;
  amount: number | null;
  appliesTo: string;
  collection: string;
  status: string | null;
};

export type PropertyCharges = {
  declaration: string | null;
  declaredAt: Timestamp | null;
  declaredByName: string | null;
  declarationValid: boolean;
  effective: PropertyCharge[];
  pendingReview: PropertyCharge[];
};

type Loose = Record<string, unknown>;

function readCharge(value: unknown): PropertyCharge {
  const raw = (value && typeof value === "object" ? value : {}) as Loose;
  const str = (key: string) =>
    typeof raw[key] === "string" ? (raw[key] as string) : "";
  const amount = Number(raw.amount ?? raw.value);
  return {
    id: str("id"),
    name: str("name"),
    basis: str("basis"),
    amount: Number.isFinite(amount) ? amount : null,
    appliesTo: str("appliesTo"),
    collection: str("collection"),
    status: str("status") || null,
  };
}

function readCharges(value: unknown): PropertyCharges {
  const raw = (value && typeof value === "object" ? value : {}) as Loose;
  const list = (key: string) =>
    Array.isArray(raw[key]) ? (raw[key] as unknown[]).map(readCharge) : [];
  const str = (key: string) =>
    typeof raw[key] === "string" ? (raw[key] as string) : null;
  return {
    declaration: str("declaration"),
    declaredAt: str("declaredAt"),
    declaredByName: str("declaredByName"),
    declarationValid: raw.declarationValid === true,
    effective: list("effective"),
    pendingReview: list("pendingReview"),
  };
}

export const setupApi = {
  readiness: (propertyId: string) =>
    request<SetupReadiness>("hms/setup/readiness", { propertyId }),

  publication: (propertyId: string) =>
    request<Publication>("hms/publication", { propertyId }),

  records: (propertyId: string) =>
    request<SetupRecords>("hms/setup/records", { propertyId }),

  progress: (propertyId: string) =>
    request<SetupProgress>("hms/setup/progress", { propertyId }),

  confirmOpeningCalendar: (propertyId: string, body: OpeningCalendarInput) =>
    request<unknown>("hms/setup/opening-calendar", {
      method: "PUT",
      propertyId,
      body,
    }),

  saveTerms: (propertyId: string, body: TermsInput) =>
    request<unknown>("hms/setup/terms", { method: "PUT", propertyId, body }),

  charges: (propertyId: string) =>
    request<unknown>("hms/setup/charges", { propertyId }).then(readCharges),

  addCharge: (propertyId: string, body: PropertyChargeInput) =>
    request<unknown>("hms/setup/charges", {
      method: "POST",
      propertyId,
      body,
    }),

  confirmCharges: (propertyId: string) =>
    request<unknown>("hms/setup/charges/confirm", {
      method: "POST",
      propertyId,
    }),

  declareNoCharges: (propertyId: string) =>
    request<unknown>("hms/setup/charges/declare-none", {
      method: "POST",
      propertyId,
    }),

  retryPublication: (propertyId: string) =>
    request<unknown>("hms/publication/retry", { method: "POST", propertyId }),

  dismissPublicationBanner: (propertyId: string, publicationEventId: string) =>
    request<unknown>("hms/publication/banner/dismiss", {
      method: "POST",
      propertyId,
      body: { publicationEventId },
    }),

  operation: (propertyId: string, reference: string) =>
    request<OperationStatus>(
      `hms/operations/${encodeURIComponent(reference)}`,
      { propertyId },
    ),
};

export const setupKeys = {
  progress: (propertyId: string) => ["setup", propertyId, "progress"] as const,
  readiness: (propertyId: string) =>
    ["setup", propertyId, "readiness"] as const,
  publication: (propertyId: string) =>
    ["setup", propertyId, "publication"] as const,
  records: (propertyId: string) => ["setup", propertyId, "records"] as const,
  charges: (propertyId: string) => ["setup", propertyId, "charges"] as const,
};
