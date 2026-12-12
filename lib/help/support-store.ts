import { useSyncExternalStore } from "react";
import { localStamp } from "@/lib/settings/format";

export type RequestScope = "Property" | "Personal" | "Property-side relay";

export type RequestStatus =
  "Submitted" | "In progress" | "Action needed" | "Resolved" | "Closed";

export type SupportFile = { name: string; size: number };

export type MessageTone = "requester" | "support" | "support-muted";

export type SupportMessage = {
  id: string;
  tone: MessageTone;
  author: string;
  at: string;
  text: string;
  file: SupportFile | null;
};

export type SupportActivity = { id: string; title: string; at: string };

export type SupportRequest = {
  reference: string;
  propertyId: string | null;
  scope: RequestScope;
  category: string;
  categoryShort: string;
  related: string | null;
  relatedPath: string | null;
  subject: string;
  impact: string;
  submittedBy: string;
  origin: string | null;
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
  messages: SupportMessage[];
  activity: SupportActivity[];
};

function at(time: string, daysAgo = 0) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  const [hours, minutes] = time.split(":").map(Number);
  date.setHours(hours, minutes, 0, 0);
  return localStamp(date);
}

let counter = 0;
function nextId(prefix: string) {
  counter += 1;
  return `${prefix}-${counter}`;
}

const managerName = "Adeyemi John";
const manager = `${managerName} · Property Manager`;

function requester(
  text: string,
  when: string,
  file: SupportFile | null = null,
) {
  return {
    id: nextId("message"),
    tone: "requester" as const,
    author: manager,
    at: when,
    text,
    file,
  };
}

function support(
  text: string,
  when: string,
  tone: MessageTone = "support",
  author = "StayCity Support",
) {
  return { id: nextId("message"), tone, author, at: when, text, file: null };
}

function events(list: [string, string][]) {
  return list.map(([title, when]) => ({
    id: nextId("activity"),
    title,
    at: when,
  }));
}

const property = "oceanview-apartments";

function seed(
  request: Omit<SupportRequest, "propertyId" | "submittedBy" | "origin"> &
    Partial<Pick<SupportRequest, "origin" | "submittedBy">>,
): SupportRequest {
  return {
    propertyId: property,
    submittedBy: managerName,
    origin: null,
    ...request,
  };
}

const seeds: SupportRequest[] = [
  seed({
    reference: "SC-1025",
    scope: "Property",
    category: "Rooms & Inventory",
    categoryShort: "Inventory",
    related: "RES-1046",
    relatedPath: "reservations/RES-1046",
    subject: "Eligible room unavailable",
    impact: "An active arrival is affected",
    status: "In progress",
    createdAt: at("09:45", 1),
    updatedAt: at("10:15"),
    messages: [
      requester(
        "The available room list differs from the room status. Please help verify eligibility.",
        at("09:45", 1),
        { name: "availability-check.png", size: 245 * 1024 },
      ),
      support(
        "We are checking the inventory and reservation records. We will update this request.",
        at("10:15"),
      ),
    ],
    activity: events([
      ["Request submitted", at("09:45", 1)],
      ["Assigned to Support", at("09:52", 1)],
      ["Review in progress", at("10:15")],
    ]),
  }),
  seed({
    reference: "SC-1026",
    scope: "Property",
    category: "Staff & access",
    categoryShort: "Staff & access",
    related: "STA-008",
    relatedPath: "staff/staff-chinedu-okeke",
    subject: "Staff access issue",
    impact: "One staff member cannot work",
    status: "Action needed",
    createdAt: at("09:05", 1),
    updatedAt: at("09:30"),
    messages: [
      requester(
        "A staff member cannot access this property after signing in.",
        at("09:05", 1),
      ),
      support(
        "Please confirm the affected staff access reference and the error shown. Do not share login credentials.",
        at("09:30"),
      ),
    ],
    activity: events([
      ["Request submitted", at("09:05", 1)],
      ["Assigned to Support", at("09:14", 1)],
      ["Information requested", at("09:30", 1)],
    ]),
  }),
  seed({
    reference: "SC-1027",
    scope: "Property",
    category: "Finance",
    categoryShort: "Finance",
    related: "RES-1044",
    relatedPath: "reservations/RES-1044",
    subject: "Payment reconciliation",
    impact: "A guest balance is incorrect",
    status: "Submitted",
    createdAt: at("17:20", 2),
    updatedAt: at("17:20", 2),
    messages: [
      requester(
        "A settled payment is not matched to the guest balance for this stay.",
        at("17:20", 2),
      ),
    ],
    activity: events([["Request submitted", at("17:20", 2)]]),
  }),
  seed({
    reference: "SC-1023",
    scope: "Property",
    category: "Reports",
    categoryShort: "Reports",
    related: "Report request",
    relatedPath: "reports",
    subject: "PMS report retrieval",
    impact: "Monthly reporting is delayed",
    status: "Resolved",
    createdAt: at("10:30", 3),
    updatedAt: at("14:10", 3),
    messages: [
      requester(
        "The report could not be retrieved for the selected period.",
        at("10:30", 3),
      ),
      support(
        "The report retrieval issue has been resolved. Please confirm whether you can access the report now.",
        at("14:10", 3),
      ),
    ],
    activity: events([
      ["Request submitted", at("10:30", 3)],
      ["Assigned to Support", at("10:50", 3)],
      ["Resolution recorded", at("14:10", 3)],
    ]),
  }),
  seed({
    reference: "SC-1021",
    scope: "Property",
    category: "Settings",
    categoryShort: "Settings",
    related: "Stay policies",
    relatedPath: "settings/stay-policies",
    subject: "Unable to save settings",
    impact: "Policy updates are delayed",
    status: "Closed",
    createdAt: at("15:40", 5),
    updatedAt: at("11:00", 4),
    messages: [
      requester(
        "Stay policy changes did not save after review.",
        at("15:40", 5),
      ),
      support(
        "The settings save issue has been fixed. Please try saving your changes again.",
        at("10:40", 4),
      ),
    ],
    activity: events([
      ["Request submitted", at("15:40", 5)],
      ["Assigned to Support", at("16:05", 5)],
      ["Request closed", at("11:00", 4)],
    ]),
  }),
  seed({
    reference: "SC-1030",
    scope: "Property-side relay",
    origin: "StayCity Support",
    submittedBy: "StayCity Support",
    category: "Pre-arrival request",
    categoryShort: "Pre-arrival",
    related: "RES-1045",
    relatedPath: "reservations/RES-1045",
    subject: "Booking assistance",
    impact: "A guest is waiting for an answer",
    status: "Action needed",
    createdAt: at("10:05", 1),
    updatedAt: at("10:20"),
    messages: [
      support(
        "The guest has asked whether a late arrival can be accommodated. Please confirm availability using the authorised reservation workflow.",
        at("10:05", 1),
        "support",
        "StayCity Support · Request relayed to property",
      ),
      support(
        "Please reply with an update. StayCity will communicate the outcome to the guest. This reply does not change the reservation.",
        at("10:20"),
        "support-muted",
      ),
    ],
    activity: events([
      ["Property-side case shared", at("10:05", 1)],
      ["Information requested", at("10:20", 1)],
    ]),
  }),
];

let requests = seeds;
let attempts = 0;
let nextNumber = 1028;
let listLoaded = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emit() {
  listeners.forEach((listener) => listener());
}

export function useSupportRequests() {
  return useSyncExternalStore(
    subscribe,
    () => requests,
    () => seeds,
  );
}

export function useRequestsLoaded() {
  return useSyncExternalStore(
    subscribe,
    () => listLoaded,
    () => false,
  );
}

export function markRequestsLoaded() {
  listLoaded = true;
  emit();
}

export function canSee(
  request: SupportRequest,
  propertyId: string,
  manager: boolean,
  userName: string,
) {
  if (request.scope === "Personal") return true;
  if (request.propertyId !== propertyId) return false;
  return manager || request.submittedBy === userName;
}

export function sortByUpdate(list: SupportRequest[]) {
  return [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export type SubmitOutcome = "saved" | "unconfirmed";

export function nextSubmitOutcome(): SubmitOutcome {
  attempts += 1;
  return attempts === 1 ? "unconfirmed" : "saved";
}

const categoryMap: Record<string, { label: string; short: string }> = {
  "Availability or inventory discrepancy": {
    label: "Rooms & Inventory",
    short: "Inventory",
  },
  "Confirmed booking cannot be honoured": {
    label: "Reservations",
    short: "Reservations",
  },
  "Reservation or booking issue": {
    label: "Reservations",
    short: "Reservations",
  },
  "Payment or settlement issue": { label: "Finance", short: "Finance" },
  "Staff access issue": { label: "Staff & access", short: "Staff & access" },
  "Platform or technical problem": { label: "Technical", short: "Technical" },
};

export type NewRequest = {
  propertyId: string | null;
  scope: "Property" | "Personal";
  category: string;
  related: string | null;
  subject: string;
  description: string;
  impact: string;
  file: SupportFile | null;
  submittedBy: string;
  author: string;
};

function reserveReference() {
  while (requests.some((item) => item.reference === `SC-${nextNumber}`)) {
    nextNumber += 1;
  }
  const reference = `SC-${nextNumber}`;
  nextNumber += 1;
  return reference;
}

export function createSupportRequest(input: NewRequest) {
  const now = localStamp();
  const reference = reserveReference();
  const category = categoryMap[input.category] ?? {
    label: "My account",
    short: "My account",
  };
  const request: SupportRequest = {
    reference,
    propertyId: input.propertyId,
    scope: input.scope,
    category: category.label,
    categoryShort: category.short,
    related: input.related,
    relatedPath: input.related ? `reservations/${input.related}` : null,
    subject: input.subject,
    impact: input.impact,
    submittedBy: input.submittedBy,
    origin: null,
    status: "Submitted",
    createdAt: now,
    updatedAt: now,
    messages: [
      {
        id: nextId("message"),
        tone: "requester",
        author: input.author,
        at: now,
        text: input.description,
        file: input.file,
      },
    ],
    activity: [{ id: nextId("activity"), title: "Request submitted", at: now }],
  };
  requests = [request, ...requests];
  emit();
  return reference;
}

function update(
  reference: string,
  change: (request: SupportRequest, now: string) => Partial<SupportRequest>,
) {
  const now = localStamp();
  requests = requests.map((request) =>
    request.reference === reference
      ? { ...request, ...change(request, now), updatedAt: now }
      : request,
  );
  emit();
}

function withActivity(request: SupportRequest, title: string, now: string) {
  return [...request.activity, { id: nextId("activity"), title, at: now }];
}

export function sendReply(
  reference: string,
  author: string,
  text: string,
  file: SupportFile | null,
) {
  update(reference, (request, now) => ({
    status: request.status === "Action needed" ? "In progress" : request.status,
    messages: [
      ...request.messages,
      { id: nextId("message"), tone: "requester", author, at: now, text, file },
    ],
    activity: withActivity(request, "Reply sent", now),
  }));
}

export function confirmResolution(reference: string) {
  update(reference, (request, now) => ({
    status: "Closed",
    activity: withActivity(request, "Request closed", now),
  }));
}

export function requestReview(reference: string) {
  update(reference, (request, now) => ({
    status: "In progress",
    activity: withActivity(request, "Review requested", now),
  }));
}

export function requestReopening(reference: string) {
  update(reference, (request, now) => ({
    status: "Submitted",
    activity: withActivity(request, "Reopening requested", now),
  }));
}

function timeOf(date: Date) {
  return date
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    .replace(/ /g, " ");
}

function dayOf(date: Date) {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function requestTimeLabel(value: string) {
  const date = new Date(value);
  const today = new Date().toDateString() === date.toDateString();
  return `${today ? "Today" : dayOf(date)} · ${timeOf(date)}`;
}

export function activityTimeLabel(value: string) {
  const date = new Date(value);
  return `${dayOf(date)} · ${timeOf(date)}`;
}

export function fileSizeLabel(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
