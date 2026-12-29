"use client";

import { useState } from "react";
import { ArrowRight, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Paged } from "@/components/ui/paged";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import type { Restriction } from "@/lib/api/inventory";
import { scheduleStatus, type RecordStatus } from "@/lib/api/rates";
import { cn } from "@/lib/utils/cn";
import { LoadError } from "../ui/load-error";
import { PageSpinner } from "../ui/page-spinner";
import { outlineButton, primaryButton } from "./room-parts";
import {
  EditRateModal,
  OverrideModal,
  SpecialRateModal,
  StandardMinimumModal,
} from "./pricing-modals";
import { standardSummary } from "./pricing-overview";
import {
  EmptyRow,
  ErrorRow,
  Loading,
  PricingFrame,
  RecordPill,
  TableHead,
  cellClasses,
  formatMoney,
  longDayLabel,
  nightsWord,
  offerName,
  rangesLabel,
  scheduleNights,
  shiftDay,
  stayRange,
  datesBetween,
  useBookingRules,
  useMinStayRestrictions,
  useOpeningRates,
  useSchedules,
  useTypeContext,
  weekdaysLabel,
} from "./pricing-parts";
import { Pill, cardClasses, linkClasses } from "./type-parts";

type ModalState =
  | { kind: "rate" }
  | { kind: "special" }
  | { kind: "minimum" }
  | { kind: "override" }
  | null;

const secondary = cn(
  outlineButton,
  "h-10 min-w-[150px] border-brand-500/50 px-4 text-[13px]",
);
const primary = cn(primaryButton, "h-10 min-w-[150px] px-4 text-[13px]");

export function channelLabel(channel: string | null | undefined) {
  if (!channel || channel === "BOTH") return "Direct + Marketplace";
  return channel === "DIRECT" ? "Direct only" : "Marketplace only";
}

export function restrictionDates(restriction: Restriction) {
  return datesBetween(restriction.startDate, restriction.endDate);
}

export function restrictionStatus(
  restriction: Restriction,
  today: string,
): RecordStatus {
  if (restriction.liftedAt || restriction.isActive === false) return "ended";
  if (restriction.endDate <= today) return "ended";
  if (restriction.startDate > today) return "scheduled";
  return "effective";
}

export function TypePricing({ roomTypeId }: { roomTypeId: string }) {
  const { today, offers, offer, hrefs, notFound } = useTypeContext(roomTypeId);
  const { can } = useWorkspace();
  const schedules = useSchedules(roomTypeId);
  const opening = useOpeningRates();
  const rules = useBookingRules();
  const overrides = useMinStayRestrictions(roomTypeId);
  const [modal, setModal] = useState<ModalState>(null);
  const canWrite = can("inventory.write");

  return (
    <Loading queries={[offers]}>
      {() => {
        if (!today) return null;
        if (!offer) return notFound;
        const name = offerName(offer);
        const { current, next } = standardSummary(schedules.data ?? [], today);
        const currentRate = current?.nightlyRate ?? offer.nightlyRate;
        const typeMinimum =
          opening.data?.rates.find((rate) => rate.offerId === offer.id)
            ?.bookingRules?.minStayNights ?? null;
        const standardMinimum =
          typeMinimum ?? rules.data?.minimumStayNights ?? null;

        const specialRows = (schedules.data ?? [])
          .filter((item) => item.kind === "SPECIAL")
          .map((item) => ({ item, status: scheduleStatus(item, today) }))
          .filter(
            ({ status }) => status === "scheduled" || status === "effective",
          )
          .sort((a, b) => a.item.startDate.localeCompare(b.item.startDate));

        const overrideRows = (overrides.data?.items ?? [])
          .map((item) => ({ item, status: restrictionStatus(item, today) }))
          .filter(
            ({ status }) => status === "scheduled" || status === "effective",
          )
          .sort((a, b) => a.item.startDate.localeCompare(b.item.startDate));

        return (
          <PricingFrame
            crumbs={[
              { label: "Rooms & Inventory", href: hrefs.rooms },
              { label: "Rates & restrictions", href: hrefs.rates },
              { label: name },
            ]}
            title={`${name} — pricing`}
            description="Manage the standard nightly rate, special rates and minimum-stay rules."
          >
            <section className={cn(cardClasses, "mt-5")}>
              <h2 className="text-lg font-bold text-ink">
                Standard nightly rate
              </h2>
              <p className="text-xs text-ink-muted">
                {offer.registered} registered{" "}
                {offer.registered === 1 ? "room" : "rooms"}
              </p>
              {schedules.error ? (
                <LoadError
                  error={schedules.error}
                  onRetry={() => schedules.refetch()}
                  retrying={schedules.isFetching}
                  className="py-8"
                />
              ) : schedules.isPending ? (
                <PageSpinner />
              ) : (
                <div className="mt-3 grid items-center gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto_auto]">
                  <div>
                    <p className="text-xs text-ink-muted">Current rate</p>
                    <p className="mt-1 text-2xl font-bold text-ink">
                      {formatMoney(currentRate, offer.currency)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-ink-muted">
                      Next scheduled rate
                    </p>
                    <p className="mt-1 text-2xl font-bold text-ink">
                      {next
                        ? formatMoney(next.nightlyRate, offer.currency)
                        : "—"}
                    </p>
                    {next ? (
                      <p className="text-xs text-ink-muted">
                        From {longDayLabel(next.startDate)}
                      </p>
                    ) : null}
                  </div>
                  <div>
                    <p className="text-xs text-ink-muted">
                      Standard minimum stay
                    </p>
                    <p className="mt-1 text-2xl font-bold text-ink">
                      {standardMinimum ? nightsWord(standardMinimum) : "—"}
                    </p>
                  </div>
                  <Pill tone="blue">Direct + Marketplace</Pill>
                  {canWrite ? (
                    <button
                      type="button"
                      onClick={() => setModal({ kind: "rate" })}
                      className={primary}
                    >
                      Edit rate
                    </button>
                  ) : null}
                </div>
              )}
            </section>

            <section className={cn(cardClasses, "mt-4")}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-ink">Special rates</h2>
                  <p className="text-xs text-ink-muted">
                    Matching nights use the special rate for Direct and
                    Marketplace bookings.
                  </p>
                </div>
                {canWrite ? (
                  <button
                    type="button"
                    onClick={() => setModal({ kind: "special" })}
                    className={secondary}
                  >
                    Create special rate
                  </button>
                ) : null}
              </div>
              <Paged rows={specialRows}>
                {(pageRows) => (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[720px] text-left text-[13px]">
                      <TableHead
                        columns={[
                          "Name / reference",
                          "Stay nights",
                          "Weekdays",
                          "Nightly rate",
                          "Status",
                          "Action",
                        ]}
                      />
                      <tbody>
                        {pageRows.map(({ item, status }) => {
                          const nights = scheduleNights(item);
                          return (
                            <tr key={item.id} className="border-b border-line">
                              <td
                                className={cn(
                                  cellClasses,
                                  "font-bold text-ink",
                                )}
                              >
                                {item.name ?? "Special rate"}
                              </td>
                              <td className={cn(cellClasses, "text-ink")}>
                                {nights.length === 0
                                  ? "—"
                                  : nights.length === 1
                                    ? longDayLabel(nights[0])
                                    : stayRange(nights[0], nights.at(-1)!)}
                              </td>
                              <td className={cn(cellClasses, "text-ink")}>
                                {weekdaysLabel(item.weekdays)}
                              </td>
                              <td className={cn(cellClasses, "text-ink")}>
                                {formatMoney(item.nightlyRate, offer.currency)}
                              </td>
                              <td className={cellClasses}>
                                <RecordPill status={status} />
                              </td>
                              <td className={cellClasses}>
                                <Link
                                  href={hrefs.special(item.id)}
                                  aria-label={`View ${item.name ?? "special rate"}`}
                                  className={linkClasses}
                                >
                                  View
                                  <ChevronRight
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                </Link>
                              </td>
                            </tr>
                          );
                        })}
                        {schedules.error ? (
                          <ErrorRow colSpan={6} query={schedules} />
                        ) : schedules.data && specialRows.length === 0 ? (
                          <EmptyRow colSpan={6}>
                            No special rates scheduled.
                          </EmptyRow>
                        ) : null}
                      </tbody>
                    </table>
                  </div>
                )}
              </Paged>
              <div className="mt-4 flex justify-end">
                <Link
                  href={`${hrefs.history}?kind=special`}
                  className={linkClasses}
                >
                  View all special rates
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            </section>

            <section className={cn(cardClasses, "mt-4")}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-ink">
                    Minimum-stay rules
                  </h2>
                  <p className="text-xs text-ink-muted">
                    A dated override replaces the standard minimum for matching
                    arrival dates.
                  </p>
                </div>
                {canWrite ? (
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setModal({ kind: "minimum" })}
                      className={secondary}
                    >
                      Edit standard minimum
                    </button>
                    <button
                      type="button"
                      onClick={() => setModal({ kind: "override" })}
                      className={primary}
                    >
                      Add dated override
                    </button>
                  </div>
                ) : null}
              </div>
              <Paged rows={overrideRows}>
                {(pageRows) => (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[720px] text-left text-[13px]">
                      <TableHead
                        columns={[
                          "Rule",
                          "Arrival dates",
                          "Booking scope",
                          "Minimum nights",
                          "Status",
                          "Action",
                        ]}
                      />
                      <tbody>
                        <tr className="border-b border-line">
                          <td className={cn(cellClasses, "font-bold text-ink")}>
                            Standard minimum
                          </td>
                          <td className={cn(cellClasses, "text-ink")}>
                            All other arrival dates
                          </td>
                          <td className={cn(cellClasses, "text-ink")}>
                            Direct + Marketplace
                          </td>
                          <td className={cn(cellClasses, "text-ink")}>
                            {standardMinimum
                              ? nightsWord(standardMinimum)
                              : "—"}
                          </td>
                          <td className={cellClasses}>
                            <RecordPill status="effective" />
                          </td>
                          <td className={cellClasses}>
                            {canWrite ? (
                              <button
                                type="button"
                                aria-label="Edit standard minimum"
                                onClick={() => setModal({ kind: "minimum" })}
                                className={linkClasses}
                              >
                                Edit
                                <ChevronRight
                                  className="size-3.5"
                                  aria-hidden="true"
                                />
                              </button>
                            ) : null}
                          </td>
                        </tr>
                        {pageRows.map(({ item, status }) => {
                          const dates = restrictionDates(item);
                          return (
                            <tr key={item.id} className="border-b border-line">
                              <td
                                className={cn(
                                  cellClasses,
                                  "font-bold text-ink",
                                )}
                              >
                                {item.reason}
                              </td>
                              <td className={cn(cellClasses, "text-ink")}>
                                {rangesLabel(dates)}{" "}
                                {shiftDay(item.endDate, -1).slice(0, 4)}
                              </td>
                              <td className={cn(cellClasses, "text-ink")}>
                                {channelLabel(item.channel)}
                              </td>
                              <td className={cn(cellClasses, "text-ink")}>
                                {item.nights ? nightsWord(item.nights) : "—"}
                              </td>
                              <td className={cellClasses}>
                                <RecordPill status={status} />
                              </td>
                              <td className={cellClasses}>
                                <Link
                                  href={hrefs.override(item.id)}
                                  aria-label={`View ${item.reason}`}
                                  className={linkClasses}
                                >
                                  View
                                  <ChevronRight
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                </Link>
                              </td>
                            </tr>
                          );
                        })}
                        {overrides.error ? (
                          <ErrorRow colSpan={6} query={overrides} />
                        ) : null}
                      </tbody>
                    </table>
                  </div>
                )}
              </Paged>
              <div className="mt-4 flex justify-end">
                <Link href={hrefs.restrictions} className={linkClasses}>
                  View booking restrictions
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            </section>

            <div className="mt-5 flex justify-end">
              <Link href={hrefs.history} className={linkClasses}>
                View pricing history
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>

            {modal?.kind === "rate" ? (
              <EditRateModal
                offer={offer}
                currentRate={currentRate}
                today={today}
                onClose={() => setModal(null)}
              />
            ) : modal?.kind === "special" ? (
              <SpecialRateModal
                offers={offers.data ?? []}
                initialOfferId={offer.id}
                today={today}
                onClose={() => setModal(null)}
              />
            ) : modal?.kind === "minimum" ? (
              <StandardMinimumModal
                offer={offer}
                current={typeMinimum}
                onClose={() => setModal(null)}
              />
            ) : modal?.kind === "override" ? (
              <OverrideModal
                offer={offer}
                standardMinimum={standardMinimum}
                today={today}
                onClose={() => setModal(null)}
              />
            ) : null}
          </PricingFrame>
        );
      }}
    </Loading>
  );
}
