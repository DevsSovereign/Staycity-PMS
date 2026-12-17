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
import {
  channelLabels,
  channelOptions,
  confirmedOn,
  holdsOn,
  reservationsInView,
  type SalesChannel,
} from "@/lib/data/availability-records";
import {
  blockReasonShort,
  blockState,
  compareRoomNames,
  type ApprovedRoomType,
  type RegisteredRoom,
} from "@/lib/data/room-registration";
import {
  completeRegistration,
  resetRegistration,
  useRegisteredRooms,
  useSetupComplete,
  useToday,
} from "@/lib/rooms/registration-store";
import { useRoomTypeList } from "@/lib/rooms/room-type-store";
import { useRestrictions } from "@/lib/rooms/restriction-store";
import { useInventoryModel } from "@/lib/rooms/unit-store";
import {
  channelNames,
  channelScopeLabels,
  dayLabel,
  nightSpan,
} from "@/lib/data/restriction-records";
import { cn } from "@/lib/utils/cn";
import {
  addDays,
  daysBetween,
  parseDateKey,
  startOfMonth,
  toDateKey,
} from "@/lib/utils/dates";
import { Calendar } from "../ui/calendar";
import { Menu } from "../ui/menu";
import { PageSpinner } from "../ui/page-spinner";
import { SelectMenu } from "../ui/select-menu";
import { focusRing } from "../maintenance/maintenance-parts";
import { AvailabilityCalendar } from "./availability-calendar";
import { RestrictionBlockModal } from "./restriction-modals";
import { primaryButton } from "./room-parts";
import { SetupToggle } from "./rooms-overview";
import { UnitCalendar } from "./unit-calendar";
import {
  Breadcrumb,
  Note,
  SummaryRows,
  cardClasses,
  linkClasses,
} from "./type-parts";

type CalendarProps = {
  propertyId: string;
  propertyName: string;
  roomTypes: ApprovedRoomType[];
};

export function CalendarRoute(props: CalendarProps) {
  const { propertyId, roomTypes } = props;
  const done = useSetupComplete(propertyId, roomTypes);
  const model = useInventoryModel();
  return (
    <>
      {done ? (
        model === "hotel" ? (
          <NightlyAvailability {...props} />
        ) : (
          <UnitCalendar key={model} propertyId={propertyId} model={model} />
        )
      ) : (
        <AvailabilityCalendar {...props} />
      )}
      <SetupToggle
        complete={done}
        onSetup={() => resetRegistration(propertyId)}
        onComplete={() => completeRegistration(propertyId, roomTypes)}
      />
    </>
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

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

export type NightCell = {
  registered: number;
  available: number;
  confirmed: number;
  holds: number;
  blocked: RegisteredRoom[];
  occupied: number;
  notReady: number;
  paused: boolean;
  kind: "past" | "today" | "future";
};

function coversNight(room: RegisteredRoom, night: string) {
  return Boolean(
    room.block && room.block.from <= night && night < room.block.until,
  );
}

export function useNightCells(propertyId: string, today: string | null) {
  const rooms = useRegisteredRooms(propertyId);
  const sales = useRestrictions(propertyId).filter(
    (item) => item.kind !== "block" && !item.closed,
  );
  return (typeId: string, night: string, channel: SalesChannel): NightCell => {
    const typeRooms = rooms.filter((room) => room.roomTypeId === typeId);
    const registered = typeRooms.length;
    const offset = today
      ? daysBetween(parseDateKey(today), parseDateKey(night))
      : 0;
    const blocked = typeRooms
      .filter((room) => coversNight(room, night))
      .sort((a, b) => compareRoomNames(a.name, b.name));
    const paused = sales.some(
      (item) =>
        item.roomTypeId === typeId &&
        (item.channel === "all" || item.channel === channel) &&
        item.from <= night &&
        (!item.until || night < item.until),
    );
    const base = {
      registered,
      blocked,
      paused,
      confirmed: 0,
      holds: 0,
      occupied: 0,
      notReady: 0,
    };
    if (offset < 0) return { ...base, available: 0, kind: "past" };
    if (offset === 0) {
      const open = typeRooms.filter((room) => !coversNight(room, night));
      const occupied = open.filter((room) => room.occupied).length;
      const ready = open.filter(
        (room) => !room.occupied && room.housekeeping === "ready",
      ).length;
      return {
        ...base,
        occupied,
        notReady: open.length - occupied - ready,
        available: paused ? 0 : ready,
        kind: "today",
      };
    }
    const confirmed = confirmedOn(typeId, offset, registered);
    const holds = holdsOn(typeId, offset);
    return {
      ...base,
      confirmed,
      holds,
      available: paused
        ? 0
        : Math.max(0, registered - confirmed - holds - blocked.length),
      kind: "future",
    };
  };
}

function cellNote(cell: NightCell) {
  if (cell.paused) return "Sales paused";
  const parts = [
    cell.blocked.length ? plural(cell.blocked.length, "block") : "",
    cell.holds ? plural(cell.holds, "hold") : "",
  ].filter(Boolean);
  if (parts.length) return parts.join(" · ");
  return cell.available === 0 ? "No availability" : "";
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

function NightlyView({
  propertyId,
  roomTypes,
  today,
}: CalendarProps & { today: string }) {
  const rooms = useRegisteredRooms(propertyId);
  const saleRestrictions = useRestrictions(propertyId).filter(
    (item) => item.kind !== "block",
  );
  const typeList = useRoomTypeList(propertyId, roomTypes);
  const cellOf = useNightCells(propertyId, today);
  const [weekStart, setWeekStart] = useState(today);
  const [typeFilter, setTypeFilter] = useState("all");
  const [channel, setChannel] = useState<SalesChannel>("direct");
  const [blocking, setBlocking] = useState(false);
  const roomsHref = `/properties/${propertyId}/rooms`;

  const todayDate = parseDateKey(today);
  const start = parseDateKey(weekStart);
  const end = addDays(start, 7);
  const days = Array.from({ length: 7 }, (_, index) => addDays(start, index));
  const offsetOf = (date: Date) => daysBetween(todayDate, date);
  const startOffset = offsetOf(start);
  const endOffset = offsetOf(end);

  const types = typeList
    .map((type) => ({
      ...type,
      registered: rooms.filter((room) => room.roomTypeId === type.id).length,
    }))
    .filter((type) => type.registered > 0 || type.approved > 0);
  const visibleTypes = types.filter(
    (type) => typeFilter === "all" || type.id === typeFilter,
  );
  const visibleIds = new Set(visibleTypes.map((type) => type.id));
  const typeName = (id: string) =>
    typeList.find((type) => type.id === id)?.name ?? "Room";

  const reservations = reservationsInView.filter(
    (item) =>
      visibleIds.has(item.roomTypeId) &&
      item.from < endOffset &&
      item.until > startOffset,
  );
  const pauses = saleRestrictions
    .filter(
      (item) =>
        !item.closed &&
        visibleIds.has(item.roomTypeId) &&
        (item.channel === "all" || item.channel === channel) &&
        item.from < toDateKey(end) &&
        (!item.until || item.until > weekStart),
    )
    .map((item) => ({
      key: item.reference,
      title: `${typeName(item.roomTypeId)} · ${item.kind === "admin" ? "StayCity restriction" : `${channelNames[item.channel] === "all-channel" ? "Sales" : channelNames[item.channel]} pause`}`,
      meta: `${item.until ? nightSpan(item.from, item.until) : `From ${dayLabel(item.from)}`} · ${channelScopeLabels[item.channel]}`,
    }));
  const blocks = rooms
    .filter(
      (room) =>
        room.block &&
        visibleIds.has(room.roomTypeId) &&
        room.block.from < toDateKey(end) &&
        room.block.until > weekStart &&
        blockState(room.block, today) !== "ended",
    )
    .sort((a, b) => (b.block?.until ?? "").localeCompare(a.block?.until ?? ""))
    .map((room) => ({
      key: room.id,
      title: `Room ${room.name} · ${room.block ? blockReasonShort[room.block.reason] : ""}`,
      meta: room.block
        ? `${shortRange(parseDateKey(room.block.from), parseDateKey(room.block.until))} · ${blockState(room.block, today) === "active" ? "Active" : "Scheduled"}`
        : "",
    }));
  const restrictions = [...pauses, ...blocks];

  const typeOptions = [
    { value: "all", label: "All room types" },
    ...types.map((type) => ({ value: type.id, label: type.name })),
  ];

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb
        separator="slash"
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
        <button
          type="button"
          onClick={() => setBlocking(true)}
          className={cn(primaryButton, "h-10 min-w-[180px] px-4 text-[13px]")}
        >
          <Lock className="size-4" strokeWidth={1.75} aria-hidden="true" />
          Block dates
        </button>
      </header>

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
          <p className="text-xs text-ink-muted">Property time · WAT</p>
        </div>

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
              {visibleTypes.map((type) => (
                <tr key={type.id}>
                  <th
                    scope="row"
                    className="border-b border-line px-3 py-2 text-left align-middle font-normal"
                  >
                    <span className="block text-[13px] font-bold text-ink">
                      {type.name}
                    </span>
                    <span className="mt-0.5 block text-xs text-ink-muted">
                      {plural(type.registered, "registered room")}
                    </span>
                  </th>
                  {days.map((day) => {
                    const night = toDateKey(day);
                    const cell = cellOf(type.id, night, channel);
                    const note = cellNote(cell);
                    const label = `${type.name}, ${dayMonth.format(day)}: ${cell.kind === "past" ? "past night" : `${cell.available} available`}${note ? `, ${note}` : ""}`;
                    return (
                      <td
                        key={night}
                        className="border-b border-line px-[3px] py-2"
                      >
                        {cell.kind === "past" ? (
                          <span
                            aria-label={label}
                            className="flex h-[58px] items-center justify-center rounded-lg bg-canvas text-sm font-semibold text-ink-placeholder"
                          >
                            —
                          </span>
                        ) : (
                          <Link
                            href={`${roomsHref}/calendar/${type.id}/${night}?channel=${channel}`}
                            aria-label={label}
                            className={cn(
                              "flex h-[58px] flex-col items-center justify-center rounded-lg border border-transparent transition-colors hover:border-brand-500 focus-visible:border-brand-500 focus-visible:outline-none",
                              cell.available > 0
                                ? "bg-success-50 text-success"
                                : "bg-[#fef3e6] text-[#b25e09]",
                            )}
                          >
                            <span className="text-lg leading-none font-bold">
                              {cell.available}
                            </span>
                            {note ? (
                              <span className="mt-1.5 px-1 text-center text-[10px] leading-tight font-semibold">
                                {note}
                              </span>
                            ) : null}
                          </Link>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <p className="text-ink-muted">
            {dayMonth.format(todayDate)}: vacant Ready only. Future nights:
            eligible capacity after dated commitments and restrictions.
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
            <Link
              href={`/properties/${propertyId}/reservations`}
              className={linkClasses}
            >
              View reservations
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
          {reservations.length ? (
            <ul className="mt-3 divide-y divide-line">
              {reservations.map((item) => (
                <li key={item.reference} className="py-3">
                  <p className="text-[13px] font-semibold text-ink">
                    {item.guest} · {item.reference}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    {item.rooms} {typeName(item.roomTypeId)} ·{" "}
                    {shortRange(
                      addDays(todayDate, item.from),
                      addDays(todayDate, item.until),
                    )}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 rounded-lg bg-canvas px-3.5 py-6 text-center text-[13px] text-ink-muted">
              No reservations in the selected dates.
            </p>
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
          {restrictions.length ? (
            <ul className="mt-3 divide-y divide-line">
              {restrictions.slice(0, 2).map((item) => (
                <li key={item.key} className="flex gap-3 py-3">
                  <Lock
                    className="mt-1.5 size-4 shrink-0 text-ink-muted"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-[13px] font-semibold text-ink">
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">{item.meta}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 rounded-lg bg-canvas px-3.5 py-6 text-center text-[13px] text-ink-muted">
              No restrictions in the selected dates.
            </p>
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
          types={typeList}
          rooms={rooms}
          onClose={() => setBlocking(false)}
        />
      ) : null}
    </div>
  );
}

export function AvailabilityBreakdown({
  propertyId,
  roomTypes,
  roomTypeId,
  night,
  channel,
}: {
  propertyId: string;
  roomTypes: ApprovedRoomType[];
  roomTypeId: string;
  night: string;
  channel: SalesChannel;
}) {
  const today = useToday();
  const typeList = useRoomTypeList(propertyId, roomTypes);
  const cellOf = useNightCells(propertyId, today);
  const roomsHref = `/properties/${propertyId}/rooms`;
  const type = typeList.find((item) => item.id === roomTypeId);
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(night);

  if (!today) return <PageSpinner />;
  if (!type || !valid)
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <p className="text-xl font-bold text-ink">Night not found</p>
        <p className="mt-1 text-sm text-ink-muted">
          This room type or stay night isn&apos;t available for this property.
        </p>
        <Link
          href={`${roomsHref}/calendar`}
          className={cn(linkClasses, "mt-4")}
        >
          Back to Availability calendar
        </Link>
      </div>
    );

  const cell = cellOf(type.id, night, channel);
  const date = parseDateKey(night);
  const title = `${type.name} · ${dayMonth.format(date)}`;
  const snapshot =
    cell.kind === "today"
      ? "current snapshot"
      : cell.kind === "past"
        ? "past night"
        : "future dated snapshot";
  const blockNames = cell.blocked.map((room) => `Room ${room.name}`).join(", ");
  const blockLabel =
    cell.blocked.length &&
    cell.blocked.every(
      (room) => room.block?.reason === cell.blocked[0].block?.reason,
    ) &&
    cell.blocked[0].block
      ? `${blockReasonShort[cell.blocked[0].block.reason]} block`
      : "Physical blocks";
  const minus = (value: number) => (value ? `−${value}` : "0");

  const details =
    cell.kind === "today"
      ? [
          {
            label: "Registered eligible capacity",
            value: plural(cell.registered, "room"),
          },
          { label: "Occupied rooms", value: minus(cell.occupied) },
          { label: "Vacant, not Ready", value: minus(cell.notReady) },
          {
            label: "Distinct physical blocks",
            value: minus(cell.blocked.length),
          },
        ]
      : [
          {
            label: "Registered eligible capacity",
            value: plural(cell.registered, "room"),
          },
          { label: "Confirmed stay commitments", value: minus(cell.confirmed) },
          { label: "Active checkout holds", value: minus(cell.holds) },
          {
            label: "Distinct physical blocks",
            value: minus(cell.blocked.length),
          },
        ];
  if (cell.paused)
    details.push({
      label: `${channelLabels[channel]} sales pause`,
      value: "Paused",
    });
  details.push({
    label: "Available for new bookings",
    value: cell.kind === "past" ? "—" : plural(cell.available, "room"),
  });

  const sources =
    cell.kind === "today"
      ? [
          { label: "Occupied stays", value: plural(cell.occupied, "room") },
          {
            label: "Live hold",
            value: cell.holds ? plural(cell.holds, "room night") : "None",
          },
        ]
      : [
          {
            label: "Confirmed stays",
            value: plural(cell.confirmed, "room night"),
          },
          {
            label: "Live hold",
            value: cell.holds ? plural(cell.holds, "room night") : "None",
          },
        ];
  sources.push(
    { label: blockLabel, value: blockNames || "None" },
    { label: "Selected channel", value: channelLabels[channel] },
  );

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb
        separator="slash"
        items={[
          { label: "Rooms & Inventory", href: roomsHref },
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
        <Link
          href={`/properties/${propertyId}/reservations`}
          className={cn(primaryButton, "h-10 px-4 text-[13px]")}
        >
          View source records
        </Link>
      </header>

      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">Details</h2>
          <SummaryRows className="mt-2" rows={details} />
        </section>
        <div className="flex flex-col gap-4">
          <section className={cardClasses}>
            <h2 className="text-lg font-bold text-ink">Capacity sources</h2>
            <SummaryRows className="mt-2" rows={sources} />
          </section>
          <Note tone="info" title="Revalidate the entire stay">
            Nightly count is not sufficient alone; atomic full-stay feasibility
            and applicable channel/sales rules determine actual eligibility.
          </Note>
        </div>
      </div>
    </div>
  );
}
