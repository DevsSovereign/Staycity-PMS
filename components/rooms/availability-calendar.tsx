"use client";

import { OptionLabel } from "@/components/ui/option-select";
import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  FileText,
  Lock,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { Calendar } from "@/components/ui/calendar";
import { LoadError } from "@/components/ui/load-error";
import { Menu } from "@/components/ui/menu";
import { Paged } from "@/components/ui/paged";
import { PageSpinner } from "@/components/ui/page-spinner";
import { SelectMenu } from "@/components/ui/select-menu";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import type { Block } from "@/lib/api/inventory";
import { availabilityApi, availabilityKeys } from "@/lib/api/rates";
import { reservationsApi, reservationKeys } from "@/lib/api/reservations";
import {
  dateKey,
  formatDayKey,
  nightSpan,
  shiftDay,
  stayRange,
} from "@/lib/rooms/format";
import {
  offerImages,
  offerName,
  useAllBlocks,
  useOffers,
  useSetupProgress,
  useSetupRecords,
  useToday,
} from "@/lib/rooms/inventory";
import { cn } from "@/lib/utils/cn";
import {
  addDays,
  parseDateKey,
  startOfMonth,
  toDateKey,
} from "@/lib/utils/dates";
import { focusRing } from "../maintenance/maintenance-parts";
import { BlockDatesModal } from "./block-dates-modal";
import { ConfirmCalendarModal } from "./calendar-modals";
import { RoomTypePhoto } from "./room-parts";

type Tab = "availability" | "reservations";
type ModalKind = "block" | "confirm";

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

const bookingWindow = 180;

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
  return `${stampDay.format(date)} at ${time}`;
}

export function isOpenBlock(block: Block) {
  return block.status === "ACTIVE" || block.status === "SCHEDULED";
}

export function blockRoomName(block: Block) {
  return block.space?.identifier ?? "";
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
  action?: ReactNode;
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

function EmptyLine({ children }: { children: ReactNode }) {
  return (
    <p className="py-10 text-center text-[13px] text-ink-muted">{children}</p>
  );
}

type AvailabilityCalendarProps = { propertyId: string };

export function AvailabilityCalendar(props: AvailabilityCalendarProps) {
  const today = useToday();
  if (!today) return <PageSpinner />;
  return <CalendarView {...props} today={today} />;
}

function CalendarView({
  propertyId,
  today,
}: AvailabilityCalendarProps & { today: string }) {
  const workspace = useWorkspace();
  const apiId = workspace.propertyId;
  const canBlock = workspace.can("maintenance.write");
  const canConfirm = workspace.can("setup.write");
  const [tab, setTab] = useState<Tab>("availability");
  const [weekStart, setWeekStart] = useState(today);
  const [typeFilter, setTypeFilter] = useState("all");
  const [modal, setModal] = useState<ModalKind | null>(null);
  const roomsHref = `/properties/${propertyId}/rooms`;

  const start = parseDateKey(weekStart);
  const days = Array.from({ length: 7 }, (_, index) => addDays(start, index));
  const weekEnd = shiftDay(weekStart, 7);
  const offerId = typeFilter === "all" ? undefined : typeFilter;

  const offers = useOffers();
  const progress = useSetupProgress();
  const records = useSetupRecords();
  const availability = useQuery({
    queryKey: availabilityKeys.range(apiId, weekStart, weekEnd, offerId),
    queryFn: () => availabilityApi.range(apiId, weekStart, weekEnd, offerId),
  });
  const bookingsEnd = shiftDay(today, bookingWindow);
  const calendar = useQuery({
    queryKey: reservationKeys.calendar(apiId, today, bookingsEnd),
    queryFn: () => reservationsApi.calendar(apiId, today, bookingsEnd),
  });
  const blocksQuery = useAllBlocks();

  const offerList = offers.data ?? [];
  const byOffer = progress.data?.inventory.byOffer ?? [];
  const approvedOf = (id: string) =>
    byOffer.find((item) => item.offerId === id)?.approvedQuantity ??
    offerList.find((item) => item.id === id)?.approvedQuantity ??
    null;
  const offerOf = (id: string) => offerList.find((item) => item.id === id);

  const stays = (calendar.data?.rows ?? [])
    .flatMap((row) =>
      row.stays.map((stay) => ({ ...stay, offerName: row.name })),
    )
    .filter((stay) => stay.until > today)
    .sort((a, b) => a.from.localeCompare(b.from));
  const blocks = (blocksQuery.data ?? [])
    .filter(isOpenBlock)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  const inventory = progress.data?.inventory;
  const opening = records.data?.openingCalendar ?? null;
  const confirmedAt = opening?.confirmedAt ?? null;

  const reviewBlocks = () => {
    setModal(null);
    setTab("availability");
    requestAnimationFrame(() =>
      document
        .getElementById("unavailable-dates")
        ?.scrollIntoView({ behavior: "smooth", block: "center" }),
    );
  };

  const rows = availability.data ?? [];

  const reservationsTable = calendar.error ? (
    <LoadError
      error={calendar.error}
      onRetry={() => calendar.refetch()}
      retrying={calendar.isFetching}
      className="py-10"
    />
  ) : calendar.isPending ? (
    <PageSpinner />
  ) : stays.length ? (
    <Paged rows={stays}>
      {(pageRows) => (
        <div className="mt-4 overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[640px] text-left text-[13px]">
            <thead className="bg-brand-50/70">
              <tr>
                {["Guest", "Room type", "Reference", "Stay", "Nights"].map(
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
              {pageRows.map((stay) => (
                <tr key={stay.stayId}>
                  <td className="h-12 px-4 font-semibold text-ink">
                    {workspace.can("reservations.read") ? (
                      <Link
                        href={`/properties/${propertyId}/reservations/${stay.reservationId}`}
                        className={cn(
                          "rounded hover:text-brand-600",
                          focusRing,
                        )}
                      >
                        {stay.guestName}
                      </Link>
                    ) : (
                      stay.guestName
                    )}
                  </td>
                  <td className="px-4 text-ink-muted">{stay.offerName}</td>
                  <td className="px-4 text-ink-muted">{stay.reference}</td>
                  <td className="px-4 text-ink-muted">
                    {stayRange(stay.from, stay.until)}
                  </td>
                  <td className="px-4 text-ink-muted">{stay.nights}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Paged>
  ) : (
    <EmptyLine>No existing bookings recorded</EmptyLine>
  );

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
          <li aria-hidden="true">/</li>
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
        {canBlock ? (
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setModal("block")}
              className={outlineButton}
            >
              <Lock className="size-4" strokeWidth={1.75} />
              Block dates
            </button>
          </div>
        ) : null}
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
          {records.error ? (
            <LoadError
              error={records.error}
              onRetry={() => records.refetch()}
              retrying={records.isFetching}
              className="py-8"
            />
          ) : records.isPending ? null : opening && confirmedAt ? (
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
                    Opens {formatDayKey(dateKey(opening.openingDate) ?? "")} ·
                    Confirmed {formatConfirmedAt(confirmedAt)}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                {canConfirm ? (
                  <button
                    type="button"
                    onClick={() => setModal("confirm")}
                    className={cn(outlineButton, "min-w-[140px]")}
                  >
                    Update
                  </button>
                ) : null}
                <Link
                  href={roomsHref}
                  className={cn(outlineButton, "min-w-[140px]")}
                >
                  Back to setup
                </Link>
              </div>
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
              {canConfirm ? (
                <button
                  type="button"
                  disabled={calendar.isPending || blocksQuery.isPending}
                  onClick={() => setModal("confirm")}
                  className={cn(
                    "inline-flex h-10 min-w-[160px] items-center justify-center rounded-lg bg-brand-500 px-5 text-[13px] font-semibold text-white transition-colors hover:bg-brand-600 disabled:pointer-events-none disabled:bg-brand-500/40",
                    focusRing,
                  )}
                >
                  Review &amp; confirm
                </button>
              ) : null}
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
                      ...offerList.map((offer) => ({
                        value: offer.id,
                        label: offerName(offer),
                      })),
                    ]}
                    align="end"
                    className="[&>button]:text-xs"
                  />
                </div>
              </div>
            </div>

            {availability.error ? (
              <LoadError
                error={availability.error}
                onRetry={() => availability.refetch()}
                retrying={availability.isFetching}
                className="py-10"
              />
            ) : availability.isPending ? (
              <PageSpinner />
            ) : rows.length === 0 ? (
              <EmptyLine>
                {typeFilter === "all"
                  ? "No room types are on the calendar yet"
                  : "No availability for this room type"}
              </EmptyLine>
            ) : (
              <Paged rows={rows} resetKey={typeFilter}>
                {(pageRows) => (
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
                        {pageRows.map((row) => {
                          const registered = row.days[0]?.registered ?? 0;
                          const approved = approvedOf(row.offerId);
                          const offer = offerOf(row.offerId);
                          const name = offer ? offerName(offer) : row.offerName;
                          return (
                            <tr key={row.offerId}>
                              <th
                                scope="row"
                                className="border-b border-line px-3 py-2 text-left font-normal"
                              >
                                <span className="flex items-center gap-3">
                                  <RoomTypePhoto
                                    name={name}
                                    src={
                                      offer ? offerImages(offer)[0]?.url : null
                                    }
                                    sizes="48px"
                                    className="h-9 w-11 shrink-0 rounded-md"
                                  />
                                  <span>
                                    <span className="block text-[13px] font-semibold text-ink">
                                      {name}
                                    </span>
                                    <span className="block text-[11px] text-ink-muted">
                                      {approved === null
                                        ? `${registered} registered`
                                        : `${Math.min(registered, approved)} of ${approved} registered`}
                                    </span>
                                  </span>
                                </span>
                              </th>
                              {days.map((day) => {
                                const night = toDateKey(day);
                                const cell = row.days.find(
                                  (item) => item.date === night,
                                );
                                const blocked = cell?.blocked ?? 0;
                                const free = cell?.sellable ?? 0;
                                return (
                                  <td
                                    key={night}
                                    className="border-b border-line py-1.5"
                                  >
                                    <div
                                      className={cn(
                                        "flex h-12 flex-col items-center justify-center rounded-lg",
                                        !cell || !cell.registered
                                          ? "bg-[#f2f4f7] text-ink-muted"
                                          : blocked
                                            ? "bg-[#fef3e6] text-[#b25e09]"
                                            : free === 0
                                              ? "bg-[#fdecec] text-danger"
                                              : "bg-success-50 text-success",
                                      )}
                                      aria-label={
                                        !cell
                                          ? `${name}, ${formatDayKey(night)}: unavailable`
                                          : cell.registered
                                            ? `${name}, ${formatDayKey(night)}: ${free} remaining${blocked ? `, ${blocked} blocked` : ""}`
                                            : `${name}, ${formatDayKey(night)}: no rooms registered`
                                      }
                                    >
                                      <span className="text-base leading-none font-bold">
                                        {cell && cell.registered ? free : "—"}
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
                )}
              </Paged>
            )}

            {inventory ? (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <p className="text-xs text-ink-muted">
                  <span className="mr-3 font-bold text-ink">
                    {inventory.registered} of {inventory.approved} rooms
                    registered
                  </span>
                  Only registered rooms count toward nightly availability.
                </p>
                {inventory.remaining > 0 && workspace.can("inventory.write") ? (
                  <Link href={roomsHref} className={linkClasses}>
                    Continue registration
                    <ArrowRight className="size-4" />
                  </Link>
                ) : null}
              </div>
            ) : null}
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
              {calendar.error ? (
                <LoadError
                  error={calendar.error}
                  onRetry={() => calendar.refetch()}
                  retrying={calendar.isFetching}
                  className="py-10"
                />
              ) : calendar.isPending ? (
                <PageSpinner />
              ) : stays.length ? (
                <ul className="divide-y divide-line">
                  {stays.slice(0, 5).map((stay) => (
                    <li
                      key={stay.stayId}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div>
                        <p className="text-[13px] font-semibold text-ink">
                          {stay.guestName}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {stay.offerName}
                          {stay.room ? ` · Room ${stay.room.identifier}` : ""}
                        </p>
                      </div>
                      <p className="text-[13px] font-semibold text-ink">
                        {stayRange(stay.from, stay.until)}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyLine>No existing bookings recorded</EmptyLine>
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
              {blocksQuery.error ? (
                <LoadError
                  error={blocksQuery.error}
                  onRetry={() => blocksQuery.refetch()}
                  retrying={blocksQuery.isFetching}
                  className="py-10"
                />
              ) : blocksQuery.isPending ? (
                <PageSpinner />
              ) : blocks.length ? (
                <>
                  <ul className="divide-y divide-line">
                    {blocks.slice(0, 3).map((block) => (
                      <li key={block.id} className="py-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-[13px] font-semibold text-ink">
                              <Link
                                href={`${roomsHref}/blocks/${encodeURIComponent(block.reference)}`}
                                className={cn(
                                  "rounded hover:text-brand-600",
                                  focusRing,
                                )}
                              >
                                Room {blockRoomName(block)}
                                {block.offer?.name
                                  ? ` · ${block.offer.name}`
                                  : ""}
                              </Link>
                            </p>
                            <p className="mt-0.5 text-xs text-ink-muted">
                              <OptionLabel
                                group="maintenance.blockReasons"
                                value={block.reason}
                              />
                            </p>
                          </div>
                          <span
                            className={cn(
                              "inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-[11px] font-semibold",
                              block.status === "SCHEDULED"
                                ? "bg-[#fef3e6] text-[#b25e09]"
                                : "bg-[#fdecec] text-danger",
                            )}
                          >
                            {block.status === "SCHEDULED"
                              ? "Scheduled"
                              : "Active"}
                          </span>
                        </div>
                        <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-3">
                          <div>
                            <dt className="text-[11px] text-ink-muted">
                              Nights blocked
                            </dt>
                            <dd className="mt-0.5 text-[13px] font-semibold text-ink">
                              {block.expectedEndDate
                                ? nightSpan(
                                    block.startDate,
                                    block.expectedEndDate,
                                  )
                                : `From ${formatDayKey(block.startDate)}`}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[11px] text-ink-muted">
                              First night after block
                            </dt>
                            <dd className="mt-0.5 text-[13px] font-semibold text-ink">
                              {block.expectedEndDate
                                ? formatDayKey(block.expectedEndDate)
                                : "Until released"}
                            </dd>
                          </div>
                        </dl>
                      </li>
                    ))}
                  </ul>
                  {blocks.length > 3 ? (
                    <p className="pb-2 text-xs text-ink-muted">
                      And {blocks.length - 3} more{" "}
                      {blocks.length - 3 === 1 ? "block" : "blocks"}.
                    </p>
                  ) : null}
                  <div className="flex justify-end">
                    <Link href={`${roomsHref}/blocks`} className={linkClasses}>
                      View all blocks
                      <ArrowRight className="size-4" />
                    </Link>
                  </div>
                </>
              ) : (
                <EmptyLine>No unavailable dates recorded</EmptyLine>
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
                Current and upcoming stays on the books
              </p>
            </div>
          </div>
          {reservationsTable}
        </section>
      )}

      {modal === "block" ? (
        <BlockDatesModal
          propertyId={propertyId}
          onClose={() => setModal(null)}
        />
      ) : null}
      {modal === "confirm" ? (
        <ConfirmCalendarModal
          bookings={stays.length}
          blocks={blocks.length}
          openingCalendar={opening}
          onClose={() => setModal(null)}
          onReviewReservations={() => {
            setModal(null);
            setTab("reservations");
          }}
          onReviewBlocks={reviewBlocks}
          onBlockDates={canBlock ? () => setModal("block") : undefined}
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
