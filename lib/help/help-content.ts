export type HelpTopicId =
  | "getting-started"
  | "front-desk"
  | "reservations"
  | "rooms-inventory"
  | "housekeeping"
  | "maintenance"
  | "guests"
  | "finance"
  | "staff-settings"
  | "reports";

export type HelpTopic = {
  id: HelpTopicId;
  label: string;
  description: string;
};

export const helpTopics: HelpTopic[] = [
  {
    id: "getting-started",
    label: "Getting started",
    description: "Setup, access and daily operations",
  },
  {
    id: "front-desk",
    label: "Front Desk",
    description: "Arrivals, departures and stay handling",
  },
  {
    id: "reservations",
    label: "Reservations",
    description: "Direct and Marketplace bookings",
  },
  {
    id: "rooms-inventory",
    label: "Rooms & Inventory",
    description: "Rooms, rates and availability",
  },
  {
    id: "housekeeping",
    label: "Housekeeping",
    description: "Cleaning and readiness",
  },
  {
    id: "maintenance",
    label: "Maintenance",
    description: "Issues, blocks and restoration",
  },
  {
    id: "guests",
    label: "Guests",
    description: "Property guest records and history",
  },
  {
    id: "finance",
    label: "Finance & payments",
    description: "Collections, balances and reconciliation",
  },
  {
    id: "staff-settings",
    label: "Staff & Settings",
    description: "Permissions, preferences and policies",
  },
  {
    id: "reports",
    label: "Reports",
    description: "Performance, definitions and exports",
  },
];

export const featuredTopicIds: HelpTopicId[] = [
  "front-desk",
  "reservations",
  "rooms-inventory",
  "housekeeping",
];

export type HelpArticle = {
  slug: string;
  topic: HelpTopicId;
  title: string;
  summary: string;
  short: string;
  blurb: string;
  keywords: string;
  updated: string;
  lead: string;
  intro: string;
  steps: { title: string; text: string }[];
  related: string[];
};

export const helpArticles: HelpArticle[] = [
  {
    slug: "ready-room-not-available",
    topic: "rooms-inventory",
    title: "Why is a ready room not available for a booking?",
    summary:
      "Understand physical readiness, date conflicts and operational restrictions.",
    short: "Ready room availability",
    blurb: "Readiness versus bookability",
    keywords: "room availability ready bookable vacant blocked restriction",
    updated: "11 Dec 2026",
    lead: "Ready does not always mean bookable.",
    intro:
      "Ready confirms the room has completed preparation. Availability also depends on the stay dates, reservation commitments, active holds and applicable restrictions.",
    steps: [
      {
        title: "Check the stay dates",
        text: "Open Rooms & Inventory and check the accommodation type for the entire requested stay.",
      },
      {
        title: "Check room restrictions",
        text: "A vacant Ready room may still be blocked or needed for another confirmed booking.",
      },
      {
        title: "Check the booking context",
        text: "For a hotel reservation, select the eligible physical room at check-in. Do not create a duplicate reservation or release a valid commitment to solve a mismatch.",
      },
      {
        title: "Contact Support when needed",
        text: "If the authorised availability record appears inconsistent, submit a request with the relevant reference and a safe description.",
      },
    ],
    related: ["check-room-availability", "check-in-room-selection"],
  },
  {
    slug: "check-room-availability",
    topic: "rooms-inventory",
    title: "How do I check room availability?",
    summary: "Review shared inventory by dates and accommodation type.",
    short: "Room availability",
    blurb: "Check full-stay eligibility",
    keywords: "room availability calendar inventory dates accommodation type",
    updated: "9 Dec 2026",
    lead: "Availability is checked across the whole stay.",
    intro:
      "Rooms & Inventory shows shared availability for each accommodation type. A stay is only bookable when every night in the requested range has an eligible room.",
    steps: [
      {
        title: "Open the availability calendar",
        text: "Go to Rooms & Inventory and open the calendar for the accommodation type you need.",
      },
      {
        title: "Select the full date range",
        text: "Choose the arrival and departure dates so every night of the stay is checked together.",
      },
      {
        title: "Review restrictions and holds",
        text: "Closed dates, minimum stays and active holds can limit availability even when rooms are vacant.",
      },
    ],
    related: ["ready-room-not-available", "report-inventory-mismatch"],
  },
  {
    slug: "report-inventory-mismatch",
    topic: "rooms-inventory",
    title: "How do I report an inventory mismatch?",
    summary:
      "Open the affected record and contact StayCity if the discrepancy remains.",
    short: "Inventory mismatch",
    blurb: "Report a discrepancy safely",
    keywords: "room availability inventory mismatch discrepancy count",
    updated: "8 Dec 2026",
    lead: "Confirm the mismatch before reporting it.",
    intro:
      "Inventory counts come from registered rooms, active blocks and reservation commitments. Most differences are explained by one of these records.",
    steps: [
      {
        title: "Open the affected record",
        text: "Review the room type, its registered rooms and any active blocks for the affected dates.",
      },
      {
        title: "Compare commitments",
        text: "Check confirmed reservations and holds that use the same accommodation type.",
      },
      {
        title: "Contact StayCity",
        text: "If the discrepancy remains, submit a support request with the affected dates, room type and reference.",
      },
    ],
    related: ["check-room-availability", "ready-room-not-available"],
  },
  {
    slug: "check-in-room-selection",
    topic: "front-desk",
    title: "How do I check in a guest and select a room?",
    summary:
      "Confirm the arrival, verify the guest and assign an eligible ready room.",
    short: "Check-in and room selection",
    blurb: "Use the Front Desk workflow",
    keywords: "check-in arrival assign guest verify",
    updated: "10 Dec 2026",
    lead: "Check-in confirms the guest and the room together.",
    intro:
      "The Front Desk workflow verifies the reservation, the guest and an eligible room before the stay starts.",
    steps: [
      {
        title: "Find the arrival",
        text: "Open Front Desk and select the reservation from today’s arrivals.",
      },
      {
        title: "Verify the guest",
        text: "Confirm the guest details and any outstanding balance before continuing.",
      },
      {
        title: "Select an eligible room",
        text: "Choose a Ready room of the booked accommodation type and complete the check-in.",
      },
    ],
    related: ["late-arrival", "ready-room-not-available"],
  },
  {
    slug: "late-arrival",
    topic: "front-desk",
    title: "How do I handle a late arrival?",
    summary:
      "Record the agreed arrival deadline on the reservation before the cutoff passes.",
    short: "Late arrivals",
    blurb: "Record an agreed deadline",
    keywords: "late arrival cutoff deadline no-show",
    updated: "7 Dec 2026",
    lead: "An agreed deadline protects the reservation.",
    intro:
      "When a guest will arrive after the check-in cutoff, record the agreed deadline so the reservation is not reviewed as a no-show.",
    steps: [
      {
        title: "Open the reservation",
        text: "Find the reservation from Front Desk or Reservations.",
      },
      {
        title: "Record the revised deadline",
        text: "Add the agreed arrival time to the reservation before the cutoff passes.",
      },
      {
        title: "Inform the team",
        text: "Make sure the night team can see the expected arrival time.",
      },
    ],
    related: ["check-in-room-selection"],
  },
  {
    slug: "getting-started",
    topic: "getting-started",
    title: "How do I get started with StayCity PMS?",
    summary:
      "Review your property setup, staff access and daily operating views.",
    short: "Getting started",
    blurb: "Your first steps in the PMS",
    keywords: "setup dashboard access daily operations",
    updated: "1 Dec 2026",
    lead: "Start from the Dashboard.",
    intro:
      "The Dashboard shows setup readiness and the daily operating views you can access with your role.",
    steps: [
      {
        title: "Review setup readiness",
        text: "Complete any outstanding setup steps shown on the Dashboard.",
      },
      {
        title: "Confirm staff access",
        text: "Make sure each team member has the right role in Staff.",
      },
      {
        title: "Use the daily views",
        text: "Front Desk, Housekeeping and Maintenance show today’s work for the property.",
      },
    ],
    related: ["staff-permissions"],
  },
  {
    slug: "create-direct-reservation",
    topic: "reservations",
    title: "How do I create a direct reservation?",
    summary:
      "Capture guest details, stay dates and payment terms for a direct booking.",
    short: "Direct reservations",
    blurb: "Create a direct booking",
    keywords: "direct booking new reservation payment terms",
    updated: "5 Dec 2026",
    lead: "Direct reservations use the property’s agreed terms.",
    intro:
      "Create direct bookings from Reservations so the stay, guest and payment terms stay in one record.",
    steps: [
      {
        title: "Start a new reservation",
        text: "Open Reservations and select New reservation.",
      },
      {
        title: "Add the stay and guest",
        text: "Choose the dates and accommodation type, then add the guest details.",
      },
      {
        title: "Confirm payment terms",
        text: "Record the agreed payment and cancellation terms before confirming.",
      },
    ],
    related: ["marketplace-bookings"],
  },
  {
    slug: "marketplace-bookings",
    topic: "reservations",
    title: "How are Marketplace bookings received?",
    summary:
      "Understand how Marketplace bookings appear and which terms apply.",
    short: "Marketplace bookings",
    blurb: "Booking source and terms",
    keywords: "marketplace booking source terms cancellation",
    updated: "4 Dec 2026",
    lead: "Marketplace bookings arrive confirmed.",
    intro:
      "Bookings made on the StayCity Marketplace appear in Reservations with the Marketplace terms that applied when they were booked.",
    steps: [
      {
        title: "Find the booking",
        text: "Filter Reservations by the Marketplace booking source.",
      },
      {
        title: "Review the terms",
        text: "Each reservation keeps the cancellation policy it was booked under.",
      },
    ],
    related: ["create-direct-reservation"],
  },
  {
    slug: "mark-room-ready",
    topic: "housekeeping",
    title: "How do I mark a room as ready?",
    summary:
      "Complete cleaning and inspection before the room is released as Ready.",
    short: "Marking rooms ready",
    blurb: "Cleaning and inspection",
    keywords: "ready cleaning inspection housekeeping clean",
    updated: "6 Dec 2026",
    lead: "Ready follows cleaning and inspection.",
    intro:
      "A room is released as Ready only after its cleaning task is complete and any required inspection has passed.",
    steps: [
      {
        title: "Complete the cleaning task",
        text: "Finish the task from the Housekeeping queue.",
      },
      {
        title: "Pass inspection",
        text: "A supervisor confirms the room meets the property standard.",
      },
    ],
    related: ["ready-room-not-available"],
  },
  {
    slug: "report-maintenance-issue",
    topic: "maintenance",
    title: "How do I report a maintenance issue?",
    summary:
      "Log the issue, set its priority and block the room only when needed.",
    short: "Maintenance issues",
    blurb: "Log and prioritise an issue",
    keywords: "maintenance issue repair block priority",
    updated: "3 Dec 2026",
    lead: "Log issues where the team can act on them.",
    intro:
      "Maintenance issues are tracked in Maintenance so the team can prioritise, block and restore rooms safely.",
    steps: [
      {
        title: "Create the issue",
        text: "Open Maintenance and describe the problem and location.",
      },
      {
        title: "Set the priority",
        text: "Choose a priority that reflects the guest and safety impact.",
      },
      {
        title: "Block only when needed",
        text: "Block the room only if it cannot be safely sold until the repair is complete.",
      },
    ],
    related: ["mark-room-ready"],
  },
  {
    slug: "guest-stay-history",
    topic: "guests",
    title: "How do I find a guest’s stay history?",
    summary: "Search property guest records and review previous stays.",
    short: "Guest stay history",
    blurb: "Previous stays at the property",
    keywords: "guest history profile previous stays",
    updated: "2 Dec 2026",
    lead: "Guest records belong to the property.",
    intro:
      "Guest Services shows the stays a guest has made at your property, subject to your role.",
    steps: [
      {
        title: "Search for the guest",
        text: "Open Guest Services and search by name or reference.",
      },
      {
        title: "Review previous stays",
        text: "Open the guest record to see past and upcoming reservations.",
      },
    ],
    related: ["check-in-room-selection"],
  },
  {
    slug: "reconcile-guest-balance",
    topic: "finance",
    title: "How do I reconcile a guest balance?",
    summary: "Review collections, outstanding balances and settlement records.",
    short: "Guest balances",
    blurb: "Collections and settlement",
    keywords: "finance balance payment collection settlement reconcile",
    updated: "30 Nov 2026",
    lead: "Balances follow recorded collections.",
    intro:
      "Finance shows what has been collected and what is still outstanding for each stay.",
    steps: [
      {
        title: "Open the balance",
        text: "Find the reservation in Finance and review its charges and payments.",
      },
      {
        title: "Record collections",
        text: "Record each payment against the correct reservation.",
      },
    ],
    related: ["create-direct-reservation"],
  },
  {
    slug: "staff-permissions",
    topic: "staff-settings",
    title: "How do I change a staff member’s permissions?",
    summary:
      "Update role assignments from Staff; personal settings stay with each account.",
    short: "Staff permissions",
    blurb: "Roles and access",
    keywords: "staff permissions role access settings preferences",
    updated: "28 Nov 2026",
    lead: "Access is managed in Staff.",
    intro:
      "Property roles control what each team member can view and change. Personal preferences stay with each account.",
    steps: [
      {
        title: "Open the staff member",
        text: "Go to Staff and select the team member.",
      },
      {
        title: "Update the role",
        text: "Choose the role that matches their responsibilities and save.",
      },
    ],
    related: ["getting-started"],
  },
  {
    slug: "report-definitions",
    topic: "reports",
    title: "How are occupancy and ADR calculated?",
    summary: "Review report definitions, denominators and export options.",
    short: "Report definitions",
    blurb: "Metrics and exports",
    keywords: "reports occupancy adr revpar definitions export",
    updated: "26 Nov 2026",
    lead: "Every metric uses a labelled basis.",
    intro:
      "Reports use stay-night definitions for occupancy, ADR and RevPAR. Definitions are available from each report.",
    steps: [
      {
        title: "Open the definitions",
        text: "Select Definitions at the bottom of the performance overview.",
      },
      {
        title: "Export the report",
        text: "Use Export report to download a CSV or PDF summary.",
      },
    ],
    related: ["getting-started"],
  },
];

export function getTopic(id: string) {
  return helpTopics.find((topic) => topic.id === id) ?? null;
}

export function getArticle(slug: string) {
  return helpArticles.find((article) => article.slug === slug) ?? null;
}

export function articlesForTopic(id: string) {
  return helpArticles.filter((article) => article.topic === id);
}

function words(value: string) {
  return value
    .toLowerCase()
    .split(/[^a-z0-9-]+/)
    .filter(Boolean);
}

export function searchArticles(query: string) {
  const tokens = words(query);
  if (!tokens.length) return [];
  return helpArticles.filter((article) => {
    const haystack = words(
      `${article.title} ${article.summary} ${article.keywords} ${getTopic(article.topic)?.label ?? ""}`,
    );
    return tokens.every((token) =>
      haystack.some((word) => word.startsWith(token)),
    );
  });
}
