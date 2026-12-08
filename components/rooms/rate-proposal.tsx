"use client";

import { useState, type ReactNode } from "react";
import {
  ArrowRight,
  CalendarCheck,
  ChevronLeft,
  Clock,
  Tag,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  activityLabels,
  emptyRate,
  formatActivityTime,
  formatEffectiveDate,
  formatNaira,
  formatNights,
  getVerifiedRate,
  reviewerName,
  type RateActivityKind,
} from "@/lib/data/room-rates";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import { useRoomTypeRates } from "@/lib/rooms/rates-store";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";
import { ConfirmRateModal, ProposeRateModal } from "./rate-modals";
import { RateStatusPill, comingSoon } from "./rates-restrictions";
import { RoomTypePhoto, primaryButton } from "./room-parts";

const activityIcons: Record<
  RateActivityKind,
  { icon: LucideIcon; tone: string }
> = {
  submitted: { icon: Tag, tone: "bg-brand-50 text-brand-600" },
  resubmitted: { icon: Tag, tone: "bg-brand-50 text-brand-600" },
  returned: { icon: TriangleAlert, tone: "bg-[#fef3e6] text-[#b25e09]" },
  rejected: { icon: TriangleAlert, tone: "bg-[#fdecec] text-danger" },
  approved: { icon: CalendarCheck, tone: "bg-success-50 text-success" },
};

function Card({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-xl border border-line bg-surface p-4 sm:p-5",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
        <h2 className="text-[17px] font-bold text-ink">{title}</h2>
        {action}
      </div>
      <div className="pt-4">{children}</div>
    </section>
  );
}

function Notice({
  icon: Icon,
  tone,
  iconTone,
  title,
  children,
}: {
  icon: LucideIcon;
  tone: string;
  iconTone: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex items-start gap-3 rounded-lg p-4 sm:p-5", tone)}>
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-md bg-surface",
          iconTone,
        )}
      >
        <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-bold text-ink">{title}</p>
        <div className="mt-1 text-xs leading-relaxed text-ink-muted">
          {children}
        </div>
      </div>
    </div>
  );
}

function StatusRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 text-xs">
      <dt className="font-semibold text-ink">{label}</dt>
      <dd className="text-right text-ink-muted">{value}</dd>
    </div>
  );
}

function SummaryFigure({
  label,
  value,
  suffix,
  highlight = false,
}: {
  label: string;
  value: string;
  suffix?: string;
  highlight?: boolean;
}) {
  return (
    <div className="min-w-0 border-line sm:border-l sm:pl-6">
      <p className="text-[11px] text-ink-muted">{label}</p>
      <p className="mt-1.5 flex items-baseline gap-3 whitespace-nowrap">
        <span
          className={cn(
            "text-xl font-bold",
            highlight ? "text-brand-600" : "text-ink",
          )}
        >
          {value}
        </span>
        {suffix ? (
          <span className="text-[11px] text-ink-muted">{suffix}</span>
        ) : null}
      </p>
    </div>
  );
}

type RateProposalProps = {
  propertyId: string;
  roomType: ApprovedRoomType;
};

export function RateProposal({ propertyId, roomType }: RateProposalProps) {
  const router = useRouter();
  const rates = useRoomTypeRates(propertyId);
  const [modal, setModal] = useState<"confirm" | "propose" | null>(null);
  const rate = rates[roomType.id] ?? emptyRate;
  const proposal = rate.proposal;
  const ratesHref = `/properties/${propertyId}/rooms/rates`;
  const verified = getVerifiedRate(roomType.id);

  const backLink = (
    <Link
      href={ratesHref}
      className={cn(
        "flex w-fit items-center gap-1 rounded text-xs font-semibold text-brand-600 hover:text-brand-700",
        focusRing,
      )}
    >
      <ChevronLeft className="size-4" />
      Back to Rates &amp; Restrictions
    </Link>
  );

  if (!proposal) {
    return (
      <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
        {backLink}
        <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
          <p className="text-xl font-bold text-ink">No rate proposal</p>
          <p className="mt-1 text-sm text-ink-muted">
            There is no proposed rate for {roomType.name} yet.
          </p>
        </div>
      </div>
    );
  }

  const { status, amount } = proposal;
  const decided = status !== "pending";

  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      {backLink}
      <header className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">Rate proposal</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {roomType.name} · Opening rates
          </p>
        </div>
        <RateStatusPill status={status} className="mt-2" />
      </header>

      <section className="mt-5 grid items-center gap-5 rounded-xl border border-line bg-surface p-4 sm:grid-cols-[minmax(0,1.3fr)_repeat(3,minmax(0,1fr))] sm:p-5">
        <div className="flex items-center gap-4">
          <RoomTypePhoto
            name={roomType.name}
            sizes="96px"
            className="h-16 w-24 shrink-0 rounded-lg"
          />
          <div className="min-w-0">
            <p className="truncate text-xl font-bold text-ink">
              {roomType.name}
            </p>
            <p className="mt-0.5 text-xs text-ink-muted">
              {roomType.approved} approved rooms
            </p>
          </div>
        </div>
        <SummaryFigure
          label="Verified base rate"
          value={formatNaira(verified)}
          suffix="/ night"
        />
        <SummaryFigure
          label={
            status === "approved" ? "Approved base rate" : "Proposed base rate"
          }
          value={formatNaira(amount)}
          suffix="/ night"
          highlight
        />
        <SummaryFigure
          label="Minimum stay"
          value={formatNights(proposal.minStay)}
        />
      </section>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.48fr)]">
        <div className="flex flex-col gap-5">
          {status === "pending" ? (
            <Card title="Review status">
              <Notice
                icon={Clock}
                tone="bg-brand-50"
                iconTone="text-brand-600"
                title="Awaiting Administration review"
              >
                You&apos;ll receive a notification when a decision is made.
              </Notice>
            </Card>
          ) : status === "returned" ? (
            <Card title="Reviewer feedback">
              <Notice
                icon={TriangleAlert}
                tone="bg-[#fef3e6]"
                iconTone="text-[#b25e09]"
                title="Update and resubmit your proposal"
              >
                <p>
                  Please verify the proposed {formatNaira(amount)} against your
                  current direct booking rate.
                </p>
                <p>
                  Update the amount or explain the difference when you resubmit.
                </p>
              </Notice>
            </Card>
          ) : status === "rejected" ? (
            <Card title="Reviewer feedback">
              <Notice
                icon={TriangleAlert}
                tone="bg-[#fdecec]"
                iconTone="text-danger"
                title="The proposed rate was declined"
              >
                The verified direct booking rate is {formatNaira(verified)}. The
                proposed {formatNaira(amount)} did not meet the pricing
                requirements for this listing.
              </Notice>
            </Card>
          ) : (
            <Card title="Approval decision">
              <Notice
                icon={CalendarCheck}
                tone="bg-success-50"
                iconTone="text-success"
                title="The new rate is scheduled"
              >
                <p>
                  The approved {formatNaira(amount)} nightly rate becomes
                  effective on{" "}
                  {proposal.effectiveFrom
                    ? formatEffectiveDate(proposal.effectiveFrom, "long")
                    : "its effective date"}
                  .
                </p>
                <p>
                  Marketplace availability depends on completing property setup.
                </p>
              </Notice>
            </Card>
          )}

          <Card
            title="Proposal activity"
            action={
              <button
                type="button"
                onClick={() => comingSoon("Pricing history")}
                className={cn(
                  "flex items-center gap-1.5 rounded text-xs font-semibold text-brand-600 hover:text-brand-700",
                  focusRing,
                )}
              >
                View pricing history
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </button>
            }
          >
            <ol className="flex flex-col gap-5">
              {rate.activity.map((entry) => {
                const { icon: Icon, tone } = activityIcons[entry.kind];
                return (
                  <li key={entry.id} className="flex items-start gap-3">
                    <span
                      className={cn(
                        "flex size-7 shrink-0 items-center justify-center rounded-md",
                        tone,
                      )}
                    >
                      <Icon
                        className="size-3.5"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-ink">
                        {activityLabels[entry.kind]}
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-muted">
                        {formatActivityTime(entry.at)} · {entry.by}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </Card>
        </div>

        <Card title="Rate status">
          <dl className="flex flex-col gap-4">
            <StatusRow label="Effective rate today" value="None yet" />
            {status === "approved" && proposal.effectiveFrom ? (
              <StatusRow
                label="Effective from"
                value={formatEffectiveDate(proposal.effectiveFrom, "short")}
              />
            ) : null}
            {status === "approved" ? (
              <div className="border-t border-line pt-4">
                <StatusRow label="Approved by" value={reviewerName} />
              </div>
            ) : decided ? (
              <StatusRow label="Reviewed by" value={reviewerName} />
            ) : (
              <StatusRow label="Submitted by" value={proposal.submittedBy} />
            )}
          </dl>
          {status === "returned" || status === "rejected" ? (
            <div className="mt-4 border-t border-line pt-4">
              <p className="text-xs text-ink-muted">
                {status === "returned"
                  ? "Earlier versions stay in Pricing history."
                  : `You can confirm the verified ${formatNaira(verified)} rate.`}
              </p>
              <button
                type="button"
                onClick={() =>
                  setModal(status === "returned" ? "propose" : "confirm")
                }
                className={cn(primaryButton, "mt-4 h-10 w-full text-[13px]")}
              >
                {status === "returned"
                  ? "Edit & resubmit"
                  : "Review verified rate"}
              </button>
            </div>
          ) : null}
        </Card>
      </div>

      {modal === "propose" ? (
        <ProposeRateModal
          propertyId={propertyId}
          roomType={roomType}
          initialAmount={amount}
          initialMinStay={proposal.minStay}
          onClose={() => setModal(null)}
        />
      ) : modal === "confirm" ? (
        <ConfirmRateModal
          propertyId={propertyId}
          roomType={roomType}
          onClose={() => setModal(null)}
          onConfirmed={() => router.push(ratesHref)}
          onPropose={() => setModal("propose")}
        />
      ) : null}
    </div>
  );
}
