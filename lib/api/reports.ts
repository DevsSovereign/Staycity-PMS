import { download, request } from "./client";
import type {
  DateKey,
  PageQuery,
  Paginated,
  SectionState,
  Timestamp,
  Undocumented,
} from "./types";

export type ReportPeriodKey =
  | "today"
  | "yesterday"
  | "last-7-days"
  | "last-30-days"
  | "this-month"
  | "last-month"
  | "custom";

export type ReportPeriodQuery = {
  period?: ReportPeriodKey;
  from?: DateKey;
  to?: DateKey;
};

export type ReportPeriod = {
  key: ReportPeriodKey;
  label?: string;
  from: DateKey;
  to: DateKey;
  days?: number;
  complete: boolean;
  timezone?: string;
};

export type MetricComparison = {
  current: number | null;
  previous: number | null;
  change: number | null;
  changePercent: number | null;
  changePoints: number | null;
  direction: "UP" | "DOWN" | "FLAT" | "UNKNOWN" | string;
  unavailableReason: string | null;
};

export type ReportMetric = {
  key: string;
  label: string;
  unit: string;
  basis?: string;
  value: number | null;
  currency: string | null;
  denominator: number | string | null;
  denominatorLabel: string | null;
  comparison: MetricComparison | null;
  available: boolean;
  unavailableReason: string | null;
};

export type ReportComparison = {
  comparable: boolean;
  label: string | null;
  from: DateKey | null;
  to: DateKey | null;
  reason: string | null;
};

export type ReportMeta = {
  report: string;
  title: string;
  period: ReportPeriod;
  comparison: ReportComparison | null;
  currency: string;
  generatedAt: Timestamp;
  dataThrough: Timestamp;
  historyNote: string | null;
  permissions: string[];
};

export type ReportSection =
  | "overview"
  | "occupancy"
  | "occupancy/forecast"
  | "reservations"
  | "rooms"
  | "operations"
  | "financial";

export type RecordSubject =
  | "stays"
  | "reservations"
  | "cancellations"
  | "no-shows"
  | "arrivals"
  | "departures"
  | "cleaning"
  | "issues"
  | "blocks"
  | "payments"
  | "balances";

export const recordSubjects: RecordSubject[] = [
  "stays",
  "reservations",
  "cancellations",
  "no-shows",
  "arrivals",
  "departures",
  "cleaning",
  "issues",
  "blocks",
  "payments",
  "balances",
];

export type CatalogueReport = {
  key: string;
  title: string;
  description: string;
  action: string;
  path: string;
};

export type ReportCatalogue = {
  property: {
    id: string;
    reference: string;
    name: string;
    kind: string;
    currency: string;
    timezone: string;
    today: DateKey;
  };
  permissions: string[];
  roles: string[];
  reports: CatalogueReport[];
  withheld: { key: string; title: string; reason: string }[];
  periods: { key: ReportPeriodKey; requiresDates: boolean }[];
  defaultPeriod: ReportPeriodKey;
  canExport: boolean;
  historyFrom: Record<string, DateKey | null>;
};

export type ReportBlock = {
  key?: string;
  title?: string;
  label?: string;
  state: SectionState;
  note?: string | null;
  records?: { subject: RecordSubject; filter?: Record<string, string> };
} & Record<string, unknown>;

export type ReportSectionData = {
  meta?: ReportMeta;
  period: ReportPeriod;
  generatedAt: Timestamp;
  dataThrough: Timestamp;
  historyNote: string | null;
  comparison: ReportComparison | null;
  currency: string | null;
  headlines: ReportMetric[];
  sections?: ReportBlock[];
  exploreReports?: CatalogueReport[];
} & Record<string, unknown>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readSection(raw: unknown): ReportSectionData {
  const data = isRecord(raw) ? raw : {};
  const meta = isRecord(data.meta) ? data.meta : {};
  const pick = (key: string) => meta[key] ?? data[key] ?? null;
  return {
    ...data,
    period: pick("period") as ReportPeriod,
    generatedAt: pick("generatedAt") as Timestamp,
    dataThrough: pick("dataThrough") as Timestamp,
    historyNote:
      typeof pick("historyNote") === "string"
        ? (pick("historyNote") as string)
        : null,
    comparison: isRecord(pick("comparison"))
      ? (pick("comparison") as ReportComparison)
      : null,
    currency:
      typeof pick("currency") === "string"
        ? (pick("currency") as string)
        : null,
    headlines: Array.isArray(data.headlines)
      ? (data.headlines.filter(isRecord) as ReportMetric[])
      : [],
  };
}

function readRecords(raw: unknown): RecordsPage {
  const data = isRecord(raw) ? raw : {};
  const meta = isRecord(data.meta) ? data.meta : {};
  const page = readExports(data);
  return {
    ...(data as RecordsPage),
    period: (meta.period ?? data.period) as ReportPeriod,
    generatedAt: (meta.generatedAt ?? data.generatedAt) as Timestamp,
    dataThrough: (meta.dataThrough ?? data.dataThrough) as Timestamp,
    items: page.items as Undocumented[],
    pagination: page.pagination,
  };
}

function readExports(raw: unknown): Paginated<ReportExport> {
  const data = isRecord(raw) ? raw : {};
  const items = (Array.isArray(data.items) ? data.items : []).filter(
    isRecord,
  ) as ReportExport[];
  const pagination = isRecord(data.pagination) ? data.pagination : {};
  const count = (value: unknown, fallback: number) =>
    typeof value === "number" && Number.isFinite(value) ? value : fallback;
  return {
    items,
    pagination: {
      page: count(pagination.page, 1),
      pageSize: count(pagination.pageSize, items.length),
      total: count(pagination.total, items.length),
      totalPages: count(pagination.totalPages, 1),
    },
  };
}

export type MetricDefinition = {
  key: string;
  label?: string;
  name?: string;
  title?: string;
  description?: string;
  definition?: string;
  unit?: string;
  basis?: string;
  eventBasis?: string;
  includes?: string[] | string;
  excludes?: string[] | string;
  inclusions?: string[] | string;
  exclusions?: string[] | string;
  denominator?: string | null;
};

export type ReportDefinitions =
  | MetricDefinition[]
  | {
      metrics?: MetricDefinition[];
      definitions?: MetricDefinition[];
      items?: MetricDefinition[];
    };

export type RecordsPage = {
  subject: RecordSubject;
  label: string;
  period: ReportPeriod;
  generatedAt: Timestamp;
  dataThrough: Timestamp;
  filter: Record<string, string>;
  emptyState: "RESULTS" | "NO_MATCHING_RECORDS" | "EMPTY";
  items: Undocumented[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

export type RecordFilters = {
  offerId?: string;
  source?: string;
  status?: string;
  severity?: string;
  room?: string;
};

export type ExportReport =
  | "occupancy"
  | "reservations"
  | "rooms"
  | "operations"
  | "financial"
  | "records";

export type ExportFormat = "CSV" | "PDF";

export type ExportInput = {
  report: ExportReport;
  subject?: RecordSubject;
  format: ExportFormat;
  period: ReportPeriodKey;
  from?: DateKey | null;
  to?: DateKey | null;
  filters?: RecordFilters;
};

export type ReportExport = {
  id: string;
  reference?: string;
  report: ExportReport;
  subject?: RecordSubject | null;
  format: ExportFormat;
  status: string;
  period?: ReportPeriod | ReportPeriodKey | null;
  filters?: RecordFilters | null;
  reason?: string | null;
  failureReason?: string | null;
  failure?: { code?: string; message?: string } | null;
  retryable?: boolean;
  fileName?: string | null;
  filename?: string | null;
  createdAt?: Timestamp;
  preparedAt?: Timestamp | null;
};

export function definitionList(data: ReportDefinitions | undefined) {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  return data.metrics ?? data.definitions ?? data.items ?? [];
}

export function exportReady(item: ReportExport) {
  return /^(READY|COMPLETED|SUCCEEDED|PREPARED)$/i.test(item.status);
}

export function exportFailed(item: ReportExport) {
  return /FAIL/i.test(item.status);
}

export function exportFailureReason(item: ReportExport) {
  return item.failureReason ?? item.reason ?? item.failure?.message ?? null;
}

const exportPath = (exportId: string) =>
  `reports/exports/${encodeURIComponent(exportId)}`;

export const reportsApi = {
  catalogue: (propertyId: string) =>
    request<ReportCatalogue>("reports", { propertyId }),

  definitions: (propertyId: string) =>
    request<ReportDefinitions>("reports/definitions", { propertyId }),

  section: async (
    propertyId: string,
    section: ReportSection,
    period: ReportPeriodQuery = {},
  ) =>
    readSection(
      await request<unknown>(`reports/${section}`, {
        propertyId,
        query: period,
      }),
    ),

  records: async (
    propertyId: string,
    subject: RecordSubject,
    query: ReportPeriodQuery & PageQuery & RecordFilters = {},
  ) =>
    readRecords(
      await request<unknown>(`reports/records/${subject}`, {
        propertyId,
        query,
      }),
    ),

  exports: async (propertyId: string, query: PageQuery = {}) =>
    readExports(
      await request<unknown>("reports/exports", { propertyId, query }),
    ),

  createExport: (propertyId: string, body: ExportInput) =>
    request<ReportExport>("reports/exports", {
      method: "POST",
      propertyId,
      body,
    }),

  exportStatus: (propertyId: string, exportId: string) =>
    request<ReportExport>(exportPath(exportId), { propertyId }),

  retryExport: (propertyId: string, exportId: string) =>
    request<ReportExport>(`${exportPath(exportId)}/retry`, {
      method: "POST",
      propertyId,
    }),

  downloadExport: (propertyId: string, exportId: string) =>
    download(`${exportPath(exportId)}/download`, { propertyId }),
};

export const reportKeys = {
  all: (propertyId: string) => ["reports", propertyId] as const,
  catalogue: (propertyId: string) =>
    ["reports", propertyId, "catalogue"] as const,
  definitions: (propertyId: string) =>
    ["reports", propertyId, "definitions"] as const,
  section: (
    propertyId: string,
    section: ReportSection,
    period: ReportPeriodQuery,
  ) => ["reports", propertyId, "section", section, period] as const,
  records: (propertyId: string, subject: RecordSubject, query: object) =>
    ["reports", propertyId, "records", subject, query] as const,
  exports: (propertyId: string) => ["reports", propertyId, "exports"] as const,
  export: (propertyId: string, exportId: string) =>
    ["reports", propertyId, "exports", exportId] as const,
};
