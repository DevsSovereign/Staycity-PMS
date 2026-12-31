import { request } from "./client";
import type {
  DateKey,
  Operation,
  PageQuery,
  Paginated,
  Replayable,
  Timestamp,
  Undocumented,
} from "./types";

export type OfferKind =
  "HOTEL_ROOM_TYPE" | "SHORTLET_UNIT" | "IDENTICAL_UNIT_POOL";

export type SpaceCondition = "NOT_ASSESSED" | "DIRTY" | "CLEAN" | "READY";

export type SellingState =
  "OCCUPIED" | "VACANT_BLOCKED" | "VACANT_READY" | "VACANT_NOT_READY";

export type SalesChannel = "DIRECT" | "MARKETPLACE" | "BOTH";

export type RestrictionKind =
  | "MIN_STAY"
  | "MAX_STAY"
  | "STOP_SELL"
  | "CLOSED_TO_ARRIVAL"
  | "CLOSED_TO_DEPARTURE";

export type RestrictionSource = "PROPERTY" | "ADMINISTRATION" | "SUBSCRIPTION";

export type BedConfiguration = { type: string; quantity: number };

export type OfferImage = { url: string; position: number };

export type Offer = {
  id: string;
  kind: OfferKind;
  approvedName: string | null;
  internalName: string | null;
  displayName: string | null;
  proposedPublicName: string | null;
  proposedNameStatus: string | null;
  description: string | null;
  approvedQuantity: number | null;
  registered: number;
  remaining: number | null;
  adults: number | null;
  children: number | null;
  maximumGuests: number | null;
  nightlyRate: string | number | null;
  weekendRate: string | number | null;
  currency: string;
  isPooled: boolean;
  amenities: string[];
  images: OfferImage[];
  status?: string;
  isActive?: boolean;
  origin?: string;
  bedConfiguration?: BedConfiguration[];
  minStayNights?: number | null;
  maxStayNights?: number | null;
  stopSell?: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
};

export type SpaceRef = { id: string; identifier: string };

export type Space = {
  id: string;
  identifier: string;
  offerId: string;
  offer?: { id: string; name: string; kind?: OfferKind } | null;
  floor: string | null;
  building: string | null;
  locationNote: string | null;
  internalNotes: string | null;
  condition: SpaceCondition;
  conditionLabel?: string | null;
  occupancy: string | null;
  occupancyLabel?: string | null;
  sellingState: SellingState | null;
  status: string;
  retiredAt?: Timestamp | null;
  retirementReason?: string | null;
  currentBlock?: {
    id: string;
    reference?: string;
    reason: string;
    startDate: DateKey;
    expectedEndDate: DateKey | null;
    status: string;
    isSafetyBlock?: boolean;
  } | null;
  currentStay?: {
    stayId?: string;
    reservationId?: string;
    reference?: string;
    guestName?: string;
    checkInDate: DateKey;
    checkOutDate: DateKey;
  } | null;
  conditionUpdatedAt?: Timestamp | null;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
};

export type InventoryOverviewOffer = {
  offerId: string;
  name: string;
  publicName?: string | null;
  kind?: OfferKind;
  origin?: string;
  status?: string;
  maximumGuests?: number | null;
  registered: number;
  occupied: number;
  ready: number;
  remaining: number | null;
  quantityCapped?: boolean;
};

export type InventoryOverview = {
  date?: DateKey;
  timezone?: string;
  property?: {
    id: string;
    name: string;
    propertyKind: string;
    vocabulary: string;
    operationalReady: boolean;
  };
  counts?: {
    registered: number;
    occupied: number;
    vacantBlocked: number;
    vacantReady: number;
    vacantNotReady: number;
    retired: number;
  };
  housekeeping?: {
    notAssessed: number;
    dirty: number;
    clean: number;
    ready: number;
    openCleaningEntries: number;
    awaitingReassessment: number;
  };
  maintenance?: {
    openIssues: number;
    blockedRooms: number;
    blockedWhileOccupied: number;
  };
  offers?: InventoryOverviewOffer[];
  needingAttention?: Undocumented[];
};

export type RegistrationPreview = {
  identifiers?: string[];
  wouldCreate?: string[];
  taken?: string[];
  alreadyTaken?: string[];
  conflicts?: string[];
  exceedsApproved?: boolean;
  overLimit?: boolean;
  approvedQuantity?: number;
  registered?: number;
  remaining?: number;
};

export type Restriction = {
  id: string;
  offerId: string | null;
  offer?: { id: string; name: string } | null;
  offerName?: string | null;
  kind: RestrictionKind;
  channel: SalesChannel;
  source: RestrictionSource;
  reason: string;
  nights: number | null;
  startDate: DateKey;
  endDate: DateKey;
  status?: string;
  isActive?: boolean;
  note?: string | null;
  createdAt?: Timestamp;
  createdByName?: string | null;
  liftedAt?: Timestamp | null;
};

export type Block = {
  id: string;
  reference: string;
  spaceId: string;
  space?: SpaceRef | null;
  offerId?: string | null;
  offer?: { id: string; name: string } | null;
  issueId?: string | null;
  reason: string;
  startDate: DateKey;
  expectedEndDate: DateKey | null;
  isSafetyBlock: boolean;
  isPrivateUse?: boolean;
  status: string;
  createdAt?: Timestamp;
  releasedAt?: Timestamp | null;
  releaseReason?: string | null;
};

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
  context: Record<string, unknown> | null;
  relatedRecordType: string;
  relatedRecordId: string;
};

export type ActivityQuery = PageQuery & {
  module?: string;
  type?: string;
  category?: string;
  relatedRecordType?: string;
  relatedRecordId?: string;
  from?: DateKey;
  to?: DateKey;
  search?: string;
  sort?: "asc" | "desc";
};

export type OfferInput = {
  kind: OfferKind;
  publicName: string;
  maximumGuests: number;
  nightlyRate: number;
  weekendRate?: number;
  description?: string;
  adults?: number;
  children?: number;
  bedConfiguration?: BedConfiguration[];
  amenities?: string[];
  images?: string[];
  isPooled?: boolean;
};

export type OfferUpdate = Partial<Omit<OfferInput, "kind">> & {
  internalName?: string;
  proposedPublicName?: string;
};

export type ActivationRequirement = {
  key: string;
  label: string;
  met: boolean;
  detail: string | null;
};

export type ActivationChecklist = {
  offerId: string;
  name: string;
  status: string;
  isActive: boolean;
  registered: number | null;
  approvedQuantity: number | null;
  ready: boolean;
  requirements: ActivationRequirement[];
  outstanding: string[];
  managementDeclarationRequired: boolean;
  note: string | null;
};

type Loose = Record<string, unknown>;

const MANAGEMENT_DECLARATION = "managementDeclaration";

function asLoose(value: unknown): Loose {
  return value && typeof value === "object" ? (value as Loose) : {};
}

function optionalText(value: unknown) {
  return typeof value === "string" && value ? value : null;
}

function optionalNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readChecklist(value: unknown): ActivationChecklist {
  const raw = asLoose(value);
  const requirements = (Array.isArray(raw.items) ? raw.items : []).map(
    (item): ActivationRequirement => {
      const row = asLoose(item);
      return {
        key: String(row.key ?? ""),
        label: optionalText(row.label) ?? String(row.key ?? ""),
        met: row.met === true,
        detail: optionalText(row.requirement),
      };
    },
  );
  const unmet = requirements.filter((row) => !row.met);
  const status = optionalText(raw.status) ?? "";
  return {
    offerId: String(raw.offerId ?? ""),
    name: optionalText(raw.name) ?? "",
    status,
    isActive: status === "ACTIVE",
    registered: optionalNumber(raw.registered),
    approvedQuantity: optionalNumber(raw.approvedQuantity),
    ready:
      raw.ready === true ||
      unmet.every((row) => row.key === MANAGEMENT_DECLARATION),
    requirements,
    outstanding: unmet.map((row) => row.key),
    managementDeclarationRequired: unmet.some(
      (row) => row.key === MANAGEMENT_DECLARATION,
    ),
    note: optionalText(raw.note),
  };
}

export type SpaceRegistration = {
  identifiers?: string[];
  range?: { prefix: string; from: number; to: number; padding?: number };
  floor?: string;
  building?: string;
  locationNote?: string;
  internalNotes?: string;
};

export type SpaceUpdate = {
  identifier?: string;
  floor?: string;
  building?: string;
  locationNote?: string;
  internalNotes?: string;
};

export type SpaceQuery = PageQuery & {
  offerId?: string;
  condition?: SpaceCondition;
  occupancy?: string;
  blocked?: boolean;
  sellingState?: SellingState;
  includeRetired?: boolean;
  search?: string;
};

export type PreviewItem = string | Record<string, unknown>;

export type SpaceChangePreview = {
  space: Partial<Space>;
  target?: { id?: string; name?: string } & Record<string, unknown>;
  commitments: PreviewItem[];
  blockers: PreviewItem[];
  canProceed: boolean;
};

export type RestrictionQuery = PageQuery & {
  activeOnly?: boolean;
  offerId?: string;
  kind?: RestrictionKind;
  channel?: SalesChannel;
  source?: RestrictionSource;
};

export type SellingPauseInput = {
  offerId?: string;
  channel: SalesChannel;
  startDate: DateKey;
  endDate: DateKey;
  reason: string;
};

export type RestrictionInput = {
  offerId?: string;
  kind: RestrictionKind;
  startDate: DateKey;
  endDate: DateKey;
  nights?: number;
  reason: string;
};

export type RateConfirmation = {
  nightlyRate?: number;
  weekendRate?: number;
  reason?: string;
};

export type OfferBookingRules = {
  minStayNights?: number;
  maxStayNights?: number;
  stopSell?: boolean;
};

const offer = (offerId: string) =>
  `hms/inventory/offers/${encodeURIComponent(offerId)}`;
const space = (spaceId: string) =>
  `hms/inventory/spaces/${encodeURIComponent(spaceId)}`;

export const inventoryApi = {
  amenities: (propertyId: string) =>
    request<{ amenities: string[] }>("hms/inventory/amenities", { propertyId }),

  overview: (propertyId: string) =>
    request<InventoryOverview>("hms/inventory/overview", { propertyId }),

  offers: (propertyId: string, includeRetired = false) =>
    request<Offer[]>("hms/inventory/offers", {
      propertyId,
      query: { includeRetired },
    }),

  offer: (propertyId: string, offerId: string) =>
    request<Offer>(offer(offerId), { propertyId }),

  createOffer: (propertyId: string, body: OfferInput & Operation) =>
    request<Replayable<Offer>>("hms/inventory/offers", {
      method: "POST",
      propertyId,
      body,
    }),

  updateOffer: (propertyId: string, offerId: string, body: OfferUpdate) =>
    request<Offer>(offer(offerId), {
      method: "PATCH",
      propertyId,
      body,
    }),

  activationChecklist: (propertyId: string, offerId: string) =>
    request<unknown>(`${offer(offerId)}/activation-checklist`, {
      propertyId,
    }).then(readChecklist),

  activate: (
    propertyId: string,
    offerId: string,
    body: { managementDeclaration?: boolean } = {},
  ) =>
    request<Undocumented>(`${offer(offerId)}/activation`, {
      method: "POST",
      propertyId,
      body,
    }),

  deactivate: (propertyId: string, offerId: string, reason: string) =>
    request<Undocumented>(`${offer(offerId)}/deactivation`, {
      method: "POST",
      propertyId,
      body: { reason },
    }),

  retireOffer: (propertyId: string, offerId: string, reason: string) =>
    request<Undocumented>(`${offer(offerId)}/retirement`, {
      method: "POST",
      propertyId,
      body: { reason },
    }),

  previewSpaces: (
    propertyId: string,
    offerId: string,
    body: SpaceRegistration,
  ) =>
    request<RegistrationPreview>(`${offer(offerId)}/spaces/preview`, {
      method: "POST",
      propertyId,
      body,
    }),

  registerSpaces: (
    propertyId: string,
    offerId: string,
    body: SpaceRegistration & Operation,
  ) =>
    request<Replayable<Undocumented>>(`${offer(offerId)}/spaces`, {
      method: "POST",
      propertyId,
      body,
    }),

  spaces: (propertyId: string, query: SpaceQuery = {}) =>
    request<Paginated<Space>>("hms/inventory/spaces", {
      propertyId,
      query,
    }),

  space: (propertyId: string, spaceId: string) =>
    request<Space>(space(spaceId), { propertyId }),

  updateSpace: (propertyId: string, spaceId: string, body: SpaceUpdate) =>
    request<Space>(space(spaceId), {
      method: "PATCH",
      propertyId,
      body,
    }),

  previewReclassification: (
    propertyId: string,
    spaceId: string,
    offerId: string,
  ) =>
    request<SpaceChangePreview>(`${space(spaceId)}/reclassification/preview`, {
      method: "POST",
      propertyId,
      body: { offerId },
    }),

  reclassify: (
    propertyId: string,
    spaceId: string,
    body: { offerId: string; reason: string } & Operation,
  ) =>
    request<Undocumented>(`${space(spaceId)}/reclassification`, {
      method: "POST",
      propertyId,
      body,
    }),

  previewRetirement: (propertyId: string, spaceId: string) =>
    request<SpaceChangePreview>(`${space(spaceId)}/retirement/preview`, {
      method: "POST",
      propertyId,
      body: {},
    }),

  retireSpace: (
    propertyId: string,
    spaceId: string,
    body: { reason: string } & Operation,
  ) =>
    request<Replayable<Undocumented>>(`${space(spaceId)}/retirement`, {
      method: "POST",
      propertyId,
      body,
    }),

  rates: (propertyId: string) =>
    request<Undocumented>("hms/inventory/rates", { propertyId }),

  confirmAllRates: (propertyId: string) =>
    request<Undocumented>("hms/inventory/rates/confirm", {
      method: "POST",
      propertyId,
    }),

  confirmRate: (propertyId: string, offerId: string, body: RateConfirmation) =>
    request<Undocumented>(`${offer(offerId)}/rate-confirmation`, {
      method: "POST",
      propertyId,
      body,
    }),

  updateOfferBookingRules: (
    propertyId: string,
    offerId: string,
    body: OfferBookingRules,
  ) =>
    request<Undocumented>(`${offer(offerId)}/booking-rules`, {
      method: "PATCH",
      propertyId,
      body,
    }),

  restrictions: (propertyId: string, query: RestrictionQuery = {}) =>
    request<Paginated<Restriction>>("hms/inventory/restrictions", {
      propertyId,
      query,
    }),

  pauseSelling: (propertyId: string, body: SellingPauseInput) =>
    request<Undocumented>("hms/inventory/selling-pauses", {
      method: "POST",
      propertyId,
      body,
    }),

  reopenSelling: (propertyId: string, restrictionId: string, note?: string) =>
    request<Undocumented>(
      `hms/inventory/selling-pauses/${encodeURIComponent(restrictionId)}/reopen`,
      { method: "POST", propertyId, body: { note } },
    ),

  addRestriction: (propertyId: string, body: RestrictionInput) =>
    request<Undocumented>("hms/inventory/restrictions", {
      method: "POST",
      propertyId,
      body,
    }),

  liftRestriction: (propertyId: string, restrictionId: string, note?: string) =>
    request<Undocumented>(
      `hms/inventory/restrictions/${encodeURIComponent(restrictionId)}/lift`,
      { method: "POST", propertyId, body: { note } },
    ),
};

export const activityApi = {
  list: (propertyId: string, query: ActivityQuery = {}) =>
    request<Paginated<Activity>>("hms/activities", { propertyId, query }),
};

export const inventoryKeys = {
  all: (propertyId: string) => ["inventory", propertyId] as const,
  overview: (propertyId: string) =>
    ["inventory", propertyId, "overview"] as const,
  offers: (propertyId: string) => ["inventory", propertyId, "offers"] as const,
  offer: (propertyId: string, offerId: string) =>
    ["inventory", propertyId, "offers", offerId] as const,
  spaces: (propertyId: string, query: SpaceQuery) =>
    ["inventory", propertyId, "spaces", query] as const,
  space: (propertyId: string, spaceId: string) =>
    ["inventory", propertyId, "space", spaceId] as const,
  restrictions: (propertyId: string, query: RestrictionQuery) =>
    ["inventory", propertyId, "restrictions", query] as const,
  rates: (propertyId: string) => ["inventory", propertyId, "rates"] as const,
  amenities: (propertyId: string) =>
    ["inventory", propertyId, "amenities"] as const,
  checklist: (propertyId: string, offerId: string) =>
    ["inventory", propertyId, "checklist", offerId] as const,
  activities: (propertyId: string, query: ActivityQuery) =>
    ["inventory", propertyId, "activities", query] as const,
};
