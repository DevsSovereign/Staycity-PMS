"use client";

import { useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Lock,
} from "lucide-react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Paged } from "@/components/ui/paged";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import type { Offer } from "@/lib/api/inventory";
import {
  availabilityApi,
  availabilityKeys,
  type AvailabilityDay,
  type NightBreakdown,
} from "@/lib/api/rates";
import { reservationKeys, reservationsApi } from "@/lib/api/reservations";
import { humanize } from "@/lib/api/labels";
import {
  isUnitKind,
  offerName,
  useAllBlocks,
  useOffer,
  useOffers,
  useToday,
} from "@/lib/rooms/inventory";
import {
  dayLabel,
  longDayLabel,
  shiftDay,
  stayRange,
} from "@/lib/rooms/format";
import { cn } from "@/lib/utils/cn";
import {
  addDays,
  parseDateKey,
  startOfMonth,
  toDateKey,
} from "@/lib/utils/dates";
import { Calendar } from "../ui/calendar";
import { LoadError } from "../ui/load-error";
import { Menu } from "../ui/menu";
import { PageSpinner } from "../ui/page-spinner";
import { SelectMenu } from "../ui/select-menu";
import { focusRing } from "../maintenance/maintenance-parts";
import { RestrictionBlockModal } from "./restriction-modals";
import { OpeningCalendarNotice } from "./calendar-modals";
import { primaryButton } from "./room-parts";
import {
  Breadcrumb,
  Note,
  Pill,
  SummaryRows,
  cardClasses,
  linkClasses,
} from "./type-parts";
import {
  PageHeader,
  PageShell,
  UnitNotFound,
  offerWords,
  plural,
  unitHrefs,
} from "./unit-parts";

export type SalesChannel = "direct" | "marketplace";

const channelLabels: Record<SalesChannel, string> = {
  direct: "Direct",
  marketplace: "Marketplace",
};

const channelOptions = [
  { value: "direct", label: "Direct sales" },
  { value: "marketplace", label: "Marketplace sales" },
];

function sellableFor(day: AvailabilityDay, channel: SalesChannel) {
  return channel === "direct" ? day.sellableDirect : day.sellableMarketplace;
}

function closedFor(day: AvailabilityDay, channel: SalesChannel) {
  return day.closedTo.includes(channel === "direct" ? "DIRECT" : "MARKETPLACE");
}

function caption(day: AvailabilityDay, channel: SalesChannel) {
  if (closedFor(day, channel)) return "Sales paused";
  if (day.blocked > 0 && sellableFor(day, channel) === 0) return "Blocked";
  if (day.booked > 0 && sellableFor(day, channel) === 0) return "Booked";
  if (day.held > 0 && sellableFor(day, channel) === 0) return "On hold";
  return sellableFor(day, channel) > 0 ? "Available" : "Unavailable";
}

const weekdayShort = new Intl.DateTimeFormat("en-GB", { weekday: "short" });
const monthYear = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
});

function weekTitle(start: Date) {
  const end = addDays(start, 6);
  return start.getMonth() === end.getMonth()
    ? `${start.getDate()}–${end.getDate()} ${monthYear.format(end)}`
    : `${start.getDate()} ${monthYear.format(start).split(" ")[0]} – ${end.getDate()} ${monthYear.format(end)}`;
}

const navButton = cn(
  "flex size-9 items-center justify-center rounded-lg border border-brand-500/50 bg-surface text-brand-600 transition-colors hover:bg-brand-50",
  focusRing,
);

function WeekMenu({
  start,
  today,
  onSelect,
}: {
  start: Date;
  today: Date;
  onSelect: (day: Date) => void;
}) {
  return (
    <Menu
      panelRole="dialog"
      align="end"
      triggerLabel={`Choose week · ${weekTitle(start)}`}
      triggerClassName={(open) =>
        cn(
          "flex h-9 items-center gap-1.5 rounded-lg border bg-surface px-3.5 text-[13px] font-semibold text-brand-600 transition-colors hover:bg-brand-50",
          open ? "border-brand-500" : "border-brand-500/50",
          focusRing,
        )
      }
      panelClassName="w-[296px] p-4"
      trigger={(open) => (
        <>
          <ChevronDown
            className={cn("size-4 transition-transform", open && "rotate-180")}
            aria-hidden="true"
          />
          Week
        </>
      )}
    >
      {(close) => (
        <WeekPanel
          start={start}
          today={today}
          onSelect={(day) => {
            onSelect(day);
            close();
          }}
        />
      )}
    </Menu>
  );
}

function WeekPanel({
  start,
  today,
  onSelect,
}: {
  start: Date;
  today: Date;
  onSelect: (day: Date) => void;
}) {
  const [month, setMonth] = useState(() => startOfMonth(start));
  return (
    <Calendar
      month={month}
      onMonthChange={setMonth}
      start={start}
      end={addDays(start, 6)}
      today={today}
      onSelect={onSelect}
    />
  );
}

export function UnitCalendar({ propertyId }: { propertyId: string }) {
  const today = useToday();
  const offers = useOffers();
  if (offers.error)
    return (
      <LoadError
        error={offers.error}
        onRetry={() => offers.refetch()}
        retrying={offers.isFetching}
      />
    );
  if (!today || !offers.data) return <PageSpinner />;
  return (
    <CalendarView
      propertyId={propertyId}
      today={today}
      allOffers={offers.data.filter((offer) => isUnitKind(offer.kind))}
    />
  );
}

function CalendarView({
  propertyId,
  today,
  allOffers,
}: {
  propertyId: string;
  today: string;
  allOffers: Offer[];
}) {
  const workspace = useWorkspace();
  const [weekStart, setWeekStart] = useState(today);
  const [offerFilter, setOfferFilter] = useState("all");
  const [channel, setChannel] = useState<SalesChannel>("marketplace");
  const [blocking, setBlocking] = useState(false);
  const hrefs = unitHrefs(propertyId);
  const todayDate = parseDateKey(today);
  const start = parseDateKey(weekStart);
  const days = Array.from({ length: 7 }, (_, index) => addDays(start, index));
  const endKey = shiftDay(weekStart, 7);
  const offerId = offerFilter === "all" ? undefined : offerFilter;

  const availability = useQuery({
    queryKey: availabilityKeys.range(
      workspace.propertyId,
      weekStart,
      endKey,
      offerId,
    ),
    queryFn: () =>
      availabilityApi.range(workspace.propertyId, weekStart, endKey, offerId),
  });
  const calendar = useQuery({
    queryKey: reservationKeys.calendar(
      workspace.propertyId,
      weekStart,
      endKey,
      offerId,
    ),
    queryFn: () =>
      reservationsApi.calendar(
        workspace.propertyId,
        weekStart,
        endKey,
        offerId,
      ),
  });
  const blocks = useAllBlocks();

  const unitIds = new Set(allOffers.map((offer) => offer.id));
  const rows = (availability.data ?? []).filter((row) =>
    unitIds.has(row.offerId),
  );
  const kindOf = (id: string) =>
    allOffers.find((offer) => offer.id === id)?.kind;
  const nameOf = (id: string, fallback: string) => {
    const match = allOffers.find((offer) => offer.id === id);
    return match ? offerName(match) : fallback;
  };

  const reservations = (calendar.data?.rows ?? [])
    .filter((row) => unitIds.has(row.offerId))
    .flatMap((row) => row.stays.map((stay) => ({ ...stay, name: row.name })))
    .filter((stay) => stay.from < endKey && stay.until > weekStart)
    .sort((a, b) => a.from.localeCompare(b.from));
  const restrictions = (blocks.data ?? [])
    .filter(
      (block) =>
        (block.status === "ACTIVE" || block.status === "SCHEDULED") &&
        (!block.offerId || unitIds.has(block.offerId)) &&
        (!offerId || !block.offerId || block.offerId === offerId) &&
        block.startDate < endKey &&
        (!block.expectedEndDate || block.expectedEndDate > weekStart),
    )
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  return (
    <PageShell>
      <Breadcrumb
        items={[
          { label: "Rooms & Inventory", href: hrefs.rooms },
          { label: "Availability calendar" },
        ]}
      />
      <PageHeader
        title="Availability calendar"
        description="Review eligible accommodation for each stay night, not current physical occupancy."
        action={
          workspace.can("maintenance.write") ? (
            <button
              type="button"
              onClick={() => setBlocking(true)}
              className={cn(
                primaryButton,
                "h-10 min-w-[160px] px-4 text-[13px]",
              )}
            >
              <CalendarDays
                className="size-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              Block dates
            </button>
          ) : null
        }
      />

      <OpeningCalendarNotice
        onBlockDates={
          workspace.can("maintenance.write")
            ? () => setBlocking(true)
            : undefined
        }
      />

      <section className={cn(cardClasses, "mt-5")}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-ink">{weekTitle(start)}</h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Week view · property time (WAT)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-label="Previous week"
              onClick={() => setWeekStart(toDateKey(addDays(start, -7)))}
              className={navButton}
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next week"
              onClick={() => setWeekStart(toDateKey(addDays(start, 7)))}
              className={navButton}
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setWeekStart(today)}
              className={cn(
                "inline-flex h-9 items-center justify-center rounded-lg border border-brand-500/50 bg-surface px-4 text-[13px] font-semibold text-brand-600 transition-colors hover:bg-brand-50",
                focusRing,
              )}
            >
              Today
            </button>
            <WeekMenu
              start={start}
              today={todayDate}
              onSelect={(day) => setWeekStart(toDateKey(day))}
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <SelectMenu
              label="Unit offer"
              value={offerFilter}
              options={[
                { value: "all", label: "All unit offers" },
                ...allOffers.map((offer) => ({
                  value: offer.id,
                  label: offerName(offer),
                })),
              ]}
              onChange={setOfferFilter}
              className="w-full sm:w-[180px]"
            />
            <SelectMenu
              label="Sales channel"
              value={channel}
              options={channelOptions}
              onChange={(value) => setChannel(value as SalesChannel)}
              className="w-full sm:w-[180px]"
            />
          </div>
          <p className="text-xs font-semibold text-brand-600">
            Select a date to view breakdown
          </p>
        </div>

        <Paged rows={rows} resetKey={offerId}>
          {(pageRows) => (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[860px] table-fixed border-separate border-spacing-0 text-left text-[13px]">
                <colgroup>
                  <col className="w-[200px]" />
                  {days.map((day) => (
                    <col key={day.getTime()} />
                  ))}
                </colgroup>
                <thead>
                  <tr className="bg-canvas text-xs text-ink-muted">
                    <th
                      scope="col"
                      className="rounded-l-lg px-3 py-3 font-semibold"
                    >
                      Accommodation offer
                    </th>
                    {days.map((day, index) => (
                      <th
                        key={day.getTime()}
                        scope="col"
                        className={cn(
                          "px-1 py-2.5 text-center font-normal",
                          index === days.length - 1 && "rounded-r-lg",
                        )}
                      >
                        <span className="block text-[11px]">
                          {weekdayShort.format(day)}
                        </span>
                        <span
                          className={cn(
                            "mt-0.5 block text-[13px] font-bold",
                            toDateKey(day) === today
                              ? "text-brand-600"
                              : "text-ink",
                          )}
                        >
                          {day.getDate()}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {availability.error ? (
                    <tr>
                      <td colSpan={days.length + 1}>
                        <LoadError
                          error={availability.error}
                          onRetry={() => availability.refetch()}
                          retrying={availability.isFetching}
                          className="py-10"
                        />
                      </td>
                    </tr>
                  ) : !availability.data ? (
                    <tr>
                      <td colSpan={days.length + 1}>
                        <PageSpinner />
                      </td>
                    </tr>
                  ) : rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={days.length + 1}
                        className="px-3 py-10 text-center text-[13px] text-ink-muted"
                      >
                        No units are registered for sale yet.
                      </td>
                    </tr>
                  ) : null}
                  {pageRows.map((row) => {
                    const name = nameOf(row.offerId, row.offerName);
                    const kind = kindOf(row.offerId);
                    const registered = row.days[0]?.registered ?? 0;
                    return (
                      <tr key={row.offerId}>
                        <th
                          scope="row"
                          className="px-3 py-2 text-left align-middle font-normal"
                        >
                          <span className="block text-[13px] font-bold text-ink">
                            {name}
                          </span>
                          <span className="mt-0.5 block text-xs text-ink-muted">
                            {kind === "IDENTICAL_UNIT_POOL"
                              ? `${registered} identical units`
                              : "Distinct unit"}
                          </span>
                        </th>
                        {days.map((day) => {
                          const night = toDateKey(day);
                          const cell = row.days.find(
                            (item) => item.date === night,
                          );
                          const past = night < today;
                          const available = cell
                            ? sellableFor(cell, channel)
                            : 0;
                          const text = cell ? caption(cell, channel) : "";
                          const label = `${name}, ${dayLabel(night)}: ${past || !cell ? "no figure" : `${available} available, ${text}`}`;
                          return (
                            <td key={night} className="px-[3px] py-2">
                              {past || !cell ? (
                                <span
                                  aria-label={label}
                                  className="flex h-[58px] items-center justify-center rounded-lg bg-canvas text-sm font-semibold text-ink-placeholder"
                                >
                                  —
                                </span>
                              ) : (
                                <Link
                                  href={hrefs.night(
                                    row.offerId,
                                    night,
                                    channel,
                                  )}
                                  aria-label={label}
                                  className={cn(
                                    "flex h-[58px] flex-col items-center justify-center rounded-lg border transition-colors hover:border-brand-500 focus-visible:border-brand-500 focus-visible:outline-none",
                                    available > 0
                                      ? "border-success/15 bg-success-50 text-success"
                                      : "border-[#f5c77e]/50 bg-[#fef3e6] text-[#b25e09]",
                                  )}
                                >
                                  <span className="text-lg leading-none font-bold">
                                    {available}
                                  </span>
                                  <span className="mt-1.5 px-1 text-center text-[10px] leading-tight font-semibold">
                                    {text}
                                  </span>
                                </Link>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Paged>
        <div className="mt-3 space-y-1 text-xs text-ink-muted">
          <p>
            Today: vacant Ready units only. Future nights: eligible capacity
            after dated commitments and restrictions.
          </p>
          <p>
            1 = one available unit. 0 = no new-booking capacity for that night.
          </p>
        </div>
      </section>

      <div className="mt-4 grid items-stretch gap-4 lg:grid-cols-2">
        <section className={cn(cardClasses, "flex flex-col")}>
          <h2 className="text-base font-bold text-ink">Reservations in view</h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Reservation commitment is independent of physical occupancy.
          </p>
          {calendar.error ? (
            <LoadError
              error={calendar.error}
              onRetry={() => calendar.refetch()}
              retrying={calendar.isFetching}
              className="py-8"
            />
          ) : !calendar.data ? (
            <PageSpinner />
          ) : reservations.length ? (
            <Paged rows={reservations} pageSize={5}>
              {(pageRows) => (
                <ul className="mt-3 space-y-3">
                  {pageRows.map((stay) => (
                    <li key={stay.stayId}>
                      <p className="text-[13px] font-semibold text-ink">
                        {stay.guestName} · {stay.reference}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        {stayRange(stay.from, stay.until)} ·{" "}
                        {nameOf(stay.offerId, stay.name)} ·{" "}
                        {stay.room ? stay.room.identifier : "Not allocated"}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Paged>
          ) : (
            <p className="mt-4 rounded-lg bg-canvas px-3.5 py-6 text-center text-[13px] text-ink-muted">
              No reservations in the selected dates.
            </p>
          )}
          {workspace.can("reservations.read") ? (
            <Link
              href={hrefs.reservations}
              className={cn(linkClasses, "mt-auto self-end pt-4")}
            >
              View reservations
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          ) : null}
        </section>

        <section className={cn(cardClasses, "flex flex-col")}>
          <h2 className="text-base font-bold text-ink">Restrictions in view</h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Planned dates are not proof of actual release.
          </p>
          {blocks.error ? (
            <LoadError
              error={blocks.error}
              onRetry={() => blocks.refetch()}
              retrying={blocks.isFetching}
              className="py-8"
            />
          ) : !blocks.data ? (
            <PageSpinner />
          ) : restrictions.length ? (
            <ul className="mt-3 space-y-3">
              {restrictions.slice(0, 3).map((block) => (
                <li key={block.id} className="flex gap-3">
                  <Lock
                    className="mt-0.5 size-4 shrink-0 text-[#b25e09]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-[13px] font-semibold text-ink">
                      {block.space?.identifier ?? block.reference} ·{" "}
                      {block.reason}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {block.expectedEndDate
                        ? stayRange(block.startDate, block.expectedEndDate)
                        : `From ${dayLabel(block.startDate)}`}{" "}
                      · {humanize(block.status)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 rounded-lg bg-canvas px-3.5 py-6 text-center text-[13px] text-ink-muted">
              No restrictions in the selected dates.
            </p>
          )}
          <Link
            href={hrefs.blocks}
            className={cn(linkClasses, "mt-auto self-end pt-4")}
          >
            View restriction
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </section>
      </div>

      {blocking ? (
        <RestrictionBlockModal
          propertyId={propertyId}
          initialOfferId={offerId}
          onClose={() => setBlocking(false)}
        />
      ) : null}
    </PageShell>
  );
}

export function UnitBreakdown({
  propertyId,
  offerId,
  night,
  channel,
}: {
  propertyId: string;
  offerId: string;
  night: string;
  channel: SalesChannel;
}) {
  const workspace = useWorkspace();
  const today = useToday();
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(night);
  const offer = useOffer(offerId);
  const breakdown = useQuery({
    queryKey: availabilityKeys.night(workspace.propertyId, offerId, night),
    queryFn: () => availabilityApi.night(workspace.propertyId, offerId, night),
    enabled: valid,
  });
  if (!valid)
    return (
      <UnitNotFound
        propertyId={propertyId}
        title="Breakdown not available"
        description="This night isn't available."
      />
    );
  const failed = offer.error ?? breakdown.error;
  if (failed)
    return (
      <LoadError
        error={failed}
        onRetry={() => {
          if (offer.error) offer.refetch();
          if (breakdown.error) breakdown.refetch();
        }}
        retrying={offer.isFetching || breakdown.isFetching}
      />
    );
  if (!offer.data || !breakdown.data || !today) return <PageSpinner />;
  return (
    <BreakdownView
      propertyId={propertyId}
      offer={offer.data}
      data={breakdown.data}
      night={night}
      today={today}
      channel={channel}
    />
  );
}

function BreakdownView({
  propertyId,
  offer,
  data,
  night,
  today,
  channel,
}: {
  propertyId: string;
  offer: Offer;
  data: NightBreakdown;
  night: string;
  today: string;
  channel: SalesChannel;
}) {
  const workspace = useWorkspace();
  const hrefs = unitHrefs(propertyId);
  const summary = data.summary;
  const available = sellableFor(summary, channel);
  const signed = (value: number) => (value ? `−${value}` : "0");
  const unitsWord = (value: number) => plural(value, "unit");
  const title = `${offerName(offer)} · ${dayLabel(night)}`;
  const pool = offer.kind === "IDENTICAL_UNIT_POOL";
  const closed = closedFor(summary, channel);

  const header = (
    <>
      <Breadcrumb
        items={[
          { label: "Rooms & Inventory", href: hrefs.calendar },
          { label: title },
        ]}
      />
      <PageHeader
        title={title}
        description={`Nightly availability breakdown · ${channelLabels[channel]}`}
      />
    </>
  );

  if (night < today)
    return (
      <PageShell>
        {header}
        <Note tone="info" title="Past night" className="mt-5">
          Availability is only calculated for tonight and future stay nights.
        </Note>
      </PageShell>
    );

  const capacityRows = [
    { label: "Eligible registered units", value: String(summary.registered) },
    { label: "Confirmed commitments", value: signed(summary.booked) },
    { label: "Active checkout holds", value: signed(summary.held) },
    { label: "Physical blocks", value: signed(summary.blocked) },
    ...(night === today
      ? [{ label: "Ready now", value: unitsWord(summary.readyNow) }]
      : []),
    {
      label: "Available for new bookings",
      value: closed ? "Sales paused" : unitsWord(available),
    },
  ];
  const stay = data.stays[0];
  const block = data.blocks[0];

  return (
    <PageShell>
      {header}
      <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.75fr)]">
        <section className={cn(cardClasses, "min-h-[260px]")}>
          <h2 className="text-lg font-bold text-ink">
            {pool ? "Shared pool capacity" : "Exact physical identity"}
          </h2>
          <SummaryRows className="mt-2" rows={capacityRows} />
        </section>
        <div className="flex flex-col gap-4">
          <section className={cardClasses}>
            <h2 className="text-lg font-bold text-ink">Capacity context</h2>
            <SummaryRows
              className="mt-2"
              rows={[
                { label: "Selected date", value: longDayLabel(night) },
                { label: "Channel", value: channelLabels[channel] },
                {
                  label: "Booking model",
                  value: pool ? "Pooled quantity" : offerWords[offer.kind].one,
                },
                {
                  label: "Physical allocation",
                  value: pool ? "At check-in" : "Fixed unit",
                },
              ]}
            />
          </section>
          <section className={cardClasses}>
            <h2 className="text-lg font-bold text-ink">
              {block && !stay ? "Source restriction" : "Source commitment"}
            </h2>
            {stay ? (
              <SummaryRows
                className="mt-2"
                rows={[
                  {
                    label: "Reservation",
                    value: workspace.can("reservations.read") ? (
                      <Link
                        href={`${hrefs.reservations}/${stay.reservationId}`}
                        className={linkClasses}
                      >
                        {stay.reference}
                      </Link>
                    ) : (
                      stay.reference
                    ),
                  },
                  { label: "Guest", value: stay.guestName },
                  {
                    label: "Booked unit",
                    value: stay.room?.identifier ?? "Not allocated",
                  },
                  {
                    label: "Stay",
                    value: <Pill tone="blue">{humanize(stay.stayStatus)}</Pill>,
                  },
                ]}
              />
            ) : block ? (
              <SummaryRows
                className="mt-2"
                rows={[
                  { label: "Unit", value: block.room.identifier },
                  { label: "Reason", value: block.reason },
                  {
                    label: "Blocked nights",
                    value: block.expectedEndDate
                      ? stayRange(block.startDate, block.expectedEndDate)
                      : `From ${dayLabel(block.startDate)}`,
                  },
                  { label: "Status", value: humanize(block.status) },
                ]}
              />
            ) : (
              <p className="mt-3 rounded-lg bg-canvas px-3.5 py-6 text-center text-[13px] text-ink-muted">
                No commitment or restriction on this night.
              </p>
            )}
            {data.stays.length + data.blocks.length > 1 ? (
              <p className="mt-2 text-xs text-ink-muted">
                {plural(data.stays.length, "stay")} ·{" "}
                {plural(data.blocks.length, "block")} on this night
              </p>
            ) : null}
          </section>
          {data.restrictions.length ? (
            <section className={cardClasses}>
              <h2 className="text-lg font-bold text-ink">Restrictions</h2>
              <SummaryRows
                className="mt-2"
                rows={data.restrictions.map((item) => ({
                  label: `${humanize(item.kind)} · ${humanize(item.channel)}`,
                  value: item.reason,
                }))}
              />
            </section>
          ) : null}
          {night === today ? (
            <Note tone="info" title="Same-day availability">
              Only vacant Ready units can be sold for arrivals tonight. Allocate
              the unit at check-in.
            </Note>
          ) : (
            <Note tone="info" title="Future availability is conditional">
              Revalidate actual blocks and full-stay capacity before commitment.
            </Note>
          )}
        </div>
      </div>
    </PageShell>
  );
}
