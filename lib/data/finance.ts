export type FinanceSource = "Direct" | "Marketplace";
export type StayStatusLabel = "Checked out" | "In-house" | "Confirmed" | "Cancelled";
export type DueStatus = "Overdue" | "Not yet due" | "Due now";
export type PaymentMethod = "Cash" | "Transfer" | "Card" | "POS";
export type PaymentStatus =
  | "Received"
  | "Succeeded"
  | "Needs review"
  | "Processing"
  | "Failed"
  | "Corrected";
export type RefundStatus =
  | "Refund due"
  | "Processing"
  | "Pending approval"
  | "Completed"
  | "Failed";
export type CommissionStatus = "Applied" | "Reversed" | "Part reversed";
export type PayoutStatus = "Paid" | "Processing" | "Held" | "Failed";
export type EligibilityStatus = "Eligible" | "Not yet eligible";
export type IssueStatus =
  | "Under review"
  | "Action required"
  | "Resolved";
export type IssueType =
  | "Payment / booking mismatch"
  | "Payout destination held"
  | "High-value refund"
  | "Payout transfer failed"
  | "Receipt correction reported"
  | "Central financial adjustment"
  | "Payment dispute";

export type FinanceActivity = {
  id: string;
  label: string;
  meta: string;
  tone?: "success" | "warning" | "info" | "neutral";
};

export type OutstandingBalance = {
  id: string;
  reservation: string;
  guest: string;
  source: FinanceSource;
  stayStatus: StayStatusLabel;
  outstanding: number;
  dueNow: number;
  dueDate: string | null;
  dueStatus: DueStatus;
  totalCharges: number;
  paymentsReceived: number;
  room?: string;
  checkOutAt?: string | null;
  deferredUntil?: string | null;
  activities: FinanceActivity[];
};

export type PaymentRecord = {
  id: string;
  guest: string;
  reservation: string;
  source: FinanceSource;
  method: PaymentMethod;
  amount: number;
  date: string;
  status: PaymentStatus;
  originalAmount?: number;
  correctionAmount?: number;
  correctionReference?: string;
  note?: string;
  reference?: string;
  provider?: string;
  providerReference?: string;
  recordedBy?: string;
  receivedAt?: string;
  collector?: string;
  stayStatus?: string;
  reservationStatus?: string;
  outstandingBalance?: number;
  issueReference?: string;
  detailKind?: "direct" | "marketplace" | "processing" | "review";
  amountCaption?: string;
  alertTitle?: string;
  alertBody?: string;
  activities: FinanceActivity[];
};

export type RefundRecord = {
  id: string;
  guest: string;
  reservation: string;
  source: FinanceSource;
  amount: number;
  status: RefundStatus;
  updated: string;
  stayStatus?: StayStatusLabel;
  originalReceipt?: string;
  originalAmount?: number;
  retainedCharge?: number;
  amountReturned?: number | null;
  policyNote?: string;
  calculationNotes?: string[];
  issueReference?: string;
  activities: FinanceActivity[];
};

export type CommissionRecord = {
  id: string;
  reservation: string;
  guest: string;
  accommodation: number;
  rate: number;
  applied: number;
  reversed: number;
  status: CommissionStatus;
  discount?: number;
  finalAccommodation?: number;
  netEarnings?: number;
};

export type PayoutRecord = {
  id: string;
  initiated: string;
  includedBookings: number;
  netTransfer: number;
  status: PayoutStatus;
  eligibleAccommodation?: number;
  commission?: number;
  adjustments?: number;
  reservations?: Array<{ reference: string; amount: number }>;
  bankReference?: string;
  paidAt?: string;
  issueReference?: string;
  activities: FinanceActivity[];
};

export type EarningsEligibility = {
  id: string;
  reservation: string;
  guest: string;
  accommodationLabel: string;
  netEarnings: number;
  stayOutcome: string;
  eligibility: EligibilityStatus;
  rooms?: Array<{ name: string; status: string }>;
  stayDetails?: Record<string, string>;
  financialOutcome?: Record<string, string | number>;
  info?: string;
};

export type FinancialIssue = {
  id: string;
  type: IssueType;
  linkedRecord: string;
  amount: number;
  responsible: string;
  status: IssueStatus;
  detected: string;
  detail?: string;
  providerOutcome?: string;
  reservation?: string;
  reason?: string;
  impact?: Record<string, string | number>;
  activities: FinanceActivity[];
  primaryActionLabel?: string;
  primaryActionHref?: string;
};

const outstandingSeed: OutstandingBalance[] = [
  {
    id: "ob-1056",
    reservation: "RES-1056",
    guest: "Sophia Lee",
    source: "Direct",
    stayStatus: "Checked out",
    outstanding: 40000,
    dueNow: 40000,
    dueDate: "2026-12-10",
    dueStatus: "Overdue",
    totalCharges: 120000,
    paymentsReceived: 80000,
    room: "Room 204 · Deluxe King",
    checkOutAt: "2026-12-10T11:05:00",
    activities: [
      {
        id: "a1",
        label: "Guest checked out",
        meta: "10 Dec 2026 · Front desk",
        tone: "warning",
      },
      {
        id: "a2",
        label: "Partial payment recorded · ₦80,000",
        meta: "9 Dec 2026 · Adeyemi John",
        tone: "info",
      },
    ],
  },
  {
    id: "ob-1058",
    reservation: "RES-1058",
    guest: "Sophia Lee",
    source: "Direct",
    stayStatus: "Checked out",
    outstanding: 40000,
    dueNow: 40000,
    dueDate: "2026-12-11",
    dueStatus: "Overdue",
    totalCharges: 100000,
    paymentsReceived: 60000,
    room: "Standard Queen · Room 105",
    checkOutAt: "2026-12-11T10:40:00",
    activities: [],
  },
  {
    id: "ob-1059",
    reservation: "RES-1059",
    guest: "Tolu Adeyemi",
    source: "Direct",
    stayStatus: "In-house",
    outstanding: 60000,
    dueNow: 60000,
    dueDate: "2026-12-12",
    dueStatus: "Due now",
    totalCharges: 100000,
    paymentsReceived: 40000,
    room: "Deluxe King · Room 210",
    activities: [
      {
        id: "a1",
        label: "Payment recorded · ₦40,000",
        meta: "11 Dec 2026 · Front desk",
        tone: "success",
      },
    ],
  },
  {
    id: "ob-1067",
    reservation: "RES-1067",
    guest: "Amina Yusuf",
    source: "Marketplace",
    stayStatus: "Confirmed",
    outstanding: 157200,
    dueNow: 0,
    dueDate: "2026-12-14",
    dueStatus: "Not yet due",
    totalCharges: 232200,
    paymentsReceived: 75000,
    deferredUntil: "2026-12-14",
    activities: [
      {
        id: "a1",
        label: "Payment deferred",
        meta: "11 Dec 2026 · Adeyemi John",
        tone: "info",
      },
      {
        id: "a2",
        label: "Payment recorded · ₦75,000",
        meta: "10 Dec 2026 · Adeyemi John",
        tone: "success",
      },
    ],
  },
  {
    id: "ob-1030",
    reservation: "RES-1030",
    guest: "Chidi Okonkwo",
    source: "Direct",
    stayStatus: "Checked out",
    outstanding: 55000,
    dueNow: 55000,
    dueDate: "2026-12-08",
    dueStatus: "Overdue",
    totalCharges: 95000,
    paymentsReceived: 40000,
    room: "Standard Queen · Room 102",
    checkOutAt: "2026-12-08T12:10:00",
    activities: [],
  },
  {
    id: "ob-1041",
    reservation: "RES-1041",
    guest: "Grace Williams",
    source: "Marketplace",
    stayStatus: "Confirmed",
    outstanding: 72800,
    dueNow: 0,
    dueDate: "2026-12-18",
    dueStatus: "Not yet due",
    totalCharges: 120000,
    paymentsReceived: 47200,
    activities: [],
  },
];

const paymentsSeed: PaymentRecord[] = [
  {
    id: "PAY-01182",
    guest: "Emily Carter",
    reservation: "RES-1047",
    source: "Marketplace",
    method: "Card",
    amount: 180000,
    date: "2026-12-11",
    status: "Succeeded",
    detailKind: "marketplace",
    collector: "StayCity",
    provider: "Paystack",
    providerReference: "PST-01182",
    receivedAt: "11 Dec 2026 · 8:50 am",
    reservationStatus: "Checked out",
    amountCaption: "Verified payment · Collected through StayCity",
    alertTitle: "Marketplace payment",
    alertBody:
      "Provider-verified payment. Property staff cannot edit this receipt or execute a platform refund.",
    activities: [
      {
        id: "p1",
        label: "Payment verified",
        meta: "11 Dec 2026 · Marketplace",
        tone: "success",
      },
    ],
  },
  {
    id: "PAY-01181",
    guest: "Grace Williams",
    reservation: "RES-1054",
    source: "Marketplace",
    method: "Card",
    amount: 220000,
    date: "2026-12-11",
    status: "Succeeded",
    detailKind: "marketplace",
    collector: "StayCity",
    provider: "Paystack",
    providerReference: "PST-01181",
    receivedAt: "11 Dec 2026 · 8:50 am",
    reservationStatus: "Checked out",
    amountCaption: "Verified payment · Collected through StayCity",
    alertTitle: "Marketplace payment",
    alertBody:
      "Provider-verified payment. Property staff cannot edit this receipt or execute a platform refund.",
    activities: [],
  },
  {
    id: "PAY-01180",
    guest: "David Wilson",
    reservation: "RES-1055",
    source: "Direct",
    method: "Cash",
    amount: 50000,
    date: "2026-12-10",
    status: "Received",
    detailKind: "direct",
    reference: "CR-1055-01",
    recordedBy: "Front Desk",
    receivedAt: "10 Dec 2026 · 7:20 pm",
    stayStatus: "In-house",
    outstandingBalance: 0,
    amountCaption:
      "Recorded amount received · Received by the property · recorded manually",
    alertTitle: "Local payment record",
    alertBody:
      "This is a record of money received by the property. It is not a StayCity-processed transaction.",
    activities: [
      {
        id: "p1",
        label: "Original receipt recorded",
        meta: "Front Desk · ₦50,000 · 10 Dec",
        tone: "success",
      },
    ],
  },
  {
    id: "PAY-01176",
    guest: "Pending guest",
    reservation: "Not created",
    source: "Marketplace",
    method: "Transfer",
    amount: 90000,
    date: "2026-12-10",
    status: "Processing",
    detailKind: "processing",
    collector: "StayCity",
    providerReference: "PST-01176",
    receivedAt: "10 Dec 2026 · 9:32 am",
    amountCaption: "Attempted amount · Not included in received payments",
    alertTitle: "Payment outcome pending",
    alertBody:
      "A confirmed reservation has not been created. StayCity is verifying the transaction. Do not manually mark this payment as received.",
    activities: [
      {
        id: "p1",
        label: "Payment initiated",
        meta: "10 Dec 2026 · 9:30 am",
        tone: "info",
      },
      {
        id: "p2",
        label: "Verification pending",
        meta: "Latest · verified provider status",
        tone: "warning",
      },
    ],
  },
  {
    id: "PAY-01162",
    guest: "Nana Adebayo",
    reservation: "RES-1071",
    source: "Direct",
    method: "Transfer",
    amount: 150000,
    date: "2026-12-09",
    status: "Received",
    detailKind: "direct",
    reference: "TRF-1071-09",
    recordedBy: "Front Desk",
    receivedAt: "09 Dec 2026 · 2:15 pm",
    stayStatus: "Cancelled",
    outstandingBalance: 0,
    amountCaption: "Recorded amount received · Received by the property",
    alertTitle: "Local payment record",
    alertBody:
      "This is a record of money received by the property. It is not a StayCity-processed transaction.",
    activities: [],
  },
  {
    id: "PAY-01158",
    guest: "Olivia Taylor",
    reservation: "RES-1070",
    source: "Marketplace",
    method: "Card",
    amount: 100000,
    date: "2026-12-08",
    status: "Succeeded",
    detailKind: "marketplace",
    collector: "StayCity",
    provider: "Paystack",
    providerReference: "PST-01158",
    receivedAt: "08 Dec 2026 · 4:10 pm",
    reservationStatus: "Confirmed",
    amountCaption: "Verified payment · Collected through StayCity",
    alertTitle: "Marketplace payment",
    alertBody:
      "Provider-verified payment. Property staff cannot edit this receipt or execute a platform refund.",
    activities: [],
  },
  {
    id: "PAY-01157",
    guest: "Daniel King",
    reservation: "RES-1060",
    source: "Marketplace",
    method: "Card",
    amount: 280000,
    date: "2026-12-08",
    status: "Failed",
    detailKind: "marketplace",
    collector: "StayCity",
    provider: "Paystack",
    providerReference: "PST-01157",
    receivedAt: "08 Dec 2026 · 1:05 pm",
    amountCaption: "Attempted amount · Not included in received payments",
    alertTitle: "Payment failed",
    alertBody:
      "The provider reported a failed attempt. No funds were collected for this record.",
    activities: [],
  },
  {
    id: "PAY-00921",
    guest: "Unknown guest",
    reservation: "Not created",
    source: "Marketplace",
    method: "Card",
    amount: 180000,
    date: "2026-12-10",
    status: "Needs review",
    detailKind: "review",
    provider: "Paystack",
    providerReference: "PST-00521",
    issueReference: "FIN-0031",
    amountCaption:
      "Verified payment · Collected by StayCity, reservation not created",
    alertTitle: "Payment requires reconciliation",
    alertBody:
      "StayCity Finance is resolving the discrepancy. Do not create another payment or manually confirm the booking.",
    activities: [],
  },
];

const refundsSeed: RefundRecord[] = [
  {
    id: "REF-0034",
    guest: "Nana Adebayo",
    reservation: "RES-1071",
    source: "Direct",
    amount: 50000,
    status: "Refund due",
    updated: "2026-12-10",
    stayStatus: "Cancelled",
    originalReceipt: "PAY-01162",
    originalAmount: 150000,
    retainedCharge: 100000,
    amountReturned: null,
    policyNote:
      "Property returns funds directly. Return the eligible amount using your own payment arrangements, then record the completed refund here.",
    calculationNotes: [
      "Original amount received: ₦150,000",
      "Retained charge: ₦100,000",
      "Refund amount: ₦50,000",
    ],
    activities: [],
  },
  {
    id: "REF-0033",
    guest: "Olivia Taylor",
    reservation: "RES-1070",
    source: "Marketplace",
    amount: 50000,
    status: "Processing",
    updated: "2026-12-10",
    originalReceipt: "PAY-01158",
    originalAmount: 100000,
    amountReturned: null,
    calculationNotes: [
      "Cancelled 3 days before check-in",
      "Booked accommodation policy: 50% refundable",
      "Accommodation refund: ₦50,000",
      "Amount returned: Not yet verified",
    ],
    policyNote:
      "Processing through StayCity. The standard policy refund does not require routine manual approval. Completion is confirmed by the authoritative refund record.",
    activities: [],
  },
  {
    id: "REF-0032",
    guest: "Daniel King",
    reservation: "RES-1068",
    source: "Marketplace",
    amount: 280000,
    status: "Pending approval",
    updated: "2026-12-10",
    originalReceipt: "PAY-0157",
    issueReference: "FIN-0033",
    policyNote:
      "Central Finance review required. This refund exceeds the configured high-value threshold. An authorised StayCity Finance reviewer must confirm the outcome.",
    activities: [
      {
        id: "r1",
        label: "Refund calculated",
        meta: "10 Dec 2026 · 11:25 am",
        tone: "success",
      },
      {
        id: "r2",
        label: "Awaiting authorised review",
        meta: "Responsible team · StayCity Finance",
        tone: "info",
      },
    ],
  },
  {
    id: "REF-0031",
    guest: "Emily Carter",
    reservation: "RES-0988",
    source: "Direct",
    amount: 30000,
    status: "Completed",
    updated: "2026-12-05",
    stayStatus: "Cancelled",
    originalReceipt: "PAY-01090",
    originalAmount: 90000,
    retainedCharge: 60000,
    amountReturned: 30000,
    calculationNotes: [
      "Original amount received: ₦90,000",
      "Retained charge: ₦60,000",
      "Refund amount: ₦30,000",
    ],
    policyNote: "The refund is complete and linked to the original receipt.",
    activities: [],
  },
  {
    id: "REF-0030",
    guest: "James Smith",
    reservation: "RES-0840",
    source: "Marketplace",
    amount: 45000,
    status: "Failed",
    updated: "2026-12-04",
    activities: [],
  },
];

const commissionSeed: CommissionRecord[] = [
  {
    id: "COM-0090",
    reservation: "RES-1070",
    guest: "Olivia Taylor",
    accommodation: 120000,
    rate: 15,
    applied: 15000,
    reversed: 0,
    status: "Applied",
    discount: 20000,
    finalAccommodation: 100000,
    netEarnings: 85000,
  },
  {
    id: "COM-0089",
    reservation: "RES-1060",
    guest: "Daniel King",
    accommodation: 280000,
    rate: 15,
    applied: 42000,
    reversed: 0,
    status: "Applied",
    finalAccommodation: 280000,
    netEarnings: 238000,
  },
  {
    id: "COM-0088",
    reservation: "RES-0988",
    guest: "Emily Carter",
    accommodation: 150000,
    rate: 15,
    applied: 22500,
    reversed: 22500,
    status: "Reversed",
    finalAccommodation: 150000,
    netEarnings: 0,
  },
  {
    id: "COM-0087",
    reservation: "RES-0918",
    guest: "Emily Carter",
    accommodation: 90000,
    rate: 15,
    applied: 13500,
    reversed: 4500,
    status: "Part reversed",
    finalAccommodation: 90000,
    netEarnings: 81000,
  },
];

const payoutsSeed: PayoutRecord[] = [
  {
    id: "PAYOUT-0084",
    initiated: "2026-12-11",
    includedBookings: 1,
    netTransfer: 187000,
    status: "Processing",
    eligibleAccommodation: 220000,
    commission: 33000,
    adjustments: 0,
    activities: [
      {
        id: "po1",
        label: "Batch created",
        meta: "11 Dec 2026 · StayCity Finance",
        tone: "info",
      },
    ],
  },
  {
    id: "PAYOUT-0083",
    initiated: "2026-12-11",
    includedBookings: 1,
    netTransfer: 240000,
    status: "Held",
    issueReference: "FIN-0032",
    activities: [
      {
        id: "po1",
        label: "Payout held",
        meta: "11 Dec 2026 · Destination review",
        tone: "warning",
      },
    ],
  },
  {
    id: "PAYOUT-0082",
    initiated: "2026-12-10",
    includedBookings: 3,
    netTransfer: 510000,
    status: "Paid",
    eligibleAccommodation: 600000,
    commission: 90000,
    adjustments: 0,
    reservations: [
      { reference: "RES-1082", amount: 255000 },
      { reference: "RES-1081A", amount: 170000 },
      { reference: "RES-1051", amount: 85000 },
    ],
    bankReference: "BNK-882014",
    paidAt: "2026-12-10T16:22:00",
    activities: [
      {
        id: "po1",
        label: "Transfer confirmed",
        meta: "10 Dec 2026 · Bank",
        tone: "success",
      },
    ],
  },
  {
    id: "PAYOUT-0036",
    initiated: "2026-12-09",
    includedBookings: 2,
    netTransfer: 170000,
    status: "Failed",
    issueReference: "FIN-0034",
    activities: [
      {
        id: "po1",
        label: "Transfer failed",
        meta: "9 Dec 2026 · Bank",
        tone: "warning",
      },
      {
        id: "po2",
        label: "Finance review opened",
        meta: "9 Dec 2026 · StayCity Finance",
        tone: "info",
      },
    ],
  },
];

const eligibilitySeed: EarningsEligibility[] = [
  {
    id: "ee-1062",
    reservation: "RES-1062",
    guest: "Bola Adeyemi",
    accommodationLabel: "3 booked rooms",
    netEarnings: 255000,
    stayOutcome: "2 of 3 ended",
    eligibility: "Not yet eligible",
    rooms: [
      { name: "Room 201", status: "Checked out" },
      { name: "Room 202", status: "Checked out" },
      { name: "Room 203", status: "In-house" },
    ],
    info: "2 of 3 room stays have ended. Eligibility will be assessed when all related stays have ended. No separate payout by room.",
  },
  {
    id: "ee-1078",
    reservation: "RES-1078",
    guest: "Amina Bello",
    accommodationLabel: "Deluxe King",
    netEarnings: 85000,
    stayOutcome: "No-show",
    eligibility: "Eligible",
    stayDetails: {
      Reservation: "RES-1078",
      "Stay outcome": "No-show",
      "No-show confirmed": "10 Dec 2026",
      "Actual check-out": "Not applicable",
    },
    financialOutcome: {
      "Retained accommodation": 100000,
      "StayCity commission": -15000,
      "Eligible net earnings": 85000,
    },
    info: "Eligible retained earnings for a confirmed no-show. Commission has already been applied to the retained accommodation value.",
  },
  {
    id: "ee-1052",
    reservation: "RES-1052",
    guest: "Bola Adeyemi",
    accommodationLabel: "2 booked rooms",
    netEarnings: 155000,
    stayOutcome: "2 of 2 ended",
    eligibility: "Not yet eligible",
    info: "Reservation-level eligibility. Settlement waits for the next verified daily batch.",
  },
];

const issuesSeed: FinancialIssue[] = [
  {
    id: "FIN-0031",
    type: "Payment / booking mismatch",
    linkedRecord: "PAY-00921",
    amount: 180000,
    responsible: "StayCity Finance",
    status: "Under review",
    detected: "2026-12-10T09:40:00",
    providerOutcome: "Succeeded",
    reservation: "Not created",
    detail:
      "StayCity is resolving this discrepancy. No confirmed reservation exists. Do not create another payment or manually confirm a booking. No property action required at this time.",
    activities: [
      {
        id: "i1",
        label: "Payment verification succeeded",
        meta: "10 Dec · Payment",
        tone: "success",
      },
      {
        id: "i2",
        label: "Reconciliation case opened",
        meta: "10 Dec · StayCity Finance",
        tone: "info",
      },
    ],
    primaryActionLabel: "View payment",
    primaryActionHref: "payments",
  },
  {
    id: "FIN-0032",
    type: "Payout destination held",
    linkedRecord: "PAYOUT-0083",
    amount: 240000,
    responsible: "Host / StayCity",
    status: "Under review",
    detected: "2026-12-11T08:15:00",
    detail:
      "Payout destination under review. Your Host has requested a payout account replacement. Settlement remains held until the new destination is verified.",
    activities: [],
    primaryActionLabel: "View linked payout",
    primaryActionHref: "payouts",
  },
  {
    id: "FIN-0033",
    type: "High-value refund",
    linkedRecord: "REF-0032",
    amount: 280000,
    responsible: "StayCity Finance",
    status: "Under review",
    detected: "2026-12-10T14:20:00",
    reservation: "RES-1068",
    detail:
      "This refund exceeds the configured high-value threshold. An authorised StayCity Finance reviewer must confirm the outcome.",
    activities: [
      {
        id: "i1",
        label: "Refund calculated",
        meta: "10 Dec 2026 · 11:25 am",
        tone: "success",
      },
      {
        id: "i2",
        label: "Awaiting authorised review",
        meta: "Responsible team · StayCity Finance",
        tone: "info",
      },
    ],
    primaryActionLabel: "View refund",
    primaryActionHref: "refunds",
  },
  {
    id: "FIN-0034",
    type: "Payout transfer failed",
    linkedRecord: "PAYOUT-0036",
    amount: 170000,
    responsible: "StayCity Finance",
    status: "Under review",
    detected: "2026-12-09T17:05:00",
    activities: [],
    primaryActionLabel: "View payout",
    primaryActionHref: "payouts",
  },
  {
    id: "FIN-0030",
    type: "Receipt correction reported",
    linkedRecord: "PAY-01180",
    amount: -45000,
    responsible: "Property Manager",
    status: "Action required",
    detected: "2026-12-11T10:05:00",
    reservation: "RES-1055",
    reason: "Receipt entered as ₦50,000 instead of ₦5,000.",
    detail:
      "Only the property owner or Property Manager can correct a recorded receipt. Review the original receipt and confirm the correction against cash evidence before closing this issue.",
    impact: {
      "Original recorded amount": 50000,
      "Reported actual amount": 5000,
      "Suggested correction": -45000,
    },
    activities: [
      {
        id: "i1",
        label: "Discrepancy reported",
        meta: "11 Dec 2026 · Front Desk · Cash receipt CR-1055-01",
        tone: "warning",
      },
      {
        id: "i2",
        label: "Awaiting management correction",
        meta: "Responsible team · Property Manager",
        tone: "info",
      },
    ],
    primaryActionLabel: "Correct recorded payment",
    primaryActionHref: "payments?correct=PAY-01180",
  },
  {
    id: "FIN-0028",
    type: "Central financial adjustment",
    linkedRecord: "PAYOUT-0082",
    amount: 12000,
    responsible: "StayCity Finance",
    status: "Resolved",
    detected: "2026-12-08T11:30:00",
    reason: "Approved earnings correction",
    impact: {
      "Original eligible earnings": 498000,
      "Linked adjustment": 12000,
      "Adjusted earnings": 510000,
    },
    detail:
      "Original records retained. This central adjustment has been posted and cannot be edited from the property workspace.",
    activities: [],
    primaryActionLabel: "View linked payout",
    primaryActionHref: "payouts",
  },
];

export type FinanceSection =
  | "overview"
  | "outstanding"
  | "payments"
  | "refunds"
  | "commission"
  | "payouts"
  | "issues";

export const financeSections: Array<{
  id: FinanceSection;
  label: string;
  href: string;
}> = [
  { id: "overview", label: "Finance Overview", href: "" },
  { id: "outstanding", label: "Outstanding balances", href: "outstanding" },
  { id: "payments", label: "Payments", href: "payments" },
  { id: "refunds", label: "Refunds", href: "refunds" },
  { id: "commission", label: "Commission", href: "commission" },
  { id: "payouts", label: "Payouts", href: "payouts" },
  { id: "issues", label: "Financial issues", href: "issues" },
];

export type OverviewAttentionItem = {
  id: string;
  title: string;
  detail: string;
  amount: number;
  actionLabel: string;
  href: string;
};

export type FinanceOverviewView =
  | "default"
  | "unpublished"
  | "empty"
  | "unavailable";

export type FinanceOverviewData = {
  view: FinanceOverviewView;
  marketplacePublished: boolean;
  paymentsReceived: number;
  paymentsReceivedFooter: string;
  refundsCompleted: number;
  refundsCompletedFooter: string;
  outstandingBalances: number;
  outstandingBalancesFooter: string;
  marketplacePayoutsPaid: number;
  marketplacePayoutsPaidFooter: string;
  marketplaceCollections: number;
  directCollections: number;
  marketplaceSharePercent: number;
  directSharePercent: number;
  settlementEligible: number;
  settlementProcessing: number;
  settlementHeld: number;
  attention: OverviewAttentionItem[];
};

const overviewSeeds: Record<
  Exclude<FinanceOverviewView, "unavailable">,
  Omit<FinanceOverviewData, "view">
> = {
  default: {
    marketplacePublished: true,
    paymentsReceived: 8450000,
    paymentsReceivedFooter: "Last 30 days · all sources",
    refundsCompleted: 350000,
    refundsCompletedFooter: "Last 30 days · all sources",
    outstandingBalances: 425000,
    outstandingBalancesFooter: "Current · all due timings",
    marketplacePayoutsPaid: 4250000,
    marketplacePayoutsPaidFooter: "Last 30 days · platform settlement",
    marketplaceCollections: 6100000,
    directCollections: 2350000,
    marketplaceSharePercent: 72,
    directSharePercent: 28,
    settlementEligible: 850000,
    settlementProcessing: 187000,
    settlementHeld: 240000,
    attention: [
      {
        id: "att-1",
        title: "Overdue guest balances",
        detail: "4 reservations",
        amount: 185000,
        actionLabel: "View balances",
        href: "outstanding",
      },
      {
        id: "att-2",
        title: "Payment reconciliation",
        detail: "1 unresolved case",
        amount: 180000,
        actionLabel: "View issue",
        href: "issues",
      },
      {
        id: "att-3",
        title: "Payout destination review",
        detail: "1 held payout",
        amount: 240000,
        actionLabel: "View issue",
        href: "issues",
      },
    ],
  },
  unpublished: {
    marketplacePublished: false,
    paymentsReceived: 2350000,
    paymentsReceivedFooter: "Last 30 days · direct collections",
    refundsCompleted: 50000,
    refundsCompletedFooter: "Last 30 days · direct refunds",
    outstandingBalances: 425000,
    outstandingBalancesFooter: "Current · all due timings",
    marketplacePayoutsPaid: 0,
    marketplacePayoutsPaidFooter: "Last 30 days · no Marketplace activity",
    marketplaceCollections: 0,
    directCollections: 2350000,
    marketplaceSharePercent: 0,
    directSharePercent: 100,
    settlementEligible: 0,
    settlementProcessing: 0,
    settlementHeld: 0,
    attention: [
      {
        id: "att-1",
        title: "Overdue guest balances",
        detail: "4 reservations",
        amount: 185000,
        actionLabel: "View balances",
        href: "outstanding",
      },
    ],
  },
  empty: {
    marketplacePublished: true,
    paymentsReceived: 0,
    paymentsReceivedFooter: "Last 30 days · all sources",
    refundsCompleted: 0,
    refundsCompletedFooter: "Last 30 days · all sources",
    outstandingBalances: 0,
    outstandingBalancesFooter: "Current · all due timings",
    marketplacePayoutsPaid: 0,
    marketplacePayoutsPaidFooter: "Last 30 days · platform settlement",
    marketplaceCollections: 0,
    directCollections: 0,
    marketplaceSharePercent: 0,
    directSharePercent: 0,
    settlementEligible: 0,
    settlementProcessing: 0,
    settlementHeld: 0,
    attention: [],
  },
};

export function normalizeFinanceOverviewView(
  value: string | null | undefined,
): FinanceOverviewView {
  if (
    value === "unpublished" ||
    value === "empty" ||
    value === "unavailable" ||
    value === "default"
  ) {
    return value;
  }
  return "default";
}

export function getFinanceOverview(
  _propertyId: string,
  view: FinanceOverviewView = "default",
): FinanceOverviewData {
  if (view === "unavailable") {
    return {
      view,
      marketplacePublished: false,
      paymentsReceived: 0,
      paymentsReceivedFooter: "",
      refundsCompleted: 0,
      refundsCompletedFooter: "",
      outstandingBalances: 0,
      outstandingBalancesFooter: "",
      marketplacePayoutsPaid: 0,
      marketplacePayoutsPaidFooter: "",
      marketplaceCollections: 0,
      directCollections: 0,
      marketplaceSharePercent: 0,
      directSharePercent: 0,
      settlementEligible: 0,
      settlementProcessing: 0,
      settlementHeld: 0,
      attention: [],
    };
  }

  const seed = overviewSeeds[view];
  return {
    view,
    ...seed,
    attention: seed.attention.map((row) => ({ ...row })),
  };
}

export function getOutstandingBalances(_propertyId: string) {
  return outstandingSeed.map((item) => ({
    ...item,
    activities: item.activities.map((activity) => ({ ...activity })),
  }));
}

export function getPayments(_propertyId: string) {
  return paymentsSeed.map((item) => ({
    ...item,
    activities: item.activities.map((activity) => ({ ...activity })),
  }));
}

export function getRefunds(_propertyId: string) {
  return refundsSeed.map((item) => ({
    ...item,
    calculationNotes: item.calculationNotes ? [...item.calculationNotes] : undefined,
    activities: item.activities.map((activity) => ({ ...activity })),
  }));
}

export function getCommissions(_propertyId: string) {
  return commissionSeed.map((item) => ({ ...item }));
}

export function getPayouts(_propertyId: string) {
  return payoutsSeed.map((item) => ({
    ...item,
    reservations: item.reservations?.map((row) => ({ ...row })),
    activities: item.activities.map((activity) => ({ ...activity })),
  }));
}

export function getEarningsEligibility(_propertyId: string) {
  return eligibilitySeed.map((item) => ({
    ...item,
    rooms: item.rooms?.map((room) => ({ ...room })),
    stayDetails: item.stayDetails ? { ...item.stayDetails } : undefined,
    financialOutcome: item.financialOutcome
      ? { ...item.financialOutcome }
      : undefined,
  }));
}

export function getFinancialIssues(_propertyId: string) {
  return issuesSeed.map((item) => ({
    ...item,
    impact: item.impact ? { ...item.impact } : undefined,
    activities: item.activities.map((activity) => ({ ...activity })),
  }));
}

export function formatMoney(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatFinanceDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatFinanceDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const day = formatFinanceDate(value);
  const time = new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
  return `${day} · ${time}`;
}

export function outstandingSummary(rows: OutstandingBalance[]) {
  const outstanding = rows.reduce((sum, row) => sum + row.outstanding, 0);
  const dueOverdue = rows
    .filter((row) => row.dueStatus === "Overdue" || row.dueStatus === "Due now")
    .reduce((sum, row) => sum + row.outstanding, 0);
  const notYetDue = rows
    .filter((row) => row.dueStatus === "Not yet due")
    .reduce((sum, row) => sum + row.outstanding, 0);
  const checkedOutOwing = rows
    .filter((row) => row.stayStatus === "Checked out")
    .reduce((sum, row) => sum + row.outstanding, 0);
  return {
    outstanding,
    dueOverdue,
    dueCount: rows.filter(
      (row) => row.dueStatus === "Overdue" || row.dueStatus === "Due now",
    ).length,
    notYetDue,
    notYetDueCount: rows.filter((row) => row.dueStatus === "Not yet due").length,
    checkedOutOwing,
  };
}

export function paymentsSummary(rows: PaymentRecord[]) {
  const needsReconciliation = rows.filter(
    (row) => row.status === "Needs review" || row.status === "Corrected",
  ).length;

  return {
    received: 8450000,
    direct: 2350000,
    marketplace: 6100000,
    needsReconciliation,
  };
}

export function paymentStatusTone(
  status: PaymentStatus,
): "success" | "warning" | "danger" | "brand" | "neutral" {
  if (status === "Received" || status === "Succeeded") return "success";
  if (status === "Corrected") return "brand";
  if (status === "Needs review" || status === "Processing") return "warning";
  if (status === "Failed") return "danger";
  return "neutral";
}

export function refundsSummary(rows: RefundRecord[]) {
  const completed = rows
    .filter((row) => row.status === "Completed")
    .reduce((sum, row) => sum + row.amount, 0);
  const direct = rows
    .filter((row) => row.source === "Direct" && row.status === "Completed")
    .reduce((sum, row) => sum + row.amount, 0);
  const marketplace = rows
    .filter((row) => row.source === "Marketplace" && row.status === "Completed")
    .reduce((sum, row) => sum + row.amount, 0);
  const awaiting = rows
    .filter((row) =>
      ["Refund due", "Processing", "Pending approval"].includes(row.status),
    )
    .reduce((sum, row) => sum + row.amount, 0);
  return { completed, direct, marketplace, awaiting };
}

export function commissionSummary(rows: CommissionRecord[]) {
  const applied = rows.reduce((sum, row) => sum + row.applied, 0);
  const reversed = rows.reduce((sum, row) => sum + row.reversed, 0);
  return {
    applied,
    reversed,
    net: applied - reversed,
    rate: 15,
  };
}

export function payoutsSummary(rows: PayoutRecord[]) {
  const paid = rows
    .filter((row) => row.status === "Paid")
    .reduce((sum, row) => sum + row.netTransfer, 0);
  const processing = rows
    .filter((row) => row.status === "Processing")
    .reduce((sum, row) => sum + row.netTransfer, 0);
  const held = rows
    .filter((row) => row.status === "Held")
    .reduce((sum, row) => sum + row.netTransfer, 0);
  return {
    paid,
    eligible: 850000,
    processing,
    held,
  };
}

export function issuesSummary(rows: FinancialIssue[]) {
  return {
    open: rows.filter((row) => row.status !== "Resolved").length,
    propertyAction: rows.filter((row) => row.status === "Action required").length,
    staycityReview: rows.filter((row) => row.status === "Under review").length,
    resolved: rows.filter((row) => row.status === "Resolved").length,
  };
}
