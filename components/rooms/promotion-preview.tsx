"use client";

import { useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import {
  channelTitles,
  datesBetween,
  effectiveMinimum,
  nightsList,
  nightsWord,
  seasonAnchor,
  type Channel,
} from "@/lib/data/pricing-records";
import {
  discountOn,
  eligibleOnNight,
  promotionsForBooking,
  versionAt,
} from "@/lib/data/promotion-records";
import {
  dayLabel,
  joinAnd,
  nightCount,
  shiftDay,
} from "@/lib/data/restriction-records";
import { formatNaira } from "@/lib/data/room-rates";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import { cn } from "@/lib/utils/cn";
import { parseDateKey, toDateKey } from "@/lib/utils/dates";
import { DateField } from "../reservations/new/date-field";
import { Menu } from "../ui/menu";
import { PageSpinner } from "../ui/page-spinner";
import { SelectMenu } from "../ui/select-menu";
import { focusRing } from "../maintenance/maintenance-parts";
import { useBookingRules } from "./booking-rules";
import { PricingFrame, TableHead, cellClasses } from "./pricing-parts";
import { promotionHrefs, usePromotionContext } from "./promotion-parts";
import { primaryButton } from "./room-parts";
import { Note, Pill, cardClasses } from "./type-parts";

type Props = {
  propertyId: string;
  roomTypes: ApprovedRoomType[];
  promotionRef?: string;
};

export function PromotionPreview(props: Props) {
  const context = usePromotionContext(props.propertyId, props.roomTypes);
  if (!context.today) return <PageSpinner />;
  return <Preview {...props} context={context} today={context.today} />;
}

function Preview({
  propertyId,
  promotionRef,
  context,
  today,
}: Props & {
  context: ReturnType<typeof usePromotionContext>;
  today: string;
}) {
  const { typeList, promotions, pricing, rateFor } = context;
  const rules = useBookingRules(propertyId);
  const hrefs = promotionHrefs(propertyId);
  const fieldsRef = useRef<HTMLDivElement>(null);

  const [initial] = useState(() => {
    const source = promotions.find((item) => item.reference === promotionRef);
    if (source) {
      const terms = versionAt(source, today).terms;
      const booking = terms.bookingFrom > today ? terms.bookingFrom : today;
      const checkIn = terms.stayFrom > booking ? terms.stayFrom : booking;
      return {
        typeId: terms.roomTypeIds[0],
        booking,
        checkIn,
        checkOut: shiftDay(checkIn, Math.max(terms.minNights ?? 1, 2)),
      };
    }
    const friday = seasonAnchor(today);
    return {
      typeId:
        typeList.find((type) => type.id === "deluxe-room")?.id ??
        typeList[0]?.id ??
        "",
      booking: today,
      checkIn: shiftDay(friday, -1),
      checkOut: shiftDay(friday, 3),
    };
  });
  const [typeId, setTypeId] = useState(initial.typeId);
  const [booking, setBooking] = useState(initial.booking);
  const [checkIn, setCheckIn] = useState(initial.checkIn);
  const [checkOut, setCheckOut] = useState(initial.checkOut);
  const [channel, setChannel] = useState<Channel>("marketplace");

  const typeName = typeList.find((type) => type.id === typeId)?.name ?? "Room";
  const nights = datesBetween(checkIn, checkOut);
  const count = nights.length;
  const rule = rules[channel];
  const minimum = effectiveMinimum(
    pricing.minimums.filter((item) => item.roomTypeId === typeId),
    pricing.overrides.filter((item) => item.roomTypeId === typeId),
    checkIn,
    channel,
  );
  const ahead = nightCount(booking, checkIn);
  const failure =
    count > 30
      ? "Preview up to 30 nights at a time."
      : checkIn === booking && !rule.sameDay
        ? `Same-day arrivals aren't allowed for ${channelTitles[channel]} bookings.`
        : ahead > rule.latestDays
          ? `${channelTitles[channel]} bookings can be made up to ${rule.latestDays} days ahead. Check-in on ${dayLabel(checkIn)} is ${ahead} days after the booking date.`
          : count < minimum.nights
            ? `${typeName} arrivals on ${dayLabel(checkIn)} via ${channelTitles[channel]} require at least ${minimum.nights} consecutive nights. The selected stay is ${nightsWord(count)}.`
            : null;

  const relevant = promotionsForBooking(promotions, booking, typeId);
  const lines = nights.map((night) => {
    const rate = rateFor(typeId, night);
    const eligible = relevant.filter(({ terms }) =>
      eligibleOnNight(terms, night, count),
    );
    const best = [...eligible].sort(
      (a, b) => b.terms.discount - a.terms.discount,
    )[0];
    const saving = best ? discountOn(rate, best.terms.discount) : 0;
    return { night, rate, eligible, best, saving };
  });
  const before = lines.reduce((sum, line) => sum + line.rate, 0);
  const savings = lines.reduce((sum, line) => sum + line.saving, 0);

  const summary = (() => {
    const parts: string[] = [];
    const met = relevant.filter(
      ({ terms }) =>
        terms.minNights &&
        count >= terms.minNights &&
        lines.some((line) =>
          line.eligible.some((item) => item.terms === terms),
        ),
    );
    if (met.length)
      parts.push(
        `The ${count}-night stay meets the minimum for ${joinAnd(met.map(({ terms }) => terms.name))}.`,
      );
    for (const { terms, promotion } of relevant) {
      const applied = lines
        .filter(
          (line) => line.best?.promotion.reference === promotion.reference,
        )
        .map((line) => line.night);
      if (applied.length && applied.length < count)
        parts.push(
          `${terms.name}'s ${terms.discount}% discount applies only on ${nightsList(applied)}.`,
        );
      if (terms.minNights && count < terms.minNights)
        parts.push(
          `${terms.name} needs at least ${terms.minNights} consecutive nights.`,
        );
    }
    if (!savings)
      parts.push(
        "No promotion applies to this stay. The applicable nightly rate is charged.",
      );
    return parts.join(" ");
  })();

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
          : "See which promotions apply and how much they save on a sample booking."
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
          <Menu
            floating
            align="end"
            triggerLabel={`Booking source: ${channelTitles[channel]}`}
            triggerClassName={cn(
              "inline-flex items-center gap-1 rounded text-[13px] font-semibold text-brand-600 hover:text-brand-700",
              focusRing,
            )}
            panelClassName="w-[200px] p-1"
            trigger={(open) => (
              <>
                Booking source · {channelTitles[channel]}
                <ChevronDown
                  className={cn(
                    "size-3.5 transition-transform",
                    open && "rotate-180",
                  )}
                  aria-hidden="true"
                />
              </>
            )}
          >
            {(close) => (
              <>
                {(["direct", "marketplace"] as Channel[]).map((item) => (
                  <button
                    key={item}
                    type="button"
                    role="menuitemradio"
                    aria-checked={channel === item}
                    onClick={() => {
                      setChannel(item);
                      close();
                    }}
                    className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-[13px] text-ink hover:bg-canvas focus-visible:bg-canvas focus-visible:outline-none"
                  >
                    {channelTitles[item]}
                    {channel === item ? (
                      <Check
                        className="size-4 text-brand-600"
                        aria-hidden="true"
                      />
                    ) : null}
                  </button>
                ))}
              </>
            )}
          </Menu>
        </div>
        <div
          ref={fieldsRef}
          className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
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
              options={typeList.map((type) => ({
                value: type.id,
                label: type.name,
              }))}
              onChange={setTypeId}
              className="[&>button]:h-10"
            />
          </div>
        </div>
      </section>

      {failure ? (
        <>
          <Note tone="warning" title="Booking rule not met" className="mt-4">
            {failure}
          </Note>
          <section className={cn(cardClasses, "mt-4")}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-ink">
                  Promotion eligibility
                </h2>
                <p className="text-xs text-ink-muted">
                  A stay can meet a promotion&apos;s conditions and still fail a
                  mandatory booking rule.
                </p>
              </div>
              <p className="text-[13px] font-semibold text-brand-600">
                Same promotion eligibility for Direct and Marketplace
              </p>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-[13px]">
                <TableHead
                  columns={[
                    "Promotion",
                    "Discount",
                    "Condition",
                    "Eligibility",
                  ]}
                />
                <tbody>
                  {relevant.map(({ promotion, terms }) => {
                    const inWindow = nights.some(
                      (night) =>
                        night >= terms.stayFrom && night <= terms.stayTo,
                    );
                    const meets = count >= (terms.minNights ?? 1);
                    return (
                      <tr
                        key={promotion.reference}
                        className="border-b border-line"
                      >
                        <td className={cn(cellClasses, "font-bold text-ink")}>
                          {terms.name}
                        </td>
                        <td className={cn(cellClasses, "text-ink")}>
                          {terms.discount}%
                        </td>
                        <td className={cn(cellClasses, "text-ink")}>
                          {terms.minNights
                            ? `Minimum ${terms.minNights} consecutive nights`
                            : "No minimum stay"}
                        </td>
                        <td className={cellClasses}>
                          {!inWindow ? (
                            <Pill tone="gray">Outside stay nights</Pill>
                          ) : meets ? (
                            <Pill tone="green">Conditions met</Pill>
                          ) : (
                            <Pill tone="amber">Minimum not met</Pill>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {relevant.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-3 py-8 text-center text-[13px] text-ink-muted"
                      >
                        No promotion is open for {typeName} on this booking
                        date.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-[13px] font-semibold text-ink">
              This stay can&apos;t be booked, so no quote is available. The
              preview never holds inventory.
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Extend the stay or choose another arrival date, then recheck
              booking rules, availability and price.
            </p>
          </section>
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={() => {
                fieldsRef.current?.scrollIntoView({
                  behavior: "smooth",
                  block: "center",
                });
                fieldsRef.current
                  ?.querySelectorAll<HTMLButtonElement>("button")[2]
                  ?.focus();
              }}
              className={cn(
                primaryButton,
                "h-10 min-w-[160px] px-4 text-[13px]",
              )}
            >
              Edit preview dates
            </button>
          </div>
        </>
      ) : (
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
              <table className="w-full min-w-[820px] text-left text-[13px]">
                <TableHead
                  alignLast
                  columns={[
                    "Stay night",
                    "Applicable nightly rate",
                    "Eligible promotions",
                    "Applied discount",
                    "Savings",
                    "Discounted rate",
                  ]}
                />
                <tbody>
                  {lines.map((line) => (
                    <tr key={line.night} className="border-b border-line">
                      <td className={cn(cellClasses, "font-bold text-ink")}>
                        {dayLabel(line.night)}
                      </td>
                      <td className={cn(cellClasses, "font-semibold text-ink")}>
                        {formatNaira(line.rate)}
                      </td>
                      <td className={cn(cellClasses, "text-ink")}>
                        {line.eligible.length
                          ? line.eligible
                              .map(
                                ({ terms }) =>
                                  `${terms.name} ${terms.discount}%`,
                              )
                              .join(" · ")
                          : "None"}
                      </td>
                      <td className={cellClasses}>
                        {line.best ? (
                          <span className="flex items-center gap-2 text-ink">
                            <Pill tone="green">
                              {line.best.terms.discount}%
                            </Pill>
                            {line.best.terms.name}
                          </span>
                        ) : (
                          <span className="text-ink-muted">—</span>
                        )}
                      </td>
                      <td className={cn(cellClasses, "text-ink")}>
                        {line.saving ? formatNaira(line.saving) : "—"}
                      </td>
                      <td
                        className={cn(
                          cellClasses,
                          "text-right font-bold text-ink",
                        )}
                      >
                        {formatNaira(line.rate - line.saving)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-ink-muted">{summary}</p>
          </section>

          <section className={cn(cardClasses, "mt-4")}>
            <h2 className="text-lg font-bold text-ink">
              Accommodation subtotal
            </h2>
            <dl className="mt-3 grid gap-4 sm:grid-cols-3">
              <div>
                <dt className="text-xs text-ink-muted">Before discounts</dt>
                <dd className="mt-1 text-2xl font-bold text-ink">
                  {formatNaira(before)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Total savings</dt>
                <dd className="mt-1 text-2xl font-bold text-success">
                  {formatNaira(savings)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">After discounts</dt>
                <dd className="mt-1 text-2xl font-bold text-success">
                  {formatNaira(before - savings)}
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
      )}
    </PricingFrame>
  );
}
