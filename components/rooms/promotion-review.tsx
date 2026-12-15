"use client";

import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  exampleBooking,
  fullWindowLabel,
  minNightsLabel,
} from "@/lib/data/promotion-records";
import { dayLabel, longDayLabel } from "@/lib/data/restriction-records";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import {
  savePromotion,
  setPromotionDraft,
  usePromotionDraft,
} from "@/lib/rooms/promotion-store";
import { useAccount } from "@/lib/settings/settings-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import { ModalButton } from "../ui/modal";
import { PageSpinner } from "../ui/page-spinner";
import { NotFound, PricingFrame } from "./pricing-parts";
import {
  DiscountPreview,
  promotionHrefs,
  usePromotionContext,
} from "./promotion-parts";
import {
  Note,
  Pill,
  SummaryRows,
  cardClasses,
  linkClasses,
} from "./type-parts";

type Props = { propertyId: string; roomTypes: ApprovedRoomType[] };

export function PromotionReview({ propertyId, roomTypes }: Props) {
  const router = useRouter();
  const account = useAccount();
  const context = usePromotionContext(propertyId, roomTypes);
  const draft = usePromotionDraft(propertyId);
  const [pending, setPending] = useState<"draft" | "confirm" | null>(null);
  const [leaving, setLeaving] = useState(false);
  const { today, typeList, typeNames } = context;
  const hrefs = promotionHrefs(propertyId);

  if (!today || (leaving && !draft)) return <PageSpinner />;
  if (!draft)
    return (
      <NotFound
        title="Nothing to review"
        text="Create or edit a promotion to review it before it goes live."
        href={hrefs.create}
        label="Create promotion"
      />
    );

  const { editing, ...terms } = draft;
  const scheduled = terms.bookingFrom > today;
  const typeId = terms.roomTypeIds[0];
  const night = terms.stayFrom < today ? today : terms.stayFrom;
  const example = exampleBooking(terms);
  const editHref = editing ? `${hrefs.create}?edit=${editing}` : hrefs.create;

  const submit = async (activate: boolean) => {
    setPending(activate ? "confirm" : "draft");
    await wait(900);
    const reference = savePromotion(propertyId, today, terms, account.name, {
      editing,
      activate,
    });
    setLeaving(true);
    setPromotionDraft(propertyId, null);
    toast({
      title: activate
        ? scheduled
          ? "Promotion scheduled"
          : "Promotion activated"
        : "Draft saved",
      description: activate
        ? scheduled
          ? `${terms.name} starts on ${longDayLabel(terms.bookingFrom)}.`
          : `${terms.name} now applies to eligible new bookings.`
        : `${terms.name} · ${reference} has no effect on quotes yet.`,
      tone: "success",
    });
    router.push(hrefs.detail(reference));
  };

  return (
    <PricingFrame
      crumbs={[
        { label: "Rooms & Inventory", href: hrefs.rooms },
        { label: "Promotions & discounts", href: hrefs.list },
        { label: editing ? "Edit draft" : "Create promotion", href: editHref },
        { label: "Review" },
      ]}
      title="Review promotion"
      description="Confirm the promotion details before making it available for eligible new bookings."
    >
      <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">Promotion summary</h2>
          <SummaryRows
            className="mt-2"
            rows={[
              { label: "Promotion", value: terms.name },
              {
                label: "Discount",
                value: `${terms.discount}% off accommodation`,
              },
              { label: "Funding", value: "Property-funded" },
              {
                label: "Eligible room types",
                value: typeNames(terms.roomTypeIds).join(", "),
              },
              {
                label: "Booking dates (inclusive)",
                value: fullWindowLabel(terms.bookingFrom, terms.bookingTo),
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
              { label: "Applies to", value: "Direct + Marketplace" },
              {
                label: "Status after confirmation",
                value: scheduled ? (
                  <Pill tone="blue">
                    Scheduled · starts {longDayLabel(terms.bookingFrom)}
                  </Pill>
                ) : (
                  <Pill tone="green">Active immediately</Pill>
                ),
              },
            ]}
          />
          <div className="mt-3 flex justify-end">
            <Link href={editHref} className={linkClasses}>
              Edit details
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>
        <DiscountPreview
          typeName={typeList.find((type) => type.id === typeId)?.name}
          night={night}
          rate={typeId ? context.rateFor(typeId, night) : 0}
          discount={terms.discount}
          discountLabel={`${terms.discount}% promotion discount`}
        >
          <p className="mt-3 text-xs text-ink-muted">
            Only the highest eligible discount applies each night.
          </p>
          <p className="mt-4 text-[13px] font-bold text-ink">
            Validation checks
          </p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {["Dates valid", "Offers valid", "Discount valid"].map((item) => (
              <li
                key={item}
                className="inline-flex h-6 items-center gap-1 rounded-full bg-success-50 px-2.5 text-[11px] font-semibold text-success"
              >
                <Check
                  className="size-3"
                  strokeWidth={2.5}
                  aria-hidden="true"
                />
                {item}
              </li>
            ))}
          </ul>
          <Note
            tone="info"
            title="Previously agreed prices are protected"
            className="mt-4"
          >
            <p>Confirmed bookings and valid holds keep their prices.</p>
            <p>Direct and Marketplace use the same eligibility.</p>
          </Note>
        </DiscountPreview>
      </div>

      <Note
        tone="info"
        title="Booking and stay dates are checked separately"
        className="mt-4"
      >
        <p>
          A guest who books on {dayLabel(example.booking)}, checks in on{" "}
          {dayLabel(example.checkIn)} and checks out on{" "}
          {dayLabel(example.checkOut)} can qualify if all other booking rules
          are met.
        </p>
        <p>
          Both windows include their start and end dates in the property&apos;s
          local time.
        </p>
      </Note>

      <section className={cn(cardClasses, "mt-4")}>
        <h2 className="text-lg font-bold text-ink">
          {scheduled ? "Confirm schedule" : "Confirm activation"}
        </h2>
        <p className="mt-1 text-[13px] text-ink-muted">
          {scheduled
            ? `The promotion will start on ${longDayLabel(terms.bookingFrom)} in the property's local time.`
            : "The promotion will become available immediately for eligible new bookings."}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-ink-muted">
            A saved draft has no effect on quotes.
          </p>
          <div className="flex flex-wrap gap-3">
            <ModalButton
              tone="secondary"
              pending={pending === "draft"}
              disabled={pending !== null}
              onClick={() => submit(false)}
            >
              Save draft
            </ModalButton>
            <ModalButton
              pending={pending === "confirm"}
              disabled={pending !== null}
              onClick={() => submit(true)}
              className="min-w-[170px]"
            >
              {scheduled ? "Schedule promotion" : "Activate promotion"}
            </ModalButton>
          </div>
        </div>
      </section>
    </PricingFrame>
  );
}
