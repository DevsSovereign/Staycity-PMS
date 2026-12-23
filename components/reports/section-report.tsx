"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  BedDouble,
  CalendarDays,
  ChartLine,
  Clock,
  FileText,
  Lock,
  Percent,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { LoadError } from "@/components/ui/load-error";
import { PageSpinner } from "@/components/ui/page-spinner";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { humanize } from "@/lib/api/labels";
import {
  reportKeys,
  reportsApi,
  type ExportReport,
  type RecordSubject,
  type ReportCatalogue,
  type ReportMetric,
  type ReportPeriodQuery,
  type ReportSection,
  type ReportSectionData,
} from "@/lib/api/reports";
import {
  formatCount,
  formatDateKey,
  formatMetric,
  formatPercent,
  formatTimestamp,
} from "@/lib/reports/format";
import { useReportPeriod } from "@/lib/reports/use-report-period";
import { cn } from "@/lib/utils/cn";
import {
  BlockGrid,
  BlockPanel,
  collectBlocks,
  sectionNotes,
} from "./report-blocks";
import { DefinitionsLink, ExportButton, PeriodPicker } from "./report-modals";
import {
  Banner,
  EmptyCard,
  Panel,
  PeriodCard,
  ReportLinkTile,
  ReportPage,
  ReportTabs,
  StatCard,
  StatGrid,
  emptyAction,
  kpiTones,
} from "./report-parts";
import { useCatalogue, useDefinitions } from "./report-queries";

export const reportSubjects: Record<string, RecordSubject[]> = {
  occupancy: ["stays"],
  reservations: [
    "reservations",
    "cancellations",
    "no-shows",
    "arrivals",
    "departures",
  ],
  operations: ["cleaning", "issues", "blocks"],
  financial: ["payments", "balances"],
};

const exportable = new Set<string>([
  "occupancy",
  "reservations",
  "rooms",
  "operations",
  "financial",
]);

export function CatalogueGate({
  children,
}: {
  children: (catalogue: ReportCatalogue) => ReactNode;
}) {
  const catalogue = useCatalogue();
  if (catalogue.isPending) return <PageSpinner />;
  if (catalogue.isError) {
    return (
      <LoadError
        error={catalogue.error}
        onRetry={() => catalogue.refetch()}
        retrying={catalogue.isFetching}
      />
    );
  }
  return <>{children(catalogue.data)}</>;
}

export function periodMeta(
  catalogue: ReportCatalogue,
  data: ReportSectionData | undefined,
) {
  const lines = [`Property-local dates · ${catalogue.property.timezone}`];
  if (data) {
    lines.push(
      `Data through ${formatTimestamp(data.dataThrough)} · Generated ${formatTimestamp(data.generatedAt)}`,
    );
  }
  return lines;
}

export function HistoryNotice({
  catalogue,
  data,
}: {
  catalogue: ReportCatalogue;
  data: ReportSectionData;
}) {
  const starts = Object.values(catalogue.historyFrom ?? {}).filter(
    (value): value is string => Boolean(value),
  );
  const earliest = starts.sort()[0];
  const before = Boolean(
    data.period && earliest && data.period.from < earliest.slice(0, 10),
  );
  const incomplete = data.period ? !data.period.complete : false;
  if (!incomplete && !before) return null;
  return (
    <div className="mt-3 flex flex-col gap-2">
      {incomplete ? (
        <Banner title="Period in progress">
          This period has not finished. Figures run to{" "}
          {formatTimestamp(data.dataThrough)}.
        </Banner>
      ) : null}
      {before ? (
        <Banner title="History begins later">
          {data.historyNote ??
            `Records for this property start on ${formatDateKey(earliest)}.`}
        </Banner>
      ) : null}
    </div>
  );
}

export function SectionBlocks({
  catalogue,
  data,
  query,
  onRetry,
  retrying,
}: {
  catalogue: ReportCatalogue;
  data: ReportSectionData;
  query: ReportPeriodQuery;
  onRetry: () => void;
  retrying: boolean;
}) {
  const definitions = useDefinitions();
  const blocks = collectBlocks(data).filter(
    (item) => item.block.state !== "NOT_PERMITTED",
  );
  const notes = sectionNotes(data);
  const currency = data.currency ?? catalogue.property.currency;
  if (blocks.length === 0 && data.headlines.length === 0) {
    return (
      <EmptyCard
        icon={ChartLine}
        title="Nothing happened in this period"
        text="There is no report activity for these dates."
      />
    );
  }
  return (
    <>
      {data.headlines.length > 0 ? (
        <StatGrid>
          {data.headlines.map((metric) => (
            <Headline
              key={metric.key}
              metric={metric}
              currency={currency}
              comparisonLabel={data.comparison?.label ?? null}
            />
          ))}
        </StatGrid>
      ) : null}
      {notes.map((note) => (
        <Banner key={note.key} title={labelOfNote(note.key)} className="mt-3">
          {note.text}
        </Banner>
      ))}
      {blocks.length > 0 ? (
        <BlockGrid>
          {blocks.map((item) => (
            <BlockPanel
              key={item.key}
              name={item.key}
              block={item.block}
              rows={item.rows}
              currency={currency}
              definitions={definitions.data}
              query={query}
              onRetry={onRetry}
              retrying={retrying}
            />
          ))}
        </BlockGrid>
      ) : null}
    </>
  );
}

function labelOfNote(key: string) {
  return humanize(key.replace(/([a-z0-9])([A-Z])/g, "$1_$2"));
}

const unitIcons: Record<string, { icon: LucideIcon; tone: string }> = {
  PERCENT: { icon: Percent, tone: kpiTones.blue },
  MONEY: { icon: Wallet, tone: kpiTones.green },
  HOURS: { icon: Clock, tone: kpiTones.amber },
  NIGHTS: { icon: BedDouble, tone: kpiTones.purple },
  DAYS: { icon: CalendarDays, tone: kpiTones.purple },
};

function comparisonCaption(
  metric: ReportMetric,
  comparisonLabel: string | null,
) {
  const comparison = metric.comparison;
  if (!comparison) return metric.denominatorLabel ?? "";
  const against = comparisonLabel ? ` vs ${comparisonLabel.toLowerCase()}` : "";
  if (
    comparison.changePoints !== null &&
    comparison.changePoints !== undefined
  ) {
    const sign = comparison.changePoints > 0 ? "+" : "";
    return `${sign}${formatCount(comparison.changePoints)} pts${against}`;
  }
  if (
    comparison.changePercent !== null &&
    comparison.changePercent !== undefined
  ) {
    const sign = comparison.changePercent > 0 ? "+" : "";
    return `${sign}${formatPercent(comparison.changePercent)}${against}`;
  }
  return comparison.unavailableReason ?? metric.denominatorLabel ?? "";
}

function Headline({
  metric,
  currency,
  comparisonLabel,
}: {
  metric: ReportMetric;
  currency: string;
  comparisonLabel: string | null;
}) {
  const style = unitIcons[metric.unit] ?? {
    icon: ChartLine,
    tone: kpiTones.blue,
  };
  const available = metric.available !== false && metric.value !== null;
  return (
    <StatCard
      icon={style.icon}
      tone={style.tone}
      label={metric.label}
      value={
        available
          ? formatMetric(
              metric.key,
              metric.value,
              metric.currency ?? currency,
              {
                key: metric.key,
                unit: metric.unit,
              },
            )
          : "—"
      }
      caption={
        available
          ? comparisonCaption(metric, comparisonLabel)
          : (metric.unavailableReason ?? "")
      }
    />
  );
}

export function SourceRecords({
  subjects,
  search,
}: {
  subjects: RecordSubject[];
  search: string;
}) {
  const { routeKey } = useWorkspace();
  if (subjects.length === 0) return null;
  return (
    <Panel
      title="Source records"
      description="The rows behind these figures."
      className="mt-3"
    >
      <div className="mt-4 grid gap-x-3 gap-y-2 md:grid-cols-2">
        {subjects.map((subject) => (
          <ReportLinkTile
            key={subject}
            href={`/properties/${routeKey}/reports/records/${subject}${search}`}
            icon={FileText}
            title={humanize(subject)}
            description={`Open the ${humanize(subject).toLowerCase()} for the selected period.`}
          />
        ))}
      </div>
    </Panel>
  );
}

export function SectionReport({ reportKey }: { reportKey: string }) {
  return (
    <CatalogueGate>
      {(catalogue) => (
        <SectionReportContent catalogue={catalogue} reportKey={reportKey} />
      )}
    </CatalogueGate>
  );
}

function SectionReportContent({
  catalogue,
  reportKey,
}: {
  catalogue: ReportCatalogue;
  reportKey: string;
}) {
  const { routeKey } = useWorkspace();
  const report = catalogue.reports.find((item) => item.key === reportKey);
  const withheld = catalogue.withheld.find((item) => item.key === reportKey);

  if (!report) {
    return (
      <ReportPage
        crumb={withheld?.title ?? humanize(reportKey)}
        title={withheld?.title ?? humanize(reportKey)}
      >
        <EmptyCard
          icon={Lock}
          title="You don’t have access to this report"
          text={withheld?.reason ?? ""}
          action={
            <Link
              href={`/properties/${routeKey}/reports`}
              className={cn(emptyAction, "inline-flex")}
            >
              Back to Reports
            </Link>
          }
        />
      </ReportPage>
    );
  }

  return <ReportBody catalogue={catalogue} report={report} />;
}

function ReportBody({
  catalogue,
  report,
}: {
  catalogue: ReportCatalogue;
  report: ReportCatalogue["reports"][number];
}) {
  const { propertyId, routeKey } = useWorkspace();
  const params = useSearchParams();
  const { query, search, setPeriod } = useReportPeriod(catalogue);
  const forecast =
    report.key === "occupancy" && params.get("view") === "forecast";
  const section = (
    forecast ? "occupancy/forecast" : report.path.replace(/^\//, "")
  ) as ReportSection;

  const data = useQuery({
    queryKey: reportKeys.section(propertyId, section, query),
    queryFn: () => reportsApi.section(propertyId, section, query),
  });

  const base = `/properties/${routeKey}/reports/${report.key}`;
  const tabSearch = (view?: string) => {
    const next = new URLSearchParams(search.replace(/^\?/, ""));
    if (view) next.set("view", view);
    const value = next.toString();
    return value ? `?${value}` : "";
  };

  return (
    <ReportPage
      crumb={report.title}
      title={report.title}
      description={report.description}
      actions={
        catalogue.canExport && exportable.has(report.key) ? (
          <ExportButton
            title={report.title}
            description={catalogue.property.name}
            input={{ report: report.key as ExportReport }}
            query={query}
          />
        ) : null
      }
      period={
        <PeriodCard
          picker={
            <PeriodPicker
              catalogue={catalogue}
              query={query}
              period={data.data?.period}
              onChange={setPeriod}
            />
          }
          meta={periodMeta(catalogue, data.data)}
        />
      }
      footer={
        <p>
          <DefinitionsLink /> for every metric on this report.
        </p>
      }
    >
      {report.key === "occupancy" ? (
        <ReportTabs
          active={forecast ? "forecast" : "history"}
          tabs={[
            { id: "history", label: "Period", href: `${base}${tabSearch()}` },
            {
              id: "forecast",
              label: "On the books",
              href: `${base}${tabSearch("forecast")}`,
            },
          ]}
        />
      ) : null}
      {data.isPending ? (
        <PageSpinner />
      ) : data.isError ? (
        <LoadError
          error={data.error}
          onRetry={() => data.refetch()}
          retrying={data.isFetching}
        />
      ) : (
        <>
          <HistoryNotice catalogue={catalogue} data={data.data} />
          <SectionBlocks
            catalogue={catalogue}
            data={data.data}
            query={query}
            onRetry={() => data.refetch()}
            retrying={data.isFetching}
          />
          <SourceRecords
            subjects={reportSubjects[report.key] ?? []}
            search={search}
          />
        </>
      )}
    </ReportPage>
  );
}
