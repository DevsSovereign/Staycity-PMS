"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BedDouble, ChartLine, CircleCheck, Clock } from "lucide-react";
import { Menu } from "@/components/ui/menu";
import { PageSpinner } from "@/components/ui/page-spinner";
import {
  bucketLabel,
  formatCount,
  formatPercent,
  generatedLabel,
  getHistoricalReport,
  getTerms,
  getUpcoming,
  occupancyOf,
  periodLabel,
  plural,
  shortDate,
  type Terms,
} from "@/lib/reports/performance";
import { setUpcomingDays } from "@/lib/reports/report-filters";
import { cn } from "@/lib/utils/cn";
import { addDays, toDateKey } from "@/lib/utils/dates";
import { focusRing } from "../maintenance/maintenance-parts";
import { BarChart, Legend, LineChart, chartColors } from "./report-charts";
import {
  Banner,
  Breakdown,
  Panel,
  PeriodCard,
  PeriodTrigger,
  NoStayActivity,
  ReportPage,
  ReportTable,
  ReportTabs,
  StatCard,
  StatGrid,
  StatRows,
  TextLink,
  kpiTones,
  percentFormat,
  periodTriggerClass,
  previousColor,
  useReportContext,
  type ReportContext,
} from "./report-parts";

export function OccupancyReport({ propertyId }: { propertyId: string }) {
  const context = useReportContext();
  const view = useSearchParams().get("view");
  if (!context) return <PageSpinner />;
  const terms = getTerms(propertyId);
  const base = `/properties/${propertyId}/reports/occupancy`;
  const tabs = (
    <ReportTabs
      active={view === "upcoming" ? "upcoming" : "historical"}
      tabs={[
        { id: "historical", label: "Historical", href: base },
        { id: "upcoming", label: "Upcoming", href: `${base}?view=upcoming` },
      ]}
    />
  );
  return view === "upcoming" ? (
    <Upcoming
      propertyId={propertyId}
      context={context}
      terms={terms}
      tabs={tabs}
    />
  ) : (
    <Historical
      propertyId={propertyId}
      context={context}
      terms={terms}
      tabs={tabs}
    />
  );
}

type ViewProps = {
  propertyId: string;
  context: ReportContext;
  terms: Terms;
  tabs: ReactNode;
};

function Historical({ propertyId, context, terms, tabs }: ViewProps) {
  const router = useRouter();
  const report = useMemo(
    () => getHistoricalReport(propertyId, context.scope, context.todayKey),
    [context.scope, context.todayKey, propertyId],
  );
  const showPrevious = context.compare && Boolean(report?.previousBuckets);

  return (
    <ReportPage
      propertyId={propertyId}
      crumb="Occupancy & availability"
      title="Occupancy & availability"
      description="Understand historical operating capacity and actual stays."
      exportPeriod={periodLabel(context.start, context.end)}
      access="occupancy"
      filters={{ context, withCompare: true }}
      noActivity={{
        description:
          "Review verified supply and stay activity for this period.",
        render: (status) => (
          <>
            <StatGrid>
              <StatCard
                icon={BedDouble}
                tone={kpiTones.blue}
                label="Operating occupancy"
                value="0%"
                caption={`0 sold / ${formatCount(status.gross)} operating nights`}
              />
              <StatCard
                icon={CircleCheck}
                tone={kpiTones.green}
                label={`Sold ${terms.unit} nights`}
                value="0"
                caption="No actual stays"
              />
              <StatCard
                icon={BedDouble}
                tone={kpiTones.purple}
                label={`Operating ${terms.unit} nights`}
                value={formatCount(status.gross)}
                caption={`${plural(status.rooms, terms.unit)} × ${plural(status.dates, "date")}`}
              />
              <StatCard
                icon={ChartLine}
                tone={kpiTones.blue}
                label="Average daily rate"
                value="N/A"
                caption="No sold nights"
              />
            </StatGrid>
            <NoStayActivity href={`/properties/${propertyId}/rooms`} />
          </>
        ),
      }}
    >
      {report ? (
        <>
          <StatGrid>
            <StatCard
              icon={BedDouble}
              tone={kpiTones.blue}
              label="Operating occupancy"
              value={
                report.complete
                  ? formatPercent(occupancyOf(report.capacity))
                  : "N/A"
              }
              caption={
                report.complete
                  ? `${formatCount(report.capacity.sold)} sold / ${formatCount(report.capacity.operating)} operating ${terms.unit} nights`
                  : "Inventory history unavailable"
              }
            />
            <StatCard
              icon={CircleCheck}
              tone={kpiTones.green}
              label={`Sold ${terms.unit} nights`}
              value={formatCount(report.capacity.sold)}
              caption="Actual revenue-bearing stays"
            />
            <StatCard
              icon={BedDouble}
              tone={kpiTones.purple}
              label={`Operating ${terms.unit} nights`}
              value={
                report.complete ? formatCount(report.capacity.operating) : "N/A"
              }
              caption={
                report.complete
                  ? `${formatCount(report.capacity.gross)} gross less ${formatCount(report.capacity.removed)} removed`
                  : "Missing historical capacity"
              }
            />
            <StatCard
              icon={Clock}
              tone={kpiTones.blue}
              label="Avg. completed stay"
              value={`${report.averageStay.toFixed(1)} nights`}
              caption={`Completed ${terms.unit}-stay cohort`}
            />
          </StatGrid>
          {tabs}

          {report.complete ? (
            <>
              <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
                <Panel
                  title="Historical occupancy trend"
                  description="Weighted operating occupancy · six-day groups"
                >
                  {showPrevious ? (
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
                      label="Historical operating occupancy by six-day group"
                      labels={report.buckets.map((bucket) =>
                        bucketLabel(bucket.start, bucket.end),
                      )}
                      tooltipTitle={(index) =>
                        bucketLabel(
                          report.buckets[index].start,
                          report.buckets[index].end,
                        )
                      }
                      allTicks
                      verticalGrid={false}
                      yMax={100}
                      height={220}
                      format={percentFormat}
                      onSelect={(index) =>
                        router.push(
                          `/properties/${propertyId}/reports/occupancy-detail?from=${toDateKey(report.buckets[index].start)}`,
                        )
                      }
                      series={[
                        {
                          id: "historical-selected",
                          label: "Selected period",
                          color: chartColors.blue,
                          markers: "all",
                          hollow: true,
                          values: report.buckets.map(
                            (bucket) =>
                              Math.round(occupancyOf(bucket) * 10) / 10,
                          ),
                        },
                        ...(showPrevious && report.previousBuckets
                          ? [
                              {
                                id: "historical-previous",
                                label: "Previous period",
                                color: previousColor,
                                markers: "all" as const,
                                hollow: true,
                                values: report.previousBuckets.map(
                                  (bucket) =>
                                    Math.round(occupancyOf(bucket) * 10) / 10,
                                ),
                              },
                            ]
                          : []),
                      ]}
                    />
                  </div>
                </Panel>

                <Panel
                  title="Capacity breakdown"
                  description={`${terms.Unit} nights`}
                >
                  <Breakdown
                    format={formatCount}
                    note="Short intraday restrictions and channel pauses do not reduce the operating denominator."
                    rows={[
                      {
                        label: "Sold and stayed",
                        value: report.capacity.sold,
                        color: chartColors.blue,
                      },
                      {
                        label: "Other operating nights",
                        value: report.capacity.operating - report.capacity.sold,
                        color: chartColors.sky,
                      },
                      {
                        label: "Genuine full-night removals",
                        value: report.capacity.removed,
                        color: chartColors.amber,
                      },
                    ]}
                  />
                </Panel>
              </div>

              <Panel
                title={`Historical performance by ${terms.type}`}
                className="mt-3"
              >
                <ReportTable
                  label={`Historical performance by ${terms.type}`}
                  rows={report.types}
                  rowKey={(row) => row.id}
                  columns={[
                    {
                      label: "Accommodation",
                      cell: (row) => row.name,
                      strong: true,
                    },
                    {
                      label: "Gross nights",
                      cell: (row) => formatCount(row.gross),
                    },
                    {
                      label: "Operating nights",
                      cell: (row) => formatCount(row.operating),
                    },
                    {
                      label: "Sold nights",
                      cell: (row) => formatCount(row.sold),
                    },
                    {
                      label: "Occupancy",
                      cell: (row) => formatPercent(occupancyOf(row), 1),
                    },
                  ]}
                />
              </Panel>
            </>
          ) : (
            <>
              <Banner
                tone="warning"
                title="Historical capacity unavailable"
                className="mt-4"
              >
                Some historical inventory records are unavailable. Occupancy and
                RevPAR cannot be verified. Actual recorded stay counts can still
                be viewed.
              </Banner>
              <Panel
                title="Available stay information"
                className="mt-4 min-h-[220px]"
              >
                <StatRows
                  rows={[
                    {
                      label: `Verified sold ${terms.unit} nights`,
                      value: formatCount(report.capacity.sold),
                    },
                    { label: "Operating supply", value: "Unavailable" },
                    { label: "Operating occupancy", value: "Unavailable" },
                  ]}
                />
              </Panel>
            </>
          )}
        </>
      ) : null}
    </ReportPage>
  );
}

const upcomingOptions = [7, 14, 30];

function Upcoming({ propertyId, context, terms, tabs }: ViewProps) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const length = context.upcomingDays;
  const days = useMemo(
    () => getUpcoming(propertyId, context.todayKey, length),
    [context.todayKey, length, propertyId],
  );
  const totals = days.reduce(
    (sum, day) => ({
      gross: sum.gross + day.gross,
      removed: sum.removed + day.removed,
      operating: sum.operating + day.operating,
      confirmed: sum.confirmed + day.confirmed,
    }),
    { gross: 0, removed: 0, operating: 0, confirmed: 0 },
  );
  const label = periodLabel(context.today, addDays(context.today, length - 1));
  const generated = generatedLabel(context.generatedAt);
  const shown = expanded ? days : days.slice(0, 3);

  return (
    <ReportPage
      propertyId={propertyId}
      crumb="Occupancy & availability"
      title="Occupancy & availability"
      description="See future confirmed commitments and remaining shared capacity."
      access="occupancy"
      exportPeriod={label}
      period={
        <PeriodCard
          picker={
            <Menu
              triggerLabel={`Period: ${label}`}
              triggerClassName={periodTriggerClass}
              panelClassName="w-[270px] p-2"
              trigger={<PeriodTrigger label={label} />}
            >
              {(close) => (
                <ul className="flex flex-col gap-1">
                  {upcomingOptions.map((option) => (
                    <li key={option}>
                      <button
                        type="button"
                        role="menuitemradio"
                        aria-checked={option === length}
                        onClick={() => {
                          setUpcomingDays(option);
                          setExpanded(false);
                          close();
                        }}
                        className={cn(
                          "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-[13px] transition-colors",
                          option === length
                            ? "bg-brand-50 font-semibold text-brand-600"
                            : "text-ink hover:bg-canvas",
                          focusRing,
                        )}
                      >
                        Next {option} days
                        <span className="text-xs text-ink-muted">
                          {periodLabel(
                            context.today,
                            addDays(context.today, option - 1),
                          )}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Menu>
          }
          meta={[
            `Future stay dates · as of ${generated}`,
            `Generated ${generated}`,
          ]}
        />
      }
    >
      <StatGrid>
        <StatCard
          icon={BedDouble}
          tone={kpiTones.blue}
          label="On-the-books occupancy"
          value={formatPercent(
            totals.operating ? (totals.confirmed / totals.operating) * 100 : 0,
          )}
          caption={`${formatCount(totals.confirmed)} confirmed / ${formatCount(totals.operating)} operating nights`}
        />
        <StatCard
          icon={CircleCheck}
          tone={kpiTones.green}
          label={`Confirmed ${terms.unit} nights`}
          value={formatCount(totals.confirmed)}
          caption="Actual future commitments"
        />
        <StatCard
          icon={BedDouble}
          tone={kpiTones.purple}
          label={`Operating ${terms.unit} nights`}
          value={formatCount(totals.operating)}
          caption={`${formatCount(totals.gross)} gross less ${formatCount(totals.removed)} full-night removals`}
        />
        <StatCard
          icon={ChartLine}
          tone={kpiTones.amber}
          label="Uncommitted capacity"
          value={formatCount(totals.operating - totals.confirmed)}
          caption="Not guaranteed bookable"
        />
      </StatGrid>
      {tabs}

      <Panel
        title="Upcoming commitments"
        description={`${terms.Unit}-night counts; full-stay eligibility remains authoritative.`}
        className="mt-3"
      >
        <Legend
          shape="square"
          className="mt-2"
          items={[
            { label: "Confirmed", color: chartColors.blue },
            { label: "Uncommitted operating capacity", color: chartColors.sky },
            { label: "Removed", color: chartColors.amber },
          ]}
        />
        <div className="mt-3">
          <BarChart
            stacked
            label={`Upcoming ${terms.unit}-night commitments by stay date`}
            labels={days.map((day) => shortDate(day.date))}
            tooltipTitle={(index) => shortDate(days[index].date)}
            allTicks={length <= 14}
            yMax={Math.max(...days.map((day) => day.gross))}
            maxBarWidth={44}
            height={240}
            format={(value) => `${Math.round(value)}`}
            onSelect={(index) =>
              router.push(
                `/properties/${propertyId}/reports/booking-movement?date=${days[index].key}`,
              )
            }
            series={[
              {
                id: "upcoming-confirmed",
                label: "Confirmed",
                color: chartColors.blue,
                values: days.map((day) => day.confirmed),
              },
              {
                id: "upcoming-uncommitted",
                label: "Uncommitted operating capacity",
                color: chartColors.sky,
                values: days.map((day) => day.uncommitted),
              },
              {
                id: "upcoming-removed",
                label: "Removed",
                color: chartColors.amber,
                values: days.map((day) => day.removed),
              },
            ]}
          />
        </div>
      </Panel>

      <Panel
        title="Daily availability detail"
        description={`${
          expanded
            ? `All ${days.length}`
            : `First ${shown.length} of ${days.length}`
        } dates · remaining bookable counts reflect full eligibility.`}
        className="mt-3"
      >
        <ReportTable
          label="Daily availability detail"
          rows={shown}
          rowKey={(row) => row.key}
          columns={[
            {
              label: "Stay date",
              cell: (row) => shortDate(row.date),
              strong: true,
            },
            { label: "Confirmed", cell: (row) => row.confirmed },
            { label: "Operating", cell: (row) => row.operating },
            { label: "Uncommitted", cell: (row) => row.uncommitted },
            { label: "Shared remaining*", cell: (row) => row.shared },
            {
              label: "Action",
              cell: () => (
                <TextLink href={`/properties/${propertyId}/rooms`}>
                  View inventory
                </TextLink>
              ),
            },
          ]}
        />
        {days.length > 3 ? (
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            className={cn(
              "mt-3 w-fit rounded text-[13px] font-semibold text-brand-600 hover:text-brand-700",
              focusRing,
            )}
          >
            {expanded ? "Show first 3 dates" : `Show all ${days.length} dates`}
          </button>
        ) : null}
      </Panel>
      <p className="mt-2 text-[11px] text-ink-muted">
        *Current eligible capacity can be affected by valid holds and active
        restrictions; never sum sales channels.
      </p>
    </ReportPage>
  );
}
