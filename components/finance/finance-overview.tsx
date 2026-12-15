"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  AlertCircle,
  Bookmark,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Info,
  Landmark,
  Percent,
  RefreshCcw,
  Wallet,
} from "lucide-react";
import { FinanceShell } from "@/components/finance/finance-shell";
import {
  formatMoney,
  getFinanceOverview,
  type FinanceOverviewData,
  type FinanceOverviewView,
} from "@/lib/data/finance";
import { cn } from "@/lib/utils/cn";

function OverviewStatCard({
  href,
  label,
  value,
  footer,
  icon: Icon,
  iconClassName,
}: {
  href: string;
  label: string;
  value: string;
  footer: string;
  icon: LucideIcon;
  iconClassName: string;
}) {
  return (
    <Link
      href={href}
      className="flex h-full flex-col rounded-xl border border-line bg-surface px-4 py-4 shadow-sm transition-colors hover:border-brand-200"
    >
      <div className="flex items-center gap-2.5">
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-full",
            iconClassName,
          )}
        >
          <Icon className="size-4" strokeWidth={2} aria-hidden="true" />
        </span>
        <p className="min-w-0 text-[13px] leading-4 font-semibold text-ink">
          {label}
        </p>
      </div>

      <p className="mt-4 text-[22px] leading-none font-bold tracking-tight text-ink">
        {value}
      </p>
      <p className="mt-2.5 text-[12px] leading-4 text-ink-muted">{footer}</p>
    </Link>
  );
}

function SectionLink({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-0.5 text-[13px] font-semibold text-brand-600 hover:text-brand-700"
    >
      {children}
      <ChevronRight className="size-4" aria-hidden="true" />
    </Link>
  );
}

const manageLinks: Array<{
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
}> = [
  {
    href: "payments",
    label: "Payments",
    description: "Collections and transaction history",
    icon: Wallet,
  },
  {
    href: "outstanding",
    label: "Outstanding balances",
    description: "Guest balances and due timing",
    icon: Bookmark,
  },
  {
    href: "refunds",
    label: "Refunds",
    description: "Refunds due and completed",
    icon: RefreshCcw,
  },
  {
    href: "commission",
    label: "Commission",
    description: "Marketplace commission records",
    icon: Percent,
  },
  {
    href: "payouts",
    label: "Payouts",
    description: "Settlement and bank-transfer status",
    icon: Landmark,
  },
  {
    href: "issues",
    label: "Financial issues",
    description: "Exceptions and linked corrections",
    icon: AlertCircle,
  },
];

const attentionIcons = [Clock, AlertCircle, Landmark] as const;

function PaymentsBySourceCard({
  data,
  base,
}: {
  data: FinanceOverviewData;
  base: string;
}) {
  const hasPayments =
    data.marketplaceCollections > 0 || data.directCollections > 0;
  const showDirectFirst =
    data.directCollections > 0 && data.marketplaceCollections === 0;

  const columns = showDirectFirst
    ? [
        {
          label: "Direct collections",
          amount: data.directCollections,
        },
        {
          label: "Marketplace collections",
          amount: data.marketplaceCollections,
        },
      ]
    : [
        {
          label: "Marketplace collections",
          amount: data.marketplaceCollections,
        },
        {
          label: "Direct collections",
          amount: data.directCollections,
        },
      ];

  return (
    <article className="flex h-full min-h-0 flex-col rounded-xl border border-line bg-surface p-4 shadow-sm sm:p-5">
      <h2 className="text-base font-bold text-ink">Payments by source</h2>
      <p className="mt-1 text-[13px] text-ink-muted">
        Actual money received in the selected period.
      </p>

      {hasPayments ? (
        <>
          <div className="mt-5 grid grid-cols-2 gap-4">
            {columns.map((column) => (
              <div key={column.label}>
                <p className="text-[12px] text-ink-muted">{column.label}</p>
                <p className="mt-2 text-[20px] leading-none font-bold tracking-tight text-ink sm:text-[22px]">
                  {formatMoney(column.amount)}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-5 flex h-2.5 overflow-hidden rounded-full">
            {data.marketplaceSharePercent > 0 ? (
              <div
                className="h-full bg-brand-600"
                style={{ width: `${data.marketplaceSharePercent}%` }}
              />
            ) : null}
            {data.directSharePercent > 0 ? (
              <div
                className="h-full bg-[#A8C0F8]"
                style={{ width: `${data.directSharePercent}%` }}
              />
            ) : null}
          </div>
          <div className="mt-2 flex items-center justify-between text-[12px] font-medium">
            {data.marketplaceSharePercent > 0 ? (
              <span className="text-brand-700">
                {data.marketplaceSharePercent}% Marketplace
              </span>
            ) : data.directSharePercent > 0 ? (
              <span className="text-ink-muted">
                {data.directSharePercent}% Direct
              </span>
            ) : (
              <span />
            )}
            {data.marketplaceSharePercent > 0 && data.directSharePercent > 0 ? (
              <span className="text-ink-muted">
                {data.directSharePercent}% Direct
              </span>
            ) : null}
          </div>
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <Wallet className="size-5" strokeWidth={2} aria-hidden="true" />
          </span>
          <p className="mt-3 text-[14px] font-semibold text-ink">
            No payments recorded yet
          </p>
        </div>
      )}

      <div className="mt-auto pt-5">
        <SectionLink href={`${base}/payments`}>View payments</SectionLink>
      </div>
    </article>
  );
}

function MarketplaceSettlementCard({
  data,
  propertyId,
  base,
}: {
  data: FinanceOverviewData;
  propertyId: string;
  base: string;
}) {
  const hasSettlement =
    data.settlementEligible > 0 ||
    data.settlementProcessing > 0 ||
    data.settlementHeld > 0;

  return (
    <article className="flex h-full min-h-0 flex-col rounded-xl border border-line bg-surface p-4 shadow-sm sm:p-5">
      <h2 className="text-base font-bold text-ink">Marketplace settlement</h2>
      <p className="mt-1 text-[13px] text-ink-muted">
        Current eligibility and held amounts.
      </p>

      {!data.marketplacePublished ? (
        <div className="mt-5 flex flex-1 flex-col">
          <div className="rounded-xl border border-brand-100 bg-brand-50 px-4 py-4">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-white text-brand-600 shadow-sm">
                <Info className="size-4" strokeWidth={2} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[14px] font-semibold text-brand-800">
                  Marketplace unpublished
                </p>
                <p className="mt-1 text-[13px] leading-5 text-brand-700/80">
                  Direct operations remain available. Payouts appear only for
                  eligible Marketplace earnings.
                </p>
              </div>
            </div>
          </div>
          <div className="mt-auto pt-5">
            <SectionLink href={`/properties/${propertyId}`}>
              View publication status
            </SectionLink>
          </div>
        </div>
      ) : hasSettlement ? (
        <>
          <div className="mt-5 overflow-hidden rounded-xl border border-line">
            <div className="flex items-center justify-between gap-3 bg-[#f3f5f7] px-4 py-3.5">
              <p className="text-[13px] text-ink-muted">Eligible for settlement</p>
              <p className="text-[14px] font-bold text-ink">
                {formatMoney(data.settlementEligible)}
              </p>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3.5">
              <p className="text-[13px] text-ink-muted">Processing</p>
              <p className="text-[14px] font-bold text-ink">
                {formatMoney(data.settlementProcessing)}
              </p>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3.5">
              <p className="text-[13px] text-ink-muted">Held</p>
              <p className="text-[14px] font-bold text-ink">
                {formatMoney(data.settlementHeld)}
              </p>
            </div>
          </div>
          <div className="mt-auto pt-5">
            <SectionLink href={`${base}/payouts`}>View payouts</SectionLink>
          </div>
        </>
      ) : (
        <div className="mt-5 flex flex-1 flex-col justify-center">
          <p className="text-[14px] font-semibold text-ink">
            No Marketplace settlements yet
          </p>
          <p className="mt-2 max-w-sm text-[13px] leading-5 text-ink-muted">
            Payouts appear once eligible stays end and applicable checks pass.
          </p>
        </div>
      )}
    </article>
  );
}

function RequiresAttentionCard({
  data,
  base,
}: {
  data: FinanceOverviewData;
  base: string;
}) {
  const hasAttention = data.attention.length > 0;

  return (
    <article className="flex h-full min-h-0 flex-col rounded-xl border border-line bg-surface p-4 shadow-sm sm:p-5">
      <h2 className="text-base font-bold text-ink">Requires attention</h2>
      <p className="mt-1 text-[13px] text-ink-muted">
        Current operational balances and financial issues.
      </p>

      {hasAttention ? (
        <>
          <ul className="mt-4 divide-y divide-line">
            {data.attention.map((item, index) => {
              const Icon = attentionIcons[index] ?? AlertCircle;
              return (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-4 py-4 first:pt-2 last:pb-2"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                      <Icon
                        className="size-4"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-ink">
                        {item.title}
                      </p>
                      <p className="mt-1 text-[12px] text-ink-muted">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[14px] font-bold text-ink">
                      {formatMoney(item.amount)}
                    </p>
                    <Link
                      href={`${base}/${item.href}`}
                      className="mt-1 inline-flex items-center gap-0.5 text-[12px] font-semibold text-brand-600 hover:text-brand-700"
                    >
                      {item.actionLabel}
                      <ChevronRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="mt-auto border-t border-line pt-4">
            <SectionLink href={`${base}/issues`}>
              View all financial issues
            </SectionLink>
          </div>
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-success-50 text-success">
            <CheckCircle2 className="size-5" strokeWidth={2} aria-hidden="true" />
          </span>
          <p className="mt-3 text-[14px] font-semibold text-ink">
            No issues requiring attention
          </p>
        </div>
      )}
    </article>
  );
}

function ManageFinanceCard({ base }: { base: string }) {
  return (
    <article className="flex h-full min-h-0 flex-col rounded-xl border border-line bg-surface p-4 shadow-sm sm:p-5">
      <h2 className="text-base font-bold text-ink">Manage Finance</h2>
      <p className="mt-1 text-[13px] text-ink-muted">
        Open the relevant financial records.
      </p>

      <ul className="mt-4 flex flex-1 flex-col gap-2">
        {manageLinks.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={`${base}/${item.href}`}
                className="flex items-center gap-3 rounded-xl bg-[#f3f5f7] px-3.5 py-3 transition-colors hover:bg-[#e9edf2]"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-brand-600 shadow-sm">
                  <Icon className="size-4" strokeWidth={2} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-semibold text-ink">
                    {item.label}
                  </span>
                  <span className="mt-0.5 block text-[12px] text-ink-muted">
                    {item.description}
                  </span>
                </span>
                <ChevronRight
                  className="size-4 shrink-0 text-brand-600"
                  aria-hidden="true"
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </article>
  );
}

function UnavailableState({ onRetry }: { onRetry: () => void }) {
  return (
    <section className="flex min-h-[420px] flex-col items-center justify-center rounded-xl border border-line bg-surface px-6 py-16 text-center shadow-sm">
      <span className="flex size-14 items-center justify-center rounded-full bg-brand-50 text-brand-600">
        <AlertCircle className="size-7" strokeWidth={1.8} aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-lg font-bold text-ink">
        Finance data is unavailable
      </h2>
      <p className="mt-2 max-w-md text-[13px] leading-5 text-ink-muted">
        We couldn&apos;t retrieve verified financial data. No balances or
        transactions have been changed.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 inline-flex h-10 items-center justify-center rounded-lg border border-line bg-surface px-5 text-[13px] font-semibold text-ink shadow-sm hover:bg-canvas"
      >
        Try again
      </button>
    </section>
  );
}

export function FinanceOverview({
  propertyId,
  view = "default",
}: {
  propertyId: string;
  view?: FinanceOverviewView;
}) {
  const router = useRouter();
  const data = getFinanceOverview(propertyId, view);
  const base = `/properties/${propertyId}/finance`;

  return (
    <FinanceShell
      propertyId={propertyId}
      title="Finance Overview"
      description="Monitor collections, guest balances and Marketplace settlement for your property."
      showBack={false}
      actions={
        <button
          type="button"
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-[13px] font-medium text-ink shadow-sm"
        >
          <CalendarDays className="size-4 text-ink-muted" aria-hidden="true" />
          Last 30 days
          <ChevronDown className="size-4 text-ink-muted" aria-hidden="true" />
        </button>
      }
    >
      {data.view === "unavailable" ? (
        <UnavailableState onRetry={() => router.refresh()} />
      ) : (
        <>
          <section className="grid items-stretch gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <OverviewStatCard
              href={`${base}/payments`}
              label="Payments received"
              value={formatMoney(data.paymentsReceived)}
              footer={data.paymentsReceivedFooter}
              icon={Wallet}
              iconClassName="bg-brand-50 text-brand-600"
            />
            <OverviewStatCard
              href={`${base}/refunds`}
              label="Refunds completed"
              value={formatMoney(data.refundsCompleted)}
              footer={data.refundsCompletedFooter}
              icon={RefreshCcw}
              iconClassName="bg-purple-50 text-purple-600"
            />
            <OverviewStatCard
              href={`${base}/outstanding`}
              label="Outstanding balances"
              value={formatMoney(data.outstandingBalances)}
              footer={data.outstandingBalancesFooter}
              icon={Bookmark}
              iconClassName="bg-amber-50 text-amber-600"
            />
            <OverviewStatCard
              href={`${base}/payouts`}
              label="Marketplace payouts paid"
              value={formatMoney(data.marketplacePayoutsPaid)}
              footer={data.marketplacePayoutsPaidFooter}
              icon={Landmark}
              iconClassName="bg-success-50 text-success"
            />
          </section>

          <section className="grid items-stretch gap-4 lg:grid-cols-[1.6fr_1fr]">
            <PaymentsBySourceCard data={data} base={base} />
            <MarketplaceSettlementCard
              data={data}
              propertyId={propertyId}
              base={base}
            />
          </section>

          <section className="grid items-stretch gap-4 lg:grid-cols-[1.6fr_1fr]">
            <RequiresAttentionCard data={data} base={base} />
            <ManageFinanceCard base={base} />
          </section>
        </>
      )}
    </FinanceShell>
  );
}
