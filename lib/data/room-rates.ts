export const reviewerName = "StayCity Administration";

const verifiedRates: Record<string, number> = {
  "standard-room": 65000,
  "deluxe-room": 85000,
  "executive-suite": 120000,
};

export function getVerifiedRate(roomTypeId: string) {
  return verifiedRates[roomTypeId] ?? 0;
}

export type ProposalStatus = "pending" | "returned" | "rejected" | "approved";

export type RateProposal = {
  amount: number;
  minStay: number;
  submittedAt: string;
  submittedBy: string;
  status: ProposalStatus;
  decidedAt?: string;
  effectiveFrom?: string;
};

export type RateActivityKind =
  "submitted" | "resubmitted" | "returned" | "rejected" | "approved";

export type RateActivity = {
  id: string;
  kind: RateActivityKind;
  at: string;
  by: string;
};

export type RoomTypeRate = {
  confirmed: { minStay: number; at: string; by: string } | null;
  proposal: RateProposal | null;
  activity: RateActivity[];
};

export const emptyRate: RoomTypeRate = {
  confirmed: null,
  proposal: null,
  activity: [],
};

export const proposalStatusLabels: Record<ProposalStatus, string> = {
  pending: "Pending review",
  returned: "Returned for correction",
  rejected: "Rejected",
  approved: "Approved · scheduled",
};

export const activityLabels: Record<RateActivityKind, string> = {
  submitted: "Proposal submitted",
  resubmitted: "Proposal resubmitted",
  returned: "Returned for correction",
  rejected: "Proposal rejected",
  approved: "Proposal approved",
};

export const minStayOptions = [1, 2, 3, 4, 5, 6, 7];

export function formatNaira(amount: number) {
  return `₦${new Intl.NumberFormat("en-US").format(amount)}`;
}

export function formatNights(nights: number) {
  return `${nights} ${nights === 1 ? "night" : "nights"}`;
}

export function decideProposal(amount: number, verified: number) {
  const ratio = verified ? amount / verified : 1;
  if (ratio <= 1.1) return "approved" as const;
  if (ratio <= 1.2) return "returned" as const;
  return "rejected" as const;
}

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "Africa/Lagos",
});

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Africa/Lagos",
});

const longDateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Africa/Lagos",
});

export function formatActivityTime(iso: string) {
  const date = new Date(iso);
  return `${dateFormat.format(date)} at ${timeFormat.format(date).toUpperCase()} WAT`;
}

export function formatEffectiveDate(iso: string, month: "short" | "long") {
  return (month === "long" ? longDateFormat : dateFormat).format(new Date(iso));
}
