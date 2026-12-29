"use client";

import type { ReactNode } from "react";
import { ArrowRight, BedDouble, ChevronRight, Info } from "lucide-react";
import Link from "next/link";
import { Paged } from "@/components/ui/paged";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { scheduleStatus, type RateSchedule } from "@/lib/api/rates";
import { cn } from "@/lib/utils/cn";
import { RateProposal } from "./rate-proposal";
import { RatesRestrictions } from "./rates-restrictions";
import {
  Loading,
  RecordPill,
  TableHead,
  cellClasses,
  dayLabel,
  formatCutOff,
  formatMoney,
  nightsWord,
  offerName,
  pricingHrefs,
  useBookingRules,
  useMinStayRestrictions,
  useOffers,
  useOpeningRates,
  useSchedules,
  useToday,
} from "./pricing-parts";
import { TypePricing } from "./type-pricing";
import {
  Breadcrumb,
  SummaryRows,
  cardClasses,
  linkClasses,
} from "./type-parts";

export function RatesRoute() {
  const { property } = useWorkspace();
  return property.dashboardStage === "OPERATIONS" ? (
    <PricingOverview />
  ) : (
    <RatesRestrictions />
  );
}

export function TypePricingRoute({ roomTypeId }: { roomTypeId: string }) {
  const { property } = useWorkspace();
  return property.dashboardStage === "OPERATIONS" ? (
    <TypePricing roomTypeId={roomTypeId} />
  ) : (
    <RateProposal roomTypeId={roomTypeId} />
  );
}

const columns = [
  "Room type",
  "Standard nightly rate",
  "Minimum stay",
  "Pricing status",
  "Next rate change",
  "Special rates",
  "Action",
];

function LinkCard({
  title,
  text,
  action,
  href,
  children,
}: {
  title: string;
  text: string;
  action: string;
  href: string;
  children?: ReactNode;
}) {
  return (
    <section className={cn(cardClasses, "flex flex-col")}>
      <h2 className="text-lg font-bold text-ink">{title}</h2>
      <p className="mt-0.5 text-[13px] text-ink-muted">{text}</p>
      <div className="flex-1">{children}</div>
      <Link href={href} className={cn(linkClasses, "mt-4 self-end")}>
        {action}
        <ArrowRight className="size-3.5" aria-hidden="true" />
      </Link>
    </section>
  );
}

export function standardSummary(schedules: RateSchedule[], today: string) {
  const standards = schedules
    .filter((item) => item.kind === "STANDARD")
    .map((item) => ({ item, status: scheduleStatus(item, today) }));
  const current = standards
    .filter(({ status }) => status === "effective")
    .sort((a, b) => b.item.startDate.localeCompare(a.item.startDate))[0]?.item;
  const next = standards
    .filter(({ status }) => status === "scheduled")
    .sort((a, b) => a.item.startDate.localeCompare(b.item.startDate))[0]?.item;
  return { current, next };
}

function PricingOverview() {
  const { routeKey } = useWorkspace();
  const today = useToday();
  const offers = useOffers();
  const opening = useOpeningRates();
  const schedules = useSchedules();
  const rules = useBookingRules();
  const overrides = useMinStayRestrictions();
  const roomsHref = `/properties/${routeKey}/rooms`;
  const unavailable = <span className="text-ink-muted">Unavailable</span>;

  return (
    <Loading queries={[offers, opening]}>
      {() => {
        if (!today) return null;
        const rows = (offers.data ?? []).map((offer) => {
          const own = (schedules.data ?? []).filter(
            (item) => item.offerId === offer.id,
          );
          const { current, next } = standardSummary(own, today);
          const statuses = own
            .filter((item) => item.kind === "SPECIAL")
            .map((item) => scheduleStatus(item, today));
          const scheduled = statuses.filter((s) => s === "scheduled").length;
          const active = statuses.filter((s) => s === "effective").length;
          const minStay =
            opening.data?.rates.find((rate) => rate.offerId === offer.id)
              ?.bookingRules?.minStayNights ??
            rules.data?.minimumStayNights ??
            null;
          return {
            offer,
            rate: current?.nightlyRate ?? offer.nightlyRate,
            next,
            minStay,
            specials:
              [
                active ? `${active} active` : "",
                scheduled ? `${scheduled} scheduled` : "",
              ]
                .filter(Boolean)
                .join(" · ") || "None",
          };
        });
        const scheduledSpecials = (schedules.data ?? []).filter(
          (item) =>
            item.kind === "SPECIAL" &&
            scheduleStatus(item, today) === "scheduled",
        ).length;

        return (
          <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
            <Breadcrumb
              items={[
                { label: "Rooms & Inventory", href: roomsHref },
                { label: "Rates & restrictions" },
              ]}
            />
            <header className="mt-2">
              <h1 className="text-heading font-bold text-ink">
                Rates &amp; restrictions
              </h1>
              <p className="mt-1 text-sm text-ink-muted">
                Manage standard rates, date-specific prices and booking rules.
              </p>
            </header>

            <section className={cn(cardClasses, "mt-5")}>
              <h2 className="text-xl font-bold text-ink">Room type pricing</h2>
              <p className="mt-0.5 text-[13px] text-ink-muted">
                Current standard rates in {opening.data?.currency ?? "NGN"} per
                room, per night.
              </p>
              <Paged rows={rows}>
                {(pageRows) => (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[860px] text-left text-[13px]">
                      <TableHead columns={columns} />
                      <tbody>
                        {pageRows.map((row) => (
                          <tr
                            key={row.offer.id}
                            className="border-b border-line last:border-b-0"
                          >
                            <td className={cellClasses}>
                              <div className="flex items-center gap-3">
                                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                                  <BedDouble
                                    className="size-4"
                                    strokeWidth={1.75}
                                    aria-hidden="true"
                                  />
                                </span>
                                <div className="min-w-0">
                                  <p className="font-bold text-ink">
                                    {offerName(row.offer)}
                                  </p>
                                  <p className="text-[11px] text-ink-muted">
                                    {row.offer.registered} registered{" "}
                                    {row.offer.registered === 1
                                      ? "room"
                                      : "rooms"}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td
                              className={cn(cellClasses, "font-bold text-ink")}
                            >
                              {schedules.error
                                ? unavailable
                                : formatMoney(row.rate, row.offer.currency)}
                            </td>
                            <td className={cn(cellClasses, "text-ink")}>
                              {row.minStay ? nightsWord(row.minStay) : "—"}
                            </td>
                            <td className={cellClasses}>
                              <RecordPill status="effective" />
                            </td>
                            <td className={cn(cellClasses, "text-ink")}>
                              {schedules.error
                                ? unavailable
                                : row.next
                                  ? `${dayLabel(row.next.startDate)} · ${formatMoney(row.next.nightlyRate, row.offer.currency)}`
                                  : "—"}
                            </td>
                            <td
                              className={cn(
                                cellClasses,
                                row.specials === "None"
                                  ? "text-ink-muted"
                                  : "text-ink",
                              )}
                            >
                              {schedules.error ? unavailable : row.specials}
                            </td>
                            <td className={cellClasses}>
                              <Link
                                href={pricingHrefs(routeKey, row.offer.id).type}
                                aria-label={`Manage ${offerName(row.offer)} pricing`}
                                className={linkClasses}
                              >
                                Manage
                                <ChevronRight
                                  className="size-3.5"
                                  aria-hidden="true"
                                />
                              </Link>
                            </td>
                          </tr>
                        ))}
                        {rows.length === 0 ? (
                          <tr>
                            <td
                              colSpan={columns.length}
                              className="px-3 py-6 text-center text-[13px] text-ink-muted"
                            >
                              No room types yet.
                            </td>
                          </tr>
                        ) : null}
                      </tbody>
                    </table>
                  </div>
                )}
              </Paged>
              <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-brand-50 px-3.5 py-3 text-[13px] text-ink">
                <Info
                  className="size-4 shrink-0 text-brand-600"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className="font-semibold text-brand-600">
                  One shared rate
                </span>
                The same standard and special rates apply to Direct and
                Marketplace bookings.
              </p>
            </section>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <LinkCard
                title="Booking restrictions"
                text="Property-level booking rules."
                action="Manage booking restrictions"
                href={`${roomsHref}/restrictions`}
              >
                <SummaryRows
                  className="mt-2"
                  rows={
                    rules.data
                      ? [
                          {
                            label: "Same-day booking",
                            value: rules.data.sameDayBookingAllowed
                              ? `On · before ${formatCutOff(rules.data.sameDayCutOffTime)}`
                              : "Off",
                          },
                          {
                            label: "Advance booking window",
                            value: `${rules.data.advanceWindowDays} days ahead`,
                          },
                          {
                            label: "Minimum stay",
                            value: nightsWord(rules.data.minimumStayNights),
                          },
                        ]
                      : [
                          {
                            label: "Booking rules",
                            value: rules.isPending ? null : unavailable,
                          },
                        ]
                  }
                />
              </LinkCard>
              <section className={cn(cardClasses, "flex flex-col")}>
                <h2 className="text-lg font-bold text-ink">
                  Special rates &amp; minimum-stay overrides
                </h2>
                <p className="mt-0.5 text-[13px] text-ink-muted">
                  Temporary prices and date-specific minimum stays.
                </p>
                <SummaryRows
                  className="mt-2 flex-1"
                  rows={[
                    {
                      label: "Scheduled special rates",
                      value: schedules.data ? scheduledSpecials : unavailable,
                    },
                    {
                      label: "Minimum-stay overrides",
                      value: overrides.data
                        ? overrides.data.pagination.total
                        : unavailable,
                    },
                  ]}
                />
                <p className="mt-4 self-end text-[13px] text-ink-muted">
                  Choose Manage on a room type above.
                </p>
              </section>
              <LinkCard
                title="Rate calendar"
                text="See the effective nightly price and what determines it."
                action="View rate calendar"
                href={`${roomsHref}/rates/calendar`}
              />
              <LinkCard
                title="Promotions & discounts"
                text="Manage property-funded offers and discounts."
                action="View promotions"
                href={`${roomsHref}/promotions`}
              />
            </div>

            <p className="mt-4 text-xs text-ink-muted">
              Additional property charges and platform fees are separate from
              accommodation rates.
            </p>
          </div>
        );
      }}
    </Loading>
  );
}
