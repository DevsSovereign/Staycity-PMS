"use client";

import { useOptionLabel } from "@/lib/api/use-options";
import { Paged } from "@/components/ui/paged";
import { OptionLabel } from "@/components/ui/option-select";
import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Lock,
} from "lucide-react";
import Link from "next/link";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import type { Restriction } from "@/lib/api/inventory";
import { humanize } from "@/lib/api/labels";
import {
  availabilityApi,
  availabilityKeys,
  type AvailabilityDay,
} from "@/lib/api/rates";
import { reservationsApi, reservationKeys } from "@/lib/api/reservations";
import {
  dayLabel,
  longStamp,
  nightSpan,
  plural,
  shiftDay,
  stayRange,
} from "@/lib/rooms/format";
import {
  offerName,
  useAllBlocks,
  useAllRestrictions,
  useOffers,
  useSetupProgress,
  useToday,
} from "@/lib/rooms/inventory";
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
import { AvailabilityCalendar, isOpenBlock } from "./availability-calendar";
import { OpeningCalendarNotice } from "./calendar-modals";
import { RestrictionBlockModal } from "./restriction-modals";
import { primaryButton } from "./room-parts";
import { UnitCalendar } from "./unit-calendar";
import {
  Breadcrumb,
  Note,
  SummaryRows,
  cardClasses,
  linkClasses,
} from "./type-parts";

export type SalesChannel = "direct" | "marketplace";

const channelLabels: Record<SalesChannel, string> = {
  direct: "Direct",
  marketplace: "Marketplace",
};

const channelOptions = [
  { value: "direct", label: "Direct sales" },
  { value: "marketplace", label: "Marketplace sales" },
];

const channelCodes: Record<SalesChannel, "DIRECT" | "MARKETPLACE"> = {
  direct: "DIRECT",
  marketplace: "MARKETPLACE",
};

const restrictionChannelLabels: Record<string, string> = {
  DIRECT: "Direct",
  MARKETPLACE: "Marketplace",
  BOTH: "All channels",
};

type CalendarProps = { propertyId: string };

export function CalendarRoute({ propertyId }: CalendarProps) {
  const { property } = useWorkspace();
  const progress = useSetupProgress();
  if (property.propertyKind === "SHORTLET")
    return <UnitCalendar propertyId={propertyId} />;
  if (progress.error)
    return (
      <LoadError
        error={progress.error}
        onRetry={() => progress.refetch()}
        retrying={progress.isFetching}
      />
    );
  if (progress.isPending) return <PageSpinner />;
  const setup =
    property.dashboardStage === "SETUP" ||
    progress.data.inventory.remaining > 0;
  return setup ? (
    <AvailabilityCalendar propertyId={propertyId} />
  ) : (
    <NightlyAvailability propertyId={propertyId} />
  );
}

const dayMonth = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});
const weekdayShort = new Intl.DateTimeFormat("en-GB", { weekday: "short" });

function shortRange(from: Date, until: Date) {
  return from.getMonth() === until.getMonth()
    ? `${from.getDate()}–${dayMonth.format(until)}`
    : `${dayMonth.format(from)} – ${dayMonth.format(until)}`;
}

function weekLabel(start: Date) {
  return `${shortRange(start, addDays(start, 6))} ${addDays(start, 6).getFullYear()}`;
}

function sellableFor(day: AvailabilityDay, channel: SalesChannel) {
  return channel === "direct" ? day.sellableDirect : day.sellableMarketplace;
}

function isClosed(day: AvailabilityDay, channel: SalesChannel) {
  return day.closedTo.includes(channelCodes[channel]);
}

function cellNote(day: AvailabilityDay, channel: SalesChannel) {
  if (isClosed(day, channel)) return "Sales paused";
  const parts = [
    day.blocked ? plural(day.blocked, "block") : "",
    day.held ? plural(day.held, "hold") : "",
  ].filter(Boolean);
  if (parts.length) return parts.join(" · ");
  return sellableFor(day, channel) === 0 ? "No availability" : "";
}

function restrictionMatches(item: Restriction, channel: SalesChannel) {
  return item.channel === "BOTH" || item.channel === channelCodes[channel];
}

function restrictionLive(item: Restriction) {
  if (item.isActive !== undefined) return item.isActive;
  return !item.liftedAt;
}

const navButton = cn(
  "flex size-9 items-center justify-center rounded-lg border border-brand-500/50 bg-surface text-brand-600 transition-colors hover:bg-brand-50",
  focusRing,
);

function WeekPicker({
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
      triggerLabel={`Week of ${weekLabel(start)}`}
      triggerClassName={(open) =>
        cn(
          "flex h-9 min-w-[190px] items-center gap-2 rounded-lg border bg-surface px-3 text-xs font-semibold whitespace-nowrap text-ink transition-colors",
          open ? "border-brand-500" : "border-line hover:border-line-strong",
          focusRing,
        )
      }
      panelClassName="w-[296px] p-4"
      trigger={(open) => (
        <>
          <CalendarDays
            className="size-4 text-ink-muted"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span className="flex-1 text-left">{weekLabel(start)}</span>
          <ChevronDown
            className={cn(
              "size-4 text-ink-muted transition-transform",
              open && "rotate-180",
            )}
            aria-hidden="true"
          />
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

function NightlyAvailability(props: CalendarProps) {
  const today = useToday();
  if (!today) return <PageSpinner />;
  return <NightlyView {...props} today={today} />;
}

function EmptyNote({ children }: { children: ReactNode }) {
  return (
    <p className="mt-4 rounded-lg bg-canvas px-3.5 py-6 text-center text-[13px] text-ink-muted">
      {children}
    </p>
  );
}

function NightlyView({ propertyId, today }: CalendarProps & { today: string }) {
  const blockReason = useOptionLabel("maintenance.blockReasons");
  const workspace = useWorkspace();
  const apiId = workspace.propertyId;
  const [weekStart, setWeekStart] = useState(today);
  const [typeFilter, setTypeFilter] = useState("all");
  const [channel, setChannel] = useState<SalesChannel>("direct");
  const [blocking, setBlocking] = useState(false);
  const roomsHref = `/properties/${propertyId}/rooms`;

  const todayDate = parseDateKey(today);
  const start = parseDateKey(weekStart);
  const weekEnd = shiftDay(weekStart, 7);
  const days = Array.from({ length: 7 }, (_, index) => addDays(start, index));
  const offerId = typeFilter === "all" ? undefined : typeFilter;

  const offers = useOffers();
  const availability = useQuery({
    queryKey: availabilityKeys.range(apiId, weekStart, weekEnd, offerId),
    queryFn: () => availabilityApi.range(apiId, weekStart, weekEnd, offerId),
  });
  const reservations = useQuery({
    queryKey: reservationKeys.calendar(apiId, weekStart, weekEnd, offerId),
    queryFn: () => reservationsApi.calendar(apiId, weekStart, weekEnd, offerId),
  });
  const restrictionsQuery = useAllRestrictions({ offerId });
  const blocksQuery = useAllBlocks({ offerId });

  const offerList = offers.data ?? [];
  const rows = availability.data ?? [];
  const nameOf = (id: string | null | undefined, fallback = "") => {
    const offer = offerList.find((item) => item.id === id);
    return offer ? offerName(offer) : fallback;
  };

  const stays = (reservations.data?.rows ?? []).flatMap((row) =>
    row.stays.map((stay) => ({ ...stay, offerName: row.name })),
  );

  const pauses = (restrictionsQuery.data ?? [])
    .filter(
      (item) =>
        restrictionLive(item) &&
        restrictionMatches(item, channel) &&
        item.startDate < weekEnd &&
        item.endDate > weekStart,
    )
    .map((item) => ({
      key: item.id,
      href: null as string | null,
      title: `${item.offerId ? nameOf(item.offerId, item.offer?.name ?? item.offerName ?? "") : "All room types"} · ${humanize(item.kind)}`,
      meta: `${nightSpan(item.startDate, item.endDate)} · ${restrictionChannelLabels[item.channel] ?? humanize(item.channel)}`,
    }));
  const blocks = (blocksQuery.data ?? [])
    .filter(
      (block) =>
        isOpenBlock(block) &&
        block.startDate < weekEnd &&
        (!block.expectedEndDate || block.expectedEndDate > weekStart),
    )
    .map((block) => ({
      key: block.id,
      href: `${roomsHref}/blocks/${encodeURIComponent(block.reference)}`,
      title: `Room ${block.space?.identifier ?? ""} · ${blockReason(block.reason)}`,
      meta: `${
        block.expectedEndDate
          ? shortRange(
              parseDateKey(block.startDate),
              parseDateKey(block.expectedEndDate),
            )
          : `From ${dayLabel(block.startDate)}`
      } · ${block.status === "ACTIVE" ? "Active" : "Scheduled"}`,
    }));
  const restrictions = [...pauses, ...blocks];
  const restrictionsError = restrictionsQuery.error ?? blocksQuery.error;
  const restrictionsPending =
    restrictionsQuery.isPending || blocksQuery.isPending;

  const typeOptions = [
    { value: "all", label: "All room types" },
    ...offerList.map((offer) => ({
      value: offer.id,
      label: offerName(offer),
    })),
  ];

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb
        items={[
          { label: "Rooms & Inventory", href: roomsHref },
          { label: "Availability calendar" },
        ]}
      />
      <header className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">
            Availability calendar
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            See accommodation availability by stay night, including commitments
            and restrictions.
          </p>
        </div>
        {workspace.can("maintenance.write") ? (
          <button
            type="button"
            onClick={() => setBlocking(true)}
            className={cn(primaryButton, "h-10 min-w-[180px] px-4 text-[13px]")}
          >
            <Lock className="size-4" strokeWidth={1.75} aria-hidden="true" />
            Block dates
          </button>
        ) : null}
      </header>

      <OpeningCalendarNotice
        onBlockDates={
          workspace.can("maintenance.write")
            ? () => setBlocking(true)
            : undefined
        }
      />

      <section className={cn(cardClasses, "mt-6")}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-ink">Nightly availability</h2>
            <p className="mt-0.5 text-[13px] text-ink-muted">
              Available for new bookings by room type and stay night.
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
            <WeekPicker
              start={start}
              today={todayDate}
              onSelect={(day) => setWeekStart(toDateKey(day))}
            />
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
                "inline-flex h-9 min-w-[96px] items-center justify-center rounded-lg border border-brand-500/50 bg-surface px-4 text-[13px] font-semibold text-brand-600 transition-colors hover:bg-brand-50",
                focusRing,
              )}
            >
              Today
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <SelectMenu
              label="Room type"
              value={typeFilter}
              options={typeOptions}
              onChange={setTypeFilter}
              className="w-full sm:w-[170px]"
            />
            <SelectMenu
              label="Sales channel"
              value={channel}
              options={channelOptions}
              onChange={(value) => setChannel(value as SalesChannel)}
              className="w-full sm:w-[170px]"
            />
          </div>
          <p className="text-xs text-ink-muted">Property time</p>
        </div>

        {availability.error ? (
          <LoadError
            error={availability.error}
            onRetry={() => availability.refetch()}
            retrying={availability.isFetching}
            className="py-12"
          />
        ) : availability.isPending ? (
          <PageSpinner />
        ) : rows.length === 0 ? (
          <EmptyNote>
            {typeFilter === "all"
              ? "No room types are on the calendar yet."
              : "No availability for this room type."}
          </EmptyNote>
        ) : (
          <Paged rows={rows} resetKey={typeFilter}>
            {(pageRows) => (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[860px] table-fixed border-separate border-spacing-y-0 text-left text-[13px]">
                  <colgroup>
                    <col className="w-[180px]" />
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
                        Room type
                      </th>
                      {days.map((day, index) => {
                        const isToday = toDateKey(day) === today;
                        return (
                          <th
                            key={day.getTime()}
                            scope="col"
                            className={cn(
                              "px-1 py-3 text-center font-normal",
                              index === days.length - 1 && "rounded-r-lg",
                            )}
                          >
                            <span className="block text-[11px]">
                              {weekdayShort.format(day)}
                            </span>
                            <span
                              className={cn(
                                "mt-0.5 block text-[13px] font-bold",
                                isToday ? "text-brand-600" : "text-ink",
                              )}
                            >
                              {day.getDate()}
                            </span>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows.map((row) => {
                      const name = nameOf(row.offerId, row.offerName);
                      const registered = row.days[0]?.registered ?? 0;
                      return (
                        <tr key={row.offerId}>
                          <th
                            scope="row"
                            className="border-b border-line px-3 py-2 text-left align-middle font-normal"
                          >
                            <span className="block text-[13px] font-bold text-ink">
                              {name}
                            </span>
                            <span className="mt-0.5 block text-xs text-ink-muted">
                              {plural(registered, "registered room")}
                            </span>
                          </th>
                          {days.map((day) => {
                            const night = toDateKey(day);
                            const cell = row.days.find(
                              (item) => item.date === night,
                            );
                            const past = night < today;
                            if (past || !cell)
                              return (
                                <td
                                  key={night}
                                  className="border-b border-line px-[3px] py-2"
                                >
                                  <span
                                    aria-label={`${name}, ${dayMonth.format(day)}: ${past ? "past night" : "unavailable"}`}
                                    className="flex h-[58px] items-center justify-center rounded-lg bg-canvas text-sm font-semibold text-ink-placeholder"
                                  >
                                    —
                                  </span>
                                </td>
                              );
                            const available = sellableFor(cell, channel);
                            const note = cellNote(cell, channel);
                            const label = `${name}, ${dayMonth.format(day)}: ${available} available${note ? `, ${note}` : ""}`;
                            return (
                              <td
                                key={night}
                                className="border-b border-line px-[3px] py-2"
                              >
                                <Link
                                  href={`${roomsHref}/calendar/${row.offerId}/${night}?channel=${channel}`}
                                  aria-label={label}
                                  className={cn(
                                    "flex h-[58px] flex-col items-center justify-center rounded-lg border border-transparent transition-colors hover:border-brand-500 focus-visible:border-brand-500 focus-visible:outline-none",
                                    available > 0
                                      ? "bg-success-50 text-success"
                                      : "bg-[#fef3e6] text-[#b25e09]",
                                  )}
                                >
                                  <span className="text-lg leading-none font-bold">
                                    {available}
                                  </span>
                                  {note ? (
                                    <span className="mt-1.5 px-1 text-center text-[10px] leading-tight font-semibold">
                                      {note}
                                    </span>
                                  ) : null}
                                </Link>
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
        )}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <p className="text-ink-muted">
            Available after stays, holds, blocks and channel pauses.
          </p>
          <p className="font-semibold text-brand-600">
            Select a cell to view breakdown
          </p>
        </div>
      </section>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">
        <section className={cardClasses}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-ink">
                Reservations in view
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Selected date range · upcoming and current stays.
              </p>
            </div>
            {workspace.can("reservations.read") ? (
              <Link
                href={`/properties/${propertyId}/reservations`}
                className={linkClasses}
              >
                View reservations
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            ) : null}
          </div>
          {reservations.error ? (
            <LoadError
              error={reservations.error}
              onRetry={() => reservations.refetch()}
              retrying={reservations.isFetching}
              className="py-8"
            />
          ) : reservations.isPending ? (
            <PageSpinner />
          ) : stays.length ? (
            <Paged rows={stays} pageSize={5}>
              {(pageRows) => (
                <ul className="mt-3 divide-y divide-line">
                  {pageRows.map((stay) => (
                    <li key={stay.stayId} className="py-3">
                      {workspace.can("reservations.read") ? (
                        <Link
                          href={`/properties/${propertyId}/reservations/${stay.reservationId}`}
                          className={cn(
                            "rounded text-[13px] font-semibold text-ink hover:text-brand-600",
                            focusRing,
                          )}
                        >
                          {stay.guestName} · {stay.reference}
                        </Link>
                      ) : (
                        <p className="text-[13px] font-semibold text-ink">
                          {stay.guestName} · {stay.reference}
                        </p>
                      )}
                      <p className="mt-1 text-xs text-ink-muted">
                        {stay.offerName}
                        {stay.room
                          ? ` · Room ${stay.room.identifier}`
                          : ""} · {stayRange(stay.from, stay.until)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Paged>
          ) : (
            <EmptyNote>No reservations in the selected dates.</EmptyNote>
          )}
        </section>

        <section className={cardClasses}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-ink">
                Restrictions in view
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Physical blocks and selling restrictions.
              </p>
            </div>
            <Link href={`${roomsHref}/blocks`} className={linkClasses}>
              View all
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
          {restrictionsError ? (
            <LoadError
              error={restrictionsError}
              onRetry={() => {
                restrictionsQuery.refetch();
                blocksQuery.refetch();
              }}
              retrying={restrictionsQuery.isFetching || blocksQuery.isFetching}
              className="py-8"
            />
          ) : restrictionsPending ? (
            <PageSpinner />
          ) : restrictions.length ? (
            <ul className="mt-3 divide-y divide-line">
              {restrictions.slice(0, 4).map((item) => (
                <li key={item.key} className="flex gap-3 py-3">
                  <Lock
                    className="mt-1.5 size-4 shrink-0 text-ink-muted"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <div>
                    {item.href ? (
                      <Link
                        href={item.href}
                        className={cn(
                          "rounded text-[13px] font-semibold text-ink hover:text-brand-600",
                          focusRing,
                        )}
                      >
                        {item.title}
                      </Link>
                    ) : (
                      <p className="text-[13px] font-semibold text-ink">
                        {item.title}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-ink-muted">{item.meta}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyNote>No restrictions in the selected dates.</EmptyNote>
          )}
          <p className="mt-1 border-t border-line pt-3 text-xs text-ink-muted">
            Maintenance expected end dates are planning dates, not guaranteed
            releases.
          </p>
        </section>
      </div>

      {blocking ? (
        <RestrictionBlockModal
          propertyId={propertyId}
          initialOfferId={offerId}
          onClose={() => setBlocking(false)}
        />
      ) : null}
    </div>
  );
}

export function AvailabilityBreakdown({
  propertyId,
  roomTypeId,
  night,
  channel,
}: {
  propertyId: string;
  roomTypeId: string;
  night: string;
  channel: SalesChannel;
}) {
  const { propertyId: apiId, can } = useWorkspace();
  const today = useToday();
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(night);
  const roomsHref = `/properties/${propertyId}/rooms`;
  const breakdown = useQuery({
    queryKey: availabilityKeys.night(apiId, roomTypeId, night),
    queryFn: () => availabilityApi.night(apiId, roomTypeId, night),
    enabled: valid,
  });

  if (!valid)
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <p className="text-xl font-bold text-ink">Night not found</p>
        <p className="mt-1 text-sm text-ink-muted">
          This stay night isn&apos;t a valid date.
        </p>
        <Link
          href={`${roomsHref}/calendar`}
          className={cn(linkClasses, "mt-4")}
        >
          Back to Availability calendar
        </Link>
      </div>
    );
  if (breakdown.error)
    return (
      <LoadError
        error={breakdown.error}
        onRetry={() => breakdown.refetch()}
        retrying={breakdown.isFetching}
      />
    );
  if (breakdown.isPending || !today) return <PageSpinner />;

  const data = breakdown.data;
  const summary = data.summary;
  const date = parseDateKey(night);
  const title = `${data.offerName} · ${dayMonth.format(date)}`;
  const kind = night < today ? "past" : night === today ? "today" : "future";
  const snapshot =
    kind === "today"
      ? "current snapshot"
      : kind === "past"
        ? "past night"
        : "future dated snapshot";
  const closed = isClosed(summary, channel);
  const available = sellableFor(summary, channel);
  const minus = (value: number) => (value ? `−${value}` : "0");

  const details: { label: string; value: ReactNode }[] = [
    {
      label: "Registered eligible capacity",
      value: plural(summary.registered, "room"),
    },
    { label: "Confirmed stay commitments", value: minus(summary.booked) },
    { label: "Active checkout holds", value: minus(summary.held) },
    { label: "Distinct physical blocks", value: minus(summary.blocked) },
  ];
  if (kind === "today")
    details.push({
      label: "Vacant and Ready now",
      value: plural(summary.readyNow, "room"),
    });
  if (closed)
    details.push({
      label: `${channelLabels[channel]} sales pause`,
      value: "Paused",
    });
  details.push({
    label: "Available for new bookings",
    value: kind === "past" ? "—" : plural(available, "room"),
  });

  const holdCount = data.holds.reduce(
    (total, hold) => total + hold.quantity,
    0,
  );
  const blockNames = data.blocks
    .map((block) => `Room ${block.room.identifier}`)
    .join(", ");
  const sources = [
    { label: "Confirmed stays", value: plural(data.stays.length, "stay") },
    {
      label: "Live hold",
      value: holdCount ? plural(holdCount, "room night") : "None",
    },
    { label: "Physical blocks", value: blockNames || "None" },
    { label: "Selected channel", value: channelLabels[channel] },
  ];

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb
        items={[
          { label: "Rooms & Inventory", href: roomsHref },
          { label: "Availability calendar", href: `${roomsHref}/calendar` },
          { label: title },
        ]}
      />
      <header className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">{title}</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Nightly availability breakdown · {channelLabels[channel]} ·{" "}
            {snapshot}.
          </p>
        </div>
        {can("reservations.read") ? (
          <Link
            href={`/properties/${propertyId}/reservations`}
            className={cn(primaryButton, "h-10 px-4 text-[13px]")}
          >
            View source records
          </Link>
        ) : null}
      </header>

      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-5">
          <section className={cardClasses}>
            <h2 className="text-lg font-bold text-ink">Details</h2>
            <SummaryRows className="mt-2" rows={details} />
          </section>
          <section className={cardClasses}>
            <h2 className="text-lg font-bold text-ink">Stays</h2>
            {data.stays.length ? (
              <Paged rows={data.stays} pageSize={5}>
                {(pageRows) => (
                  <ul className="mt-2 divide-y divide-line">
                    {pageRows.map((stay) => (
                      <li key={stay.stayId} className="py-3">
                        {can("reservations.read") ? (
                          <Link
                            href={`/properties/${propertyId}/reservations/${stay.reservationId}`}
                            className={cn(
                              "rounded text-[13px] font-semibold text-ink hover:text-brand-600",
                              focusRing,
                            )}
                          >
                            {stay.guestName} · {stay.reference}
                          </Link>
                        ) : (
                          <p className="text-[13px] font-semibold text-ink">
                            {stay.guestName} · {stay.reference}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-ink-muted">
                          {stayRange(stay.checkInDate, stay.checkOutDate)}
                          {stay.room
                            ? ` · Room ${stay.room.identifier}`
                            : ""} · {humanize(stay.reservationStatus)} ·{" "}
                          {humanize(stay.source)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </Paged>
            ) : (
              <EmptyNote>No stays on this night.</EmptyNote>
            )}
          </section>
          <section className={cardClasses}>
            <h2 className="text-lg font-bold text-ink">
              Blocks and restrictions
            </h2>
            {data.blocks.length || data.restrictions.length ? (
              <ul className="mt-2 divide-y divide-line">
                {data.blocks.map((block) => (
                  <li key={block.blockId} className="py-3">
                    <Link
                      href={`${roomsHref}/blocks/${encodeURIComponent(block.reference)}`}
                      className={cn(
                        "rounded text-[13px] font-semibold text-ink hover:text-brand-600",
                        focusRing,
                      )}
                    >
                      Room {block.room.identifier} ·{" "}
                      <OptionLabel
                        group="maintenance.blockReasons"
                        value={block.reason}
                      />
                    </Link>
                    <p className="mt-1 text-xs text-ink-muted">
                      {block.expectedEndDate
                        ? nightSpan(block.startDate, block.expectedEndDate)
                        : `From ${dayLabel(block.startDate)}`}{" "}
                      · {humanize(block.status)}
                      {block.isSafetyBlock ? " · Safety block" : ""}
                    </p>
                  </li>
                ))}
                {data.restrictions.map((item) => (
                  <li key={item.id} className="py-3">
                    <p className="text-[13px] font-semibold text-ink">
                      {humanize(item.kind)}
                      {item.nights ? ` · ${plural(item.nights, "night")}` : ""}
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">
                      {nightSpan(item.startDate, item.endDate)} ·{" "}
                      {restrictionChannelLabels[item.channel] ??
                        humanize(item.channel)}{" "}
                      · {humanize(item.source)}
                      {item.reason ? (
                        <>
                          {" · "}
                          <OptionLabel
                            group="maintenance.blockReasons"
                            value={item.reason}
                          />
                        </>
                      ) : null}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyNote>No blocks or restrictions on this night.</EmptyNote>
            )}
          </section>
        </div>
        <div className="flex flex-col gap-4">
          <section className={cardClasses}>
            <h2 className="text-lg font-bold text-ink">Capacity sources</h2>
            <SummaryRows className="mt-2" rows={sources} />
          </section>
          {data.holds.length ? (
            <section className={cardClasses}>
              <h2 className="text-lg font-bold text-ink">Live holds</h2>
              <SummaryRows
                className="mt-2"
                rows={data.holds.map((hold) => ({
                  label: `${plural(hold.quantity, "room")} · ${humanize(hold.purpose)}`,
                  value: `Expires ${longStamp(hold.expiresAt)}`,
                }))}
              />
            </section>
          ) : null}
          <Note tone="info" title="Revalidate the entire stay">
            Nightly count is not sufficient alone; atomic full-stay feasibility
            and applicable channel/sales rules determine actual eligibility.
          </Note>
        </div>
      </div>
    </div>
  );
}
