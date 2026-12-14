"use client";

import { useMemo, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BedDouble, CircleAlert, CircleCheck, Clock } from "lucide-react";
import { Menu } from "@/components/ui/menu";
import { PageSpinner } from "@/components/ui/page-spinner";
import {
  formatCount,
  formatTurnaround,
  generatedLabel,
  getTerms,
  longDate,
  periodLabel,
  plural,
  shortDate,
  timeLabel,
  type Terms,
} from "@/lib/reports/performance";
import {
  getOperationsReport,
  intervalHours,
  type DowntimeInterval,
} from "@/lib/reports/section-data";
import { cn } from "@/lib/utils/cn";
import { toDateKey } from "@/lib/utils/dates";
import { focusRing } from "../maintenance/maintenance-parts";
import { chartColors } from "./report-charts";
import {
  Banner,
  Breakdown,
  Panel,
  PeriodCard,
  PeriodTrigger,
  ReportEmpty,
  ReportLinkTile,
  ReportPage,
  ReportTable,
  StatCard,
  StatGrid,
  StatRows,
  TextLink,
  TwoColumns,
  kpiTones,
  periodTriggerClass,
  useReportContext,
  type ReportContext,
} from "./report-parts";

type OperationsData = NonNullable<ReturnType<typeof getOperationsReport>>;

type Page = {
  propertyId: string;
  context: ReportContext;
  data: OperationsData;
  terms: Terms;
};

function OperationsFrame({
  propertyId,
  crumb,
  description,
  basis,
  access,
  children,
}: {
  propertyId: string;
  crumb: string;
  description: string;
  basis: string;
  access?: string;
  children: (page: Page) => ReactNode;
}) {
  const context = useReportContext();
  const data = useMemo(
    () =>
      context
        ? getOperationsReport(propertyId, context.scope, context.todayKey)
        : null,
    [context, propertyId],
  );
  if (!context) return <PageSpinner />;
  return (
    <ReportPage
      propertyId={propertyId}
      crumb={crumb}
      title={crumb}
      description={description}
      exportPeriod={periodLabel(context.start, context.end)}
      access={access}
      filters={{ context, basis }}
    >
      {data ? (
        children({ propertyId, context, data, terms: getTerms(propertyId) })
      ) : (
        <ReportEmpty />
      )}
    </ReportPage>
  );
}

export function OperationsPerformance({ propertyId }: { propertyId: string }) {
  return (
    <OperationsFrame
      propertyId={propertyId}
      crumb="Operations performance"
      access="operations"
      description="Monitor completed room preparation and maintenance work."
      basis="Event dates · current backlog labelled"
    >
      {(page) => <OperationsBody {...page} />}
    </OperationsFrame>
  );
}

function OperationsBody({ propertyId, data, terms }: Page) {
  const { housekeeping, maintenance } = data;
  const base = `/properties/${propertyId}`;
  return (
    <>
      <StatGrid>
        <StatCard
          icon={CircleCheck}
          tone={kpiTones.green}
          label="Cleaning cycles completed"
          value={formatCount(housekeeping.cleaned)}
          caption="Period clean events"
        />
        <StatCard
          icon={BedDouble}
          tone={kpiTones.blue}
          label="Ready releases"
          value={formatCount(housekeeping.ready)}
          caption="Period Ready events"
        />
        <StatCard
          icon={Clock}
          tone={kpiTones.purple}
          label="Avg. timed turnaround"
          value={formatTurnaround(housekeeping.turnaround)}
          caption={`${formatCount(housekeeping.timedEpisodes)} complete timed cycles`}
        />
        <StatCard
          icon={CircleAlert}
          tone={kpiTones.amber}
          label="Maintenance blocked hours"
          value={`${formatCount(maintenance.blockedHours)}h`}
          caption={`Actual unique ${terms.unit}-hours`}
        />
      </StatGrid>
      <TwoColumns>
        <Panel
          title="Housekeeping"
          description="Completed cycles and current readiness"
        >
          <StatRows
            rows={[
              {
                label: "Dirty → Clean average",
                value: `${housekeeping.dirtyToClean} min`,
              },
              {
                label: "Clean → Ready average",
                value: `${housekeeping.cleanToReady} min`,
              },
              {
                label: "Awaiting preparation now",
                value: plural(housekeeping.awaiting, terms.unit),
              },
            ]}
          />
          <TextLink
            href={`${base}/reports/housekeeping`}
            className="mt-auto pt-4"
          >
            View Housekeeping report
          </TextLink>
        </Panel>
        <Panel
          title="Maintenance"
          description="Event counts and current open issues"
        >
          <StatRows
            rows={[
              { label: "Issues reported", value: maintenance.reported },
              { label: "Issues resolved", value: maintenance.resolved },
              { label: "Open now", value: maintenance.openNow },
            ]}
          />
          <TextLink
            href={`${base}/reports/maintenance`}
            className="mt-auto pt-4"
          >
            View Maintenance report
          </TextLink>
        </Panel>
      </TwoColumns>
      <Panel
        title="Operational exceptions · current"
        description="Review relevant records in their owning module."
        className="mt-3"
      >
        <div className="mt-4 flex flex-col gap-2">
          <ReportLinkTile
            href={`${base}/housekeeping`}
            icon={BedDouble}
            title="Unready for due arrival"
            description={`${plural(data.exceptions.unready, `${terms.unit}-stay`)} awaiting readiness.`}
          />
          <ReportLinkTile
            href={`${base}/front-desk`}
            icon={Clock}
            title="Overdue departures"
            description={`${plural(data.exceptions.overdueDepartures, `unresolved ${terms.unit}-stay`)}.`}
          />
        </div>
      </Panel>
    </>
  );
}

export function HousekeepingPerformance({
  propertyId,
}: {
  propertyId: string;
}) {
  return (
    <OperationsFrame
      propertyId={propertyId}
      crumb="Housekeeping performance"
      description="Measure room preparation and readiness without implying employee work hours."
      basis="Completion event dates · WAT"
    >
      {(page) => <HousekeepingBody {...page} />}
    </OperationsFrame>
  );
}

function HousekeepingBody({ propertyId, data, terms }: Page) {
  const { housekeeping } = data;
  const base = `/properties/${propertyId}/housekeeping`;
  return (
    <>
      <StatGrid>
        <StatCard
          icon={CircleCheck}
          tone={kpiTones.green}
          label="Cleaning cycles completed"
          value={formatCount(housekeeping.cleaned)}
          caption={`${terms.Unit}s can be cleaned repeatedly`}
        />
        <StatCard
          icon={BedDouble}
          tone={kpiTones.blue}
          label="Ready releases"
          value={formatCount(housekeeping.ready)}
          caption="Actual readiness changes"
        />
        <StatCard
          icon={Clock}
          tone={kpiTones.purple}
          label="Avg. timed turnaround"
          value={formatTurnaround(housekeeping.turnaround)}
          caption={`${formatCount(housekeeping.timedEpisodes)} complete timed cycles`}
        />
        <StatCard
          icon={CircleAlert}
          tone={kpiTones.amber}
          label="Awaiting preparation now"
          value={housekeeping.awaiting}
          caption={`Current vacant unready ${terms.unit}`}
        />
      </StatGrid>
      <TwoColumns>
        <Panel
          title="Completed turnaround"
          description={`Same ${formatCount(housekeeping.timedEpisodes)} complete eligible episodes`}
        >
          <StatRows
            rows={[
              {
                label: "Dirty → Clean",
                value: `${housekeeping.dirtyToClean} min`,
              },
              {
                label: "Clean → Ready",
                value: `${housekeeping.cleanToReady} min`,
              },
              {
                label: "Total Dirty → Ready",
                value: `${housekeeping.turnaround} min`,
              },
            ]}
          />
          <p className="mt-auto pt-6 text-xs text-ink-muted">
            {housekeeping.ready - housekeeping.timedEpisodes} Ready releases
            lack a complete timed episode. Excluded from averages, not treated
            as zero.
          </p>
        </Panel>
        <Panel
          title="Readiness now"
          description="Current physical inventory snapshot, not period outputs"
        >
          <Breakdown
            format={formatCount}
            rows={data.readiness.map((item, index) => ({
              ...item,
              color: [
                chartColors.blue,
                "#4fb286",
                chartColors.amber,
                chartColors.slate,
              ][index],
            }))}
          />
        </Panel>
      </TwoColumns>
      <Panel
        title="Relevant work queues"
        description={`Open existing Housekeeping views; report does not mark a ${terms.unit} Ready.`}
        className="mt-3"
      >
        <div className="mt-4 flex flex-col gap-2">
          <ReportLinkTile
            href={base}
            icon={CircleCheck}
            title="View completed preparation history"
            description="Inspect recorded episodes and actual completion times."
          />
          <ReportLinkTile
            href={base}
            icon={BedDouble}
            title="View pending preparation"
            description={`Check current arrivals and ${terms.unit} readiness.`}
          />
        </div>
      </Panel>
    </>
  );
}

const clock = (date: Date) =>
  `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;

const isMidnight = (date: Date) =>
  date.getHours() === 0 && date.getMinutes() === 0;

function intervalLabel(interval: { start: Date; end: Date }) {
  if (isMidnight(interval.start) && isMidnight(interval.end)) {
    return `${shortDate(interval.start)} – ${shortDate(interval.end)}`;
  }
  if (toDateKey(interval.start) === toDateKey(interval.end)) {
    return `${shortDate(interval.start)} ${clock(interval.start)} – ${clock(interval.end)}`;
  }
  return `${shortDate(interval.start)} ${clock(interval.start)} – ${shortDate(interval.end)} ${clock(interval.end)}`;
}

export function MaintenancePerformance({ propertyId }: { propertyId: string }) {
  return (
    <OperationsFrame
      propertyId={propertyId}
      crumb="Maintenance performance"
      access="maintenance"
      description="Understand repair activity, current issues and actual blocked accommodation time."
      basis="Issue events / actual block intervals · WAT"
    >
      {(page) => <MaintenanceBody {...page} />}
    </OperationsFrame>
  );
}

function MaintenanceBody({ propertyId, context, data, terms }: Page) {
  const { maintenance } = data;
  const base = `/properties/${propertyId}`;
  return (
    <>
      <StatGrid>
        <StatCard
          icon={CircleAlert}
          tone={kpiTones.amber}
          label="Issues reported"
          value={maintenance.reported}
          caption="Event date"
        />
        <StatCard
          icon={CircleCheck}
          tone={kpiTones.green}
          label="Issues resolved"
          value={maintenance.resolved}
          caption="Completion event date"
        />
        <StatCard
          icon={Clock}
          tone={kpiTones.purple}
          label="Open issues now"
          value={maintenance.openNow}
          caption={`As of ${shortDate(context.generatedAt)}, ${timeLabel(context.generatedAt)}`}
        />
        <StatCard
          icon={BedDouble}
          tone={kpiTones.blue}
          label="Actual blocked hours"
          value={`${formatCount(maintenance.blockedHours)}h`}
          caption={`Unique ${terms.unit}-hours in period`}
        />
      </StatGrid>
      <TwoColumns>
        <Panel
          title="Resolution performance"
          description="Completed issues with valid timing"
        >
          <StatRows
            rows={[
              {
                label: "Completed measured issues",
                value: maintenance.resolved,
              },
              {
                label: "Average Reported → Resolved",
                value: formatTurnaround(maintenance.resolutionMinutes),
              },
              {
                label: "Current highest severity open",
                value: maintenance.highestSeverity,
              },
            ]}
          />
          <TextLink href={`${base}/maintenance`} className="mt-auto pt-4">
            View issue records
          </TextLink>
        </Panel>
        <Panel
          title="Maintenance handover"
          description={`Actual eligible ${terms.unit} release to Housekeeping`}
        >
          <StatRows
            rows={[
              {
                label: "Eligible handovers completed",
                value: maintenance.handover.eligible,
              },
              {
                label: "Returned to Ready",
                value: maintenance.handover.returned,
              },
              {
                label: "Waiting for Ready now",
                value: maintenance.handover.waiting,
              },
              {
                label: "Avg. handover → Ready",
                value: formatTurnaround(maintenance.handover.minutes),
              },
            ]}
          />
          <TextLink
            href={`${base}/reports/housekeeping`}
            className="mt-auto pt-4"
          >
            View handover report
          </TextLink>
        </Panel>
      </TwoColumns>
      <Panel
        title="Downtime by interval"
        description="Union of actual overlaps per physical accommodation, not issue-duration sum."
        className="mt-3"
      >
        <ReportTable
          label="Downtime by interval"
          rows={data.downtime}
          rowKey={(row) => row.id}
          columns={[
            { label: terms.Unit, cell: (row) => row.room, strong: true },
            { label: "Actual blocked interval", cell: intervalLabel },
            {
              label: "Hours in period",
              cell: (row) => `${intervalHours(row)}h`,
            },
            {
              label: "Action",
              cell: (row) => (
                <TextLink
                  href={`${base}/reports/maintenance-downtime?block=${row.id}`}
                  className="[&>svg]:hidden"
                >
                  View block
                </TextLink>
              ),
            },
          ]}
        />
      </Panel>
    </>
  );
}

export function MaintenanceDowntime({ propertyId }: { propertyId: string }) {
  const router = useRouter();
  const context = useReportContext();
  const blockParam = useSearchParams().get("block");
  const data = useMemo(
    () =>
      context
        ? getOperationsReport(propertyId, context.scope, context.todayKey)
        : null,
    [context, propertyId],
  );
  if (!context) return <PageSpinner />;
  const intervals = data?.downtime ?? [];
  const interval =
    intervals.find((item) => item.id === blockParam) ??
    intervals[1] ??
    intervals[0];
  const dateLabel = (item: DowntimeInterval) =>
    toDateKey(item.start) === toDateKey(item.end)
      ? longDate(item.start)
      : periodLabel(item.start, item.end);

  return (
    <ReportPage
      propertyId={propertyId}
      crumb="Maintenance downtime detail"
      access="maintenance"
      title="Maintenance downtime detail"
      description={`Understand overlapping blocks affecting ${interval?.room ?? "this accommodation"}.`}
      exportPeriod={interval ? dateLabel(interval) : undefined}
      period={
        <PeriodCard
          picker={
            <Menu
              triggerLabel={`Period: ${interval ? dateLabel(interval) : "No blocks"}`}
              triggerClassName={periodTriggerClass}
              panelClassName="w-[300px] p-2"
              trigger={
                <PeriodTrigger
                  label={interval ? dateLabel(interval) : "No blocks"}
                />
              }
            >
              {(close) => (
                <ul className="flex flex-col gap-1">
                  {intervals.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        role="menuitemradio"
                        aria-checked={item.id === interval?.id}
                        onClick={() => {
                          router.replace(
                            `/properties/${propertyId}/reports/maintenance-downtime?block=${item.id}`,
                            { scroll: false },
                          );
                          close();
                        }}
                        className={cn(
                          "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-[13px] transition-colors",
                          item.id === interval?.id
                            ? "bg-brand-50 font-semibold text-brand-600"
                            : "text-ink hover:bg-canvas",
                          focusRing,
                        )}
                      >
                        {item.room}
                        <span className="text-xs text-ink-muted">
                          {dateLabel(item)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Menu>
          }
          meta={[
            "Actual interval · WAT",
            `Generated ${generatedLabel(context.generatedAt)}`,
          ]}
        />
      }
    >
      {interval ? (
        <>
          <Panel
            title="Overlapping actual blocked intervals"
            description={`${interval.room} · no duplicated blocked hours`}
            className="mt-4"
          >
            <Timeline interval={interval} />
            <Banner title="Count the room once" className="mt-5">
              {overlapText(interval)}
            </Banner>
          </Panel>
          <Panel title="Source records" className="mt-4 min-h-[150px]">
            <div className="mt-4">
              <ReportLinkTile
                href={`/properties/${propertyId}/maintenance`}
                icon={CircleAlert}
                title="View Maintenance issues"
                description="Open authorised issue and block records."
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

function rangeText(item: { start: Date; end: Date }) {
  return toDateKey(item.start) === toDateKey(item.end)
    ? `${clock(item.start)}–${clock(item.end)}`
    : intervalLabel(item);
}

function overlapText(interval: DowntimeInterval) {
  const hours = intervalHours(interval);
  if (interval.issues.length < 2) {
    return `A single block covers ${rangeText(interval)}. Actual downtime is ${plural(hours, "hour")}.`;
  }
  const total = interval.issues.reduce(
    (sum, issue) => sum + intervalHours(issue),
    0,
  );
  const parts = interval.issues.map(rangeText).join(" and ");
  return `${parts} overlap. Actual downtime is ${rangeText(interval)} = ${plural(hours, "hour")}, not ${total}.`;
}

const issueColors = [chartColors.blue, chartColors.purple];

function Timeline({ interval }: { interval: DowntimeInterval }) {
  const hours = intervalHours(interval);
  const daily = hours > 12;
  const step = daily ? 24 : 1;
  const origin = daily
    ? new Date(
        interval.start.getFullYear(),
        interval.start.getMonth(),
        interval.start.getDate(),
      )
    : new Date(
        interval.start.getFullYear(),
        interval.start.getMonth(),
        interval.start.getDate(),
        interval.start.getHours(),
      );
  const spanHours =
    Math.ceil((interval.end.getTime() - origin.getTime()) / 36e5 / step) *
      step +
    step;
  const ticks = Array.from(
    { length: spanHours / step + 1 },
    (_, index) => new Date(origin.getTime() + index * step * 36e5),
  );
  const position = (date: Date) =>
    ((date.getTime() - origin.getTime()) / 36e5 / spanHours) * 100;
  const rows = [
    ...interval.issues.map((issue, index) => ({
      key: issue.id,
      label: `Issue ${issue.id}`,
      start: issue.start,
      end: issue.end,
      color: issueColors[index % issueColors.length],
      text: null as string | null,
    })),
    {
      key: "union",
      label: "Actual union",
      start: interval.start,
      end: interval.end,
      color: "#e9ac4b",
      text: plural(hours, "hour"),
    },
  ];
  const tickLabel = (date: Date) =>
    daily ? shortDate(date) : `${date.getHours()}:00`;

  return (
    <div className="mt-4 overflow-x-auto">
      <div className="min-w-[560px]">
        <div className="grid grid-cols-[130px_1fr_32px] items-end">
          <span />
          <div className="relative h-6 text-xs text-ink-muted">
            {ticks.map((tick) => (
              <span
                key={tick.getTime()}
                className="absolute -translate-x-1/2"
                style={{ left: `${position(tick)}%` }}
              >
                {tickLabel(tick)}
              </span>
            ))}
          </div>
        </div>
        <div className="relative grid grid-cols-[130px_1fr_32px]">
          <div className="flex flex-col">
            {rows.map((row) => (
              <span
                key={row.key}
                className="flex h-[52px] items-center text-[13px] font-semibold text-ink"
              >
                {row.label}
              </span>
            ))}
          </div>
          <div className="relative">
            {ticks.map((tick) => (
              <span
                key={tick.getTime()}
                aria-hidden="true"
                className="absolute inset-y-0 w-px bg-line"
                style={{ left: `${position(tick)}%` }}
              />
            ))}
            {rows.map((row) => (
              <div key={row.key} className="relative h-[52px]">
                <div
                  role="img"
                  aria-label={`${row.label}: ${rangeText(row)}`}
                  className="absolute top-1/2 flex h-6 -translate-y-1/2 items-center justify-center rounded-[3px] text-[13px] font-semibold text-ink"
                  style={{
                    left: `${position(row.start)}%`,
                    width: `${position(row.end) - position(row.start)}%`,
                    backgroundColor: row.color,
                  }}
                >
                  {row.text}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
