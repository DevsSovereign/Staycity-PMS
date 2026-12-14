"use client";

import { useMemo, type ReactNode } from "react";
import {
  BedDouble,
  CircleAlert,
  CircleCheck,
  Clock,
  ReceiptText,
  RotateCcw,
  UserRound,
} from "lucide-react";
import { PageSpinner } from "@/components/ui/page-spinner";
import {
  bucketLabel,
  bucketSums,
  formatCount,
  formatPercent,
  generatedLabel,
  getTerms,
  longDate,
  periodLabel,
} from "@/lib/reports/performance";
import { buildDays } from "@/lib/reports/report-data";
import {
  getReservationReport,
  type ReservationReport,
} from "@/lib/reports/section-data";
import { addDays } from "@/lib/utils/dates";
import { BarChart, Legend, LineChart, chartColors } from "./report-charts";
import {
  Banner,
  Breakdown,
  Panel,
  ReportLinkTile,
  ReportPage,
  ReportPill,
  ReportTable,
  StatCard,
  StatGrid,
  StatRows,
  TextLink,
  TwoColumns,
  kpiTones,
  previousColor,
  useReportContext,
  type ReportContext,
} from "./report-parts";

type Page = {
  propertyId: string;
  context: ReportContext;
  data: ReservationReport;
};

function ReservationFrame({
  propertyId,
  crumb,
  description,
  basis,
  withCompare = false,
  children,
}: {
  propertyId: string;
  crumb: string;
  description: (data: ReservationReport | null) => string;
  basis: (context: ReportContext) => string;
  withCompare?: boolean;
  children: (page: Page) => ReactNode;
}) {
  const context = useReportContext();
  const data = useMemo(
    () =>
      context
        ? getReservationReport(propertyId, context.scope, context.todayKey)
        : null,
    [context, propertyId],
  );
  if (!context) return <PageSpinner />;
  return (
    <ReportPage
      propertyId={propertyId}
      crumb={crumb}
      title={crumb}
      description={description(data)}
      exportPeriod={periodLabel(context.start, context.end)}
      access="reservation"
      filters={{ context, basis: basis(context), withCompare }}
    >
      {data ? children({ propertyId, context, data }) : null}
    </ReportPage>
  );
}

export function ReservationPerformance({ propertyId }: { propertyId: string }) {
  return (
    <ReservationFrame
      propertyId={propertyId}
      crumb="Reservation performance"
      description={() =>
        "Understand booking formation, sources and actual stay activity."
      }
      basis={() => "Confirmation / event dates · WAT"}
      withCompare={true}
    >
      {(page) => <ReservationBody {...page} />}
    </ReservationFrame>
  );
}

function ReservationBody({ propertyId, context, data }: Page) {
  const terms = getTerms(propertyId);
  const base = `/properties/${propertyId}/reports`;
  const previous = useMemo(() => {
    if (!context.compare) return null;
    const days = buildDays(
      propertyId,
      addDays(context.end, -context.length),
      context.todayKey,
      context.length,
      context.typeId,
    );
    return days.every((day) => day.hasData)
      ? bucketSums(days, (day) => day.confirmed)
      : null;
  }, [
    context.compare,
    context.end,
    context.length,
    context.todayKey,
    context.typeId,
    propertyId,
  ]);

  return (
    <>
      <StatGrid>
        <StatCard
          icon={ReceiptText}
          tone={kpiTones.blue}
          label="New confirmed reservations"
          value={formatCount(data.confirmed)}
          caption="First confirmation date"
        />
        <StatCard
          icon={BedDouble}
          tone={kpiTones.purple}
          label={`Booked ${terms.unit} stays`}
          value={formatCount(data.bookedStays)}
          caption="Within the booking cohort"
        />
        <StatCard
          icon={RotateCcw}
          tone={kpiTones.amber}
          label="Cancellation events"
          value={formatCount(data.cancelled)}
          caption="Event date, any booking date"
        />
        <StatCard
          icon={CircleAlert}
          tone={kpiTones.amber}
          label="Confirmed no-show stays"
          value={formatCount(data.noShow)}
          caption="Event date, no pending arrivals"
        />
      </StatGrid>

      <TwoColumns>
        <Panel
          title="New reservations by period"
          description={`Distinct confirmed references · not ${terms.unit}-stay quantity`}
        >
          <div className="mt-4">
            <BarChart
              label="New confirmed reservations by six-day group"
              labels={data.byBucket.map((item) =>
                bucketLabel(item.start, item.end),
              )}
              tooltipTitle={(index) =>
                bucketLabel(
                  data.byBucket[index].start,
                  data.byBucket[index].end,
                )
              }
              allTicks
              valueLabels
              maxBarWidth={56}
              height={240}
              format={(value) => `${Math.round(value)}`}
              tooltipExtra={(index) =>
                previous
                  ? [
                      {
                        label: "Previous period",
                        value: `${previous[index].value}`,
                        color: previousColor,
                      },
                    ]
                  : []
              }
              series={[
                {
                  id: "reservations-new",
                  label: "Selected period",
                  color: chartColors.blue,
                  values: data.byBucket.map((item) => item.value),
                },
              ]}
            />
          </div>
        </Panel>
        <Panel
          title="Booking source"
          description={`${formatCount(data.confirmed)} new confirmed references`}
        >
          <Breakdown
            format={formatCount}
            rows={data.sources.map((source, index) => ({
              ...source,
              color: [
                chartColors.blue,
                chartColors.sky,
                chartColors.purple,
                chartColors.slate,
              ][index],
            }))}
          />
        </Panel>
      </TwoColumns>

      <Panel
        title="Explore reservation reports"
        description="Select a cohort or event view. Totals use the indicated date basis."
        className="mt-3"
      >
        <div className="mt-4 flex flex-col gap-2">
          <ReportLinkTile
            href={`${base}/booking-cohort`}
            icon={ReceiptText}
            title="Booking cohort outcomes"
            description={`Statuses as of report generation; mixed ${terms.unit} outcomes preserved.`}
          />
          <ReportLinkTile
            href={`${base}/arrivals-departures`}
            icon={Clock}
            title="Arrivals & departures"
            description={`Actual ${terms.unit}-stay movement events and late arrivals.`}
          />
          <ReportLinkTile
            href={`${base}/guest-insights`}
            icon={UserRound}
            title="Guest insights"
            description="Unique named occupants, returning guests and average stay."
          />
        </div>
      </Panel>
    </>
  );
}

export function BookingCohort({ propertyId }: { propertyId: string }) {
  return (
    <ReservationFrame
      propertyId={propertyId}
      crumb="Booking cohort outcomes"
      description={(data) =>
        `Follow ${formatCount(data?.confirmed ?? 0)} new confirmed reservations through their current authoritative statuses.`
      }
      basis={(context) =>
        `First confirmation dates · status as of ${generatedLabel(context.generatedAt)}`
      }
    >
      {(page) => <CohortBody {...page} />}
    </ReservationFrame>
  );
}

function CohortBody({ propertyId, context, data }: Page) {
  const terms = getTerms(propertyId);
  const outcome = (label: string) =>
    data.outcomes.find((item) => item.label === label)?.value ?? 0;
  const cancelled = outcome("Cancelled");
  return (
    <>
      <StatGrid>
        <StatCard
          icon={ReceiptText}
          tone={kpiTones.blue}
          label="Confirmed cohort"
          value={formatCount(data.confirmed)}
          caption="Distinct reservation references"
        />
        <StatCard
          icon={CircleCheck}
          tone={kpiTones.green}
          label="Completed"
          value={formatCount(outcome("Completed"))}
          caption="All stays completed"
        />
        <StatCard
          icon={RotateCcw}
          tone={kpiTones.amber}
          label="Cancelled"
          value={formatCount(cancelled)}
          caption="Fully cancelled"
        />
        <StatCard
          icon={BedDouble}
          tone={kpiTones.purple}
          label="Mixed terminal"
          value={formatCount(outcome("Mixed terminal"))}
          caption={`Different final ${terms.unit}-stay outcomes`}
        />
      </StatGrid>

      <Panel
        title="Mutually exclusive outcome breakdown"
        description={`As of ${longDate(context.generatedAt)} · not cancellation-event or guest-headcount totals.`}
        className="mt-3"
      >
        <ReportTable
          label="Mutually exclusive outcome breakdown"
          rows={data.outcomes}
          rowKey={(row) => row.label}
          columns={[
            {
              label: "Reservation outcome",
              cell: (row) => row.label,
              strong: true,
            },
            { label: "References", cell: (row) => formatCount(row.value) },
            {
              label: "Share",
              cell: (row) =>
                formatPercent(
                  data.confirmed ? (row.value / data.confirmed) * 100 : 0,
                  1,
                ),
            },
            {
              label: "Action",
              cell: () => (
                <TextLink href={`/properties/${propertyId}/reservations`}>
                  View records
                </TextLink>
              ),
            },
          ]}
        />
      </Panel>
      <Banner title="Cohort timing matters" className="mt-4">
        {formatCount(data.cancelled)} cancellation events in the selected period
        include earlier bookings. The {formatCount(cancelled)} fully cancelled
        references above are a different cohort measure.
      </Banner>
    </>
  );
}

export function ArrivalsDepartures({ propertyId }: { propertyId: string }) {
  return (
    <ReservationFrame
      propertyId={propertyId}
      crumb="Arrivals & departures"
      description={() =>
        "Review completed movement events and unresolved expected arrivals."
      }
      basis={() => "Actual arrival / departure dates · WAT"}
    >
      {(page) => <MovementBody {...page} />}
    </ReservationFrame>
  );
}

function MovementBody({ propertyId, data }: Page) {
  const terms = getTerms(propertyId);
  return (
    <>
      <StatGrid>
        <StatCard
          icon={UserRound}
          tone={kpiTones.blue}
          label="Completed arrivals"
          value={formatCount(data.arrivals)}
          caption={`${terms.Unit}-stay check-ins`}
        />
        <StatCard
          icon={Clock}
          tone={kpiTones.green}
          label="Completed departures"
          value={formatCount(data.departures)}
          caption={`${terms.Unit}-stay check-outs`}
        />
        <StatCard
          icon={CircleAlert}
          tone={kpiTones.amber}
          label={`No-show ${terms.unit} stays`}
          value={formatCount(data.noShow)}
          caption="Staff-confirmed within period"
        />
        <StatCard
          icon={BedDouble}
          tone={kpiTones.purple}
          label="Avg. completed stay"
          value={`${data.report.averageStay.toFixed(1)} nights`}
          caption={`${formatCount(data.departures)} completed ${terms.unit}-stays`}
        />
      </StatGrid>

      <TwoColumns>
        <Panel
          title="Actual movement trend"
          description={`Counts of ${terms.unit}-stays in each six-day group`}
        >
          <Legend
            shape="square"
            className="mt-2"
            items={[
              { label: "Arrivals", color: chartColors.blue },
              { label: "Departures", color: previousColor },
            ]}
          />
          <div className="mt-3">
            <LineChart
              label="Arrivals and departures by six-day group"
              labels={data.arrivalBuckets.map((item) =>
                bucketLabel(item.start, item.end),
              )}
              tooltipTitle={(index) =>
                bucketLabel(
                  data.arrivalBuckets[index].start,
                  data.arrivalBuckets[index].end,
                )
              }
              allTicks
              verticalGrid={false}
              height={220}
              format={(value) => `${Math.round(value)}`}
              series={[
                {
                  id: "movement-arrivals",
                  label: "Arrivals",
                  color: chartColors.blue,
                  markers: "all",
                  hollow: true,
                  values: data.arrivalBuckets.map((item) => item.value),
                },
                {
                  id: "movement-departures",
                  label: "Departures",
                  color: previousColor,
                  markers: "all",
                  hollow: true,
                  values: data.departureBuckets.map((item) => item.value),
                },
              ]}
            />
          </div>
        </Panel>
        <Panel
          title="Current exceptions"
          description="As of now, not selected-period counts"
        >
          <StatRows
            rows={[
              {
                label: "Overdue arrivals",
                value: data.exceptions.overdueArrivals,
              },
              {
                label: "Overdue departures",
                value: data.exceptions.overdueDepartures,
              },
              {
                label: "Unready for due arrival",
                value: data.exceptions.unready,
              },
            ]}
          />
          <TextLink
            href={`/properties/${propertyId}/front-desk`}
            className="mt-auto pt-4"
          >
            Open Front Desk
          </TextLink>
        </Panel>
      </TwoColumns>

      <Panel
        title="Mixed booking example"
        description={`One reference can contain several independently resolved ${terms.unit} stays.`}
        className="mt-3 min-h-[180px]"
      >
        <ReportTable
          label="Mixed booking example"
          rows={[data.mixed]}
          rowKey={(row) => row.reference}
          columns={[
            {
              label: "Reservation",
              cell: (row) => row.reference,
              strong: true,
            },
            { label: `Booked ${terms.unit} stays`, cell: (row) => row.booked },
            { label: "Actual arrivals", cell: (row) => row.arrivals },
            { label: "Confirmed no-show", cell: (row) => row.noShow },
            {
              label: "Outcome",
              cell: () => <ReportPill tone="amber">Mixed terminal</ReportPill>,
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
      </Panel>
    </>
  );
}

export function GuestInsights({ propertyId }: { propertyId: string }) {
  return (
    <ReservationFrame
      propertyId={propertyId}
      crumb="Guest insights"
      description={() =>
        "Understand actual guest visits using the existing property guest records."
      }
      basis={() => "Actual visit / departure cohorts · WAT"}
    >
      {(page) => <GuestBody {...page} />}
    </ReservationFrame>
  );
}

function GuestBody({ propertyId, data }: Page) {
  const { unique, firstTime, returning } = data.guests;
  return (
    <>
      <StatGrid>
        <StatCard
          icon={UserRound}
          tone={kpiTones.blue}
          label="Unique named guests"
          value={formatCount(unique)}
          caption="Actual named occupants served"
        />
        <StatCard
          icon={UserRound}
          tone={kpiTones.green}
          label="First-time guests"
          value={formatCount(firstTime)}
          caption="No prior verified actual visit"
        />
        <StatCard
          icon={UserRound}
          tone={kpiTones.purple}
          label="Returning guests"
          value={formatCount(returning)}
          caption="Prior verified actual visit"
        />
        <StatCard
          icon={Clock}
          tone={kpiTones.blue}
          label="Avg. completed stay"
          value={`${data.report.averageStay.toFixed(1)} nights`}
          caption={`${formatCount(data.completedNights)} nights / ${formatCount(data.departures)} completed stays`}
        />
      </StatGrid>

      <TwoColumns>
        <Panel
          title="First-time and returning guests"
          description="Each verified named profile counted once in the period"
        >
          <Breakdown
            format={formatCount}
            rows={[
              {
                label: "First-time",
                value: firstTime,
                color: chartColors.blue,
              },
              { label: "Returning", value: returning, color: chartColors.sky },
            ]}
          />
          <p className="mt-8 text-lg font-bold text-ink">
            Returning guest share:{" "}
            {formatPercent(unique ? (returning / unique) * 100 : 0, 1)}
          </p>
          <TextLink
            href={`/properties/${propertyId}/guest-services`}
            className="mt-4"
          >
            Open Guests
          </TextLink>
        </Panel>
        <Panel
          title="Booking lead time"
          description="Initial confirmation to intended arrival"
        >
          <p className="mt-6 text-[28px] leading-tight font-bold text-ink">
            {data.leadTime.toFixed(1)} days
          </p>
          <p className="mt-2 text-xs text-ink-muted">
            Average for the {formatCount(data.confirmed)} confirmed-reservation
            cohort; same-day bookings can have zero lead time.
          </p>
        </Panel>
      </TwoColumns>
      <Banner title="Guest history coverage" className="mt-4">
        Use linked actual guest visits only. Missing imported identity/visit
        history is flagged and never inferred from room occupancy or headcounts.
      </Banner>
    </>
  );
}
