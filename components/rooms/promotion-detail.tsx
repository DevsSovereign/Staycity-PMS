"use client";

import { useState } from "react";
import { ArrowRight, CircleAlert, Tag } from "lucide-react";
import Link from "next/link";
import {
  fullWindowLabel,
  minNightsLabel,
  nextVersion,
  promotionState,
  versionAt,
} from "@/lib/data/promotion-records";
import { longDayLabel, longStamp } from "@/lib/data/restriction-records";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import { endPromotion } from "@/lib/rooms/promotion-store";
import { useAccount } from "@/lib/settings/settings-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalFieldClasses,
  modalLabelClasses,
} from "../ui/modal";
import { PageSpinner } from "../ui/page-spinner";
import { DetailsCard, NotFound, PricingFrame } from "./pricing-parts";
import {
  PromotionPill,
  promotionHrefs,
  usePromotionContext,
} from "./promotion-parts";
import { outlineButton, primaryButton } from "./room-parts";
import { Note, SummaryRows, cardClasses, linkClasses } from "./type-parts";

type Props = { propertyId: string; roomTypes: ApprovedRoomType[] };

const buttonSize = "h-10 min-w-[150px] px-4 text-[13px]";

export function PromotionDetail({
  propertyId,
  roomTypes,
  reference,
}: Props & { reference: string }) {
  const account = useAccount();
  const { today, promotions, typeNames } = usePromotionContext(
    propertyId,
    roomTypes,
  );
  const [modal, setModal] = useState<"end" | "activity" | null>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const [pending, setPending] = useState(false);
  if (!today) return <PageSpinner />;
  const hrefs = promotionHrefs(propertyId);
  const promotion = promotions.find(
    (item) => item.reference.toLowerCase() === reference.toLowerCase(),
  );
  if (!promotion)
    return (
      <NotFound
        title="Promotion not found"
        text="This promotion isn't recorded for this property."
        href={hrefs.list}
        label="Back to Promotions & discounts"
      />
    );

  const state = promotionState(promotion, today);
  const current = versionAt(promotion, today);
  const terms = current.terms;
  const upcoming =
    state === "active" ? nextVersion(promotion, today) : undefined;
  const ended = promotion.ended;
  const endedEarly = state === "ended" && Boolean(ended);
  const started = promotion.versions[0].terms.bookingFrom;
  const createdBy = promotion.createdBy;

  const end = async () => {
    if (!reason.trim()) {
      setReasonError("Enter a reason for ending.");
      return;
    }
    setPending(true);
    await wait(900);
    endPromotion(
      propertyId,
      today,
      promotion.reference,
      reason.trim(),
      account.name,
    );
    setPending(false);
    setModal(null);
    toast({
      title: "Promotion ended",
      description: `${terms.name} no longer applies to new quotes.`,
      tone: "success",
    });
  };

  const note =
    state === "draft" ? (
      <Note tone="info" title="Draft saved" className="mt-4">
        Continue editing to review the promotion before scheduling or
        activation.
      </Note>
    ) : state === "scheduled" ? (
      <Note tone="info" title="Starts automatically" className="mt-4">
        When the booking window opens, eligible new bookings receive the
        discount on qualifying stay nights.
      </Note>
    ) : state === "active" ? (
      <Note
        tone="success"
        title="Previously agreed prices are protected"
        className="mt-4"
      >
        Promotion changes apply to eligible new bookings. Confirmed bookings and
        valid holds keep their agreed prices.
      </Note>
    ) : endedEarly ? (
      <Note tone="info" title="Promotion ended early" className="mt-4">
        New quotes exclude this discount. Confirmed bookings keep their prices,
        and valid checkout holds are preserved until expiry.
      </Note>
    ) : (
      <Note tone="info" title="Booking window closed" className="mt-4">
        The promotion stopped applying after {longDayLabel(terms.bookingTo)}.
        Confirmed bookings keep their prices.
      </Note>
    );

  const statusRows =
    state === "draft"
      ? [
          { label: "Current sales effect", value: "None" },
          { label: "Created by", value: createdBy },
          { label: "Version", value: "v1" },
          { label: "Next step", value: "Edit and review" },
        ]
      : state === "scheduled"
        ? [
            { label: "Starts", value: `${longDayLabel(started)} · 12:00 am` },
            { label: "Time zone", value: "Africa/Lagos (WAT)" },
            { label: "Current sales effect", value: "None" },
            { label: "Created by", value: createdBy },
            { label: "Version", value: `v${current.version}` },
          ]
        : state === "active"
          ? [
              { label: "Active since", value: longDayLabel(started) },
              { label: "Time zone", value: "Africa/Lagos (WAT)" },
              {
                label: "Current sales effect",
                value: "Applies to eligible new bookings",
              },
              { label: "Created by", value: createdBy },
              { label: "Version", value: `v${current.version}` },
              ...(upcoming
                ? [
                    {
                      label: "Next version",
                      value: `v${upcoming.version} · ${upcoming.terms.discount}% from ${longDayLabel(upcoming.from)}`,
                    },
                  ]
                : []),
            ]
          : [
              { label: "Current sales effect", value: "None" },
              ...(ended
                ? [
                    {
                      label: "Ended on",
                      value: `${longStamp(ended.at)} WAT`,
                    },
                    { label: "Ended by", value: ended.by },
                    { label: "Reason for ending", value: ended.reason },
                  ]
                : [
                    {
                      label: "Booking window closed",
                      value: longDayLabel(terms.bookingTo),
                    },
                  ]),
              { label: "Created by", value: createdBy },
            ];

  const live = state === "scheduled" || state === "active";

  return (
    <PricingFrame
      crumbs={[
        { label: "Rooms & Inventory", href: hrefs.rooms },
        { label: "Promotions & discounts", href: hrefs.list },
        { label: promotion.reference },
      ]}
      title="Promotion details"
      description={`${promotion.reference} · Automatic percentage discount`}
      action={<PromotionPill state={state} />}
    >
      <section
        className={cn(
          cardClasses,
          "mt-5 grid items-center gap-4 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)]",
        )}
      >
        <div className="flex items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <Tag className="size-5" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-lg font-bold text-ink">{terms.name}</p>
            <p className="mt-0.5 text-xs text-ink-muted">
              Property-funded · Direct + Marketplace
            </p>
          </div>
        </div>
        <div>
          <p className="text-xs text-ink-muted">Discount</p>
          <p className="mt-1 text-xl font-bold text-brand-600">
            {terms.discount}% off accommodation
          </p>
          {upcoming ? (
            <p className="text-xs text-ink-muted">
              {upcoming.terms.discount}% from {longDayLabel(upcoming.from)}
            </p>
          ) : null}
        </div>
        <div>
          <p className="text-xs text-ink-muted">
            {endedEarly ? "Original booking window" : "Booking dates"}
          </p>
          <p className="mt-1 text-xl font-bold text-ink">
            {fullWindowLabel(terms.bookingFrom, terms.bookingTo)}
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
              value: typeNames(terms.roomTypeIds).join(", "),
            },
            {
              label: "First booking date",
              value: longDayLabel(terms.bookingFrom),
            },
            {
              label: "Last booking date",
              value: longDayLabel(terms.bookingTo),
            },
            {
              label: "Eligible stay nights (inclusive)",
              value: fullWindowLabel(terms.stayFrom, terms.stayTo),
            },
            {
              label: "Minimum consecutive nights",
              value: minNightsLabel(terms.minNights),
            },
            { label: "Application method", value: "Automatic" },
            ...(state === "draft"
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
              href={hrefs.preview(promotion.reference)}
              className={cn(linkClasses, "mt-4 self-end")}
            >
              Preview eligibility
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          ) : null}
        </section>
      </div>

      <section className={cn(cardClasses, "mt-4")}>
        <h2 className="text-lg font-bold text-ink">Actions &amp; activity</h2>
        {state === "ended" ? (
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
            {state !== "draft" ? (
              <Link
                href={hrefs.versions(promotion.reference)}
                className={linkClasses}
              >
                View version history
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            ) : null}
          </div>
          {state === "draft" ? (
            <Link
              href={`${hrefs.create}?edit=${promotion.reference}`}
              className={cn(primaryButton, buttonSize)}
            >
              Edit draft
            </Link>
          ) : live ? (
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setReason("");
                  setReasonError("");
                  setModal("end");
                }}
                className={cn(outlineButton, buttonSize, "border-brand-500/50")}
              >
                End promotion
              </button>
              <Link
                href={hrefs.edit(promotion.reference)}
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
          busy={pending}
          size="md"
          title={state === "active" ? "End promotion early?" : "End promotion?"}
          description={`${terms.name} · ${promotion.reference}`}
        >
          <div className="flex flex-col gap-4 border-t border-line pt-4">
            <div className="flex items-center gap-2">
              <PromotionPill state={state} />
            </div>
            <p className="text-[13px] text-ink">
              {state === "active"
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
                value={reason}
                aria-invalid={Boolean(reasonError) || undefined}
                onChange={(event) => {
                  setReason(event.target.value);
                  setReasonError("");
                }}
                placeholder="e.g. Campaign budget reached"
                className={cn(modalFieldClasses, "aria-invalid:border-danger")}
              />
              {reasonError ? (
                <p role="alert" className="mt-1 text-xs text-danger">
                  {reasonError}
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
                  {
                    label: "Valid checkout holds",
                    value: "Preserved until expiry",
                  },
                  {
                    label: "Scheduled revisions",
                    value: "Cannot reactivate the promotion",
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
              This promotion stays in history. Create a new campaign to run it
              again.
            </p>
          </div>
          <ModalFooter>
            <ModalButton
              tone="secondary"
              onClick={() => setModal(null)}
              disabled={pending}
            >
              Cancel
            </ModalButton>
            <ModalButton pending={pending} onClick={end}>
              End promotion
            </ModalButton>
          </ModalFooter>
        </Modal>
      ) : modal === "activity" ? (
        <Modal
          onClose={() => setModal(null)}
          size="md"
          title="Activity history"
          description={`${terms.name} · ${promotion.reference}`}
        >
          <ol className="divide-y divide-line border-t border-line">
            {promotion.activity.map((item) => (
              <li key={`${item.label}-${item.at}`} className="py-3">
                <p className="text-[13px] font-semibold text-ink">
                  {item.label}
                </p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {item.by} · {longStamp(item.at)}
                </p>
              </li>
            ))}
          </ol>
          <ModalFooter>
            <ModalButton tone="secondary" onClick={() => setModal(null)}>
              Close
            </ModalButton>
          </ModalFooter>
        </Modal>
      ) : null}
    </PricingFrame>
  );
}
