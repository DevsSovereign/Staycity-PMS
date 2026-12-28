import { request } from "./client";
import type { Operation, PageQuery, Pagination, Timestamp } from "./types";

export type SubscriptionNotice =
  | { available: false; message: string }
  | {
      available: true;
      billingDetailsVisible: true;
      state: string;
      restricted: boolean;
      blocked: string[];
      stillAvailable: string[];
      graceEndsAt: Timestamp | null;
      invoiceReference: string | null;
      reason: string | null;
      nextAction: string | null;
      canPay: false;
      note: string;
    }
  | {
      available: true;
      billingDetailsVisible: false;
      restricted: boolean;
      blocked: string[];
      stillAvailable: string[];
      message: string;
    };

export type PropertySettingsUpdate = {
  displayDescription?: string;
  receptionPhone?: string;
  receptionEmail?: string;
  operationalContactName?: string;
  operationalContactRole?: string;
  houseRules?: string[];
  allowedActivities?: string[];
  quietHoursFrom?: string | null;
  quietHoursTo?: string | null;
  reason?: string;
};

export type PropertySettings = {
  displayDescription: string;
  receptionPhone: string;
  receptionEmail: string;
  operationalContactName: string;
  operationalContactRole: string;
  houseRules: string[];
  allowedActivities: string[];
  quietHoursFrom: string;
  quietHoursTo: string;
  address: string | null;
  legalIdentity: string | null;
  timezone: string | null;
  currency: string | null;
  verificationStatus: string | null;
  commercial: unknown;
};

export type StayPolicy = {
  checkInWindowOpens: string;
  checkInCutOffTime: string;
  preparationMinutes: number | null;
  earlyArrivalAllowed: boolean;
  lateArrivalAllowed: boolean;
  lateCheckOutAllowed: boolean;
  lateCheckOutUntil: string | null;
  noShowGraceMinutes: number | null;
  timezone: string | null;
};

export type StayPolicyUpdate = {
  [K in keyof Omit<StayPolicy, "timezone">]?: StayPolicy[K] | null;
} & { reason?: string };

export type SettingsArea = "PROPERTY_PROFILE" | "STAY_POLICY" | "HOUSE_RULES";

export type SettingsSlug =
  | "profile"
  | "stay-policies"
  | "commercial-policies"
  | "history"
  | "account"
  | "security"
  | "notifications";

export type SettingsLandingArea = {
  slug: SettingsSlug;
  key: string;
  title: string | null;
  description: string | null;
  personal: boolean;
  readOnly: boolean;
};

export type HistoryRow = {
  id: string;
  area: string | null;
  setting: string;
  before: string;
  after: string;
  at: string | null;
  by: string | null;
  reason: string | null;
};

export type AccountSettings = {
  fullName: string | null;
  email: string | null;
  nameEditable: boolean;
  notes: { label: string; value: string }[];
};

export type NotificationPreference = {
  category: string;
  channel: "IN_APP" | "EMAIL";
  enabled: boolean;
};

export type NotificationPreferenceRow = NotificationPreference & {
  label: string | null;
  description: string | null;
  mandatory: boolean;
};

type Raw = Record<string, unknown>;

function asRecord(value: unknown): Raw | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Raw)
    : null;
}

export function pick(raw: unknown, ...paths: string[]): unknown {
  for (const path of paths) {
    let current: unknown = raw;
    for (const key of path.split(".")) current = asRecord(current)?.[key];
    if (current !== undefined && current !== null && current !== "")
      return current;
  }
  return null;
}

export function text(raw: unknown, ...paths: string[]) {
  const value = pick(raw, ...paths);
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return null;
}

function count(raw: unknown, ...paths: string[]) {
  const value = pick(raw, ...paths);
  if (value === null) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function flag(raw: unknown, ...paths: string[]) {
  const value = pick(raw, ...paths);
  return value === true || value === "true";
}

export function records(value: unknown): Raw[] {
  return Array.isArray(value)
    ? value.map(asRecord).filter((item): item is Raw => item !== null)
    : [];
}

export function listOf(raw: unknown, ...keys: string[]): Raw[] {
  if (Array.isArray(raw)) return records(raw);
  for (const key of keys) {
    const value = asRecord(raw)?.[key];
    if (Array.isArray(value)) return records(value);
  }
  return [];
}

function strings(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

export function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value))
    return value.length ? value.map(displayValue).join(", ") : "—";
  if (typeof value === "object")
    return Object.entries(value as Raw)
      .map(([key, item]) => `${key}: ${displayValue(item)}`)
      .join(", ");
  return String(value);
}

const slugMatchers: [RegExp, SettingsSlug][] = [
  [/SECURITY|PASSWORD|SESSION/, "security"],
  [/HISTORY/, "history"],
  [/COMMERCIAL/, "commercial-policies"],
  [/STAY|POLIC|HOUSE/, "stay-policies"],
  [/PROFILE|PROPERTY/, "profile"],
  [/NOTIFICATION/, "notifications"],
  [/ACCOUNT/, "account"],
];

const personalSlugs = new Set<SettingsSlug>([
  "account",
  "security",
  "notifications",
]);

export function toLandingAreas(raw: unknown): SettingsLandingArea[] {
  const areas: SettingsLandingArea[] = [];
  for (const area of listOf(raw, "areas", "items", "cards")) {
    const key = text(area, "key", "area", "id", "slug", "code") ?? "";
    const slug = slugMatchers.find(([pattern]) =>
      pattern.test(key.toUpperCase().replace(/-/g, "_")),
    )?.[1];
    if (!slug || areas.some((item) => item.slug === slug)) continue;
    const group = (text(area, "group", "scope", "section") ?? "").toUpperCase();
    areas.push({
      slug,
      key,
      title: text(area, "title", "label", "name"),
      description: text(area, "description", "summary"),
      personal: group
        ? group.includes("PERSONAL") || group.includes("MY")
        : personalSlugs.has(slug),
      readOnly:
        flag(area, "readOnly") || pick(area, "editable", "canEdit") === false,
    });
  }
  return areas;
}

export function toPropertySettings(raw: unknown): PropertySettings {
  return {
    displayDescription:
      text(raw, "content.displayDescription", "displayDescription") ?? "",
    receptionPhone:
      text(raw, "contacts.receptionPhone", "receptionPhone") ?? "",
    receptionEmail:
      text(raw, "contacts.receptionEmail", "receptionEmail") ?? "",
    operationalContactName:
      text(raw, "contacts.operationalContactName", "operationalContactName") ??
      "",
    operationalContactRole:
      text(raw, "contacts.operationalContactRole", "operationalContactRole") ??
      "",
    houseRules: strings(pick(raw, "content.houseRules", "houseRules")),
    allowedActivities: strings(
      pick(raw, "content.allowedActivities", "allowedActivities"),
    ),
    quietHoursFrom:
      text(
        raw,
        "content.quietHours.from",
        "content.quietHours.start",
        "content.quietHoursFrom",
        "quietHoursFrom",
      ) ?? "",
    quietHoursTo:
      text(
        raw,
        "content.quietHours.to",
        "content.quietHours.end",
        "content.quietHoursTo",
        "quietHoursTo",
      ) ?? "",
    address: text(
      raw,
      "address",
      "verified.address",
      "identity.address",
      "identity.location",
    ),
    legalIdentity: text(
      raw,
      "legalIdentity",
      "verified.legalIdentity",
      "identity.legalName",
    ),
    timezone: text(
      raw,
      "operational.timezone",
      "timezone",
      "property.timezone",
    ),
    currency: text(
      raw,
      "operational.currency",
      "currency",
      "property.currency",
    ),
    verificationStatus:
      text(
        raw,
        "verificationStatus",
        "verified.status",
        "identity.verificationStatus",
      ) ?? (pick(raw, "identity.verified") === true ? "VERIFIED" : null),
    commercial: pick(raw, "commercial"),
  };
}

export function toStayPolicy(raw: unknown): StayPolicy {
  return {
    checkInWindowOpens:
      text(raw, "arrivals.checkInWindowOpens", "checkInWindowOpens") ?? "",
    checkInCutOffTime:
      text(
        raw,
        "arrivals.checkInCutOffTime",
        "checkInCutOffTime",
        "noShow.checkInCutOffTime",
      ) ?? "",
    preparationMinutes: count(
      raw,
      "preparation.preparationMinutes",
      "preparationMinutes",
    ),
    earlyArrivalAllowed: flag(
      raw,
      "arrivals.earlyArrivalAllowed",
      "earlyArrivalAllowed",
    ),
    lateArrivalAllowed: flag(
      raw,
      "arrivals.lateArrivalAllowed",
      "lateArrivalAllowed",
    ),
    lateCheckOutAllowed: flag(
      raw,
      "departures.lateCheckOutAllowed",
      "lateCheckOutAllowed",
    ),
    lateCheckOutUntil: text(
      raw,
      "departures.lateCheckOutUntil",
      "lateCheckOutUntil",
    ),
    noShowGraceMinutes: count(raw, "noShow.graceMinutes", "noShowGraceMinutes"),
    timezone: text(raw, "approved.timezone", "timezone"),
  };
}

export function toHistoryRows(raw: unknown): HistoryRow[] {
  return listOf(raw, "items", "versions", "history").flatMap((entry, index) => {
    const id = text(entry, "id", "versionId", "version") ?? `entry-${index}`;
    const area = text(entry, "area");
    const at = text(
      entry,
      "effectiveAt",
      "changedAt",
      "createdAt",
      "occurredAt",
      "at",
    );
    const by = text(
      entry,
      "changedByName",
      "changedBy.name",
      "changedBy.fullName",
      "actorName",
      "actor.name",
      "changedBy",
    );
    const reason = text(entry, "reason");
    const changes = listOf(pick(entry, "changes", "diff", "fields"));
    const base = { area, at, by, reason };
    if (changes.length) {
      return changes.map((change, changeIndex) => ({
        ...base,
        id: `${id}-${changeIndex}`,
        setting:
          text(change, "label", "setting") ??
          text(change, "field", "key") ??
          "",
        before: displayValue(
          pick(change, "before", "previousValue", "from", "oldValue"),
        ),
        after: displayValue(pick(change, "after", "newValue", "to", "value")),
      }));
    }
    return [
      {
        ...base,
        id,
        setting:
          text(entry, "label", "setting", "field") ??
          (text(entry, "version") ? `Version ${text(entry, "version")}` : ""),
        before: displayValue(
          pick(entry, "before", "previousValue", "from", "previous"),
        ),
        after: displayValue(
          pick(entry, "after", "newValue", "to", "values", "value"),
        ),
      },
    ];
  });
}

export function toAccountSettings(raw: unknown): AccountSettings {
  const notes = listOf(pick(raw, "managedElsewhere", "where", "notes"))
    .map((item) => ({
      label: text(item, "label", "title", "item", "key") ?? "",
      value: text(item, "message", "description", "where", "value") ?? "",
    }))
    .filter((item) => item.label && item.value);
  return {
    fullName: text(
      raw,
      "account.profile.fullName",
      "account.actorName",
      "actorName",
      "fullName",
      "name",
      "account.fullName",
    ),
    email: text(
      raw,
      "account.profile.email",
      "email",
      "signInEmail",
      "account.email",
    ),
    nameEditable:
      pick(raw, "account.profile.editableFields") === null
        ? true
        : strings(pick(raw, "account.profile.editableFields")).includes(
            "fullName",
          ),
    notes,
  };
}

export function preferenceRows(raw: unknown): NotificationPreferenceRow[] {
  return listOf(raw, "preferences", "items", "categories").flatMap((item) => {
    const category = text(item, "category", "key", "id") ?? "";
    const label = text(item, "label", "title", "name");
    const description = text(item, "description", "note");
    const mandatory =
      flag(item, "mandatory", "required") || pick(item, "optional") === false;
    const channels = pick(item, "channels");
    if (Array.isArray(channels)) {
      return records(channels).flatMap((entry) => {
        const channel = text(entry, "channel");
        if (channel !== "IN_APP" && channel !== "EMAIL") return [];
        return [
          {
            category,
            label,
            description,
            mandatory: mandatory || pick(entry, "changeable") === false,
            channel,
            enabled: flag(entry, "enabled"),
          },
        ];
      });
    }
    if (asRecord(channels)) {
      return Object.entries(channels as Raw)
        .filter(([channel]) => channel === "IN_APP" || channel === "EMAIL")
        .map(([channel, enabled]) => ({
          category,
          label,
          description,
          mandatory,
          channel: channel as NotificationPreference["channel"],
          enabled:
            typeof enabled === "boolean" ? enabled : flag(enabled, "enabled"),
        }));
    }
    const channel = text(item, "channel");
    if (channel !== "IN_APP" && channel !== "EMAIL") return [];
    return [
      {
        category,
        label,
        description,
        mandatory,
        channel,
        enabled: flag(item, "enabled"),
      },
    ];
  });
}

export type SupportCaseInput = {
  category: string;
  reason: string;
  subject: string;
  description: string;
  impact?: string;
  relatedRecordType?: string;
  relatedRecordId?: string;
  attachmentUrl?: string;
  emergencyAcknowledged?: boolean;
};

export const supportStatuses = [
  "Submitted",
  "In progress",
  "Action needed",
  "Resolved",
  "Closed",
] as const;

export type SupportStatus = (typeof supportStatuses)[number];

export type Availability = { available: boolean; message: string | null };

export type HelpCategory = {
  key: string;
  title: string;
  description: string | null;
  articleCount: number | null;
};

export type HelpArticleSummary = {
  id: string;
  title: string;
  summary: string | null;
  categoryKey: string | null;
  categoryTitle: string | null;
  updatedAt: string | null;
};

export type HelpArticle = HelpArticleSummary &
  Availability & {
    lead: string | null;
    body: string | null;
    steps: { title: string; text: string }[];
    related: HelpArticleSummary[];
  };

export type SupportReason = {
  key: string;
  label: string;
  description: string | null;
  requiresRelatedRecord: boolean;
  relatedRecordTypes: string[];
  safety: boolean;
  guidance: string | null;
};

export type SupportCategory = {
  key: string;
  label: string;
  description: string | null;
  personal: boolean;
  requiresRecord: string | null;
  reasons: SupportReason[];
};

export type SupportOptions = {
  categories: SupportCategory[];
  relatedRecordTypes: string[];
  guidance: string | null;
  attachmentNote: string | null;
};

export type SupportReply = {
  id: string;
  author: string | null;
  fromSupport: boolean;
  body: string;
  at: string | null;
  attachmentUrl: string | null;
};

export type SupportCase = {
  id: string;
  reference: string;
  subject: string;
  category: string | null;
  reason: string | null;
  status: string;
  scope: string | null;
  personal: boolean;
  impact: string | null;
  description: string | null;
  relatedRecordType: string | null;
  relatedRecordId: string | null;
  submittedBy: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  replies: SupportReply[];
  activity: { id: string; title: string; at: string | null }[];
};

export type SupportCaseList = Availability & {
  items: SupportCase[];
  pagination: Pagination;
};

function availability(raw: unknown): Availability {
  return {
    available: pick(raw, "available") !== false,
    message: text(raw, "message", "emptyState.message", "reason"),
  };
}

function toArticleSummary(raw: unknown): HelpArticleSummary {
  return {
    id: text(raw, "id", "articleId", "slug") ?? "",
    title: text(raw, "title") ?? "",
    summary: text(raw, "summary", "excerpt", "description"),
    categoryKey: text(raw, "categoryKey", "category.key"),
    categoryTitle: text(
      raw,
      "categoryTitle",
      "categoryName",
      "category.title",
      "category.name",
    ),
    updatedAt: text(raw, "updatedAt", "publishedAt"),
  };
}

export function toHelpCategories(raw: unknown) {
  return {
    ...availability(raw),
    items: listOf(raw, "items", "categories").map((item): HelpCategory => ({
      key: text(item, "key", "categoryKey", "slug", "id") ?? "",
      title: text(item, "title", "name", "label") ?? "",
      description: text(item, "description", "summary"),
      articleCount:
        pick(item, "articleCount", "articles") === null
          ? null
          : Number(pick(item, "articleCount", "articles")),
    })),
  };
}

function toPagination(raw: unknown, fallbackSize: number, count: number) {
  const size = Number(
    pick(raw, "pagination.pageSize", "pageSize", "pagination.limit") ??
      fallbackSize,
  );
  const total = Number(pick(raw, "pagination.total", "total") ?? count);
  return {
    page: Number(pick(raw, "pagination.page", "page") ?? 1),
    pageSize: size,
    total,
    totalPages: Number(
      pick(raw, "pagination.totalPages") ??
        Math.max(1, Math.ceil(total / size)),
    ),
  };
}

export function toHelpArticles(raw: unknown, pageSize = 20) {
  const legacy = pick(raw, "articles");
  const source = Array.isArray(asRecord(raw)?.items)
    ? raw
    : asRecord(legacy) && !Array.isArray(legacy)
      ? legacy
      : raw;
  const items = listOf(source, "items", "records", "articles").map(
    toArticleSummary,
  );
  const pagination = toPagination(source, pageSize, items.length);
  return {
    ...availability(raw),
    noResults: pick(raw, "noResults") === true,
    items,
    pagination: {
      ...pagination,
      totalPages: Math.max(1, pagination.totalPages),
    },
  };
}

export function toHelpArticle(raw: unknown): HelpArticle {
  return {
    ...availability(raw),
    ...toArticleSummary(pick(raw, "article") ?? raw),
    lead: text(raw, "lead", "heading", "article.lead"),
    body: text(raw, "body", "content", "article.body", "article.content"),
    steps: listOf(pick(raw, "steps", "article.steps")).map((step) => ({
      title: text(step, "title", "heading") ?? "",
      text: text(step, "text", "body", "description") ?? "",
    })),
    related: listOf(pick(raw, "related", "relatedArticles")).map(
      toArticleSummary,
    ),
  };
}

export function toSupportOptions(raw: unknown): SupportOptions {
  return {
    categories: listOf(raw, "categories", "items", "options").map(
      (category) => {
        const scope = (text(category, "scope", "audience") ?? "").toUpperCase();
        return {
          key: text(category, "key", "category", "value", "id") ?? "",
          label: text(category, "label", "title", "name") ?? "",
          description: text(category, "description"),
          personal:
            scope.includes("PERSONAL") ||
            scope.includes("ACCOUNT") ||
            flag(category, "personal"),
          requiresRecord: text(category, "requiresRecord"),
          reasons: listOf(pick(category, "reasons")).map((reason) => ({
            key: text(reason, "key", "reason", "value", "id") ?? "",
            label: text(reason, "label", "title", "name") ?? "",
            description: text(reason, "description"),
            requiresRelatedRecord: flag(
              reason,
              "requiresRelatedRecord",
              "requires.relatedRecord",
              "relatedRecordRequired",
            ),
            relatedRecordTypes: strings(
              pick(reason, "relatedRecordTypes", "requires.relatedRecordTypes"),
            ),
            safety: flag(
              reason,
              "safety",
              "isSafety",
              "requiresEmergencyAcknowledgement",
              "emergency",
            ),
            guidance: text(reason, "emergencyGuidance", "guidance"),
          })),
        };
      },
    ),
    relatedRecordTypes: strings(pick(raw, "relatedRecordTypes")),
    guidance: text(raw, "emergencyGuidance", "guidance", "safety.notice"),
    attachmentNote: text(
      raw,
      "attachments.note",
      "attachments.warning",
      "attachmentWarning",
    ),
  };
}

export function toSupportCase(raw: unknown): SupportCase {
  const scope = text(raw, "scope", "caseScope", "visibility");
  const record = pick(raw, "case") ?? raw;
  return {
    id: text(record, "id", "caseId") ?? "",
    reference: text(record, "reference", "caseReference", "id") ?? "",
    subject: text(record, "subject") ?? "",
    category: text(record, "categoryLabel", "category.label", "category"),
    reason: text(record, "reasonLabel", "reason.label", "reason"),
    status: text(record, "status", "displayStatus") ?? "",
    scope,
    personal: (scope ?? "").toUpperCase().includes("PERSONAL"),
    impact: text(record, "impact"),
    description: text(record, "description"),
    relatedRecordType: text(record, "relatedRecordType"),
    relatedRecordId: text(record, "relatedRecordId"),
    submittedBy: text(
      record,
      "requesterName",
      "requester.name",
      "requester.fullName",
      "submittedBy",
    ),
    createdAt: text(record, "createdAt", "submittedAt"),
    updatedAt: text(record, "updatedAt", "lastUpdatedAt", "createdAt"),
    replies: listOf(pick(raw, "replies", "messages", "case.replies")).map(
      (reply, index) => {
        const authorType = (
          text(reply, "authorType", "from", "direction", "sender") ?? ""
        ).toUpperCase();
        return {
          id: text(reply, "id") ?? `reply-${index}`,
          author: text(reply, "authorName", "author.name", "author"),
          fromSupport:
            authorType.includes("SUPPORT") ||
            authorType.includes("ADMIN") ||
            authorType.includes("STAFF_SUPPORT"),
          body: text(reply, "body", "message", "text") ?? "",
          at: text(reply, "createdAt", "at", "sentAt"),
          attachmentUrl: text(reply, "attachmentUrl"),
        };
      },
    ),
    activity: listOf(pick(raw, "activity", "events", "timeline")).map(
      (event, index) => ({
        id: text(event, "id") ?? `event-${index}`,
        title:
          text(event, "title", "label", "description") ??
          text(event, "type") ??
          "",
        at: text(event, "occurredAt", "createdAt", "at"),
      }),
    ),
  };
}

const supportCase = (caseId: string) =>
  `hms/support/cases/${encodeURIComponent(caseId)}`;

export const settingsApi = {
  landing: (propertyId: string) =>
    request<unknown>("hms/settings", { propertyId }).then(toLandingAreas),

  subscription: (propertyId: string) =>
    request<SubscriptionNotice>("hms/settings/subscription", { propertyId }),

  property: (propertyId: string) =>
    request<unknown>("hms/settings/property", { propertyId }).then(
      toPropertySettings,
    ),

  updateProperty: (
    propertyId: string,
    body: PropertySettingsUpdate & Operation,
  ) =>
    request<unknown>("hms/settings/property", {
      method: "PATCH",
      propertyId,
      body,
    }),

  stayPolicy: (propertyId: string) =>
    request<unknown>("hms/settings/stay-policy", { propertyId }).then(
      toStayPolicy,
    ),

  updateStayPolicy: (propertyId: string, body: StayPolicyUpdate & Operation) =>
    request<unknown>("hms/settings/stay-policy", {
      method: "PATCH",
      propertyId,
      body,
    }),

  history: (propertyId: string, area?: SettingsArea) =>
    request<unknown>("hms/settings/history", {
      propertyId,
      query: { area },
    }).then(toHistoryRows),

  account: (propertyId: string) =>
    request<unknown>("hms/settings/account", { propertyId }).then(
      toAccountSettings,
    ),

  updateAccount: (propertyId: string, fullName: string) =>
    request<unknown>("hms/settings/account", {
      method: "PATCH",
      propertyId,
      body: { fullName },
    }),

  notificationPreferences: (propertyId: string) =>
    request<unknown>("hms/settings/notifications", { propertyId }).then(
      preferenceRows,
    ),

  updateNotificationPreferences: (
    propertyId: string,
    preferences: NotificationPreference[],
  ) =>
    request<unknown>("hms/settings/notifications", {
      method: "PATCH",
      propertyId,
      body: { preferences },
    }),
};

export const helpApi = {
  categories: (propertyId: string) =>
    request<unknown>("hms/help/categories", { propertyId }).then(
      toHelpCategories,
    ),

  articles: (
    propertyId: string,
    query: PageQuery & { search?: string; categoryKey?: string } = {},
  ) =>
    request<unknown>("hms/help/articles", { propertyId, query }).then((raw) =>
      toHelpArticles(raw, query.pageSize),
    ),

  article: (propertyId: string, articleId: string) =>
    request<unknown>(`hms/help/articles/${encodeURIComponent(articleId)}`, {
      propertyId,
    }).then(toHelpArticle),
};

export const supportApi = {
  options: (propertyId: string) =>
    request<unknown>("hms/support/options", { propertyId }).then(
      toSupportOptions,
    ),

  cases: (
    propertyId: string,
    query: PageQuery & { status?: SupportStatus; search?: string } = {},
  ) =>
    request<unknown>("hms/support/cases", { propertyId, query }).then(
      (raw): SupportCaseList => {
        const items = listOf(raw, "items", "cases").map(toSupportCase);
        return {
          ...availability(raw),
          items,
          pagination: toPagination(raw, query.pageSize ?? 20, items.length),
        };
      },
    ),

  get: (propertyId: string, caseId: string) =>
    request<unknown>(supportCase(caseId), { propertyId }).then(toSupportCase),

  create: (propertyId: string, body: SupportCaseInput & Operation) =>
    request<unknown>("hms/support/cases", {
      method: "POST",
      propertyId,
      body,
    }).then(toSupportCase),

  reply: (
    propertyId: string,
    caseId: string,
    body: { body: string; attachmentUrl?: string } & Operation,
  ) =>
    request<unknown>(`${supportCase(caseId)}/replies`, {
      method: "POST",
      propertyId,
      body,
    }),

  resolve: (
    propertyId: string,
    caseId: string,
    body: {
      action: "CONFIRM_RESOLVED" | "REQUEST_FURTHER_REVIEW";
      note?: string;
    },
  ) =>
    request<unknown>(`${supportCase(caseId)}/resolution`, {
      method: "POST",
      propertyId,
      body,
    }),
};

export const settingsKeys = {
  landing: (propertyId: string) => ["settings", propertyId] as const,
  subscription: (propertyId: string) =>
    ["settings", propertyId, "subscription"] as const,
  property: (propertyId: string) =>
    ["settings", propertyId, "property"] as const,
  stayPolicy: (propertyId: string) =>
    ["settings", propertyId, "stay-policy"] as const,
  historyAll: (propertyId: string) =>
    ["settings", propertyId, "history"] as const,
  history: (propertyId: string, area?: SettingsArea) =>
    ["settings", propertyId, "history", area ?? "all"] as const,
  account: (propertyId: string) => ["settings", propertyId, "account"] as const,
  notifications: (propertyId: string) =>
    ["settings", propertyId, "notifications"] as const,
};

export const helpKeys = {
  categories: (propertyId: string) =>
    ["help", propertyId, "categories"] as const,
  articles: (propertyId: string, query: object) =>
    ["help", propertyId, "articles", query] as const,
  article: (propertyId: string, articleId: string) =>
    ["help", propertyId, "article", articleId] as const,
};

export const supportKeys = {
  all: (propertyId: string) => ["support", propertyId] as const,
  options: (propertyId: string) => ["support", propertyId, "options"] as const,
  cases: (propertyId: string, query: object) =>
    ["support", propertyId, "cases", query] as const,
  detail: (propertyId: string, caseId: string) =>
    ["support", propertyId, "case", caseId] as const,
};
