import {
  datesBetween,
  rangesLabel,
  seasonAnchor,
  seedAuthor,
} from "./pricing-records";
import { dayLabel, parseKey, shiftDay } from "./restriction-records";

export type PromotionTerms = {
  name: string;
  discount: number;
  roomTypeIds: string[];
  bookingFrom: string;
  bookingTo: string;
  stayFrom: string;
  stayTo: string;
  minNights: number | null;
};

export type PromotionVersion = {
  version: number;
  from: string;
  terms: PromotionTerms;
  createdBy: string;
  createdAt: string;
};

export type PromotionActivity = { label: string; at: string; by: string };

export type PromotionRecord = {
  reference: string;
  draft: boolean;
  activatedAt?: string;
  ended?: { at: string; on: string; by: string; reason: string };
  versions: PromotionVersion[];
  activity: PromotionActivity[];
  createdBy: string;
  createdAt: string;
};

export type PromotionDraft = PromotionTerms & { editing?: string };

export type PromotionState = "draft" | "scheduled" | "active" | "ended";

export const promotionStateLabels: Record<PromotionState, string> = {
  draft: "Draft",
  scheduled: "Scheduled",
  active: "Active",
  ended: "Ended",
};

export const promotionStateTones = {
  draft: "gray",
  scheduled: "blue",
  active: "green",
  ended: "gray",
} as const;

export const promotionStateOrder: Record<PromotionState, number> = {
  active: 0,
  scheduled: 1,
  draft: 2,
  ended: 3,
};

function stamp(today: string, offset: number, time: string) {
  const [year, month, day] = shiftDay(today, offset).split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(year, month - 1, day, hours, minutes).toISOString();
}

function seed(
  today: string,
  reference: string,
  terms: PromotionTerms,
  createdOffset: number,
  draft = false,
): PromotionRecord {
  const createdAt = stamp(today, createdOffset, "10:15");
  return {
    reference,
    draft,
    activatedAt: draft ? undefined : createdAt,
    versions: [
      {
        version: 1,
        from: terms.bookingFrom,
        terms,
        createdBy: seedAuthor,
        createdAt,
      },
    ],
    activity: [
      {
        label: draft
          ? "Draft saved"
          : terms.bookingFrom > shiftDay(today, createdOffset)
            ? "Promotion scheduled"
            : "Promotion activated",
        at: createdAt,
        by: seedAuthor,
      },
    ],
    createdBy: seedAuthor,
    createdAt,
  };
}

export function getPromotionSeeds(today: string): PromotionRecord[] {
  const friday = seasonAnchor(today);
  return [
    seed(
      today,
      "PROM-005",
      {
        name: "Festive stay",
        discount: 10,
        roomTypeIds: ["deluxe-room"],
        bookingFrom: shiftDay(today, -10),
        bookingTo: shiftDay(friday, 2),
        stayFrom: shiftDay(today, -10),
        stayTo: shiftDay(friday, 13),
        minNights: 2,
      },
      -12,
    ),
    seed(
      today,
      "PROM-006",
      {
        name: "Weekend escape",
        discount: 15,
        roomTypeIds: ["deluxe-room"],
        bookingFrom: shiftDay(today, -6),
        bookingTo: shiftDay(friday, 2),
        stayFrom: friday,
        stayTo: shiftDay(friday, 1),
        minNights: 3,
      },
      -7,
    ),
    seed(
      today,
      "PROM-007",
      {
        name: "New Year escape",
        discount: 12,
        roomTypeIds: ["standard-room", "deluxe-room"],
        bookingFrom: shiftDay(today, 1),
        bookingTo: shiftDay(friday, 13),
        stayFrom: shiftDay(friday, 10),
        stayTo: shiftDay(friday, 17),
        minNights: 2,
      },
      -2,
    ),
    seed(
      today,
      "PROM-004",
      {
        name: "January preview",
        discount: 10,
        roomTypeIds: ["executive-suite"],
        bookingFrom: shiftDay(friday, 14),
        bookingTo: shiftDay(friday, 44),
        stayFrom: shiftDay(friday, 14),
        stayTo: shiftDay(friday, 44),
        minNights: null,
      },
      -3,
      true,
    ),
  ];
}

export function versionAt(promotion: PromotionRecord, asOf: string) {
  const sorted = [...promotion.versions].sort((a, b) => a.version - b.version);
  return (
    [...sorted].reverse().find((version) => version.from <= asOf) ?? sorted[0]
  );
}

export function nextVersion(promotion: PromotionRecord, asOf: string) {
  return [...promotion.versions]
    .sort((a, b) => a.version - b.version)
    .find((version) => version.from > asOf && version.version > 1);
}

export function promotionState(
  promotion: PromotionRecord,
  asOf: string,
): PromotionState {
  if (promotion.draft) return "draft";
  if (promotion.ended && promotion.ended.on <= asOf) return "ended";
  const terms = versionAt(promotion, asOf).terms;
  if (asOf < promotion.versions[0].terms.bookingFrom) return "scheduled";
  if (asOf > terms.bookingTo) return "ended";
  return "active";
}

export type VersionState =
  "scheduled" | "effective" | "superseded" | "cancelled";

export const versionStateLabels: Record<VersionState, string> = {
  scheduled: "Scheduled",
  effective: "Effective",
  superseded: "Superseded",
  cancelled: "Cancelled",
};

export function versionState(
  promotion: PromotionRecord,
  version: PromotionVersion,
  asOf: string,
): VersionState {
  const current = versionAt(promotion, asOf);
  const ended = promotion.ended;
  if (version.version === current.version) return "effective";
  if (version.version < current.version) return "superseded";
  return ended ? "cancelled" : "scheduled";
}

export function windowLabel(from: string, to: string) {
  return from === to
    ? dayLabel(from)
    : rangesLabel(datesBetween(from, shiftDay(to, 1)));
}

export function fullWindowLabel(from: string, to: string) {
  const a = parseKey(from);
  const b = parseKey(to);
  if (from === to) return `${dayLabel(from)} ${a.getFullYear()}`;
  if (a.getFullYear() !== b.getFullYear())
    return `${dayLabel(from)} ${a.getFullYear()} – ${dayLabel(to)} ${b.getFullYear()}`;
  return `${windowLabel(from, to)} ${b.getFullYear()}`;
}

export function minNightsLabel(minNights: number | null) {
  return minNights
    ? `${minNights} ${minNights === 1 ? "night" : "nights"} per room`
    : "No minimum";
}

export function discountOn(rate: number, discount: number) {
  return Math.round((rate * discount) / 100);
}

export function promotionsForBooking(
  promotions: PromotionRecord[],
  bookingDate: string,
  roomTypeId: string,
) {
  return promotions
    .filter((promotion) => !promotion.draft)
    .filter((promotion) => !promotion.ended || promotion.ended.on > bookingDate)
    .map((promotion) => ({
      promotion,
      terms: versionAt(promotion, bookingDate).terms,
    }))
    .filter(
      ({ terms }) =>
        terms.bookingFrom <= bookingDate &&
        terms.bookingTo >= bookingDate &&
        terms.roomTypeIds.includes(roomTypeId),
    );
}

export function eligibleOnNight(
  terms: PromotionTerms,
  night: string,
  stayNights: number,
) {
  return (
    night >= terms.stayFrom &&
    night <= terms.stayTo &&
    stayNights >= (terms.minNights ?? 1)
  );
}

export function exampleBooking(terms: PromotionTerms) {
  const candidate = shiftDay(terms.bookingFrom, 5);
  const booking = [candidate, terms.bookingTo, terms.stayFrom].sort()[0];
  const checkIn = terms.stayFrom < booking ? booking : terms.stayFrom;
  return {
    booking,
    checkIn,
    checkOut: shiftDay(checkIn, Math.max(terms.minNights ?? 1, 1)),
  };
}
