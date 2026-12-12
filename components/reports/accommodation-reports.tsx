"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BedDouble, ChartLine, Wallet } from "lucide-react";
import { PageSpinner } from "@/components/ui/page-spinner";
import {
  bucketLabel,
  formatCompactNaira,
  formatCount,
  formatNaira,
  formatPercent,
  getHistoricalReport,
  getTerms,
  occupancyOf,
  periodLabel,
  shortDate,
} from "@/lib/reports/performance";
import { getTypeRecords } from "@/lib/reports/section-data";
import { cn } from "@/lib/utils/cn";
import { addDays } from "@/lib/utils/dates";
import { focusRing } from "../maintenance/maintenance-parts";
import { Legend, LineChart, chartColors } from "./report-charts";
import {
  Banner,
  Breakdown,
  Panel,
  ReportPage,
  ReportPill,
  ReportTable,
  StatCard,
  StatGrid,
  TextLink,
  TwoColumns,
  kpiTones,
  previousColor,
  useReportContext,
} from "./report-parts";

const typeColors = [
  chartColors.blue,
  chartColors.sky,
  chartColors.purple,
  chartColors.slate,
];

const millions = (value: number) => Math.round(value / 10_000) / 100;

function millionsFormat(value: number) {
  return Number.isInteger(value) ? `${value}m` : `₦${value.toFixed(2)}m`;
}

const bare = (amount: number) => formatCompactNaira(amount).replace("₦", "");

export function AccommodationPerformance({
  propertyId,
}: {
  propertyId: string;
}) {
  const context = useReportContext();
  const terms = getTerms(propertyId);
  const data = useMemo(() => {
    if (!context) return null;
    const report = getHistoricalReport(
      propertyId,
      context.scope,
      context.todayKey,
    );
    const previous = context.compare
      ? getHistoricalReport(
          propertyId,
          { ...context.scope, end: addDays(context.end, -context.length) },
          context.todayKey,
        )
      : null;
    return {
      report,
      previous: previous?.days.every((day) => day.hasData) ? previous : null,
    };
  }, [context, propertyId]);
  if (!context || !data) return <PageSpinner />;
  const { report, previous } = data;
  const base = `/properties/${propertyId}/reports/accommodation-detail`;

  return (
    <ReportPage
      propertyId={propertyId}
      crumb="Accommodation performance"
      title="Accommodation performance"
      description={`Compare rate, occupancy and actual stay-night accommodation revenue by ${terms.type}.`}
      exportPeriod={periodLabel(context.start, context.end)}
      access="accommodation"
      filters={{
        context,
        basis: "Stay-night service dates · NGN",
        withCompare: true,
      }}
    >
      {report ? (
        <>
          <StatGrid>
            <StatCard
              icon={Wallet}
              tone={kpiTones.green}
              label="Accommodation revenue"
              value={formatCompactNaira(report.revenue)}
              caption="Net lodging charges, before commission"
            />
            <StatCard
              icon={BedDouble}
              tone={kpiTones.blue}
              label="Operating occupancy"
              value={formatPercent(occupancyOf(report.capacity))}
              caption={`${formatCount(report.capacity.sold)} sold / ${formatCount(report.capacity.operating)} operating nights`}
            />
            <StatCard
              icon={ChartLine}
              tone={kpiTones.purple}
              label="ADR"
              value={formatNaira(report.adr)}
              caption={`Revenue / sold ${terms.unit} nights`}
            />
            <StatCard
              icon={ChartLine}
              tone={kpiTones.blue}
              label="RevPAR"
              value={formatNaira(report.revpar)}
              caption="Revenue / operating nights"
            />
          </StatGrid>

          <TwoColumns>
            <Panel
              title="Accommodation revenue trend"
              description="Stay-night revenue in millions of NGN"
            >
              {previous ? (
                <Legend
                  shape="square"
                  className="mt-2"
                  items={[
                    { label: "Selected period", color: chartColors.blue },
                    { label: "Previous period", color: previousColor },
                  ]}
                />
              ) : null}
              <div className="mt-3">
                <LineChart
                  label="Accommodation revenue by six-day group"
                  labels={report.revenueBuckets.map((item) =>
                    bucketLabel(item.start, item.end),
                  )}
                  tooltipTitle={(index) =>
                    bucketLabel(
                      report.revenueBuckets[index].start,
                      report.revenueBuckets[index].end,
                    )
                  }
                  allTicks
                  verticalGrid={false}
                  height={220}
                  format={millionsFormat}
                  series={[
                    {
                      id: "accommodation-revenue",
                      label: "Selected period",
                      color: chartColors.blue,
                      markers: "all",
                      hollow: true,
                      values: report.revenueBuckets.map((item) =>
                        millions(item.value),
                      ),
                    },
                    ...(previous
                      ? [
                          {
                            id: "accommodation-previous",
                            label: "Previous period",
                            color: previousColor,
                            markers: "all" as const,
                            hollow: true,
                            values: previous.revenueBuckets.map((item) =>
                              millions(item.value),
                            ),
                          },
                        ]
                      : []),
                  ]}
                />
              </div>
            </Panel>
            <Panel
              title={`Revenue by ${terms.type}`}
              description={`Actual lodging revenue · ${bare(report.revenue)} total`}
            >
              <Breakdown
                format={formatCompactNaira}
                rows={report.types.map((type, index) => ({
                  label: type.name,
                  value: type.revenue,
                  color: typeColors[index % typeColors.length],
                }))}
              />
            </Panel>
          </TwoColumns>

          <Panel
            title={`Performance by ${terms.type}`}
            description="Same historical operating-supply denominator and stay-night revenue basis."
            className="mt-3"
          >
            <ReportTable
              label={`Performance by ${terms.type}`}
              rows={report.types}
              rowKey={(row) => row.id}
              columns={[
                {
                  label: terms.Type,
                  strong: true,
                  cell: (row) => (
                    <Link
                      href={`${base}?type=${row.id}`}
                      className={cn("rounded hover:text-brand-600", focusRing)}
                    >
                      {row.name}
                    </Link>
                  ),
                },
                {
                  label: "Operating",
                  cell: (row) => formatCount(row.operating),
                },
                { label: "Sold", cell: (row) => formatCount(row.sold) },
                {
                  label: "Occupancy",
                  cell: (row) => formatPercent(occupancyOf(row), 1),
                },
                { label: "Revenue", cell: (row) => formatNaira(row.revenue) },
                { label: "ADR", cell: (row) => formatNaira(row.adr) },
                {
                  label: "RevPAR",
                  cell: (row) =>
                    formatNaira(
                      row.operating ? row.revenue / row.operating : 0,
                    ),
                },
              ]}
            />
          </Panel>
        </>
      ) : null}
    </ReportPage>
  );
}

const pageSize = 5;

export function AccommodationDetail({ propertyId }: { propertyId: string }) {
  const context = useReportContext();
  const typeParam = useSearchParams().get("type");
  const terms = getTerms(propertyId);
  const [page, setPage] = useState(0);
  const data = useMemo(() => {
    if (!context) return null;
    const report = getHistoricalReport(
      propertyId,
      context.scope,
      context.todayKey,
    );
    if (!report) return { report, detail: null };
    const typeId =
      typeParam && report.types.some((type) => type.id === typeParam)
        ? typeParam
        : report.types[0].id;
    return { report, detail: getTypeRecords(propertyId, report, typeId) };
  }, [context, propertyId, typeParam]);
  if (!context || !data) return <PageSpinner />;
  const detail = data.detail;
  const pages = detail ? Math.ceil(detail.records.length / pageSize) : 0;
  const current = Math.min(page, Math.max(0, pages - 1));
  const rows = detail
    ? detail.records.slice(current * pageSize, current * pageSize + pageSize)
    : [];

  return (
    <ReportPage
      propertyId={propertyId}
      crumb="Accommodation performance detail"
      title="Accommodation performance detail"
      description={`Supporting stay-night performance for ${detail?.type.name ?? terms.type}.`}
      exportPeriod={periodLabel(context.start, context.end)}
      access="accommodation"
      filters={{ context, basis: "Stay-night service dates · NGN" }}
    >
      {detail ? (
        <>
          <StatGrid>
            <StatCard
              icon={Wallet}
              tone={kpiTones.green}
              label="Revenue"
              value={formatCompactNaira(detail.type.revenue)}
              caption={`${formatCount(detail.type.sold)} revenue-bearing nights`}
            />
            <StatCard
              icon={BedDouble}
              tone={kpiTones.blue}
              label="Operating occupancy"
              value={formatPercent(occupancyOf(detail.type), 1)}
              caption={`${formatCount(detail.type.sold)} / ${formatCount(detail.type.operating)} nights`}
            />
            <StatCard
              icon={ChartLine}
              tone={kpiTones.purple}
              label="ADR"
              value={formatNaira(detail.type.adr)}
              caption={`${bare(detail.type.revenue)} / ${formatCount(detail.type.sold)}`}
            />
            <StatCard
              icon={ChartLine}
              tone={kpiTones.blue}
              label="RevPAR"
              value={formatNaira(
                detail.type.operating
                  ? detail.type.revenue / detail.type.operating
                  : 0,
              )}
              caption={`${bare(detail.type.revenue)} / ${formatCount(detail.type.operating)}`}
            />
          </StatGrid>

          <Panel
            title={`Supporting ${terms.unit}-night records`}
            description="Representative paginated records; totals above cover the whole filter."
            className="mt-3"
          >
            <ReportTable
              label={`Supporting ${terms.unit}-night records`}
              rows={rows}
              rowKey={(row) => row.id}
              columns={[
                {
                  label: "Stay date",
                  cell: (row) => shortDate(row.date),
                  strong: true,
                },
                { label: "Reference", cell: (row) => row.reference },
                { label: `${terms.Unit} stay`, cell: (row) => row.stay },
                {
                  label: "Night revenue",
                  cell: (row) => formatNaira(row.revenue),
                },
                {
                  label: "Actual stay",
                  cell: () => <ReportPill tone="green">Stayed</ReportPill>,
                },
                {
                  label: "Action",
                  cell: () => (
                    <TextLink
                      href={`/properties/${propertyId}/reservations`}
                      className="[&>svg]:hidden"
                    >
                      View reservation
                    </TextLink>
                  ),
                },
              ]}
            />
            {pages > 1 ? (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted">
                <span>
                  Showing {current * pageSize + 1}–
                  {current * pageSize + rows.length} of{" "}
                  {formatCount(detail.records.length)} records
                </span>
                <div className="flex gap-2">
                  {[
                    { label: "Previous", target: current - 1 },
                    { label: "Next", target: current + 1 },
                  ].map((button) => (
                    <button
                      key={button.label}
                      type="button"
                      disabled={button.target < 0 || button.target >= pages}
                      onClick={() => setPage(button.target)}
                      className={cn(
                        "h-8 rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-ink transition-colors hover:bg-canvas disabled:pointer-events-none disabled:opacity-50",
                        focusRing,
                      )}
                    >
                      {button.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </Panel>
          <Banner title="Revenue source" className="mt-6">
            Use actual attributed lodging charge records and linked verified
            corrections. Taxes, deposits, other fees and retained cancellation
            penalties are separate.
          </Banner>
        </>
      ) : null}
    </ReportPage>
  );
}
