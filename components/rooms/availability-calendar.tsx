"use client";

import { useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  FileText,
  Lock,
  Plus,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { Calendar } from "@/components/ui/calendar";
import { Menu } from "@/components/ui/menu";
import { PageSpinner } from "@/components/ui/page-spinner";
import { SelectMenu } from "@/components/ui/select-menu";
import {
  blockReasons,
  blockState,
  formatDayKey,
  formatNightRange,
  formatStayRange,
  nightsBetween,
  pluralRoomType,
  type ApprovedRoomType,
} from "@/lib/data/room-registration";
import {
  useCalendarConfirmation,
  useExistingBookings,
  useRegisteredRooms,
  useToday,
} from "@/lib/rooms/registration-store";
import { cn } from "@/lib/utils/cn";
import {
  addDays,
  parseDateKey,
  startOfMonth,
  toDateKey,
} from "@/lib/utils/dates";
import { focusRing } from "../maintenance/maintenance-parts";
import { BlockDatesModal } from "./block-dates-modal";
import { ConfirmCalendarModal, RecordBookingModal } from "./calendar-modals";
import { RoomTypePhoto } from "./room-parts";

type Tab = "availability" | "reservations";
type ModalKind = "block" | "booking" | "confirm";

const outlineButton = cn(
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-brand-500/40 bg-surface px-4 text-[13px] font-semibold whitespace-nowrap text-brand-600 transition-colors hover:bg-brand-50",
  focusRing,
);

const iconButton = cn(
  "flex size-9 items-center justify-center rounded-lg border border-line bg-surface text-ink-muted transition-colors hover:bg-canvas hover:text-ink",
  focusRing,
);

const linkClasses = cn(
  "flex w-fit items-center gap-1.5 rounded text-xs font-semibold text-brand-600 hover:text-brand-700",
  focusRing,
);

const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short" });
const monthYear = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
});
const stampDay = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function formatWeekRange(start: Date) {
  const end = addDays(start, 6);
  const sameMonth = start.getMonth() === end.getMonth();
  return sameMonth
    ? `${start.getDate()}–${end.getDate()} ${monthYear.format(end)}`
    : `${start.getDate()} ${monthYear.format(start).split(" ")[0]} – ${end.getDate()} ${monthYear.format(end)}`;
}

function formatConfirmedAt(iso: string) {
  const date = new Date(iso);
  const hours = date.getHours();
  const time = `${hours % 12 || 12}:${String(date.getMinutes()).padStart(2, "0")} ${hours < 12 ? "AM" : "PM"}`;
  return `${stampDay.format(date)} at ${time} WAT`;
}

function CardHeading({
  icon: Icon,
  tone,
  title,
  action,
}: {
  icon: typeof Lock;
  tone: string;
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "flex size-9 items-center justify-center rounded-lg",
            tone,
          )}
        >
          <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <h2 className="text-base font-bold text-ink">{title}</h2>
      </div>
      {action}
    </div>
  );
}

type AvailabilityCalendarProps = {
  propertyId: string;
  propertyName: string;
  roomTypes: ApprovedRoomType[];
};

export function AvailabilityCalendar(props: AvailabilityCalendarProps) {
  const today = useToday();
  if (!today) return <PageSpinner />;
  return <CalendarView {...props} today={today} />;
}

function CalendarView({
  propertyId,
  propertyName,
  roomTypes,
  today,
}: AvailabilityCalendarProps & { today: string }) {
  const rooms = useRegisteredRooms(propertyId);
  const bookings = useExistingBookings(propertyId);
  const confirmation = useCalendarConfirmation(propertyId);
  const [tab, setTab] = useState<Tab>("availability");
  const [weekStart, setWeekStart] = useState(today);
  const [typeFilter, setTypeFilter] = useState("all");
  const [modal, setModal] = useState<ModalKind | null>(null);
  const roomsHref = `/properties/${propertyId}/rooms`;

  const start = parseDateKey(weekStart);
  const days = Array.from({ length: 7 }, (_, index) => addDays(start, index));
  const typeNames = new Map(roomTypes.map((type) => [type.id, type.name]));

  const registeredOf = (typeId: string) =>
    rooms.filter((room) => room.roomTypeId === typeId);
  const blockedOn = (typeId: string, night: string) =>
    registeredOf(typeId).filter(
      (room) =>
        room.block && room.block.from <= night && night < room.block.until,
    ).length;
  const bookedOn = (typeId: string, night: string) =>
    bookings
      .filter(
        (booking) =>
          booking.roomTypeId === typeId &&
          booking.checkIn <= night &&
          night < booking.checkOut,
      )
      .reduce((total, booking) => total + booking.rooms, 0);
  const available = (typeId: string, night: string) =>
    registeredOf(typeId).length -
    blockedOn(typeId, night) -
    bookedOn(typeId, night);

  const approvedTotal = roomTypes.reduce(
    (total, type) => total + type.approved,
    0,
  );
  const registeredTotal = roomTypes.reduce(
    (total, type) =>
      total + Math.min(registeredOf(type.id).length, type.approved),
    0,
  );
  const visibleTypes = roomTypes.filter(
    (type) => typeFilter === "all" || type.id === typeFilter,
  );

  const upcomingBookings = bookings.filter(
    (booking) => booking.checkOut > today,
  );
  const blockedRooms = rooms
    .filter((room) => room.block && blockState(room.block, today) !== "ended")
    .sort((a, b) => (a.block?.from ?? "").localeCompare(b.block?.from ?? ""));

  const reviewBlocks = () => {
    setModal(null);
    setTab("availability");
    requestAnimationFrame(() =>
      document
        .getElementById("unavailable-dates")
        ?.scrollIntoView({ behavior: "smooth", block: "center" }),
    );
  };

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-xs">
        <ol className="flex items-center gap-1.5 text-ink-muted">
          <li>
            <Link
              href={roomsHref}
              className={cn(
                "rounded font-semibold text-brand-600 hover:text-brand-700",
                focusRing,
              )}
            >
              Rooms &amp; Inventory
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="size-3.5" />
          </li>
          <li aria-current="page">Calendar</li>
        </ol>
      </nav>

      <header className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">Calendar</h1>
          <p className="mt-1 text-sm text-ink-muted">
            See rooms remaining by night and review availability before opening
            on Marketplace.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setModal("booking")}
            className={outlineButton}
          >
            <Plus className="size-4" strokeWidth={2} />
            Record existing booking
          </button>
          <button
            type="button"
            onClick={() => setModal("block")}
            className={outlineButton}
          >
            <Lock className="size-4" strokeWidth={1.75} />
            Block dates
          </button>
        </div>
      </header>

      <div
        role="tablist"
        aria-label="Calendar views"
        className="mt-5 flex w-fit gap-1 rounded-lg border border-line bg-canvas p-1"
      >
        {(
          [
            ["availability", "Availability"],
            ["reservations", "Reservations"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={cn(
              "h-9 rounded-md px-4 text-[13px] font-semibold transition-colors",
              tab === value
                ? "bg-surface text-brand-600 shadow-sm"
                : "text-ink-muted hover:text-ink",
              focusRing,
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "availability" ? (
        <>
          {confirmation ? (
            <section className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-success/20 bg-success-50 p-4 sm:p-5">
              <div className="flex items-center gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-success/20 bg-surface text-success">
                  <CircleCheck className="size-5" strokeWidth={1.75} />
                </span>
                <div>
                  <h2 className="text-base font-bold text-ink">
                    Opening calendar confirmed
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Confirmed by {confirmation.by} ·{" "}
                    {formatConfirmedAt(confirmation.at)}
                  </p>
                </div>
              </div>
              <Link
                href={roomsHref}
                className={cn(outlineButton, "min-w-[140px]")}
              >
                Back to setup
              </Link>
            </section>
          ) : (
            <section className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-brand-500/15 bg-brand-50 p-4 sm:p-5">
              <div className="flex items-center gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-brand-500/15 bg-surface text-brand-600">
                  <CalendarDays className="size-5" strokeWidth={1.75} />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-base font-bold text-ink">
                      Opening calendar review
                    </h2>
                    <span className="inline-flex h-6 items-center rounded-full bg-[#fef3e6] px-2.5 text-[11px] font-semibold text-[#b25e09]">
                      Needs confirmation
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Confirm that existing bookings and unavailable dates are
                    accounted for.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModal("confirm")}
                className={cn(
                  "inline-flex h-10 min-w-[160px] items-center justify-center rounded-lg bg-brand-500 px-5 text-[13px] font-semibold text-white transition-colors hover:bg-brand-600",
                  focusRing,
                )}
              >
                Review &amp; confirm
              </button>
            </section>
          )}

          <section className="mt-5 rounded-xl border border-line bg-surface p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-ink">
                  Nightly availability
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Rooms remaining after bookings and blocks
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Previous week"
                    onClick={() => setWeekStart(toDateKey(addDays(start, -7)))}
                    className={iconButton}
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                  <WeekPicker
                    start={start}
                    today={parseDateKey(today)}
                    onSelect={(day) => setWeekStart(toDateKey(day))}
                  />
                  <button
                    type="button"
                    aria-label="Next week"
                    onClick={() => setWeekStart(toDateKey(addDays(start, 7)))}
                    className={iconButton}
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setWeekStart(today)}
                  className={cn(
                    "h-9 rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-brand-600 transition-colors hover:bg-brand-50",
                    focusRing,
                  )}
                >
                  Today
                </button>
                <div className="w-[150px]">
                  <SelectMenu
                    label="Room type"
                    value={typeFilter}
                    onChange={setTypeFilter}
                    options={[
                      { value: "all", label: "All room types" },
                      ...roomTypes.map((type) => ({
                        value: type.id,
                        label: type.name,
                      })),
                    ]}
                    align="end"
                    className="[&>button]:text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[820px] border-separate border-spacing-x-1.5 border-spacing-y-0 text-[13px]">
                <thead>
                  <tr>
                    <th
                      scope="col"
                      className="h-14 w-[200px] rounded-l-lg bg-brand-50/80 px-3 text-left text-xs font-semibold text-ink"
                    >
                      Room type
                    </th>
                    {days.map((day, index) => (
                      <th
                        key={toDateKey(day)}
                        scope="col"
                        className={cn(
                          "h-14 bg-brand-50/80 text-center",
                          index === days.length - 1 && "rounded-r-lg",
                          toDateKey(day) === today && "text-brand-600",
                        )}
                      >
                        <span className="block text-[11px] font-semibold text-ink-muted">
                          {weekday.format(day)}
                        </span>
                        <span className="block text-sm font-bold text-ink">
                          {String(day.getDate()).padStart(2, "0")}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleTypes.map((type) => {
                    const registered = registeredOf(type.id).length;
                    return (
                      <tr key={type.id}>
                        <th
                          scope="row"
                          className="border-b border-line px-3 py-2 text-left font-normal"
                        >
                          <span className="flex items-center gap-3">
                            <RoomTypePhoto
                              name={type.name}
                              sizes="48px"
                              className="h-9 w-11 shrink-0 rounded-md"
                            />
                            <span>
                              <span className="block text-[13px] font-semibold text-ink">
                                {type.name}
                              </span>
                              <span className="block text-[11px] text-ink-muted">
                                {Math.min(registered, type.approved)} of{" "}
                                {type.approved} registered
                              </span>
                            </span>
                          </span>
                        </th>
                        {days.map((day) => {
                          const night = toDateKey(day);
                          const blocked = registered
                            ? blockedOn(type.id, night)
                            : 0;
                          const free = Math.max(available(type.id, night), 0);
                          return (
                            <td
                              key={night}
                              className="border-b border-line py-1.5"
                            >
                              <div
                                className={cn(
                                  "flex h-12 flex-col items-center justify-center rounded-lg",
                                  !registered
                                    ? "bg-[#f2f4f7] text-ink-muted"
                                    : blocked
                                      ? "bg-[#fef3e6] text-[#b25e09]"
                                      : free === 0
                                        ? "bg-[#fdecec] text-danger"
                                        : "bg-success-50 text-success",
                                )}
                                aria-label={
                                  registered
                                    ? `${type.name}, ${formatDayKey(night)}: ${free} remaining${blocked ? `, ${blocked} blocked` : ""}`
                                    : `${type.name}, ${formatDayKey(night)}: no rooms registered`
                                }
                              >
                                <span className="text-base leading-none font-bold">
                                  {registered ? free : "—"}
                                </span>
                                {blocked ? (
                                  <span className="mt-1 flex items-center gap-1 text-[10px] font-semibold">
                                    <Lock
                                      className="size-2.5"
                                      strokeWidth={2.25}
                                    />
                                    {blocked} blocked
                                  </span>
                                ) : null}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <p className="text-xs text-ink-muted">
                <span className="mr-3 font-bold text-ink">
                  {registeredTotal} of {approvedTotal} rooms registered
                </span>
                Only registered rooms count toward nightly availability.
              </p>
              {registeredTotal < approvedTotal ? (
                <Link href={roomsHref} className={linkClasses}>
                  Continue registration
                  <ArrowRight className="size-4" />
                </Link>
              ) : null}
            </div>
          </section>

          <div className="mt-5 grid items-start gap-4 lg:grid-cols-2">
            <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
              <CardHeading
                icon={FileText}
                tone="bg-brand-50 text-brand-600"
                title="Existing bookings"
                action={
                  <button
                    type="button"
                    onClick={() => setTab("reservations")}
                    className={linkClasses}
                  >
                    View reservations
                    <ArrowRight className="size-4" />
                  </button>
                }
              />
              {upcomingBookings.length ? (
                <ul className="divide-y divide-line">
                  {upcomingBookings.slice(0, 5).map((booking) => (
                    <li
                      key={booking.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div>
                        <p className="text-[13px] font-semibold text-ink">
                          {booking.guest}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {booking.rooms}{" "}
                          {booking.rooms === 1
                            ? typeNames.get(booking.roomTypeId)
                            : pluralRoomType(
                                typeNames.get(booking.roomTypeId) ?? "Room",
                              )}
                        </p>
                      </div>
                      <p className="text-[13px] font-semibold text-ink">
                        {formatStayRange(booking.checkIn, booking.checkOut)}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-10 text-center text-[13px] text-ink-muted">
                  No existing bookings recorded
                </p>
              )}
            </section>

            <section
              id="unavailable-dates"
              className="rounded-xl border border-line bg-surface p-4 sm:p-5"
            >
              <CardHeading
                icon={Wrench}
                tone="bg-[#fef3e6] text-[#e8890c]"
                title="Unavailable dates"
              />
              {blockedRooms.length ? (
                <>
                  <ul className="divide-y divide-line">
                    {blockedRooms.slice(0, 3).map((room) => {
                      const block = room.block!;
                      const state = blockState(block, today);
                      return (
                        <li key={room.id} className="py-4">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-[13px] font-semibold text-ink">
                                Room {room.name} ·{" "}
                                {typeNames.get(room.roomTypeId)}
                              </p>
                              <p className="mt-0.5 text-xs text-ink-muted">
                                {block.note ??
                                  blockReasons.find(
                                    (item) => item.value === block.reason,
                                  )?.label}
                              </p>
                            </div>
                            <span
                              className={cn(
                                "inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-[11px] font-semibold",
                                state === "scheduled"
                                  ? "bg-[#fef3e6] text-[#b25e09]"
                                  : "bg-[#fdecec] text-danger",
                              )}
                            >
                              {state === "scheduled" ? "Scheduled" : "Active"}
                            </span>
                          </div>
                          <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-3">
                            <div>
                              <dt className="text-[11px] text-ink-muted">
                                Nights blocked
                              </dt>
                              <dd className="mt-0.5 text-[13px] font-semibold text-ink">
                                {formatNightRange(
                                  block.from,
                                  block.until,
                                  "long",
                                )}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[11px] text-ink-muted">
                                First night after block
                              </dt>
                              <dd className="mt-0.5 text-[13px] font-semibold text-ink">
                                {formatDayKey(block.until)}
                              </dd>
                            </div>
                          </dl>
                        </li>
                      );
                    })}
                  </ul>
                  {blockedRooms.length > 3 ? (
                    <p className="pb-2 text-xs text-ink-muted">
                      And {blockedRooms.length - 3} more blocked{" "}
                      {blockedRooms.length - 3 === 1 ? "room" : "rooms"}.
                    </p>
                  ) : null}
                  <div className="flex justify-end">
                    <Link
                      href={`/properties/${propertyId}/maintenance`}
                      className={linkClasses}
                    >
                      View in Maintenance
                      <ArrowRight className="size-4" />
                    </Link>
                  </div>
                </>
              ) : (
                <p className="py-10 text-center text-[13px] text-ink-muted">
                  No unavailable dates recorded
                </p>
              )}
            </section>
          </div>
        </>
      ) : (
        <section className="mt-5 rounded-xl border border-line bg-surface p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-ink">Reservations</h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Existing bookings recorded before opening on Marketplace
              </p>
            </div>
            <button
              type="button"
              onClick={() => setModal("booking")}
              className={outlineButton}
            >
              <Plus className="size-4" strokeWidth={2} />
              Record existing booking
            </button>
          </div>
          {bookings.length ? (
            <div className="mt-4 overflow-x-auto rounded-lg border border-line">
              <table className="w-full min-w-[640px] text-left text-[13px]">
                <thead className="bg-brand-50/70">
                  <tr>
                    {["Guest", "Room type", "Rooms", "Stay", "Nights"].map(
                      (column) => (
                        <th
                          key={column}
                          scope="col"
                          className="h-10 px-4 text-xs font-semibold text-ink-muted"
                        >
                          {column}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {bookings.map((booking) => (
                    <tr key={booking.id}>
                      <td className="h-12 px-4 font-semibold text-ink">
                        {booking.guest}
                      </td>
                      <td className="px-4 text-ink-muted">
                        {typeNames.get(booking.roomTypeId)}
                      </td>
                      <td className="px-4 text-ink-muted">{booking.rooms}</td>
                      <td className="px-4 text-ink-muted">
                        {formatStayRange(booking.checkIn, booking.checkOut)}
                      </td>
                      <td className="px-4 text-ink-muted">
                        {nightsBetween(booking.checkIn, booking.checkOut)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="py-12 text-center text-[13px] text-ink-muted">
              No existing bookings recorded
            </p>
          )}
        </section>
      )}

      {modal === "block" ? (
        <BlockDatesModal
          propertyId={propertyId}
          roomTypes={roomTypes}
          rooms={rooms}
          onClose={() => setModal(null)}
        />
      ) : null}
      {modal === "booking" ? (
        <RecordBookingModal
          propertyId={propertyId}
          roomTypes={roomTypes.filter((type) => registeredOf(type.id).length)}
          available={available}
          onClose={() => setModal(null)}
        />
      ) : null}
      {modal === "confirm" ? (
        <ConfirmCalendarModal
          propertyId={propertyId}
          propertyName={propertyName}
          bookings={upcomingBookings.length}
          blocks={blockedRooms.length}
          onClose={() => setModal(null)}
          onReviewReservations={() => {
            setModal(null);
            setTab("reservations");
          }}
          onReviewBlocks={reviewBlocks}
          onRecordBooking={() => setModal("booking")}
          onBlockDates={() => setModal("block")}
        />
      ) : null}
    </div>
  );
}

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
      triggerLabel={`Week of ${formatWeekRange(start)}`}
      triggerClassName={(open) =>
        cn(
          "flex h-9 items-center gap-2 rounded-lg border bg-surface px-3 text-xs font-semibold whitespace-nowrap text-ink transition-colors",
          open ? "border-brand-500" : "border-line hover:border-line-strong",
          focusRing,
        )
      }
      panelClassName="w-[296px] p-4"
      trigger={(open) => (
        <>
          <CalendarDays className="size-4 text-ink-muted" strokeWidth={1.75} />
          {formatWeekRange(start)}
          <ChevronDown
            className={cn(
              "size-4 text-ink-muted transition-transform",
              open && "rotate-180",
            )}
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
