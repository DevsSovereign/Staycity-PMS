"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarDays,
  ReceiptText,
  Tag,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { Paged } from "@/components/ui/paged";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { inventoryApi } from "@/lib/api/inventory";
import type { OpeningRate, OpeningRates } from "@/lib/api/rates";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { FormAlert } from "../ui/form-alert";
import { ModalButton } from "../ui/modal";
import { focusRing } from "../maintenance/maintenance-parts";
import {
  Loading,
  formatMoney,
  nightsWord,
  useOffers,
  useOpeningRates,
  useRefreshPricing,
} from "./pricing-parts";
import { ConfirmRateModal, SetRateModal } from "./rate-modals";
import { GuestTermsCard } from "./guest-terms";
import { BackToOverview, RoomTypePhoto, outlineButton } from "./room-parts";

export type RateStatus =
  "needs" | "confirmed" | "pending" | "returned" | "rejected" | "approved";

const statusLabels: Record<RateStatus, string> = {
  needs: "Needs confirmation",
  confirmed: "Confirmed",
  pending: "Proposal pending",
  returned: "Returned for correction",
  rejected: "Rejected",
  approved: "Approved · scheduled",
};

const statusTones: Record<RateStatus, string> = {
  needs: "bg-[#fef3e6] text-[#b25e09]",
  confirmed: "bg-success-50 text-success",
  pending: "bg-brand-50 text-brand-600",
  returned: "bg-[#fef3e6] text-[#b25e09]",
  rejected: "bg-[#fdecec] text-danger",
  approved: "bg-success-50 text-success",
};

export function RateStatusPill({
  status,
  className,
}: {
  status: RateStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-semibold whitespace-nowrap",
        statusTones[status],
        className,
      )}
    >
      {statusLabels[status]}
    </span>
  );
}

export function proposalStatus(status: string | null | undefined): RateStatus {
  const value = (status ?? "").toUpperCase();
  if (/RETURN|CHANGES|CORRECT/.test(value)) return "returned";
  if (/REJECT|DECLIN/.test(value)) return "rejected";
  if (/APPROV|ACCEPT/.test(value)) return "approved";
  return "pending";
}

export function isRateConfirmed(rate: OpeningRate, rates?: OpeningRates) {
  return Boolean(rate.confirmed ?? rate.confirmedAt ?? rates?.confirmed);
}

export function rateStatus(
  rate: OpeningRate,
  rates?: OpeningRates,
): RateStatus {
  const proposal = rate.pendingProposal
    ? proposalStatus(rate.pendingProposal.status)
    : null;
  if (isRateConfirmed(rate, rates))
    return proposal === "approved" ? "approved" : "confirmed";
  return proposal ?? "needs";
}

export function comingSoon(title: string) {
  toast({
    title: `${title} is coming soon`,
    description: "This section isn't available yet.",
    tone: "info",
  });
}

function FeatureCard({
  icon: Icon,
  tone,
  title,
  description,
  action,
  href,
}: {
  icon: LucideIcon;
  tone: string;
  title: string;
  description: string;
  action: string;
  href: string;
}) {
  return (
    <div className="flex flex-col rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-lg",
            tone,
          )}
        >
          <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-[15px] font-bold text-ink">{title}</h2>
          <p className="mt-0.5 text-xs text-ink-muted">{description}</p>
        </div>
      </div>
      <Link
        href={href}
        className={cn(
          "mt-4 flex items-center gap-1.5 self-end rounded text-xs font-semibold text-brand-600 hover:text-brand-700",
          focusRing,
        )}
      >
        {action}
        <ArrowRight className="size-3.5" aria-hidden="true" />
      </Link>
    </div>
  );
}

export function openingName(rate: OpeningRate) {
  return rate.approvedName ?? rate.name;
}

type ModalState = {
  kind: "confirm" | "view" | "propose";
  rate: OpeningRate;
} | null;

export function RatesRestrictions() {
  const { propertyId, routeKey, can } = useWorkspace();
  const opening = useOpeningRates();
  const offers = useOffers();
  const refresh = useRefreshPricing();
  const [modal, setModal] = useState<ModalState>(null);
  const canWrite = can("inventory.write");

  const confirmAll = useMutation({
    mutationFn: () => inventoryApi.confirmAllRates(propertyId),
    onSuccess: async () => {
      await refresh();
      toast({ title: "Opening rates confirmed", tone: "success" });
    },
  });

  return (
    <Loading queries={[opening]}>
      {() => {
        const data = opening.data!;
        const rows = data.rates.map((rate) => ({
          rate,
          status: rateStatus(rate, data),
          approved:
            rate.approvedQuantity ??
            offers.data?.find((offer) => offer.id === rate.offerId)
              ?.approvedQuantity ??
            null,
        }));
        const confirmed = rows.filter(
          (row) => row.status === "confirmed" || row.status === "approved",
        ).length;
        const started = rows.some((row) => row.status !== "needs");
        const percent = rows.length ? (confirmed / rows.length) * 100 : 0;
        const actionClasses = cn(outlineButton, "h-9 w-[120px] px-3 text-xs");

        return (
          <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
            <BackToOverview propertyId={routeKey} />
            <header className="mt-3 flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-heading font-bold text-ink">
                  Rates &amp; Restrictions
                </h1>
                <p className="mt-1 text-sm text-ink-muted">
                  Set up nightly pricing and booking rules for your approved
                  room types.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href={`/properties/${routeKey}/rooms/charges`}
                  className={cn(outlineButton, "h-10 px-4 text-[13px]")}
                >
                  <ReceiptText
                    className="size-4"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  Additional property charges
                </Link>
                {started && rows[0] ? (
                  <Link
                    href={`/properties/${routeKey}/rooms/rates/${rows[0].rate.offerId}/history`}
                    className={cn(outlineButton, "h-10 px-4 text-[13px]")}
                  >
                    View pricing history
                  </Link>
                ) : null}
              </div>
            </header>

            <section className="mt-5 flex flex-wrap items-center gap-4 rounded-xl border border-brand-500/15 bg-brand-50 p-4 sm:px-5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-brand-600">
                <Tag
                  className="size-[18px]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-[15px] font-bold text-ink">
                  Confirm opening rates
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Your verified rates are already filled in. Confirm each rate
                  and its minimum stay.
                </p>
              </div>
              {canWrite && confirmed < rows.length ? (
                <ModalButton
                  pending={confirmAll.isPending}
                  onClick={() => confirmAll.mutate()}
                  className="h-9 px-4 text-xs"
                >
                  Confirm all rates
                </ModalButton>
              ) : null}
              <div className="w-full sm:w-[150px]">
                <p className="text-right text-xs font-semibold text-brand-600">
                  {confirmed} of {rows.length} rates confirmed
                </p>
                <div
                  role="progressbar"
                  aria-label="Rates confirmed"
                  aria-valuemin={0}
                  aria-valuemax={rows.length}
                  aria-valuenow={confirmed}
                  className="mt-2 h-1.5 overflow-hidden rounded-full bg-brand-500/15"
                >
                  <div
                    className="h-full rounded-full bg-brand-500 transition-[width] duration-500"
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>
            </section>
            <FormAlert error={confirmAll.error} className="mt-3" />
            <GuestTermsCard currency={data.currency} />

            <section className="mt-5 rounded-xl border border-line bg-surface p-4 sm:p-5">
              <h2 className="text-xl font-bold text-ink">Room type pricing</h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Base rates in {data.currency} per night
              </p>
              <Paged rows={rows}>
                {(pageRows) => (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[720px] text-left text-[13px]">
                      <thead>
                        <tr className="bg-canvas text-xs font-semibold text-ink-muted">
                          <th
                            scope="col"
                            className="rounded-l-lg px-3 py-2.5 font-semibold"
                          >
                            Room type
                          </th>
                          <th scope="col" className="px-3 py-2.5 font-semibold">
                            Verified base rate
                          </th>
                          <th scope="col" className="px-3 py-2.5 font-semibold">
                            Minimum stay
                          </th>
                          <th scope="col" className="px-3 py-2.5 font-semibold">
                            Rate status
                          </th>
                          <th
                            scope="col"
                            className="rounded-r-lg px-3 py-2.5 font-semibold"
                          >
                            Action
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {pageRows.map(({ rate, status, approved }) => {
                          const minStay = rate.bookingRules?.minStayNights;
                          const proposal = rate.pendingProposal;
                          return (
                            <tr
                              key={rate.offerId}
                              className="border-b border-line last:border-b-0"
                            >
                              <td className="px-3 py-2.5">
                                <div className="flex items-center gap-3">
                                  <RoomTypePhoto
                                    name={openingName(rate)}
                                    sizes="56px"
                                    className="h-[30px] w-[42px] shrink-0 rounded-md"
                                  />
                                  <div className="min-w-0">
                                    <p className="font-semibold text-ink">
                                      {openingName(rate)}
                                    </p>
                                    {approved !== null ? (
                                      <p className="text-[11px] text-ink-muted">
                                        {approved} approved rooms
                                      </p>
                                    ) : null}
                                  </div>
                                </div>
                              </td>
                              <td className="px-3 py-2.5 font-bold text-ink">
                                {formatMoney(rate.nightlyRate, rate.currency)}
                              </td>
                              <td
                                className={cn(
                                  "px-3 py-2.5",
                                  minStay ? "text-ink" : "text-ink-muted",
                                )}
                              >
                                {minStay ? nightsWord(minStay) : "To confirm"}
                              </td>
                              <td className="px-3 py-2.5">
                                <RateStatusPill status={status} />
                                {proposal && status !== "confirmed" ? (
                                  <p className="mt-1 text-[11px] text-ink-muted">
                                    {formatMoney(
                                      proposal.nightlyRate,
                                      rate.currency,
                                    )}{" "}
                                    {status === "approved"
                                      ? "approved"
                                      : "proposed"}
                                  </p>
                                ) : null}
                              </td>
                              <td className="px-3 py-2.5">
                                {status === "needs" ||
                                status === "pending" ||
                                status === "returned" ||
                                status === "rejected" ? (
                                  canWrite ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setModal({ kind: "confirm", rate })
                                      }
                                      className={actionClasses}
                                    >
                                      Review rate
                                    </button>
                                  ) : null
                                ) : status === "confirmed" ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setModal({ kind: "view", rate })
                                    }
                                    className={actionClasses}
                                  >
                                    View rate
                                  </button>
                                ) : (
                                  <Link
                                    href={`/properties/${routeKey}/rooms/rates/${rate.offerId}`}
                                    className={actionClasses}
                                  >
                                    View proposal
                                  </Link>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                        {rows.length === 0 ? (
                          <tr>
                            <td
                              colSpan={5}
                              className="px-3 py-6 text-center text-[13px] text-ink-muted"
                            >
                              No room types to price yet.
                            </td>
                          </tr>
                        ) : null}
                      </tbody>
                    </table>
                  </div>
                )}
              </Paged>
            </section>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <FeatureCard
                icon={CalendarDays}
                tone="bg-brand-50 text-brand-600"
                title="Booking Restrictions"
                description="Set same-day booking and advance booking rules."
                action="Manage restrictions"
                href={`/properties/${routeKey}/rooms/restrictions`}
              />
              <FeatureCard
                icon={Tag}
                tone="bg-[#f1ebfd] text-[#7c3aed]"
                title="Promotions & Discounts"
                description="Create discounts for selected room types or dates."
                action="View promotions"
                href={`/properties/${routeKey}/rooms/promotions`}
              />
            </div>

            {modal?.kind === "propose" ? (
              <SetRateModal
                rate={modal.rate}
                approved={
                  rows.find((row) => row.rate.offerId === modal.rate.offerId)
                    ?.approved ?? null
                }
                onClose={() => setModal(null)}
              />
            ) : modal ? (
              <ConfirmRateModal
                rate={modal.rate}
                approved={
                  rows.find((row) => row.rate.offerId === modal.rate.offerId)
                    ?.approved ?? null
                }
                viewing={modal.kind === "view"}
                canWrite={canWrite}
                onClose={() => setModal(null)}
                onPropose={() =>
                  setModal({ kind: "propose", rate: modal.rate })
                }
              />
            ) : null}
          </div>
        );
      }}
    </Loading>
  );
}
