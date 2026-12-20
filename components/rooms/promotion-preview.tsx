"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { errorMessage } from "@/lib/api/errors";
import {
  promotionTerms,
  rateKeys,
  ratesApi,
  type Promotion,
  type QuoteInput,
} from "@/lib/api/rates";
import { cn } from "@/lib/utils/cn";
import { parseDateKey, toDateKey } from "@/lib/utils/dates";
import { DateField } from "../reservations/new/date-field";
import { PageSpinner } from "../ui/page-spinner";
import { SelectMenu } from "../ui/select-menu";
import {
  Loading,
  PricingFrame,
  TableHead,
  cellClasses,
  dayLabel,
  formatMoney,
  nightCount,
  nightsWord,
  offerName,
  shiftDay,
  useOffers,
  useToday,
} from "./pricing-parts";
import { promotionLinks, usePromotion } from "./promotion-list";
import { Note, Pill, cardClasses } from "./type-parts";

export function PromotionPreview({ promotionId }: { promotionId?: string }) {
  const today = useToday();
  const offers = useOffers();
  const promotion = usePromotion(promotionId);
  const queries = promotionId ? [offers, promotion] : [offers];
  return (
    <Loading queries={queries}>
      {() =>
        today ? (
          <Preview
            today={today}
            promotion={promotion.data}
            offerIds={(offers.data ?? []).map((offer) => offer.id)}
          />
        ) : null
      }
    </Loading>
  );
}

function initialStay(
  today: string,
  offerIds: string[],
  promotion: Promotion | undefined,
) {
  if (promotion) {
    const terms = promotionTerms(promotion);
    const booking =
      terms.bookingStartDate > today ? terms.bookingStartDate : today;
    const checkIn =
      terms.stayStartDate > booking ? terms.stayStartDate : booking;
    return {
      typeId: terms.offerIds[0] ?? offerIds[0] ?? "",
      booking,
      checkIn,
      checkOut: shiftDay(checkIn, Math.max(terms.minimumNights ?? 1, 2)),
    };
  }
  return {
    typeId: offerIds[0] ?? "",
    booking: today,
    checkIn: shiftDay(today, 1),
    checkOut: shiftDay(today, 3),
  };
}

function Preview({
  today,
  promotion,
  offerIds,
}: {
  today: string;
  promotion: Promotion | undefined;
  offerIds: string[];
}) {
  const { propertyId, routeKey } = useWorkspace();
  const offers = useOffers();
  const hrefs = promotionLinks(routeKey);
  const [initial] = useState(() => initialStay(today, offerIds, promotion));
  const [typeId, setTypeId] = useState(initial.typeId);
  const [booking, setBooking] = useState(initial.booking);
  const [checkIn, setCheckIn] = useState(initial.checkIn);
  const [checkOut, setCheckOut] = useState(initial.checkOut);

  const offer = offers.data?.find((item) => item.id === typeId);
  const typeName = offer ? offerName(offer) : "Room";
  const count = nightCount(checkIn, checkOut);
  const input: QuoteInput = {
    offerId: typeId,
    checkInDate: checkIn,
    checkOutDate: checkOut,
    quantity: 1,
    bookedAt: booking === today ? null : `${booking}T12:00:00.000Z`,
  };
  const quote = useQuery({
    queryKey: rateKeys.quote(propertyId, input),
    queryFn: () => ratesApi.quote(propertyId, input),
    enabled: Boolean(typeId),
    retry: false,
  });
  const currency = quote.data?.currency ?? offer?.currency ?? "NGN";
  const failing = quote.data?.rules.filter((rule) => !rule.passed) ?? [];
  const failure = quote.error
    ? errorMessage(quote.error)
    : quote.data && !quote.data.bookable
      ? failing.map((rule) => rule.message ?? rule.label).join(" ")
      : null;

  const field = (
    label: string,
    value: string,
    min: string,
    onChange: (key: string) => void,
    rangeStart?: string,
  ) => (
    <DateField
      label={label}
      floating
      value={parseDateKey(value)}
      minDate={parseDateKey(min)}
      rangeStart={rangeStart ? parseDateKey(rangeStart) : undefined}
      onChange={(date) => onChange(toDateKey(date))}
      className="sm:w-full"
    />
  );

  return (
    <PricingFrame
      crumbs={[
        { label: "Rooms & Inventory", href: hrefs.rooms },
        { label: "Promotions & discounts", href: hrefs.list },
        { label: "Preview eligibility" },
      ]}
      title="Promotion eligibility preview"
      description={
        failure
          ? "Check booking rules and promotion eligibility for a sample stay."
          : "See which promotion applies and how much it saves on a sample booking."
      }
    >
      <section className={cn(cardClasses, "mt-5")}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-ink">Example booking</h2>
            <p className="text-xs text-ink-muted">
              {typeName} · 1 room · {nightsWord(count)}
            </p>
          </div>
          <p className="text-[13px] font-semibold text-brand-600">
            Same rules for every booking source
          </p>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {field("Booking date", booking, today, (key) => {
            setBooking(key);
            if (checkIn < key) {
              setCheckIn(key);
              if (checkOut <= key) setCheckOut(shiftDay(key, 1));
            }
          })}
          {field("Check-in", checkIn, booking, (key) => {
            setCheckIn(key);
            if (checkOut <= key) setCheckOut(shiftDay(key, 1));
          })}
          {field(
            "Check-out",
            checkOut,
            shiftDay(checkIn, 1),
            setCheckOut,
            checkIn,
          )}
          <div>
            <p className="mb-1.5 text-[13px] font-semibold text-ink">
              Room type
            </p>
            <SelectMenu
              floating
              label="Room type"
              value={typeId}
              options={(offers.data ?? []).map((item) => ({
                value: item.id,
                label: offerName(item),
              }))}
              onChange={setTypeId}
              className="[&>button]:h-10"
            />
          </div>
        </div>
      </section>

      {!typeId ? null : quote.isPending ? (
        <PageSpinner />
      ) : failure !== null ? (
        <>
          <Note tone="warning" title="Booking rule not met" className="mt-4">
            {failure}
          </Note>
          {failing.length ? (
            <section className={cn(cardClasses, "mt-4")}>
              <h2 className="text-lg font-bold text-ink">Rules checked</h2>
              <ul className="mt-3 flex flex-col gap-2">
                {quote.data!.rules.map((rule) => (
                  <li
                    key={rule.key}
                    className="flex items-center justify-between gap-3 text-[13px] text-ink"
                  >
                    {rule.label}
                    <Pill tone={rule.passed ? "green" : "amber"}>
                      {rule.passed ? "Met" : "Not met"}
                    </Pill>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <p className="mt-4 text-[13px] font-semibold text-ink">
            This stay can&apos;t be booked, so no quote is available. The
            preview never holds inventory.
          </p>
        </>
      ) : quote.data ? (
        <>
          <section className={cn(cardClasses, "mt-4")}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-ink">
                  Night-by-night discount
                </h2>
                <p className="text-xs text-ink-muted">
                  Start with the applicable base or special rate. Only the
                  highest eligible discount applies each night.
                </p>
              </div>
              <p className="text-[13px] font-semibold text-brand-600">
                Same promotion eligibility for Direct and Marketplace
              </p>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-[13px]">
                <TableHead
                  alignLast
                  columns={[
                    "Stay night",
                    "Applicable nightly rate",
                    "Applied discount",
                    "Savings",
                    "Discounted rate",
                  ]}
                />
                <tbody>
                  {quote.data.nights.map((line) => (
                    <tr key={line.date} className="border-b border-line">
                      <td className={cn(cellClasses, "font-bold text-ink")}>
                        {dayLabel(line.date)}
                      </td>
                      <td className={cn(cellClasses, "font-semibold text-ink")}>
                        {formatMoney(line.baseAmount, currency)}
                      </td>
                      <td className={cellClasses}>
                        {line.promotion ? (
                          <span className="flex items-center gap-2 text-ink">
                            <Pill tone="green">
                              {line.promotion.discountPercent}%
                            </Pill>
                            {line.promotion.name}
                          </span>
                        ) : (
                          <span className="text-ink-muted">—</span>
                        )}
                      </td>
                      <td className={cn(cellClasses, "text-ink")}>
                        {line.discountAmount
                          ? formatMoney(line.discountAmount, currency)
                          : "—"}
                      </td>
                      <td
                        className={cn(
                          cellClasses,
                          "text-right font-bold text-ink",
                        )}
                      >
                        {formatMoney(line.amount, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {quote.data.discountTotal === 0 ? (
              <p className="mt-3 text-xs text-ink-muted">
                No promotion applies to this stay. The applicable nightly rate
                is charged.
              </p>
            ) : null}
          </section>

          <section className={cn(cardClasses, "mt-4")}>
            <h2 className="text-lg font-bold text-ink">
              Accommodation subtotal
            </h2>
            <dl className="mt-3 grid gap-4 sm:grid-cols-3">
              <div>
                <dt className="text-xs text-ink-muted">Before discounts</dt>
                <dd className="mt-1 text-2xl font-bold text-ink">
                  {formatMoney(quote.data.baseTotal, currency)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Total savings</dt>
                <dd className="mt-1 text-2xl font-bold text-success">
                  {formatMoney(quote.data.discountTotal, currency)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">After discounts</dt>
                <dd className="mt-1 text-2xl font-bold text-success">
                  {formatMoney(quote.data.total, currency)}
                </dd>
              </div>
            </dl>
            <div className="mt-4 border-t border-line pt-3 text-xs text-ink-muted">
              <p>
                Accommodation only. Fees, taxes, deposits and unrelated services
                are excluded.
              </p>
              <p>
                Availability and booking restrictions still apply. This preview
                creates no hold or reservation.
              </p>
            </div>
          </section>
        </>
      ) : null}
    </PricingFrame>
  );
}
