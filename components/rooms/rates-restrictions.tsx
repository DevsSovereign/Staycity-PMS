"use client";

import { useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  ReceiptText,
  Tag,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import {
  emptyRate,
  formatNaira,
  formatNights,
  getVerifiedRate,
  proposalStatusLabels,
  type ProposalStatus,
  type RoomTypeRate,
} from "@/lib/data/room-rates";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import { useRoomTypeRates } from "@/lib/rooms/rates-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";
import { ConfirmRateModal, ProposeRateModal } from "./rate-modals";
import { BackToOverview, RoomTypePhoto, outlineButton } from "./room-parts";

export type RateStatus = "needs" | "confirmed" | ProposalStatus;

const statusLabels: Record<RateStatus, string> = {
  needs: "Needs confirmation",
  confirmed: "Confirmed",
  ...proposalStatusLabels,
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

export function rateStatus(rate: RoomTypeRate): RateStatus {
  const { confirmed, proposal } = rate;
  if (proposal && (!confirmed || proposal.submittedAt > confirmed.at))
    return proposal.status;
  return confirmed ? "confirmed" : "needs";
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

type ModalState = {
  kind: "confirm" | "view" | "propose";
  roomType: ApprovedRoomType;
} | null;

type RatesRestrictionsProps = {
  propertyId: string;
  roomTypes: ApprovedRoomType[];
};

export function RatesRestrictions({
  propertyId,
  roomTypes,
}: RatesRestrictionsProps) {
  const rates = useRoomTypeRates(propertyId);
  const [modal, setModal] = useState<ModalState>(null);

  const rows = roomTypes.map((type) => {
    const rate = rates[type.id] ?? emptyRate;
    return { type, rate, status: rateStatus(rate) };
  });
  const confirmed = rows.filter(
    (row) => row.status === "confirmed" || row.status === "approved",
  ).length;
  const started = rows.some((row) => row.status !== "needs");
  const percent = roomTypes.length ? (confirmed / roomTypes.length) * 100 : 0;

  const actionClasses = cn(outlineButton, "h-9 w-[120px] px-3 text-xs");

  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      <BackToOverview propertyId={propertyId} />
      <header className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">
            Rates &amp; Restrictions
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Set up nightly pricing and booking rules for your approved room
            types.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href={`/properties/${propertyId}/rooms/charges`}
            className={cn(outlineButton, "h-10 px-4 text-[13px]")}
          >
            <ReceiptText
              className="size-4"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            Additional property charges
          </Link>
          {started ? (
            <button
              type="button"
              onClick={() => comingSoon("Pricing history")}
              className={cn(outlineButton, "h-10 px-4 text-[13px]")}
            >
              View pricing history
            </button>
          ) : null}
        </div>
      </header>

      <section className="mt-5 flex flex-wrap items-center gap-4 rounded-xl border border-brand-500/15 bg-brand-50 p-4 sm:px-5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-brand-600">
          <Tag className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-bold text-ink">
            Confirm opening rates
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Your verified rates are already filled in. Confirm each rate and its
            minimum stay.
          </p>
        </div>
        <div className="w-full sm:w-[150px]">
          <p className="text-right text-xs font-semibold text-brand-600">
            {confirmed} of {roomTypes.length} rates confirmed
          </p>
          <div
            role="progressbar"
            aria-label="Rates confirmed"
            aria-valuemin={0}
            aria-valuemax={roomTypes.length}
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

      <section className="mt-5 rounded-xl border border-line bg-surface p-4 sm:p-5">
        <h2 className="text-xl font-bold text-ink">Room type pricing</h2>
        <p className="mt-0.5 text-xs text-ink-muted">
          Base rates in NGN per night
        </p>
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
              {rows.map(({ type, rate, status }) => {
                const minStay =
                  status === "confirmed"
                    ? rate.confirmed?.minStay
                    : rate.proposal?.minStay;
                return (
                  <tr
                    key={type.id}
                    className="border-b border-line last:border-b-0"
                  >
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-3">
                        <RoomTypePhoto
                          name={type.name}
                          sizes="56px"
                          className="h-[30px] w-[42px] shrink-0 rounded-md"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-ink">{type.name}</p>
                          <p className="text-[11px] text-ink-muted">
                            {type.approved} approved rooms
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 font-bold text-ink">
                      {formatNaira(getVerifiedRate(type.id))}
                    </td>
                    <td
                      className={cn(
                        "px-3 py-2.5",
                        minStay ? "text-ink" : "text-ink-muted",
                      )}
                    >
                      {minStay ? formatNights(minStay) : "To confirm"}
                    </td>
                    <td className="px-3 py-2.5">
                      <RateStatusPill status={status} />
                      {rate.proposal && status !== "confirmed" ? (
                        <p className="mt-1 text-[11px] text-ink-muted">
                          {formatNaira(rate.proposal.amount)}{" "}
                          {status === "approved" ? "approved" : "proposed"}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-3 py-2.5">
                      {status === "needs" ? (
                        <button
                          type="button"
                          onClick={() =>
                            setModal({ kind: "confirm", roomType: type })
                          }
                          className={actionClasses}
                        >
                          Review rate
                        </button>
                      ) : status === "confirmed" ? (
                        <button
                          type="button"
                          onClick={() =>
                            setModal({ kind: "view", roomType: type })
                          }
                          className={actionClasses}
                        >
                          View rate
                        </button>
                      ) : (
                        <Link
                          href={`/properties/${propertyId}/rooms/rates/${type.id}`}
                          className={actionClasses}
                        >
                          View proposal
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <FeatureCard
          icon={CalendarDays}
          tone="bg-brand-50 text-brand-600"
          title="Booking Restrictions"
          description="Set same-day booking and advance booking rules."
          action="Manage restrictions"
          href={`/properties/${propertyId}/rooms/restrictions`}
        />
        <FeatureCard
          icon={Tag}
          tone="bg-[#f1ebfd] text-[#7c3aed]"
          title="Promotions & Discounts"
          description="Create discounts for selected room types or dates."
          action="View promotions"
          href={`/properties/${propertyId}/rooms/promotions`}
        />
      </div>

      {modal?.kind === "propose" ? (
        <ProposeRateModal
          propertyId={propertyId}
          roomType={modal.roomType}
          initialMinStay={rates[modal.roomType.id]?.confirmed?.minStay}
          onClose={() => setModal(null)}
        />
      ) : modal ? (
        <ConfirmRateModal
          propertyId={propertyId}
          roomType={modal.roomType}
          confirmedMinStay={
            modal.kind === "view"
              ? rates[modal.roomType.id]?.confirmed?.minStay
              : undefined
          }
          onClose={() => setModal(null)}
          onPropose={() =>
            setModal({ kind: "propose", roomType: modal.roomType })
          }
        />
      ) : null}
    </div>
  );
}
