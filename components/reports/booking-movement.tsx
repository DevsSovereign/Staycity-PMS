"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BedDouble, CircleCheck, ReceiptText } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Menu } from "@/components/ui/menu";
import { PageSpinner } from "@/components/ui/page-spinner";
import {
  bucketLabel,
  generatedLabel,
  getBookingMovement,
  getTerms,
  longDate,
  shortDate,
} from "@/lib/reports/performance";
import { addDays, startOfMonth, toDateKey } from "@/lib/utils/dates";
import { BarChart, chartColors } from "./report-charts";
import {
  Banner,
  Panel,
  PeriodCard,
  PeriodTrigger,
  ReportPage,
  StatCard,
  StatGrid,
  StatRows,
  TextLink,
  kpiTones,
  periodTriggerClass,
  useReportContext,
} from "./report-parts";

const keyPattern = /^\d{4}-\d{2}-\d{2}$/;

function signed(value: number) {
  return value > 0 ? `+${value}` : `${value}`;
}

export function BookingMovement({ propertyId }: { propertyId: string }) {
  const context = useReportContext();
  const dateParam = useSearchParams().get("date");
  const stayKey = useMemo(() => {
    if (!context) return null;
    return dateParam &&
      keyPattern.test(dateParam) &&
      dateParam >= context.todayKey
      ? dateParam
      : toDateKey(addDays(context.today, 7));
  }, [context, dateParam]);
  const movement = useMemo(
    () =>
      context && stayKey
        ? getBookingMovement(propertyId, stayKey, context.todayKey)
        : null,
    [context, propertyId, stayKey],
  );
  if (!context || !movement) return <PageSpinner />;

  const terms = getTerms(propertyId);
  const first = movement.snapshots[0].date;
  const net = movement.closing - movement.opening;
  const label = `${longDate(movement.stayDate)} · Stay date`;

  return (
    <ReportPage
      propertyId={propertyId}
      crumb="Upcoming booking movement"
      title="Upcoming booking movement"
      description={`Review confirmed ${terms.unit} commitments gained or lost for a future date.`}
      exportPeriod={longDate(movement.stayDate)}
      access="booking movement"
      period={
        <PeriodCard
          picker={
            <StayDatePicker
              propertyId={propertyId}
              label={label}
              selected={movement.stayDate}
              today={context.today}
            />
          }
          meta={[
            "Snapshot comparison · WAT",
            `Generated ${generatedLabel(context.generatedAt)}`,
          ]}
        />
      }
    >
      <StatGrid>
        <StatCard
          icon={BedDouble}
          tone={kpiTones.blue}
          label="Previously confirmed"
          value={movement.opening}
          caption={`As of ${shortDate(first)}`}
        />
        <StatCard
          icon={CircleCheck}
          tone={kpiTones.green}
          label="New confirmed commitments"
          value={movement.added}
          caption={`${bucketLabel(first, context.today)} event changes`}
        />
        <StatCard
          icon={ReceiptText}
          tone={kpiTones.amber}
          label="Cancelled commitments"
          value={movement.cancelled}
          caption="Same stay-date scope"
        />
        <StatCard
          icon={BedDouble}
          tone={kpiTones.blue}
          label="Currently confirmed"
          value={movement.closing}
          caption={`As of ${shortDate(context.today)}, net ${signed(net)}`}
        />
      </StatGrid>

      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <Panel
          title="Booking movement"
          description={`Reconciled change in ${terms.unit}s on the books`}
        >
          <div className="mt-4">
            <BarChart
              label={`Confirmed ${terms.unit}s on the books for ${longDate(movement.stayDate)} by snapshot date`}
              labels={movement.snapshots.map((point) => shortDate(point.date))}
              tooltipTitle={(index) =>
                `As of ${shortDate(movement.snapshots[index].date)}`
              }
              allTicks
              valueLabels
              maxBarWidth={96}
              height={250}
              format={(value) => `${Math.round(value)}`}
              series={[
                {
                  id: "movement-confirmed",
                  label: "Confirmed",
                  color: chartColors.blue,
                  values: movement.snapshots.map((point) => point.value),
                },
              ]}
            />
          </div>
        </Panel>
        <Panel
          title="Change breakdown"
          description="Same future stay date, actual source events"
        >
          <StatRows
            rows={[
              { label: "Opening confirmed", value: movement.opening },
              { label: "New commitments", value: signed(movement.added) },
              { label: "Cancellation", value: signed(-movement.cancelled) },
              {
                label: "Net amendments here",
                value: signed(movement.amendments),
              },
              { label: "Closing confirmed", value: movement.closing },
            ]}
          />
        </Panel>
      </div>

      <Banner title="Actual booking change, not a forecast" className="mt-4">
        Available only when historical bookings and amendments reliably
        reconstruct both snapshots.
      </Banner>
      <TextLink
        href={`/properties/${propertyId}/reports/occupancy?view=upcoming`}
        className="mt-5"
      >
        View upcoming occupancy
      </TextLink>
    </ReportPage>
  );
}

function StayDatePicker({
  propertyId,
  label,
  selected,
  today,
}: {
  propertyId: string;
  label: string;
  selected: Date;
  today: Date;
}) {
  const router = useRouter();
  const [month, setMonth] = useState(() => startOfMonth(selected));
  return (
    <Menu
      panelRole="dialog"
      triggerLabel={`Stay date: ${label}`}
      triggerClassName={periodTriggerClass}
      panelClassName="w-[296px] p-4"
      trigger={<PeriodTrigger label={label} />}
    >
      {(close) => (
        <Calendar
          month={month}
          onMonthChange={setMonth}
          start={selected}
          end={null}
          today={today}
          isDisabled={(day) => day < today}
          onSelect={(day) => {
            router.replace(
              `/properties/${propertyId}/reports/booking-movement?date=${toDateKey(day)}`,
              { scroll: false },
            );
            close();
          }}
        />
      )}
    </Menu>
  );
}
