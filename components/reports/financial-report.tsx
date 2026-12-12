"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import {
  CircleAlert,
  Clock,
  Landmark,
  Percent,
  ReceiptText,
  RotateCcw,
  Wallet,
} from "lucide-react";
import { PageSpinner } from "@/components/ui/page-spinner";
import {
  formatCompactNaira,
  formatNaira,
  generatedLabel,
  periodLabel,
  plural,
  shortDate,
  timeLabel,
} from "@/lib/reports/performance";
import {
  getFinanceReport,
  type FinanceReport,
} from "@/lib/reports/section-data";
import { chartColors } from "./report-charts";
import {
  Banner,
  Panel,
  ProgressBar,
  ReportPage,
  ReportTabs,
  StatCard,
  StatGrid,
  StatRows,
  TextLink,
  TwoColumns,
  kpiTones,
  useReportContext,
  type ReportContext,
} from "./report-parts";

const views = {
  revenue: {
    label: "Revenue & collections",
    description:
      "Understand booking value, accommodation revenue, collections and adjustments.",
  },
  balances: {
    label: "Outstanding balances",
    description:
      "Review balances at a known point in time and their due status.",
  },
  settlement: {
    label: "Marketplace settlement",
    description:
      "Review Marketplace commission, eligible earnings and settlement status.",
  },
};

type View = keyof typeof views;

export function FinancialReport({ propertyId }: { propertyId: string }) {
  const context = useReportContext();
  const param = useSearchParams().get("view");
  const view: View =
    param === "balances" || param === "settlement" ? param : "revenue";
  const data = useMemo(
    () =>
      context
        ? getFinanceReport(propertyId, context.scope, context.todayKey)
        : null,
    [context, propertyId],
  );
  if (!context) return <PageSpinner />;
  const href = `/properties/${propertyId}/reports/financial`;
  const generated = generatedLabel(context.generatedAt);
  const basis = {
    revenue: "Mixed date bases · NGN",
    balances: `Snapshot as of ${generated} · NGN`,
    settlement: "Posting / settlement dates · NGN",
  }[view];

  return (
    <ReportPage
      propertyId={propertyId}
      crumb="Financial performance"
      title="Financial performance"
      description={views[view].description}
      exportPeriod={periodLabel(context.start, context.end)}
      access="financial"
      filters={{ context, basis, withRoomType: false }}
    >
      <ReportTabs
        wide
        active={view}
        tabs={(Object.keys(views) as View[]).map((id) => ({
          id,
          label: views[id].label,
          href: id === "revenue" ? href : `${href}?view=${id}`,
        }))}
      />
      {data ? (
        view === "revenue" ? (
          <RevenueView propertyId={propertyId} data={data} />
        ) : view === "balances" ? (
          <BalancesView propertyId={propertyId} data={data} />
        ) : (
          <SettlementView
            propertyId={propertyId}
            data={data}
            context={context}
          />
        )
      ) : null}
    </ReportPage>
  );
}

function RevenueView({
  propertyId,
  data,
}: {
  propertyId: string;
  data: FinanceReport;
}) {
  return (
    <>
      <StatGrid>
        <StatCard
          icon={ReceiptText}
          tone={kpiTones.blue}
          label="Gross booking value"
          value={formatCompactNaira(data.grossBooking)}
          caption="Confirmed booking-date cohort"
        />
        <StatCard
          icon={Wallet}
          tone={kpiTones.green}
          label="Accommodation revenue"
          value={formatCompactNaira(data.revenue)}
          caption="Actual stayed service nights"
        />
        <StatCard
          icon={Wallet}
          tone={kpiTones.purple}
          label="Payments received"
          value={formatCompactNaira(data.collected)}
          caption="Verified receipt-date activity"
        />
        <StatCard
          icon={RotateCcw}
          tone={kpiTones.amber}
          label="Refunds completed"
          value={formatCompactNaira(data.refunds)}
          caption="Verified return-date activity"
        />
      </StatGrid>
      <TwoColumns>
        <Panel
          title="Collections by method"
          description="Collector and actual payment method from Finance records"
        >
          <StatRows
            rows={data.collections.map((item) => ({
              label: item.label,
              value: formatNaira(item.value),
            }))}
            className="border-b border-line"
          />
          <p className="mt-auto flex items-center justify-between gap-4 pt-5 text-[13px] font-bold text-ink">
            Total verified collections
            <span>{formatNaira(data.collected)}</span>
          </p>
        </Panel>
        <Panel
          title="Other recorded components"
          description="Separate from stay-night accommodation revenue"
        >
          <StatRows
            rows={data.components.map((item) => ({
              label: item.label,
              value: formatNaira(item.value),
            }))}
          />
          <p className="mt-3 text-xs text-ink-muted">
            Components and receipts overlap where applicable; do not sum as
            profit.
          </p>
        </Panel>
      </TwoColumns>
      <Banner title="Different financial measures" className="mt-4">
        Booking value, lodging revenue, received cash, commission and payout are
        not additive. Drill into Finance records for authorised details.
      </Banner>
      <TextLink href={`/properties/${propertyId}/finance`} className="mt-5">
        Open Finance
      </TextLink>
    </>
  );
}

function BalancesView({
  propertyId,
  data,
}: {
  propertyId: string;
  data: FinanceReport;
}) {
  const { balances } = data;
  return (
    <>
      <StatGrid>
        <StatCard
          icon={Wallet}
          tone={kpiTones.blue}
          label="Outstanding balances"
          value={formatCompactNaira(balances.outstanding)}
          caption="Current authoritative amount"
        />
        <StatCard
          icon={CircleAlert}
          tone={kpiTones.amber}
          label="Overdue"
          value={formatCompactNaira(balances.overdue)}
          caption="Past the agreed due date"
        />
        <StatCard
          icon={Clock}
          tone={kpiTones.purple}
          label="Due today"
          value={formatCompactNaira(balances.dueToday)}
          caption="Not included in overdue"
        />
        <StatCard
          icon={Clock}
          tone={kpiTones.green}
          label="Not yet due"
          value={formatCompactNaira(balances.notYetDue)}
          caption="Agreed later due dates"
        />
      </StatGrid>
      <TwoColumns>
        <Panel
          title="Overdue balance ageing"
          description={`${formatNaira(balances.overdue)} current overdue balance, by age from due date`}
        >
          <ul className="mt-4 flex flex-col gap-4">
            {balances.ageing.map((item) => (
              <li key={item.label}>
                <div className="flex items-center justify-between gap-4 text-[13px] font-bold text-ink">
                  {item.label}
                  <span>{formatNaira(item.value)}</span>
                </div>
                <ProgressBar
                  className="mt-2"
                  color={chartColors.blue}
                  percent={
                    balances.overdue ? (item.value / balances.overdue) * 100 : 0
                  }
                />
              </li>
            ))}
          </ul>
        </Panel>
        <Panel
          title="Checked-out guests owing"
          description="Subset of outstanding balances, not additional debt"
        >
          <p className="mt-5 text-[28px] leading-tight font-bold text-ink">
            {formatNaira(balances.owing)}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {plural(balances.owingCount, "checked-out reservation")}
          </p>
          <TextLink
            href={`/properties/${propertyId}/reservations`}
            className="mt-auto pt-6"
          >
            View outstanding balances
          </TextLink>
        </Panel>
      </TwoColumns>
      <Banner title="Balance history" className="mt-4">
        The as-of date is part of the report. Historical balances require
        verified charge, payment and adjustment history; current balances are
        not substituted.
      </Banner>
    </>
  );
}

function SettlementView({
  propertyId,
  data,
  context,
}: {
  propertyId: string;
  data: FinanceReport;
  context: ReportContext;
}) {
  const { marketplace } = data;
  return (
    <>
      <StatGrid>
        <StatCard
          icon={Percent}
          tone={kpiTones.purple}
          label="Commission applied"
          value={formatCompactNaira(marketplace.commission)}
          caption="Period eligible commission entries"
        />
        <StatCard
          icon={RotateCcw}
          tone={kpiTones.amber}
          label="Commission reversals"
          value={formatCompactNaira(marketplace.reversals)}
          caption="Linked period reversals"
        />
        <StatCard
          icon={Percent}
          tone={kpiTones.blue}
          label="Net commission"
          value={formatCompactNaira(marketplace.net)}
          caption="Applied less reversals"
        />
        <StatCard
          icon={Landmark}
          tone={kpiTones.green}
          label="Payouts paid"
          value={formatCompactNaira(marketplace.payouts)}
          caption="Verified period transfers"
        />
      </StatGrid>
      <TwoColumns>
        <Panel
          title="Marketplace settlement now"
          description="Current eligibility and transfer states, not period revenue"
        >
          <StatRows
            rows={marketplace.now.map((item) => ({
              label: item.label,
              value: formatNaira(item.value),
            }))}
          />
          <TextLink
            href={`/properties/${propertyId}/finance`}
            className="mt-auto pt-4"
          >
            Open payout history
          </TextLink>
        </Panel>
        <Panel
          title="Reconciliation issues"
          description={`Open cases · as of ${shortDate(context.generatedAt)}, ${timeLabel(context.generatedAt)}`}
        >
          <StatRows
            rows={[
              { label: "Open exceptions", value: marketplace.exceptions },
              {
                label: "Oldest unresolved",
                value: plural(marketplace.oldestDays, "day"),
              },
              {
                label: "Affected amount",
                value: formatNaira(marketplace.affected),
              },
            ]}
          />
          <TextLink
            href={`/properties/${propertyId}/finance`}
            className="mt-auto pt-4"
          >
            View financial issues
          </TextLink>
        </Panel>
      </TwoColumns>
      <Banner title="Keep settlement separate" className="mt-4">
        No payout is treated as paid until verified. No bank account details or
        withdraw action appear in Reports.
      </Banner>
    </>
  );
}
