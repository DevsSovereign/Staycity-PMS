"use client";

import {
  ArrowRight,
  BedDouble,
  CalendarDays,
  ChevronRight,
  CircleCheck,
  LayoutList,
  Tag,
  TriangleAlert,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import {
  blockState,
  compareRoomNames,
  isOccupied,
  type ApprovedRoomType,
  type RegisteredRoom,
} from "@/lib/data/room-registration";
import {
  useCalendarConfirmation,
  useRegisteredRooms,
  useToday,
} from "@/lib/rooms/registration-store";
import { cn } from "@/lib/utils/cn";
import { parseDateKey } from "@/lib/utils/dates";
import { StatCard, focusRing } from "../maintenance/maintenance-parts";
import { comingSoon } from "./rates-restrictions";
import { primaryButton } from "./room-parts";

type Condition = "occupied" | "ready" | "dirty" | "awaiting" | "blocked";

const conditionLabels: Record<Exclude<Condition, "occupied">, string> = {
  ready: "Ready to assign",
  dirty: "Needs cleaning",
  awaiting: "Awaiting room check",
  blocked: "Maintenance block",
};

const attentionLabels: Record<"dirty" | "awaiting" | "blocked", string> = {
  dirty: "Dirty",
  awaiting: "Awaiting room check",
  blocked: "Maintenance block",
};

const attentionTones: Record<"dirty" | "awaiting" | "blocked", string> = {
  dirty: "bg-[#fef3e6] text-[#b25e09]",
  awaiting: "bg-brand-50 text-brand-600",
  blocked: "bg-[#fdecec] text-danger",
};

const readinessColors: Record<Exclude<Condition, "occupied">, string> = {
  ready: "#1fa855",
  dirty: "#e8a317",
  awaiting: "#8ea4d2",
  blocked: "#c2504f",
};

const longDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const linkClasses = cn(
  "flex items-center gap-1.5 rounded text-xs font-semibold whitespace-nowrap text-brand-600 hover:text-brand-700",
  focusRing,
);

const tileClasses = cn(
  "flex w-full items-center gap-3 rounded-lg border border-line bg-canvas/60 px-3.5 py-2.5 text-left transition-colors hover:border-brand-500/40 hover:bg-brand-50/50",
  focusRing,
);

type Segment = { label: string; value: number; color: string };

function Donut({
  segments,
  total,
  caption,
}: {
  segments: Segment[];
  total: number;
  caption: string;
}) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const visible = segments.filter((segment) => segment.value > 0);
  const gap = visible.length > 1 ? 3 : 0;
  let offset = 0;

  return (
    <div
      role="img"
      aria-label={`${total} ${caption}: ${segments.map((segment) => `${segment.label} ${segment.value}`).join(", ")}`}
      className="relative flex size-[156px] shrink-0 items-center justify-center"
    >
      <svg viewBox="0 0 128 128" className="absolute inset-0 -rotate-90">
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          strokeWidth="18"
          className="stroke-[#f2f4f7]"
        />
        {total > 0
          ? visible.map((segment) => {
              const length = (segment.value / total) * circumference;
              const dash = Math.max(length - gap, 0);
              const circle = (
                <circle
                  key={segment.label}
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="none"
                  strokeWidth="18"
                  stroke={segment.color}
                  strokeDasharray={`${dash} ${circumference - dash}`}
                  strokeDashoffset={-offset}
                />
              );
              offset += length;
              return circle;
            })
          : null}
      </svg>
      <div className="flex size-[104px] flex-col items-center justify-center rounded-full bg-surface text-center">
        <p className="text-2xl leading-none font-bold text-ink">{total}</p>
        <p className="mt-1 text-[11px] text-ink-muted">{caption}</p>
      </div>
    </div>
  );
}

function Legend({
  segments,
  total,
  showPercent = false,
}: {
  segments: Segment[];
  total: number;
  showPercent?: boolean;
}) {
  return (
    <ul className="flex w-full max-w-[260px] flex-col">
      {segments.map((segment) => (
        <li
          key={segment.label}
          className={cn(
            "flex items-center gap-2.5 py-2 text-xs",
            showPercent && "border-b border-line last:border-b-0",
          )}
        >
          <span
            aria-hidden="true"
            className="size-2 shrink-0 rounded-full"
            style={{ backgroundColor: segment.color }}
          />
          <span className="min-w-0 flex-1 text-ink">{segment.label}</span>
          <span className="w-8 text-right font-semibold text-ink">
            {segment.value}
          </span>
          {showPercent ? (
            <span className="w-10 text-right text-ink-muted">
              {total ? Math.round((segment.value / total) * 100) : 0}%
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function ManageTile({
  icon: Icon,
  tone,
  title,
  description,
}: {
  icon: LucideIcon;
  tone: string;
  title: string;
  description: string;
}) {
  return (
    <>
      <span
        className={cn(
          "flex size-7 shrink-0 items-center justify-center rounded-md",
          tone,
        )}
      >
        <Icon className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold text-ink">
          {title}
        </span>
        <span className="block text-[11px] text-ink-muted">{description}</span>
      </span>
      <ChevronRight
        className="size-4 shrink-0 text-ink-muted"
        aria-hidden="true"
      />
    </>
  );
}

type RoomsOperationsProps = {
  propertyId: string;
  roomTypes: ApprovedRoomType[];
};

export function RoomsOperations({
  propertyId,
  roomTypes,
}: RoomsOperationsProps) {
  const rooms = useRegisteredRooms(propertyId);
  const today = useToday();
  const confirmation = useCalendarConfirmation(propertyId);
  const roomsHref = `/properties/${propertyId}/rooms`;
  const approved = roomTypes.reduce((total, type) => total + type.approved, 0);
  const typeNames = new Map(roomTypes.map((type) => [type.id, type.name]));

  const conditionOf = (room: RegisteredRoom): Condition => {
    if (room.block && blockState(room.block, today) === "active")
      return "blocked";
    if (isOccupied(propertyId, room)) return "occupied";
    if (room.housekeeping === "dirty") return "dirty";
    if (room.housekeeping === "not-assessed") return "awaiting";
    return "ready";
  };

  const withConditions = rooms.map((room) => ({
    room,
    condition: conditionOf(room),
  }));
  const count = (condition: Condition, list = withConditions) =>
    list.filter((item) => item.condition === condition).length;

  const occupied = count("occupied");
  const vacant = rooms.length - occupied;
  const ready = count("ready");
  const attention = withConditions
    .filter(
      (
        item,
      ): item is {
        room: RegisteredRoom;
        condition: "dirty" | "awaiting" | "blocked";
      } =>
        item.condition === "dirty" ||
        item.condition === "awaiting" ||
        item.condition === "blocked",
    )
    .sort((a, b) => compareRoomNames(a.room.name, b.room.name));

  const occupancySegments: Segment[] = [
    { label: "Occupied now", value: occupied, color: "#0b6cbf" },
    { label: "Vacant now", value: vacant, color: "#b9dcf3" },
  ];
  const readinessSegments: Segment[] = (
    ["ready", "dirty", "awaiting", "blocked"] as const
  ).map((condition) => ({
    label: conditionLabels[condition],
    value: count(condition),
    color: readinessColors[condition],
  }));

  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">Rooms Overview</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Monitor room occupancy, readiness and availability at a glance.
          </p>
        </div>
        {today ? (
          <p className="flex h-10 items-center gap-2 rounded-lg border border-line bg-surface px-3.5 text-xs font-semibold text-ink">
            <CalendarDays
              className="size-4 text-ink-muted"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            Today, {longDate.format(parseDateKey(today))}
          </p>
        ) : null}
      </header>

      <dl className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Registered rooms"
          value={rooms.length}
          hint={`${rooms.length} of ${approved} approved rooms`}
          icon={BedDouble}
          tone="bg-brand-50 text-brand-500"
        />
        <StatCard
          label="Occupied rooms"
          value={occupied}
          hint="Rooms with checked-in stays"
          icon={UserRound}
          tone="bg-[#f1ebfd] text-[#7c3aed]"
        />
        <StatCard
          label="Ready to assign"
          value={ready}
          hint="Vacant, Ready and unblocked"
          icon={CircleCheck}
          tone="bg-success-50 text-success"
        />
        <StatCard
          label="Rooms needing attention"
          value={attention.length}
          hint="Vacant rooms that need action"
          icon={TriangleAlert}
          tone="bg-[#fef3e6] text-[#b25e09]"
        />
      </dl>

      {confirmation ? null : (
        <section className="mt-5 flex flex-wrap items-center gap-4 rounded-xl border border-brand-500/15 bg-brand-50 p-4 sm:px-5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-brand-600">
            <CalendarDays
              className="size-[18px]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-ink">
              Opening calendar pending
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Confirm existing bookings and blocked dates before Marketplace
              publication.
            </p>
          </div>
          <Link
            href={`${roomsHref}/calendar`}
            className={cn(primaryButton, "h-10 px-5 text-[13px]")}
          >
            Review opening calendar
          </Link>
        </section>
      )}

      <section className="mt-5 rounded-xl border border-line bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-ink">Room Status Overview</h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              See which rooms are occupied and which vacant rooms are ready to
              assign.
            </p>
          </div>
          <Link href={`${roomsHref}/physical`} className={linkClasses}>
            View all rooms
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-5 grid gap-6 lg:grid-cols-2 lg:divide-x lg:divide-line">
          <div>
            <h3 className="text-sm font-bold text-ink">Occupancy Status</h3>
            <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row sm:pl-4">
              <Donut
                segments={occupancySegments}
                total={rooms.length}
                caption="Registered rooms"
              />
              <Legend
                segments={occupancySegments}
                total={rooms.length}
                showPercent
              />
            </div>
          </div>
          <div className="lg:pl-6">
            <h3 className="text-sm font-bold text-ink">
              Vacant Room Readiness
            </h3>
            <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row sm:pl-4">
              <Donut
                segments={readinessSegments}
                total={vacant}
                caption="Vacant rooms"
              />
              <Legend segments={readinessSegments} total={vacant} />
            </div>
          </div>
        </div>
      </section>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">
        <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-ink">Room Types</h2>
            <button
              type="button"
              onClick={() => comingSoon("Room Types")}
              className={linkClasses}
            >
              View all room types
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[400px] text-left text-xs">
              <thead>
                <tr className="bg-canvas text-ink-muted">
                  <th
                    scope="col"
                    className="rounded-l-lg px-3 py-2.5 font-semibold"
                  >
                    Room type
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-center font-semibold"
                  >
                    Total rooms
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-center font-semibold"
                  >
                    Occupied
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-center font-semibold"
                  >
                    Ready
                  </th>
                  <th scope="col" className="rounded-r-lg px-3 py-2.5">
                    <span className="sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {roomTypes.map((type) => {
                  const ofType = withConditions.filter(
                    (item) => item.room.roomTypeId === type.id,
                  );
                  return (
                    <tr
                      key={type.id}
                      className="border-b border-line last:border-b-0"
                    >
                      <td className="px-3 py-3.5 text-[13px] text-ink">
                        {type.name}
                      </td>
                      <td className="px-3 py-3.5 text-center text-ink">
                        {ofType.length}
                      </td>
                      <td className="px-3 py-3.5 text-center text-ink">
                        {count("occupied", ofType)}
                      </td>
                      <td className="px-3 py-3.5 text-center text-ink">
                        {count("ready", ofType)}
                      </td>
                      <td className="px-3 py-3.5 text-right">
                        <Link
                          href={`${roomsHref}/physical?type=${type.id}`}
                          aria-label={`View ${type.name} rooms`}
                          className={cn(
                            "inline-flex rounded text-brand-600 hover:text-brand-700",
                            focusRing,
                          )}
                        >
                          <ChevronRight className="size-4" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-ink">
              Rooms Needing Attention
            </h2>
            <button
              type="button"
              onClick={() => comingSoon("Attention list")}
              className={linkClasses}
            >
              View attention list
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[420px] text-left text-xs">
              <thead>
                <tr className="bg-canvas text-ink-muted">
                  <th
                    scope="col"
                    className="rounded-l-lg px-3 py-2.5 font-semibold"
                  >
                    Room
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Room type
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Current condition
                  </th>
                  <th
                    scope="col"
                    className="rounded-r-lg px-3 py-2.5 font-semibold"
                  >
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {attention.slice(0, 5).map(({ room, condition }) => (
                  <tr
                    key={room.id}
                    className="border-b border-line last:border-b-0"
                  >
                    <td className="px-3 py-2 font-semibold text-ink">
                      {room.name}
                    </td>
                    <td className="px-3 py-2 text-ink-muted">
                      {typeNames.get(room.roomTypeId)}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={cn(
                          "inline-flex h-5 items-center rounded-full px-2 text-[11px] font-semibold whitespace-nowrap",
                          attentionTones[condition],
                        )}
                      >
                        {attentionLabels[condition]}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <Link
                        href={`${roomsHref}/physical?type=${room.roomTypeId}&room=${encodeURIComponent(room.id)}`}
                        className={cn(
                          "inline-flex h-7 items-center rounded-md border border-brand-500/50 px-2.5 text-[11px] font-semibold whitespace-nowrap text-brand-600 transition-colors hover:bg-brand-50",
                          focusRing,
                        )}
                      >
                        View room
                      </Link>
                    </td>
                  </tr>
                ))}
                {attention.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-3 py-8 text-center text-[13px] text-ink-muted"
                    >
                      All vacant rooms are ready to assign.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section className="mt-5 rounded-xl border border-line bg-surface p-4 sm:p-5 lg:w-[calc(50%-10px)]">
        <h2 className="text-lg font-bold text-ink">
          Manage Rooms &amp; Inventory
        </h2>
        <div className="mt-4 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => comingSoon("Room Types")}
            className={tileClasses}
          >
            <ManageTile
              icon={LayoutList}
              tone="bg-brand-50 text-brand-500"
              title="Room Types"
              description="View approved room types"
            />
          </button>
          <Link href={`${roomsHref}/physical`} className={tileClasses}>
            <ManageTile
              icon={BedDouble}
              tone="bg-brand-50 text-brand-500"
              title="Physical Rooms"
              description="View and manage individual rooms"
            />
          </Link>
          <Link href={`${roomsHref}/rates`} className={tileClasses}>
            <ManageTile
              icon={Tag}
              tone="bg-[#f1ebfd] text-[#7c3aed]"
              title="Rates & Restrictions"
              description="Manage prices and booking rules"
            />
          </Link>
          <Link href={`${roomsHref}/calendar`} className={tileClasses}>
            <ManageTile
              icon={CalendarDays}
              tone="bg-success-50 text-success"
              title="Availability Calendar"
              description="Review availability and blocked dates"
            />
          </Link>
        </div>
      </section>
    </div>
  );
}
