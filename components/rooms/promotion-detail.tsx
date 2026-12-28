"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowRight, CircleAlert, Tag } from "lucide-react";
import Link from "next/link";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { fieldError } from "@/lib/api/errors";
import {
  promotionRevisions,
  promotionTerms,
  rateKeys,
  ratesApi,
} from "@/lib/api/rates";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { FormAlert } from "../ui/form-alert";
import { LoadError } from "../ui/load-error";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalFieldClasses,
  modalLabelClasses,
} from "../ui/modal";
import { PageSpinner } from "../ui/page-spinner";
import {
  DetailsCard,
  Loading,
  PricingFrame,
  longDayLabel,
  longStamp,
  useBookingRules,
  useRefreshPricing,
} from "./pricing-parts";
import {
  PromotionStatusPill,
  minNightsLabel,
  promotionLinks,
  usePromotion,
  usePromotionOffers,
  windowText,
} from "./promotion-list";
import { outlineButton, primaryButton } from "./room-parts";
import { Note, SummaryRows, cardClasses, linkClasses } from "./type-parts";

const buttonSize = "h-10 min-w-[150px] px-4 text-[13px]";

function PromotionActivity({ promotionId }: { promotionId: string }) {
  const { propertyId } = useWorkspace();
  const query = { relatedRecordId: promotionId, pageSize: 50 };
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
  if (!activity.data.items.length)
    return (
      <p className="border-t border-line py-4 text-[13px] text-ink-muted">
        No activity recorded yet.
      </p>
    );
  return (
    <ol className="divide-y divide-line border-t border-line">
      {activity.data.items.map((item) => (
        <li key={item.id} className="py-3">
          <p className="text-[13px] font-semibold text-ink">{item.title}</p>
          <p className="mt-0.5 text-xs text-ink-muted">
            {item.actorName ? `${item.actorName} · ` : ""}
            {longStamp(item.occurredAt)}
          </p>
        </li>
      ))}
    </ol>
  );
}

export function PromotionDetail({ promotionId }: { promotionId: string }) {
  const { propertyId, routeKey, can } = useWorkspace();
  const promotion = usePromotion(promotionId);
  const rules = useBookingRules();
  const { names } = usePromotionOffers();
  const refresh = useRefreshPricing();
  const [modal, setModal] = useState<"end" | "activity" | null>(null);
  const [reason, setReason] = useState("");
  const hrefs = promotionLinks(routeKey);
  const canWrite = can("inventory.write");

  const end = useMutation({
    mutationFn: () =>
      ratesApi.endPromotion(propertyId, promotionId, reason.trim()),
    onSuccess: async () => {
      await refresh();
      setModal(null);
      toast({
        title: "Promotion ended",
        description: promotion.data
          ? `${promotion.data.name} no longer applies to new quotes.`
          : undefined,
        tone: "success",
      });
    },
  });

  return (
    <Loading queries={[promotion]}>
      {() => {
        const data = promotion.data!;
        const terms = promotionTerms(data);
        const status = data.status;
        const versions = promotionRevisions(data);
        const version = versions[0]?.number ?? data.version ?? 1;
        const label = data.reference ?? terms.name;
        const createdBy = data.createdByName ?? null;
        const endReason = data.endReason ?? data.endedReason ?? null;
        const endedEarly = status === "ENDED" && Boolean(data.endedAt);
        const live = status === "SCHEDULED" || status === "ACTIVE";
        const timezone = rules.data?.timezone;

        const note =
          status === "DRAFT" ? (
            <Note tone="info" title="Draft saved" className="mt-4">
              Continue editing to review the promotion before publishing it.
            </Note>
          ) : status === "SCHEDULED" ? (
            <Note tone="info" title="Starts automatically" className="mt-4">
              When the booking window opens, eligible new bookings receive the
              discount on qualifying stay nights.
            </Note>
          ) : status === "ACTIVE" ? (
            <Note
              tone="success"
              title="Previously agreed prices are protected"
              className="mt-4"
            >
              Promotion changes apply to eligible new bookings from today.
              Bookings already made keep their price.
            </Note>
          ) : endedEarly ? (
            <Note tone="info" title="Promotion ended" className="mt-4">
              New quotes exclude this discount. Confirmed bookings keep their
              prices.
            </Note>
          ) : (
            <Note tone="info" title="Booking window closed" className="mt-4">
              The promotion stopped applying after{" "}
              {longDayLabel(terms.bookingEndDate)}. Confirmed bookings keep
              their prices.
            </Note>
          );

        const statusRows = [
          ...(status === "DRAFT"
            ? [
                { label: "Current sales effect", value: "None" },
                { label: "Next step", value: "Edit and review" },
              ]
            : status === "SCHEDULED"
              ? [
                  {
                    label: "Starts",
                    value: longDayLabel(terms.bookingStartDate),
                  },
                  ...(timezone
                    ? [{ label: "Time zone", value: timezone }]
                    : []),
                  { label: "Current sales effect", value: "None" },
                ]
              : status === "ACTIVE"
                ? [
                    {
                      label: "Active since",
                      value: data.publishedAt
                        ? longStamp(data.publishedAt)
                        : longDayLabel(terms.bookingStartDate),
                    },
                    ...(timezone
                      ? [{ label: "Time zone", value: timezone }]
                      : []),
                    {
                      label: "Current sales effect",
                      value: "Applies to eligible new bookings",
                    },
                  ]
                : [
                    { label: "Current sales effect", value: "None" },
                    ...(data.endedAt
                      ? [{ label: "Ended on", value: longStamp(data.endedAt) }]
                      : [
                          {
                            label: "Booking window closed",
                            value: longDayLabel(terms.bookingEndDate),
                          },
                        ]),
                    ...(data.endedByName
                      ? [{ label: "Ended by", value: data.endedByName }]
                      : []),
                    ...(endReason
                      ? [{ label: "Reason for ending", value: endReason }]
                      : []),
                  ]),
          ...(createdBy ? [{ label: "Created by", value: createdBy }] : []),
          { label: "Version", value: `v${version}` },
        ];

        return (
          <PricingFrame
            crumbs={[
              { label: "Rooms & Inventory", href: hrefs.rooms },
              { label: "Promotions & discounts", href: hrefs.list },
              { label },
            ]}
            title="Promotion details"
            description={`${label} · Automatic percentage discount`}
            action={<PromotionStatusPill status={status} />}
          >
            <section
              className={cn(
                cardClasses,
                "mt-5 grid items-center gap-4 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)]",
              )}
            >
              <div className="flex items-start gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                  <Tag
                    className="size-5"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </span>
                <div className="min-w-0">
                  <p className="text-lg font-bold text-ink">{terms.name}</p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {terms.description ??
                      "Property-funded · Direct + Marketplace"}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Discount</p>
                <p className="mt-1 text-xl font-bold text-brand-600">
                  {terms.discountPercent}% off accommodation
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">
                  {endedEarly ? "Original booking window" : "Booking dates"}
                </p>
                <p className="mt-1 text-xl font-bold text-ink">
                  {windowText(terms.bookingStartDate, terms.bookingEndDate)}
                </p>
              </div>
            </section>

            {note}

            <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <DetailsCard
                title="Offer terms"
                rows={[
                  {
                    label: "Eligible room types",
                    value: names(terms.offerIds, data).join(", "),
                  },
                  {
                    label: "First booking date",
                    value: longDayLabel(terms.bookingStartDate),
                  },
                  {
                    label: "Last booking date",
                    value: longDayLabel(terms.bookingEndDate),
                  },
                  {
                    label: "Eligible stay nights (inclusive)",
                    value: windowText(terms.stayStartDate, terms.stayEndDate),
                  },
                  {
                    label: "Minimum consecutive nights",
                    value: minNightsLabel(terms.minimumNights),
                  },
                  { label: "Application method", value: "Automatic" },
                  ...(status === "DRAFT"
                    ? []
                    : [
                        {
                          label: "Overlapping promotions",
                          value: "Highest eligible discount per night",
                        },
                      ]),
                ]}
              />
              <section className={cn(cardClasses, "flex h-full flex-col")}>
                <h2 className="text-lg font-bold text-ink">Campaign status</h2>
                <SummaryRows rows={statusRows} className="mt-2 flex-1" />
                {live ? (
                  <Link
                    href={hrefs.preview(data.id)}
                    className={cn(linkClasses, "mt-4 self-end")}
                  >
                    Preview eligibility
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                ) : null}
              </section>
            </div>

            <section className={cn(cardClasses, "mt-4")}>
              <h2 className="text-lg font-bold text-ink">
                Actions &amp; activity
              </h2>
              {status === "ENDED" ? (
                <p className="mt-1 text-[13px] text-ink-muted">
                  The promotion and its history are retained.
                </p>
              ) : null}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-5">
                  <button
                    type="button"
                    onClick={() => setModal("activity")}
                    className={linkClasses}
                  >
                    View activity history
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </button>
                  {status !== "DRAFT" ? (
                    <Link
                      href={hrefs.versions(data.id)}
                      className={linkClasses}
                    >
                      View version history
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  ) : null}
                </div>
                {!canWrite ? null : status === "DRAFT" ? (
                  <div className="flex flex-wrap gap-3">
                    <Link
                      href={hrefs.editDraft(data.id)}
                      className={cn(
                        outlineButton,
                        buttonSize,
                        "border-brand-500/50",
                      )}
                    >
                      Edit draft
                    </Link>
                    <Link
                      href={hrefs.review(data.id)}
                      className={cn(primaryButton, buttonSize)}
                    >
                      Review &amp; publish
                    </Link>
                  </div>
                ) : live ? (
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setReason("");
                        end.reset();
                        setModal("end");
                      }}
                      className={cn(
                        outlineButton,
                        buttonSize,
                        "border-brand-500/50",
                      )}
                    >
                      End promotion
                    </button>
                    <Link
                      href={hrefs.edit(data.id)}
                      className={cn(primaryButton, buttonSize)}
                    >
                      Edit promotion
                    </Link>
                  </div>
                ) : null}
              </div>
            </section>

            {modal === "end" ? (
              <Modal
                onClose={() => setModal(null)}
                busy={end.isPending}
                size="md"
                title={
                  status === "ACTIVE"
                    ? "End promotion early?"
                    : "End promotion?"
                }
                description={`${terms.name} · ${label}`}
              >
                <div className="flex flex-col gap-4 border-t border-line pt-4">
                  <div className="flex items-center gap-2">
                    <PromotionStatusPill status={status} />
                  </div>
                  <p className="text-[13px] text-ink">
                    {status === "ACTIVE"
                      ? "End this promotion now, before its scheduled booking window closes."
                      : "End this promotion before its booking window opens."}
                  </p>
                  <div>
                    <label htmlFor="end-reason" className={modalLabelClasses}>
                      Reason for ending <span className="text-danger">*</span>
                    </label>
                    <input
                      id="end-reason"
                      type="text"
                      maxLength={120}
                      required
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                      placeholder="e.g. Campaign budget reached"
                      className={modalFieldClasses}
                    />
                    {fieldError(end.error, "reason") ? (
                      <p role="alert" className="mt-1 text-xs text-danger">
                        {fieldError(end.error, "reason")}
                      </p>
                    ) : null}
                  </div>
                  <div>
                    <p className="text-[15px] font-bold text-ink">Impact</p>
                    <SummaryRows
                      className="mt-1"
                      rows={[
                        {
                          label: "New quotes",
                          value: "This discount no longer applies",
                        },
                        {
                          label: "Confirmed bookings",
                          value: "Prices stay the same",
                        },
                      ]}
                    />
                  </div>
                  <p className="flex items-start gap-2 rounded-lg bg-[#fef6e7] px-3.5 py-3 text-xs text-ink">
                    <CircleAlert
                      className="mt-px size-4 shrink-0 text-[#b25e09]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    This promotion stays in history. Create a new campaign to
                    run it again.
                  </p>
                  <FormAlert error={end.error} />
                </div>
                <ModalFooter>
                  <ModalButton
                    tone="secondary"
                    onClick={() => setModal(null)}
                    disabled={end.isPending}
                  >
                    Cancel
                  </ModalButton>
                  <ModalButton
                    pending={end.isPending}
                    disabled={!reason.trim()}
                    onClick={() => end.mutate()}
                  >
                    End promotion
                  </ModalButton>
                </ModalFooter>
              </Modal>
            ) : modal === "activity" ? (
              <Modal
                onClose={() => setModal(null)}
                size="md"
                title="Activity history"
                description={`${terms.name} · ${label}`}
              >
                <PromotionActivity promotionId={data.id} />
                <ModalFooter>
                  <ModalButton tone="secondary" onClick={() => setModal(null)}>
                    Close
                  </ModalButton>
                </ModalFooter>
              </Modal>
            ) : null}
          </PricingFrame>
        );
      }}
    </Loading>
  );
}
