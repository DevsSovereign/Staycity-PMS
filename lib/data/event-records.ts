import type { Reservation } from "./reservations";

export const recordTabs = [
  { id: "cancellations", label: "Cancellations" },
  { id: "no-shows", label: "No-shows" },
] as const;

export type RecordTabId = (typeof recordTabs)[number]["id"];

export const refundStatuses = [
  { value: "no-payment-received", label: "No payment received" },
  { value: "review-required", label: "Review required" },
  { value: "refund-pending", label: "Refund pending" },
  { value: "refunded", label: "Refunded" },
] as const;

export const paymentOutcomes = [
  { value: "deposit-on-record", label: "Deposit on record" },
  { value: "no-refund-due", label: "No refund due" },
  { value: "review-required", label: "Review required" },
  { value: "no-payment-received", label: "No payment received" },
] as const;

export type RefundStatus = (typeof refundStatuses)[number]["value"];
export type PaymentOutcome = (typeof paymentOutcomes)[number]["value"];

type BaseRecord = {
  reference: string;
  guest: string;
  roomType: Reservation["roomType"];
  scheduledArrival: string;
  eventAt: string;
  bookingSource: Reservation["bookingSource"];
};

export type CancellationRecord = BaseRecord & {
  requestedBy: string;
  refundStatus: RefundStatus;
};

export type NoShowRecord = BaseRecord & {
  reinstated: boolean;
  paymentOutcome: PaymentOutcome;
};

export const defaultEventWindow = { start: "2026-11-24", end: "2026-12-06" };

const cancellations: CancellationRecord[] = [
  {
    reference: "RES-1048",
    guest: "Temi Adesina",
    roomType: "standard-queen",
    scheduledArrival: "2026-12-06",
    eventAt: "2026-12-04T11:05",
    requestedBy: "Guest",
    bookingSource: "website",
    refundStatus: "no-payment-received",
  },
  {
    reference: "RES-1036",
    guest: "Grace Nwosu",
    roomType: "deluxe-king",
    scheduledArrival: "2026-12-04",
    eventAt: "2026-12-01T14:15",
    requestedBy: "Guest",
    bookingSource: "phone",
    refundStatus: "review-required",
  },
  {
    reference: "RES-1039",
    guest: "Bola Ibrahim",
    roomType: "executive-suite",
    scheduledArrival: "2026-12-05",
    eventAt: "2026-12-01T09:15",
    requestedBy: "Guest",
    bookingSource: "marketplace",
    refundStatus: "refund-pending",
  },
  {
    reference: "RES-1035",
    guest: "Emeka Obi",
    roomType: "deluxe-king",
    scheduledArrival: "2026-12-01",
    eventAt: "2026-11-28T16:10",
    requestedBy: "Property Manager",
    bookingSource: "marketplace",
    refundStatus: "refunded",
  },
  {
    reference: "RES-1033",
    guest: "Amaka Eze",
    roomType: "standard-queen",
    scheduledArrival: "2026-11-29",
    eventAt: "2026-11-25T10:40",
    requestedBy: "Guest",
    bookingSource: "phone",
    refundStatus: "no-payment-received",
  },
];

const noShows: NoShowRecord[] = [
  {
    reference: "RES-1047",
    guest: "Kemi Ajayi",
    roomType: "deluxe-king",
    scheduledArrival: "2026-12-04",
    eventAt: "2026-12-05T00:10",
    reinstated: true,
    bookingSource: "phone",
    paymentOutcome: "deposit-on-record",
  },
  {
    reference: "RES-1037",
    guest: "Femi Ajayi",
    roomType: "standard-queen",
    scheduledArrival: "2026-11-30",
    eventAt: "2026-12-01T00:20",
    reinstated: false,
    bookingSource: "marketplace",
    paymentOutcome: "no-refund-due",
  },
  {
    reference: "RES-1034",
    guest: "Aisha Musa",
    roomType: "deluxe-king",
    scheduledArrival: "2026-11-27",
    eventAt: "2026-11-28T00:15",
    reinstated: false,
    bookingSource: "website",
    paymentOutcome: "review-required",
  },
  {
    reference: "RES-1032",
    guest: "David Okafor",
    roomType: "standard-queen",
    scheduledArrival: "2026-11-25",
    eventAt: "2026-11-26T00:25",
    reinstated: false,
    bookingSource: "phone",
    paymentOutcome: "no-payment-received",
  },
];

const recordsByProperty: Record<
  string,
  { cancellations: CancellationRecord[]; noShows: NoShowRecord[] }
> = {
  "oceanview-apartments": { cancellations, noShows },
};

export function getEventRecords(propertyId: string) {
  return recordsByProperty[propertyId] ?? { cancellations: [], noShows: [] };
}
