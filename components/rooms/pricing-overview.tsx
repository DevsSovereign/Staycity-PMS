"use client";

import { ArrowRight, BedDouble, ChevronRight, Info } from "lucide-react";
import Link from "next/link";
import {
  currentStandard,
  nextStandard,
  overrideStatus,
  specialStatus,
  standardMinimum,
  nightsWord,
} from "@/lib/data/pricing-records";
import {
  formatCutOff,
  type BookingRestrictions,
} from "@/lib/data/property-setup";
import { dayLabel } from "@/lib/data/restriction-records";
import { formatNaira, getVerifiedRate } from "@/lib/data/room-rates";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import { usePricing } from "@/lib/rooms/pricing-store";
import {
  completeRegistration,
  resetRegistration,
  useAllRooms,
  useSetupComplete,
  useToday,
} from "@/lib/rooms/registration-store";
import { useRoomTypeList } from "@/lib/rooms/room-type-store";
import type { BookingRules } from "@/lib/rooms/pricing-store";
import { cn } from "@/lib/utils/cn";
import { PageSpinner } from "../ui/page-spinner";
import { useBookingRules } from "./booking-rules";
import { RateProposal } from "./rate-proposal";
import { RatesRestrictions } from "./rates-restrictions";
import {
  RecordPill,
  TableHead,
  cellClasses,
  pricingHrefs,
} from "./pricing-parts";
import { SetupToggle } from "./rooms-overview";
import { TypePricing } from "./type-pricing";
import {
  Breadcrumb,
  SummaryRows,
  cardClasses,
  linkClasses,
} from "./type-parts";

type Props = { propertyId: string; roomTypes: ApprovedRoomType[] };

function Toggle({ propertyId, roomTypes, done }: Props & { done: boolean }) {
  return (
    <SetupToggle
      complete={done}
      onSetup={() => resetRegistration(propertyId)}
      onComplete={() => completeRegistration(propertyId, roomTypes)}
    />
  );
}

export function RatesRoute({ propertyId, roomTypes }: Props) {
  const done = useSetupComplete(propertyId, roomTypes);
  return (
    <>
      {done ? (
        <PricingOverview propertyId={propertyId} roomTypes={roomTypes} />
      ) : (
        <RatesRestrictions propertyId={propertyId} roomTypes={roomTypes} />
      )}
      <Toggle propertyId={propertyId} roomTypes={roomTypes} done={done} />
    </>
  );
}

export function TypePricingRoute({
  propertyId,
  roomTypes,
  roomTypeId,
}: Props & { roomTypeId: string }) {
  const done = useSetupComplete(propertyId, roomTypes);
  const approved = roomTypes.find((type) => type.id === roomTypeId);
  return (
    <>
      {done || !approved ? (
        <TypePricing
          propertyId={propertyId}
          roomTypes={roomTypes}
          roomTypeId={roomTypeId}
        />
      ) : (
        <RateProposal propertyId={propertyId} roomType={approved} />
      )}
      <Toggle propertyId={propertyId} roomTypes={roomTypes} done={done} />
    </>
  );
}

const columns = [
  "Room type",
  "Standard nightly rate",
  "Minimum stay",
  "Pricing status",
  "Next rate change",
  "Special rates",
  "Action",
];

function LinkCard({
  title,
  text,
  action,
  href,
  children,
}: {
  title: string;
  text: string;
  action: string;
  href: string;
  children?: React.ReactNode;
}) {
  return (
    <section className={cn(cardClasses, "flex flex-col")}>
      <h2 className="text-lg font-bold text-ink">{title}</h2>
      <p className="mt-0.5 text-[13px] text-ink-muted">{text}</p>
      <div className="flex-1">{children}</div>
      <Link href={href} className={cn(linkClasses, "mt-4 self-end")}>
        {action}
        <ArrowRight className="size-3.5" aria-hidden="true" />
      </Link>
    </section>
  );
}

function perChannel(
  rules: BookingRules,
  format: (rule: BookingRestrictions) => string,
) {
  const direct = format(rules.direct);
  const marketplace = format(rules.marketplace);
  if (direct === marketplace) return direct;
  return (
    <span className="flex flex-col items-end gap-0.5">
      <span>Direct · {direct}</span>
      <span>Marketplace · {marketplace}</span>
    </span>
  );
}

function PricingOverview({ propertyId, roomTypes }: Props) {
  const today = useToday();
  const pricing = usePricing(propertyId);
  const rooms = useAllRooms(propertyId);
  const typeList = useRoomTypeList(propertyId, roomTypes);
  const rules = useBookingRules(propertyId);
  if (!today) return <PageSpinner />;
  const roomsHref = `/properties/${propertyId}/rooms`;

  const rows = typeList.map((type) => {
    const standards = pricing.standards.filter(
      (item) => item.roomTypeId === type.id,
    );
    const minimums = pricing.minimums.filter(
      (item) => item.roomTypeId === type.id,
    );
    const specials = pricing.specials.filter(
      (item) => item.roomTypeId === type.id,
    );
    const direct = standardMinimum(minimums, today, "direct")?.nights ?? 1;
    const marketplace =
      standardMinimum(minimums, today, "marketplace")?.nights ?? 1;
    const statuses = specials.map((item) => specialStatus(item, today));
    const scheduled = statuses.filter((item) => item === "scheduled").length;
    const active = statuses.filter((item) => item === "effective").length;
    return {
      type,
      registered: rooms.filter(
        (room) => room.roomTypeId === type.id && !room.retired,
      ).length,
      rate:
        currentStandard(standards, today)?.amount ?? getVerifiedRate(type.id),
      next: nextStandard(standards, today),
      minimum:
        direct === marketplace
          ? nightsWord(direct)
          : `Direct ${direct} · Marketplace ${marketplace}`,
      specials:
        [
          active ? `${active} active` : "",
          scheduled ? `${scheduled} scheduled` : "",
        ]
          .filter(Boolean)
          .join(" · ") || "None",
    };
  });

  const scheduledSpecials = pricing.specials.filter(
    (item) => specialStatus(item, today) === "scheduled",
  ).length;
  const liveOverrides = pricing.overrides.filter((item) =>
    ["scheduled", "effective"].includes(overrideStatus(item, today)),
  ).length;

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb
        separator="slash"
        items={[
          { label: "Rooms & Inventory", href: roomsHref },
          { label: "Rates & restrictions" },
        ]}
      />
      <header className="mt-2">
        <h1 className="text-heading font-bold text-ink">
          Rates &amp; restrictions
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Manage standard rates, date-specific prices and booking rules.
        </p>
      </header>

      <section className={cn(cardClasses, "mt-5")}>
        <h2 className="text-xl font-bold text-ink">Room type pricing</h2>
        <p className="mt-0.5 text-[13px] text-ink-muted">
          Current standard rates in NGN per room, per night.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-[13px]">
            <TableHead columns={columns} />
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.type.id}
                  className="border-b border-line last:border-b-0"
                >
                  <td className={cellClasses}>
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                        <BedDouble
                          className="size-4"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-ink">{row.type.name}</p>
                        <p className="text-[11px] text-ink-muted">
                          {row.registered} registered{" "}
                          {row.registered === 1 ? "room" : "rooms"}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className={cn(cellClasses, "font-bold text-ink")}>
                    {formatNaira(row.rate)}
                  </td>
                  <td className={cn(cellClasses, "text-ink")}>{row.minimum}</td>
                  <td className={cellClasses}>
                    <RecordPill status="effective" />
                  </td>
                  <td className={cn(cellClasses, "text-ink")}>
                    {row.next
                      ? `${dayLabel(row.next.from)} · ${formatNaira(row.next.amount)}`
                      : "—"}
                  </td>
                  <td
                    className={cn(
                      cellClasses,
                      row.specials === "None" ? "text-ink-muted" : "text-ink",
                    )}
                  >
                    {row.specials}
                  </td>
                  <td className={cellClasses}>
                    <Link
                      href={pricingHrefs(propertyId, row.type.id).type}
                      aria-label={`Manage ${row.type.name} pricing`}
                      className={linkClasses}
                    >
                      Manage
                      <ChevronRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-brand-50 px-3.5 py-3 text-[13px] text-ink">
          <Info
            className="size-4 shrink-0 text-brand-600"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span className="font-semibold text-brand-600">One shared rate</span>
          The same standard and special rates apply to Direct and Marketplace
          bookings.
        </p>
      </section>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <LinkCard
          title="Booking restrictions"
          text="Property-level booking rules."
          action="Manage booking restrictions"
          href={`${roomsHref}/restrictions`}
        >
          <SummaryRows
            className="mt-2"
            rows={[
              {
                label: "Same-day booking",
                value: perChannel(rules, (rule) =>
                  rule.sameDay
                    ? `On · before ${formatCutOff(rule.cutOff)} WAT`
                    : "Off",
                ),
              },
              {
                label: "Advance booking window",
                value: perChannel(
                  rules,
                  (rule) => `${rule.latestDays} days ahead`,
                ),
              },
            ]}
          />
        </LinkCard>
        <section className={cn(cardClasses, "flex flex-col")}>
          <h2 className="text-lg font-bold text-ink">
            Special rates &amp; minimum-stay overrides
          </h2>
          <p className="mt-0.5 text-[13px] text-ink-muted">
            Temporary prices and date-specific minimum stays.
          </p>
          <SummaryRows
            className="mt-2 flex-1"
            rows={[
              { label: "Scheduled special rates", value: scheduledSpecials },
              { label: "Minimum-stay overrides", value: liveOverrides },
            ]}
          />
          <p className="mt-4 self-end text-[13px] text-ink-muted">
            Choose Manage on a room type above.
          </p>
        </section>
        <LinkCard
          title="Rate calendar"
          text="See the effective nightly price and what determines it."
          action="View rate calendar"
          href={`${roomsHref}/rates/calendar`}
        />
        <LinkCard
          title="Promotions & discounts"
          text="Manage property-funded offers and discounts."
          action="View promotions"
          href={`${roomsHref}/promotions`}
        />
      </div>

      <p className="mt-4 text-xs text-ink-muted">
        Additional property charges and platform fees are separate from
        accommodation rates.
      </p>
    </div>
  );
}
