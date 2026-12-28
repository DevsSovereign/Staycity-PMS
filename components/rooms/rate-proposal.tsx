"use client";

import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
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
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { rateKeys, ratesApi } from "@/lib/api/rates";
import { cn } from "@/lib/utils/cn";
import { LoadError } from "../ui/load-error";
import { PageSpinner } from "../ui/page-spinner";
import { focusRing } from "../maintenance/maintenance-parts";
import {
  Loading,
  formatMoney,
  longDayLabel,
  longStamp,
  nightsWord,
  useOffers,
  useOpeningRates,
} from "./pricing-parts";
import { ConfirmRateModal, ProposeRateModal } from "./rate-modals";
import {
  RateStatusPill,
  openingName,
  rateStatus,
  type RateStatus,
} from "./rates-restrictions";
import { RoomTypePhoto, primaryButton } from "./room-parts";

function activityTone(type: string): { icon: LucideIcon; tone: string } {
  if (/REJECT|DECLIN/i.test(type))
    return { icon: TriangleAlert, tone: "bg-[#fdecec] text-danger" };
  if (/RETURN|CHANGES/i.test(type))
    return { icon: TriangleAlert, tone: "bg-[#fef3e6] text-[#b25e09]" };
  if (/APPROV|CONFIRM/i.test(type))
    return { icon: CalendarCheck, tone: "bg-success-50 text-success" };
  return { icon: Tag, tone: "bg-brand-50 text-brand-600" };
}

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

function effectiveLabel(value: string) {
  return value.length === 10 ? longDayLabel(value) : longStamp(value);
}

function ProposalActivity({ offerId }: { offerId: string }) {
  const { propertyId } = useWorkspace();
  const query = {
    module: "INVENTORY",
    category: "RATE",
    relatedRecordId: offerId,
    pageSize: 20,
  };
  const activity = useQuery({
    queryKey: rateKeys.activities(propertyId, query),
    queryFn: () => ratesApi.activities(propertyId, query),
  });
  if (activity.error)
    return (
      <LoadError
        error={activity.error}
        onRetry={() => activity.refetch()}
        retrying={activity.isFetching}
        className="py-6"
      />
    );
  if (activity.isPending) return <PageSpinner />;
  const items = activity.data.items;
  if (!items.length)
    return <p className="text-xs text-ink-muted">No rate activity yet.</p>;
  return (
    <ol className="flex flex-col gap-5">
      {items.map((entry) => {
        const { icon: Icon, tone } = activityTone(entry.type);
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
                {entry.title}
              </p>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                {longStamp(entry.occurredAt)}
                {entry.actorName ? ` · ${entry.actorName}` : ""}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function RateProposal({ roomTypeId }: { roomTypeId: string }) {
  const router = useRouter();
  const { routeKey, can } = useWorkspace();
  const opening = useOpeningRates();
  const offers = useOffers();
  const [modal, setModal] = useState<"confirm" | "propose" | null>(null);
  const ratesHref = `/properties/${routeKey}/rooms/rates`;
  const canWrite = can("inventory.write");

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

  return (
    <Loading queries={[opening]}>
      {() => {
        const rate = opening.data!.rates.find(
          (item) => item.offerId === roomTypeId,
        );
        const proposal = rate?.pendingProposal;
        if (!rate || !proposal)
          return (
            <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
              {backLink}
              <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
                <p className="text-xl font-bold text-ink">No rate proposal</p>
                <p className="mt-1 text-sm text-ink-muted">
                  {rate
                    ? `There is no proposed rate for ${openingName(rate)} yet.`
                    : "This room type isn't approved for this property."}
                </p>
              </div>
            </div>
          );

        const name = openingName(rate);
        const status: RateStatus = rateStatus(rate, opening.data);
        const amount = proposal.nightlyRate;
        const decided = status !== "pending";
        const approved =
          rate.approvedQuantity ??
          offers.data?.find((offer) => offer.id === rate.offerId)
            ?.approvedQuantity ??
          null;
        const note = proposal.reviewNote ?? proposal.decisionNote ?? null;
        const submitted = proposal.submittedAt ?? proposal.createdAt ?? null;

        return (
          <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
            {backLink}
            <header className="mt-3 flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-heading font-bold text-ink">
                  Rate proposal
                </h1>
                <p className="mt-1 text-sm text-ink-muted">
                  {name} · Opening rates
                </p>
              </div>
              <RateStatusPill status={status} className="mt-2" />
            </header>

            <section className="mt-5 grid items-center gap-5 rounded-xl border border-line bg-surface p-4 sm:grid-cols-[minmax(0,1.3fr)_repeat(3,minmax(0,1fr))] sm:p-5">
              <div className="flex items-center gap-4">
                <RoomTypePhoto
                  name={name}
                  sizes="96px"
                  className="h-16 w-24 shrink-0 rounded-lg"
                />
                <div className="min-w-0">
                  <p className="truncate text-xl font-bold text-ink">{name}</p>
                  {approved !== null ? (
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {approved} approved rooms
                    </p>
                  ) : null}
                </div>
              </div>
              <SummaryFigure
                label="Verified base rate"
                value={formatMoney(rate.nightlyRate, rate.currency)}
                suffix="/ night"
              />
              <SummaryFigure
                label={
                  status === "approved"
                    ? "Approved base rate"
                    : "Proposed base rate"
                }
                value={formatMoney(amount, rate.currency)}
                suffix="/ night"
                highlight
              />
              <SummaryFigure
                label="Minimum stay"
                value={
                  rate.bookingRules?.minStayNights
                    ? nightsWord(rate.bookingRules.minStayNights)
                    : "—"
                }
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
                      You&apos;ll receive a notification when a decision is
                      made.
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
                      {note ??
                        "Update the amount or explain the difference when you resubmit."}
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
                      {note ??
                        `The verified rate is ${formatMoney(rate.nightlyRate, rate.currency)}.`}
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
                        The approved {formatMoney(amount, rate.currency)}{" "}
                        nightly rate becomes effective on{" "}
                        {proposal.effectiveFrom
                          ? effectiveLabel(proposal.effectiveFrom)
                          : "its effective date"}
                        .
                      </p>
                      {note ? <p>{note}</p> : null}
                    </Notice>
                  </Card>
                )}

                <Card
                  title="Proposal activity"
                  action={
                    <Link
                      href={`${ratesHref}/${rate.offerId}/history`}
                      className={cn(
                        "flex items-center gap-1.5 rounded text-xs font-semibold text-brand-600 hover:text-brand-700",
                        focusRing,
                      )}
                    >
                      View pricing history
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  }
                >
                  <ProposalActivity offerId={rate.offerId} />
                </Card>
              </div>

              <Card title="Rate status">
                <dl className="flex flex-col gap-4">
                  <StatusRow
                    label="Effective rate today"
                    value={
                      rate.effective
                        ? formatMoney(rate.nightlyRate, rate.currency)
                        : "None yet"
                    }
                  />
                  {status === "approved" && proposal.effectiveFrom ? (
                    <StatusRow
                      label="Effective from"
                      value={effectiveLabel(proposal.effectiveFrom)}
                    />
                  ) : null}
                  {proposal.weekendRate !== null &&
                  proposal.weekendRate !== undefined ? (
                    <StatusRow
                      label="Proposed weekend rate"
                      value={formatMoney(proposal.weekendRate, rate.currency)}
                    />
                  ) : null}
                  {proposal.reason ? (
                    <StatusRow label="Reason" value={proposal.reason} />
                  ) : null}
                  {decided && (proposal.decidedAt ?? proposal.reviewedAt) ? (
                    <StatusRow
                      label="Reviewed"
                      value={longStamp(
                        (proposal.decidedAt ?? proposal.reviewedAt)!,
                      )}
                    />
                  ) : submitted ? (
                    <StatusRow
                      label="Submitted"
                      value={`${longStamp(submitted)}${proposal.submittedByName ? ` · ${proposal.submittedByName}` : ""}`}
                    />
                  ) : null}
                </dl>
                {canWrite &&
                (status === "returned" || status === "rejected") ? (
                  <div className="mt-4 border-t border-line pt-4">
                    <p className="text-xs text-ink-muted">
                      {status === "returned"
                        ? "Earlier versions stay in Pricing history."
                        : `You can confirm the verified ${formatMoney(rate.nightlyRate, rate.currency)} rate.`}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setModal(status === "returned" ? "propose" : "confirm")
                      }
                      className={cn(
                        primaryButton,
                        "mt-4 h-10 w-full text-[13px]",
                      )}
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
                rate={rate}
                approved={approved}
                onClose={() => setModal(null)}
              />
            ) : modal === "confirm" ? (
              <ConfirmRateModal
                rate={rate}
                approved={approved}
                viewing={false}
                canWrite={canWrite}
                onClose={() => setModal(null)}
                onConfirmed={() => router.push(ratesHref)}
                onPropose={() => setModal("propose")}
              />
            ) : null}
          </div>
        );
      }}
    </Loading>
  );
}
