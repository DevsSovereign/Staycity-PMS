"use client";

import { useMutation } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { promotionTerms, ratesApi } from "@/lib/api/rates";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { FormAlert } from "../ui/form-alert";
import { ModalButton } from "../ui/modal";
import {
  Loading,
  NotFound,
  PricingFrame,
  dayLabel,
  longDayLabel,
  shiftDay,
  useRefreshPricing,
  useToday,
} from "./pricing-parts";
import { DiscountPreview, exampleNight } from "./promotion-form";
import {
  minNightsLabel,
  promotionLinks,
  usePromotion,
  usePromotionOffers,
  windowText,
} from "./promotion-list";
import {
  Note,
  Pill,
  SummaryRows,
  cardClasses,
  linkClasses,
} from "./type-parts";

export function PromotionReview({ promotionId }: { promotionId?: string }) {
  const router = useRouter();
  const { propertyId, routeKey, can } = useWorkspace();
  const today = useToday();
  const promotion = usePromotion(promotionId);
  const { names } = usePromotionOffers();
  const refresh = useRefreshPricing();
  const hrefs = promotionLinks(routeKey);

  const publish = useMutation({
    mutationFn: () => ratesApi.publishPromotion(propertyId, promotionId!),
    onSuccess: async (published) => {
      await refresh();
      const terms = promotion.data ? promotionTerms(promotion.data) : null;
      const scheduled =
        published?.status === "SCHEDULED" ||
        Boolean(terms && today && terms.bookingStartDate > today);
      toast({
        title: scheduled ? "Promotion scheduled" : "Promotion published",
        description: terms
          ? scheduled
            ? `${terms.name} starts on ${longDayLabel(terms.bookingStartDate)}.`
            : `${terms.name} now applies to eligible new bookings.`
          : undefined,
        tone: "success",
      });
      router.push(hrefs.detail(promotionId!));
    },
  });

  if (!promotionId)
    return (
      <NotFound
        title="Nothing to review"
        text="Create or edit a promotion to review it before it goes live."
        href={hrefs.create}
        label="Create promotion"
      />
    );

  return (
    <Loading queries={[promotion]}>
      {() => {
        if (!today) return null;
        const data = promotion.data!;
        if (data.status !== "DRAFT")
          return (
            <NotFound
              title="Nothing to review"
              text="This promotion has already been published."
              href={hrefs.detail(data.id)}
              label="View promotion"
            />
          );
        const terms = promotionTerms(data);
        const scheduled = terms.bookingStartDate > today;
        const editHref = hrefs.editDraft(data.id);
        const booking =
          terms.bookingStartDate > today ? terms.bookingStartDate : today;
        const checkIn =
          terms.stayStartDate > booking ? terms.stayStartDate : booking;
        const checkOut = shiftDay(
          checkIn,
          Math.max(terms.minimumNights ?? 1, 1),
        );

        return (
          <PricingFrame
            crumbs={[
              { label: "Rooms & Inventory", href: hrefs.rooms },
              { label: "Promotions & discounts", href: hrefs.list },
              { label: "Edit draft", href: editHref },
              { label: "Review" },
            ]}
            title="Review promotion"
            description="Confirm the promotion details before making it available for eligible new bookings."
          >
            <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
              <section className={cardClasses}>
                <h2 className="text-lg font-bold text-ink">
                  Promotion summary
                </h2>
                <SummaryRows
                  className="mt-2"
                  rows={[
                    { label: "Promotion", value: terms.name },
                    {
                      label: "Discount",
                      value: `${terms.discountPercent}% off accommodation`,
                    },
                    { label: "Funding", value: "Property-funded" },
                    {
                      label: "Eligible room types",
                      value: names(terms.offerIds, data).join(", "),
                    },
                    {
                      label: "Booking dates (inclusive)",
                      value: windowText(
                        terms.bookingStartDate,
                        terms.bookingEndDate,
                      ),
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
                    { label: "Applies to", value: "Direct + Marketplace" },
                    {
                      label: "Status after publishing",
                      value: scheduled ? (
                        <Pill tone="blue">
                          Scheduled · starts{" "}
                          {longDayLabel(terms.bookingStartDate)}
                        </Pill>
                      ) : (
                        <Pill tone="green">Active immediately</Pill>
                      ),
                    },
                  ]}
                />
                {can("inventory.write") ? (
                  <div className="mt-3 flex justify-end">
                    <Link href={editHref} className={linkClasses}>
                      Edit details
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                ) : null}
              </section>
              <DiscountPreview
                offerId={terms.offerIds[0]}
                night={exampleNight(
                  terms.stayStartDate,
                  terms.stayEndDate,
                  today,
                )}
                discount={terms.discountPercent}
                discountLabel={`${terms.discountPercent}% promotion discount`}
              >
                <p className="mt-3 text-xs text-ink-muted">
                  Only the highest eligible discount applies each night.
                </p>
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
                A guest who books on {dayLabel(booking)}, checks in on{" "}
                {dayLabel(checkIn)} and checks out on {dayLabel(checkOut)} can
                qualify if all other booking rules are met.
              </p>
              <p>
                Both windows include their start and end dates in the
                property&apos;s local time.
              </p>
            </Note>

            <section className={cn(cardClasses, "mt-4")}>
              <h2 className="text-lg font-bold text-ink">
                {scheduled ? "Confirm schedule" : "Confirm activation"}
              </h2>
              <p className="mt-1 text-[13px] text-ink-muted">
                {scheduled
                  ? `The promotion will start on ${longDayLabel(terms.bookingStartDate)} in the property's local time.`
                  : "The promotion will become available immediately for eligible new bookings."}
              </p>
              <FormAlert error={publish.error} className="mt-4" />
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-ink-muted">
                  A draft has no effect on quotes until it is published.
                </p>
                <div className="flex flex-wrap gap-3">
                  <ModalButton
                    tone="secondary"
                    disabled={publish.isPending}
                    onClick={() => router.push(hrefs.detail(data.id))}
                  >
                    Keep as draft
                  </ModalButton>
                  {can("inventory.write") ? (
                    <ModalButton
                      pending={publish.isPending}
                      onClick={() => publish.mutate()}
                      className="min-w-[170px]"
                    >
                      {scheduled ? "Schedule promotion" : "Activate promotion"}
                    </ModalButton>
                  ) : null}
                </div>
              </div>
            </section>
          </PricingFrame>
        );
      }}
    </Loading>
  );
}
