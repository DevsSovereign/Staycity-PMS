"use client";

import { useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BedDouble, CircleAlert, CircleCheck } from "lucide-react";
import { Menu } from "@/components/ui/menu";
import { PageSpinner } from "@/components/ui/page-spinner";
import {
  formatCount,
  formatPercent,
  generatedLabel,
  getBucketDays,
  getHistoricalReport,
  getTerms,
  periodLabel,
  shortDate,
} from "@/lib/reports/performance";
import { totalRoomsFor } from "@/lib/reports/report-data";
import { cn } from "@/lib/utils/cn";
import { addDays, parseDateKey, toDateKey } from "@/lib/utils/dates";
import { focusRing } from "../maintenance/maintenance-parts";
import {
  Banner,
  Panel,
  PeriodCard,
  PeriodTrigger,
  ReportEmpty,
  ReportPage,
  ReportTable,
  StatCard,
  StatGrid,
  TextLink,
  kpiTones,
  periodTriggerClass,
  useReportContext,
} from "./report-parts";

const keyPattern = /^\d{4}-\d{2}-\d{2}$/;

export function OccupancyDetail({ propertyId }: { propertyId: string }) {
  const router = useRouter();
  const context = useReportContext();
  const fromParam = useSearchParams().get("from");
  const terms = getTerms(propertyId);
  const base = `/properties/${propertyId}/reports/occupancy-detail`;

  const data = useMemo(() => {
    if (!context) return null;
    const parent = getHistoricalReport(
      propertyId,
      context.scope,
      context.todayKey,
    );
    const options = parent?.buckets.filter((bucket) => bucket.gross > 0) ?? [];
    const fallback = options.at(-1)?.start ?? addDays(context.yesterday, -5);
    const from =
      fromParam && keyPattern.test(fromParam) && fromParam < context.todayKey
        ? parseDateKey(fromParam)
        : fallback;
    const days = getBucketDays(
      propertyId,
      from,
      context.todayKey,
      context.typeId,
    ).filter((day) => day.hasData);
    const sum = (pick: (day: (typeof days)[number]) => number) =>
      days.reduce((total, day) => total + pick(day), 0);
    return {
      from,
      to: addDays(from, 5),
      options,
      days,
      complete: days.every((day) => day.hasCapacity),
      gross: sum((day) => day.gross),
      removed: sum((day) => day.removed),
      operating: sum((day) => day.operating),
      sold: sum((day) => day.occupied),
    };
  }, [context, fromParam, propertyId]);

  if (!context || !data) return <PageSpinner />;
  const label = periodLabel(data.from, data.to);
  const occupancy = data.operating ? (data.sold / data.operating) * 100 : 0;

  return (
    <ReportPage
      propertyId={propertyId}
      crumb="Occupancy detail"
      title="Occupancy detail"
      description="Daily supporting records behind the selected historical occupancy period."
      exportPeriod={label}
      access="occupancy"
      period={
        <PeriodCard
          picker={
            <Menu
              triggerLabel={`Period: ${label}`}
              triggerClassName={periodTriggerClass}
              panelClassName="w-[240px] p-2"
              trigger={<PeriodTrigger label={label} />}
            >
              {(close) => (
                <ul className="flex flex-col gap-1">
                  {data.options.map((bucket) => {
                    const key = toDateKey(bucket.start);
                    const active = key === toDateKey(data.from);
                    return (
                      <li key={key}>
                        <button
                          type="button"
                          role="menuitemradio"
                          aria-checked={active}
                          onClick={() => {
                            router.replace(`${base}?from=${key}`, {
                              scroll: false,
                            });
                            close();
                          }}
                          className={cn(
                            "flex w-full rounded-lg px-3 py-2 text-left text-[13px] transition-colors",
                            active
                              ? "bg-brand-50 font-semibold text-brand-600"
                              : "text-ink hover:bg-canvas",
                            focusRing,
                          )}
                        >
                          {periodLabel(bucket.start, bucket.end)}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Menu>
          }
          meta={[
            "Stay-night service dates · WAT",
            `Generated ${generatedLabel(context.generatedAt)}`,
          ]}
        />
      }
    >
      {data.days.length ? (
        <>
          <StatGrid>
            <StatCard
              icon={BedDouble}
              tone={kpiTones.blue}
              label={`Gross ${terms.unit} nights`}
              value={data.complete ? formatCount(data.gross) : "N/A"}
              caption={
                data.complete
                  ? `${totalRoomsFor(propertyId, context.typeId)} × ${data.days.length} days`
                  : "Inventory history unavailable"
              }
            />
            <StatCard
              icon={CircleAlert}
              tone={kpiTones.amber}
              label="Full-night removals"
              value={data.complete ? formatCount(data.removed) : "N/A"}
              caption="Dated true closures"
            />
            <StatCard
              icon={BedDouble}
              tone={kpiTones.purple}
              label="Operating nights"
              value={data.complete ? formatCount(data.operating) : "N/A"}
              caption={
                data.complete
                  ? `${formatCount(data.gross)} less ${formatCount(data.removed)}`
                  : "Missing historical capacity"
              }
            />
            <StatCard
              icon={CircleCheck}
              tone={kpiTones.green}
              label="Sold nights"
              value={formatCount(data.sold)}
              caption={
                data.complete
                  ? `${formatPercent(occupancy, 1)} operating occupancy`
                  : "Actual revenue-bearing stays"
              }
            />
          </StatGrid>

          {data.complete ? (
            <Panel
              title="Daily capacity and actual stay nights"
              description="The selected six-day bucket reconciles to the parent report."
              className="mt-3 min-h-[300px]"
            >
              <ReportTable
                label="Daily capacity and actual stay nights"
                rows={data.days}
                rowKey={(row) => row.key}
                columns={[
                  {
                    label: "Stay date",
                    cell: (row) => shortDate(row.date),
                    strong: true,
                  },
                  { label: "Gross", cell: (row) => row.gross },
                  { label: "Removed", cell: (row) => row.removed },
                  { label: "Operating", cell: (row) => row.operating },
                  { label: "Sold", cell: (row) => row.occupied },
                  {
                    label: "Other operating",
                    cell: (row) => row.operating - row.occupied,
                  },
                  {
                    label: "Occupancy",
                    cell: (row) =>
                      formatPercent((row.occupied / row.operating) * 100, 1),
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
          ) : (
            <Banner
              tone="warning"
              title="Historical capacity unavailable"
              className="mt-4"
            >
              Some historical inventory records are unavailable for these dates.
              Daily occupancy cannot be verified.
            </Banner>
          )}
          <Banner title="Trace the source" className="mt-6">
            Open authorised stay-night or inventory records. Report details
            never edit a stay or block.
          </Banner>
        </>
      ) : (
        <ReportEmpty />
      )}
    </ReportPage>
  );
}
