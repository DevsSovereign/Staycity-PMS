"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  ChevronRight,
  Clock,
  Info,
  Landmark,
  Percent,
  RefreshCcw,
  Wallet,
} from "lucide-react";
import {
  attentionHref,
  formatFinanceDateTime,
  formatMoney,
  sectionRoutes,
  useFinanceOverview,
  usePeriodQuery,
} from "@/components/finance/finance-data";
import { FinanceShell } from "@/components/finance/finance-shell";
import {
  FinancePeriodPicker,
  FinanceScope,
} from "@/components/finance/finance-ui";
import { LoadError } from "@/components/ui/load-error";
import { PageSpinner } from "@/components/ui/page-spinner";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import type {
  FinanceOverview as Overview,
  FinanceSection,
} from "@/lib/api/finance";
import { humanize } from "@/lib/api/labels";
import { cn } from "@/lib/utils/cn";

function OverviewStatCard({
  href,
  label,
  value,
  footer,
  scope,
  icon: Icon,
  iconClassName,
}: {
  href: string | null;
  label: string;
  value: string;
  footer: string;
  scope: "PERIOD" | "CURRENT";
  icon: LucideIcon;
  iconClassName: string;
}) {
  const body = (
    <>
      <div className="flex items-center gap-2.5">
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-full",
            iconClassName,
          )}
        >
          <Icon className="size-4" strokeWidth={2} aria-hidden="true" />
        </span>
        <p className="min-w-0 flex-1 text-[13px] leading-4 font-semibold text-ink">
          {label}
        </p>
        <FinanceScope scope={scope} />
      </div>

      <p className="mt-4 text-[22px] leading-none font-bold tracking-tight text-ink">
        {value}
      </p>
      <p className="mt-2.5 text-[12px] leading-4 text-ink-muted">{footer}</p>
    </>
  );
  const className =
    "flex h-full flex-col rounded-xl border border-line bg-surface px-4 py-4 shadow-sm transition-colors";

  return href ? (
    <Link href={href} className={cn(className, "hover:border-brand-200")}>
      {body}
    </Link>
  ) : (
    <article className={className}>{body}</article>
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

const sectionMeta: Record<string, { description: string; icon: LucideIcon }> = {
  PAYMENTS: {
    description: "Collections and transaction history",
    icon: Wallet,
  },
  BALANCES: {
    description: "Guest balances and due timing",
    icon: Bookmark,
  },
  REFUNDS: {
    description: "Refunds due and completed",
    icon: RefreshCcw,
  },
  COMMISSION: {
    description: "Marketplace commission records",
    icon: Percent,
  },
  PAYOUTS: {
    description: "Settlement and bank-transfer status",
    icon: Landmark,
  },
  ISSUES: {
    description: "Exceptions and linked corrections",
    icon: AlertCircle,
  },
};

const attentionIcons: Record<string, LucideIcon> = {
  BALANCES: Clock,
  ISSUES: AlertCircle,
  PAYOUTS: Landmark,
  REFUNDS: RefreshCcw,
  PAYMENTS: Wallet,
};

function PaymentsBySourceCard({
  data,
  href,
}: {
  data: Overview;
  href: string | null;
}) {
  const currency = data.property.currency;
  const sources = data.paymentsBySource.sources;

  return (
    <article className="flex h-full min-h-0 flex-col rounded-xl border border-line bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-base font-bold text-ink">Payments by source</h2>
        <FinanceScope scope="PERIOD" />
      </div>
      <p className="mt-1 text-[13px] text-ink-muted">
        Actual money received in the selected period.
      </p>

      {!data.paymentsBySource.empty && sources.length > 0 ? (
        <>
          <div className="mt-5 grid grid-cols-2 gap-4">
            {sources.map((item) => (
              <div key={item.source}>
                <p className="text-[12px] text-ink-muted">
                  {humanize(item.source)} collections
                </p>
                <p className="mt-2 text-[20px] leading-none font-bold tracking-tight text-ink sm:text-[22px]">
                  {formatMoney(item.amount, currency)}
                </p>
                <p className="mt-1 text-[11px] text-ink-subtle">
                  Collected by {humanize(item.collector)}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-5 flex h-2.5 overflow-hidden rounded-full">
            {sources.map((item) =>
              Number(item.percentage) > 0 ? (
                <div
                  key={item.source}
                  className={cn(
                    "h-full",
                    item.source === "MARKETPLACE"
                      ? "bg-brand-600"
                      : "bg-[#A8C0F8]",
                  )}
                  style={{ width: `${Number(item.percentage)}%` }}
                />
              ) : null,
            )}
          </div>
          <div className="mt-2 flex items-center justify-between text-[12px] font-medium">
            {sources.map((item) => (
              <span
                key={item.source}
                className={
                  item.source === "MARKETPLACE"
                    ? "text-brand-700"
                    : "text-ink-muted"
                }
              >
                {Number(item.percentage)}% {humanize(item.source)}
              </span>
            ))}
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

      {data.attempts.count > 0 ? (
        <p className="mt-4 rounded-lg bg-canvas px-3 py-2 text-[12px] text-ink-muted">
          {data.attempts.count} pending or failed attempt
          {data.attempts.count === 1 ? "" : "s"} (
          {formatMoney(data.attempts.amount, currency)}) not counted as
          received.
          {data.attempts.note ? ` ${data.attempts.note}` : ""}
        </p>
      ) : null}

      {href ? (
        <div className="mt-auto pt-5">
          <SectionLink href={href}>View payments</SectionLink>
        </div>
      ) : null}
    </article>
  );
}

function MarketplaceSettlementCard({
  data,
  routeKey,
  href,
}: {
  data: Overview;
  routeKey: string;
  href: string | null;
}) {
  const currency = data.property.currency;
  const settlement = data.marketplaceSettlement;

  return (
    <article className="flex h-full min-h-0 flex-col rounded-xl border border-line bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-base font-bold text-ink">Marketplace settlement</h2>
        <FinanceScope scope="CURRENT" />
      </div>
      <p className="mt-1 text-[13px] text-ink-muted">
        Current eligibility and held amounts.
      </p>

      <div className="mt-5 overflow-hidden rounded-xl border border-line">
        <div className="flex items-center justify-between gap-3 bg-[#f3f5f7] px-4 py-3.5">
          <p className="text-[13px] text-ink-muted">Eligible for settlement</p>
          <p className="text-[14px] font-bold text-ink">
            {formatMoney(settlement.eligible, currency)}
          </p>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3.5">
          <p className="text-[13px] text-ink-muted">Processing</p>
          <p className="text-[14px] font-bold text-ink">
            {formatMoney(settlement.processing, currency)}
          </p>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3.5">
          <p className="text-[13px] text-ink-muted">Held</p>
          <p className="text-[14px] font-bold text-ink">
            {formatMoney(settlement.held, currency)}
          </p>
        </div>
      </div>

      {settlement.note ? (
        <p className="mt-3 text-[12px] text-ink-muted">{settlement.note}</p>
      ) : null}

      {!data.property.marketplaceActive ? (
        <div className="mt-4 rounded-xl border border-brand-100 bg-brand-50 px-4 py-4">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-white text-brand-600 shadow-sm">
              <Info className="size-4" strokeWidth={2} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[14px] font-semibold text-brand-800">
                Marketplace unpublished
              </p>
              <p className="mt-1 text-[13px] leading-5 text-brand-700/80">
                Direct operations remain available. Marketplace figures are zero
                because there is no Marketplace activity.
              </p>
            </div>
          </div>
        </div>
      ) : null}

      <div className="mt-auto pt-5">
        {data.property.marketplaceActive ? (
          href ? (
            <SectionLink href={href}>View payouts</SectionLink>
          ) : null
        ) : (
          <SectionLink href={`/properties/${routeKey}`}>
            View publication status
          </SectionLink>
        )}
      </div>
    </article>
  );
}

function attentionDetail(item: Overview["requiresAttention"]["items"][number]) {
  const parts: string[] = [];
  if (typeof item.count === "number") {
    parts.push(`${item.count} record${item.count === 1 ? "" : "s"}`);
  }
  if (typeof item.issueReference === "string") parts.push(item.issueReference);
  if (typeof item.owner === "string") parts.push(humanize(item.owner));
  if (typeof item.status === "string") parts.push(humanize(item.status));
  return parts.join(" · ");
}

function RequiresAttentionCard({
  data,
  base,
  issuesHref,
}: {
  data: Overview;
  base: string;
  issuesHref: string | null;
}) {
  const items = data.requiresAttention.items;
  const labels = new Map(data.sections.map((item) => [item.key, item.label]));

  return (
    <article className="flex h-full min-h-0 flex-col rounded-xl border border-line bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-base font-bold text-ink">Requires attention</h2>
        <FinanceScope scope="CURRENT" />
      </div>
      <p className="mt-1 text-[13px] text-ink-muted">
        Current operational balances and financial issues.
      </p>

      {items.length > 0 ? (
        <>
          <ul className="mt-4 divide-y divide-line">
            {items.map((item, index) => {
              const Icon = attentionIcons[item.link.module] ?? AlertCircle;
              const href = attentionHref(base, item.link);
              const detail = attentionDetail(item);
              return (
                <li
                  key={`${item.kind}-${index}`}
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
                      {detail ? (
                        <p className="mt-1 text-[12px] text-ink-muted">
                          {detail}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[14px] font-bold text-ink">
                      {formatMoney(item.amount, data.property.currency)}
                    </p>
                    {href ? (
                      <Link
                        href={href}
                        className="mt-1 inline-flex items-center gap-0.5 text-[12px] font-semibold text-brand-600 hover:text-brand-700"
                      >
                        {labels.get(item.link.module) ?? "View"}
                        <ChevronRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>

          {issuesHref ? (
            <div className="mt-auto border-t border-line pt-4">
              <SectionLink href={issuesHref}>
                View all financial issues
              </SectionLink>
            </div>
          ) : null}
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-success-50 text-success">
            <CheckCircle2
              className="size-5"
              strokeWidth={2}
              aria-hidden="true"
            />
          </span>
          <p className="mt-3 text-[14px] font-semibold text-ink">
            No issues requiring attention
          </p>
        </div>
      )}
    </article>
  );
}

function ManageFinanceCard({
  sections,
  hrefFor,
}: {
  sections: FinanceSection[];
  hrefFor: (key: string) => string | null;
}) {
  return (
    <article className="flex h-full min-h-0 flex-col rounded-xl border border-line bg-surface p-4 shadow-sm sm:p-5">
      <h2 className="text-base font-bold text-ink">Manage Finance</h2>
      <p className="mt-1 text-[13px] text-ink-muted">
        Open the relevant financial records.
      </p>

      <ul className="mt-4 flex flex-1 flex-col gap-2">
        {sections.map((item) => {
          const href = hrefFor(item.key);
          if (!href) return null;
          const meta = sectionMeta[item.key];
          const Icon = meta?.icon ?? Wallet;
          return (
            <li key={item.key}>
              <Link
                href={href}
                className="flex items-center gap-3 rounded-xl bg-[#f3f5f7] px-3.5 py-3 transition-colors hover:bg-[#e9edf2]"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-brand-600 shadow-sm">
                  <Icon className="size-4" strokeWidth={2} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-semibold text-ink">
                    {item.label}
                  </span>
                  {meta ? (
                    <span className="mt-0.5 block text-[12px] text-ink-muted">
                      {meta.description}
                    </span>
                  ) : null}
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

export function FinanceOverview() {
  const { routeKey } = useWorkspace();
  const overview = useFinanceOverview();
  const periodQuery = usePeriodQuery();
  const base = `/properties/${routeKey}/finance`;
  const data = overview.data;
  const allowed = new Set(data?.sections.map((item) => item.key) ?? []);
  const hrefFor = (key: string) =>
    allowed.has(key) && sectionRoutes[key]
      ? `${base}/${sectionRoutes[key]}${periodQuery}`
      : null;

  return (
    <FinanceShell
      title="Finance Overview"
      description="Monitor collections, guest balances and Marketplace settlement for your property."
      showBack={false}
      actions={<FinancePeriodPicker />}
    >
      {overview.error ? (
        <section className="flex min-h-[420px] flex-col rounded-xl border border-line bg-surface shadow-sm">
          <LoadError
            error={overview.error}
            onRetry={() => void overview.refetch()}
            retrying={overview.isFetching}
          />
        </section>
      ) : !data ? (
        <PageSpinner />
      ) : (
        <>
          <p className="-mt-2 text-[12px] text-ink-muted">
            As of {formatFinanceDateTime(data.asOf)} · {data.period.days} day
            period
          </p>
          <section className="grid items-stretch gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <OverviewStatCard
              href={hrefFor("PAYMENTS")}
              label="Payments received"
              value={formatMoney(
                data.paymentsReceived.total,
                data.property.currency,
              )}
              footer={
                data.paymentsReceived.note ??
                `Direct ${formatMoney(data.paymentsReceived.direct, data.property.currency)} · Marketplace ${formatMoney(data.paymentsReceived.marketplace, data.property.currency)}`
              }
              scope="PERIOD"
              icon={Wallet}
              iconClassName="bg-brand-50 text-brand-600"
            />
            <OverviewStatCard
              href={hrefFor("REFUNDS")}
              label="Refunds completed"
              value={formatMoney(
                data.refundsCompleted.total,
                data.property.currency,
              )}
              footer={`${data.refundsCompleted.count} completed · ${formatMoney(data.refundsAwaitingCompletion.total, data.property.currency)} awaiting completion`}
              scope="PERIOD"
              icon={RefreshCcw}
              iconClassName="bg-purple-50 text-purple-600"
            />
            <OverviewStatCard
              href={hrefFor("BALANCES")}
              label="Outstanding balances"
              value={formatMoney(
                data.outstandingBalances.total,
                data.property.currency,
              )}
              footer={
                data.outstandingBalances.note ??
                `${data.outstandingBalances.reservations} reservations · ${formatMoney(data.outstandingBalances.dueOrOverdue, data.property.currency)} due or overdue`
              }
              scope="CURRENT"
              icon={Bookmark}
              iconClassName="bg-amber-50 text-amber-600"
            />
            <OverviewStatCard
              href={hrefFor("PAYOUTS")}
              label="Marketplace payouts paid"
              value={formatMoney(
                data.marketplacePayoutsPaid.total,
                data.property.currency,
              )}
              footer={
                data.marketplacePayoutsPaid.note ??
                `${data.marketplacePayoutsPaid.transfers} confirmed transfers`
              }
              scope="PERIOD"
              icon={Landmark}
              iconClassName="bg-success-50 text-success"
            />
          </section>

          <section className="grid items-stretch gap-4 lg:grid-cols-[1.6fr_1fr]">
            <PaymentsBySourceCard data={data} href={hrefFor("PAYMENTS")} />
            <MarketplaceSettlementCard
              data={data}
              routeKey={routeKey}
              href={hrefFor("PAYOUTS")}
            />
          </section>

          <section className="grid items-stretch gap-4 lg:grid-cols-[1.6fr_1fr]">
            <RequiresAttentionCard
              data={data}
              base={base}
              issuesHref={hrefFor("ISSUES")}
            />
            <ManageFinanceCard sections={data.sections} hrefFor={hrefFor} />
          </section>
        </>
      )}
    </FinanceShell>
  );
}
