"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BedDouble,
  ChartLine,
  CircleAlert,
  CircleCheck,
  Clock,
  ReceiptText,
  UserRound,
  Wallet,
} from "lucide-react";
import { PageSpinner } from "@/components/ui/page-spinner";
import {
  bucketLabel,
  formatCompactNaira,
  formatCount,
  formatNaira,
  formatPercent,
  formatTurnaround,
  generatedLabel,
  getDailySummary,
  getHistoricalReport,
  getReportRole,
  getTerms,
  occupancyOf,
  periodLabel,
  plural,
  shortDate,
  timeLabel,
} from "@/lib/reports/performance";
import { toDateKey } from "@/lib/utils/dates";
import { Legend, LineChart, chartColors } from "./report-charts";
import { DefinitionsModal } from "./report-modals";
import {
  Banner,
  Panel,
  ReportEmpty,
  ReportLinkTile,
  ReportPage,
  StatCard,
  StatGrid,
  StatRows,
  TextLink,
  kpiTones,
  percentFormat,
  previousColor,
  useReportContext,
  type ReportContext,
} from "./report-parts";

export function ReportsOverview({ propertyId }: { propertyId: string }) {
  const context = useReportContext(true);
  if (!context) return <PageSpinner />;
  if (getReportRole(propertyId) === "Housekeeping") {
    return <HousekeepingOverview propertyId={propertyId} context={context} />;
  }
  if (context.daily) {
    return <DailySummary propertyId={propertyId} context={context} />;
  }
  return <ManagerOverview propertyId={propertyId} context={context} />;
}

function ManagerOverview({
  propertyId,
  context,
}: {
  propertyId: string;
  context: ReportContext;
}) {
  const router = useRouter();
  const base = `/properties/${propertyId}/reports`;
  const report = useMemo(
    () => getHistoricalReport(propertyId, context.scope, context.todayKey),
    [context.scope, context.todayKey, propertyId],
  );
  const terms = getTerms(propertyId);
  const showPrevious = context.compare && Boolean(report?.previousBuckets);

  return (
    <ReportPage
      propertyId={propertyId}
      crumb="Performance overview"
      title="Performance overview"
      description="Review accommodation, reservations and operations across the selected period."
      exportPeriod={periodLabel(context.start, context.end)}
      emptyDescription="Review property performance for the selected reporting period."
      footer={<DefinitionsNote />}
      filters={{ context, withCompare: true, withYesterday: true }}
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
                  ? `${formatCount(report.capacity.sold)} sold / ${formatCount(report.capacity.operating)} operating nights`
                  : "Inventory history unavailable"
              }
            />
            <StatCard
              icon={Wallet}
              tone={kpiTones.green}
              label="Accommodation revenue"
              value={formatCompactNaira(report.revenue)}
              caption="Actual stayed nights"
            />
            <StatCard
              icon={ChartLine}
              tone={kpiTones.purple}
              label="Average daily rate"
              value={formatNaira(report.adr)}
              caption="Revenue per sold night"
            />
            <StatCard
              icon={ChartLine}
              tone={kpiTones.blue}
              label="RevPAR"
              value={report.complete ? formatNaira(report.revpar) : "N/A"}
              caption={
                report.complete
                  ? "Revenue per operating night"
                  : "Missing historical capacity"
              }
            />
          </StatGrid>

          <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
            <Panel
              title="Occupancy trend"
              description="Six-day groups · weighted occupied nights / operating capacity"
            >
              {report.complete ? (
                <>
                  <Legend
                    shape="square"
                    className="mt-2"
                    items={[
                      { label: "Selected period", color: chartColors.blue },
                      ...(showPrevious
                        ? [{ label: "Previous period", color: previousColor }]
                        : []),
                    ]}
                  />
                  <div className="mt-3">
                    <LineChart
                      label="Operating occupancy by six-day group"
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
                          `${base}/occupancy-detail?from=${toDateKey(report.buckets[index].start)}`,
                        )
                      }
                      series={[
                        {
                          id: "overview-selected",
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
                                id: "overview-previous",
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
                </>
              ) : (
                <Banner
                  tone="warning"
                  title="Historical capacity unavailable"
                  className="mt-4"
                >
                  Some historical inventory records are unavailable. Occupancy
                  and RevPAR cannot be verified for this period.
                </Banner>
              )}
            </Panel>

            <Panel
              title="Reservation activity"
              description="Events in the selected period; not one status total."
            >
              <StatRows
                rows={[
                  {
                    label: "New confirmed reservations",
                    value: formatCount(report.reservations.confirmed),
                  },
                  {
                    label: "Cancellation events",
                    value: formatCount(report.reservations.cancelled),
                  },
                  {
                    label: `Confirmed no-show ${terms.unit} stays`,
                    value: formatCount(report.reservations.noShow),
                  },
                  {
                    label: `Actual ${terms.unit}-stay arrivals`,
                    value: formatCount(report.reservations.arrivals),
                  },
                ]}
              />
              <TextLink href={`${base}/reservations`} className="mt-3">
                View reservations
              </TextLink>
            </Panel>
          </div>

          <Panel
            title="Explore reports"
            description="Open supporting detail or the owning workflow."
            className="mt-3"
          >
            <div className="mt-4 grid gap-x-3 gap-y-2 md:grid-cols-2">
              <ReportLinkTile
                href={`${base}/occupancy`}
                icon={BedDouble}
                title="Occupancy & availability"
                description="Historical capacity and upcoming commitments."
              />
              <ReportLinkTile
                href={`${base}/reservations`}
                icon={ReceiptText}
                title="Reservations"
                description="Booking sources and actual guest insights."
              />
              <ReportLinkTile
                href={`${base}/accommodation`}
                icon={ChartLine}
                title="Accommodation performance"
                description={`Occupancy, rate and revenue by ${terms.type}.`}
              />
              <ReportLinkTile
                href={`${base}/financial`}
                icon={Wallet}
                title="Financial performance"
                description="Revenue, collections, debt and settlement."
              />
              <ReportLinkTile
                href={`${base}/operations`}
                icon={Clock}
                title="Operations"
                description="Housekeeping and maintenance performance."
              />
            </div>
          </Panel>
        </>
      ) : (
        <ReportEmpty />
      )}
    </ReportPage>
  );
}

function DailySummary({
  propertyId,
  context,
}: {
  propertyId: string;
  context: ReportContext;
}) {
  const summary = useMemo(
    () => getDailySummary(propertyId, context.yesterday, context.todayKey),
    [context.todayKey, context.yesterday, propertyId],
  );
  const terms = getTerms(propertyId);
  const base = `/properties/${propertyId}`;
  const day = `${shortDate(context.yesterday)} ${context.yesterday.getFullYear()}`;
  const total = summary
    ? summary.collections.reduce((sum, item) => sum + item.amount, 0)
    : 0;

  return (
    <ReportPage
      propertyId={propertyId}
      crumb="Daily management summary"
      title="Daily management summary"
      description="Yesterday's verified movements, accommodation performance and collections."
      exportPeriod={day}
      footer="Yesterday filter on Reports overview; no separate day-close workflow."
      emptyDescription="Review property performance for the selected reporting period."
      filters={{
        context,
        withYesterday: true,
        meta: [
          "Completed local day · WAT",
          `Generated ${generatedLabel(context.generatedAt)}`,
        ],
      }}
    >
      {summary ? (
        <>
          <StatGrid>
            <StatCard
              icon={BedDouble}
              tone={kpiTones.blue}
              label="Operating occupancy"
              value={formatPercent(occupancyOf(summary.capacity))}
              caption={`${summary.capacity.sold} sold / ${summary.capacity.operating} operating nights`}
            />
            <StatCard
              icon={UserRound}
              tone={kpiTones.green}
              label="Completed arrivals"
              value={summary.arrivals}
              caption={`${terms.Unit}-stay arrivals`}
            />
            <StatCard
              icon={Clock}
              tone={kpiTones.purple}
              label="Completed departures"
              value={summary.departures}
              caption={`${terms.Unit}-stay departures`}
            />
            <StatCard
              icon={Wallet}
              tone={kpiTones.blue}
              label="Accommodation revenue"
              value={formatCompactNaira(summary.revenue)}
              caption="Stay-night basis"
            />
          </StatGrid>

          <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
            <Panel
              title="Daily collections"
              description="Actual verified receipts by collector and method"
            >
              <StatRows
                rows={summary.collections.map((item) => ({
                  label: item.label,
                  value: formatNaira(item.amount),
                }))}
                className="border-b border-line"
              />
              <p className="mt-4 flex flex-wrap gap-x-2.5 text-sm font-bold text-ink">
                <span>Total&nbsp;&nbsp;{formatNaira(total)}</span>
                <span aria-hidden="true">·</span>
                <span>
                  Refunds completed&nbsp;&nbsp;{formatNaira(summary.refunds)}
                </span>
              </p>
            </Panel>
            <Panel
              title="Daily room operations"
              description="Completed events during yesterday"
            >
              <StatRows
                rows={[
                  {
                    label: "Cleaning cycles completed",
                    value: summary.operations.cleaned,
                  },
                  { label: "Ready releases", value: summary.operations.ready },
                  {
                    label: "Issues reported",
                    value: summary.operations.reported,
                  },
                  {
                    label: "Issues resolved",
                    value: summary.operations.resolved,
                  },
                ]}
              />
            </Panel>
          </div>

          <Panel
            title="Requires attention now"
            description={`Current snapshot · as of ${shortDate(context.generatedAt)}, ${timeLabel(context.generatedAt)} · not yesterday's totals`}
            className="mt-3"
          >
            <ul className="mt-3">
              {[
                {
                  label: plural(summary.attention.overdue, "overdue departure"),
                  link: "View Front Desk",
                  href: `${base}/front-desk`,
                },
                {
                  label: `${plural(summary.attention.owing, "checked-out reservation")} owing`,
                  link: "View balances",
                  href: `${base}/reservations`,
                },
                {
                  label: plural(
                    summary.attention.blocked,
                    `active maintenance-blocked ${terms.unit}`,
                  ),
                  link: "View Maintenance",
                  href: `${base}/maintenance`,
                },
              ].map((item) => (
                <li
                  key={item.link}
                  className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-3"
                >
                  <span className="text-[13px] font-bold text-ink">
                    {item.label}
                  </span>
                  <TextLink href={item.href}>{item.link}</TextLink>
                </li>
              ))}
            </ul>
          </Panel>
        </>
      ) : (
        <ReportEmpty />
      )}
    </ReportPage>
  );
}

function HousekeepingOverview({
  propertyId,
  context,
}: {
  propertyId: string;
  context: ReportContext;
}) {
  const report = useMemo(
    () => getHistoricalReport(propertyId, context.scope, context.todayKey),
    [context.scope, context.todayKey, propertyId],
  );
  const base = `/properties/${propertyId}`;

  return (
    <ReportPage
      propertyId={propertyId}
      crumb="Performance overview"
      title="Performance overview"
      description="View reports relevant to your assigned property role."
      emptyDescription="Review property performance for the selected reporting period."
      filters={{ context: { ...context, daily: false } }}
    >
      {report ? (
        <>
          <StatGrid>
            <StatCard
              icon={CircleCheck}
              tone={kpiTones.green}
              label="Cleaning cycles completed"
              value={formatCount(report.housekeeping.cleaned)}
              caption="Period activity"
            />
            <StatCard
              icon={BedDouble}
              tone={kpiTones.blue}
              label="Ready releases"
              value={formatCount(report.housekeeping.ready)}
              caption="Period activity"
            />
            <StatCard
              icon={Clock}
              tone={kpiTones.amber}
              label="Avg. eligible turnaround"
              value={formatTurnaround(report.housekeeping.turnaround)}
              caption={`${formatCount(report.housekeeping.timedEpisodes)} completed timed episodes`}
            />
            <StatCard
              icon={CircleAlert}
              tone={kpiTones.amber}
              label="Awaiting preparation"
              value={report.housekeeping.awaiting}
              caption="Current snapshot"
            />
          </StatGrid>
          <Panel
            title="Available reports"
            description="Your current role permits the following operational reporting."
            className="mt-3"
          >
            <div className="mt-4 flex flex-col gap-2">
              <ReportLinkTile
                href={`${base}/reports/housekeeping`}
                icon={BedDouble}
                title="Housekeeping performance"
                description="Completed cycles, preparation and arrival readiness."
              />
              <ReportLinkTile
                href={`${base}/rooms`}
                icon={CircleCheck}
                title="Room readiness"
                description="View permitted current inventory."
              />
            </div>
          </Panel>
        </>
      ) : (
        <ReportEmpty />
      )}
      <Banner title="Property access" className="mt-4">
        Only reports and source records permitted by your assigned role are
        available.
      </Banner>
    </ReportPage>
  );
}

function DefinitionsNote() {
  const [open, setOpen] = useState(false);
  return (
    <p>
      Stay-night basis for occupancy, ADR and RevPAR.{" "}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded font-semibold text-brand-600 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
      >
        Definitions
      </button>{" "}
      and data-through dates available.
      {open ? <DefinitionsModal onClose={() => setOpen(false)} /> : null}
    </p>
  );
}
