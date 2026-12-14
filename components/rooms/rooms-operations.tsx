"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import {
  ArrowRight,
  BadgePercent,
  BedDouble,
  BrushCleaning,
  CalendarDays,
  ChevronRight,
  CircleCheck,
  Clock,
  Layers,
  Lock,
  Tag,
  UserRound,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import {
  blockState,
  isOccupied,
  type ApprovedRoomType,
  type RegisteredRoom,
} from "@/lib/data/room-registration";
import { useRegisteredRooms, useToday } from "@/lib/rooms/registration-store";
import { useRoomTypeList } from "@/lib/rooms/room-type-store";
import { cn } from "@/lib/utils/cn";
import { StatCard, focusRing } from "../maintenance/maintenance-parts";

export type Disposition = "occupied" | "ready" | "dirty" | "clean" | "blocked";

export const dispositionOrder: Disposition[] = [
  "occupied",
  "ready",
  "dirty",
  "clean",
  "blocked",
];

const dispositionLabels: Record<Disposition, string> = {
  occupied: "Occupied",
  ready: "Vacant · Ready",
  dirty: "Vacant · Dirty",
  clean: "Vacant · Clean",
  blocked: "Vacant · Blocked",
};

const dispositionColors: Record<Disposition, string> = {
  occupied: "#2a78d6",
  ready: "#1fa855",
  dirty: "#e8a317",
  clean: "#8d9bb0",
  blocked: "#d64545",
};

export function useDispositions(propertyId: string) {
  const rooms = useRegisteredRooms(propertyId);
  const today = useToday();
  const dispositionOf = (room: RegisteredRoom): Disposition => {
    if (room.block && blockState(room.block, today) === "active")
      return "blocked";
    if (room.occupied ?? isOccupied(propertyId, room)) return "occupied";
    if (room.housekeeping === "ready") return "ready";
    if (room.housekeeping === "dirty") return "dirty";
    return "clean";
  };
  return rooms.map((room) => ({ room, disposition: dispositionOf(room) }));
}

const stampFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
const timeFormat = new Intl.DateTimeFormat("en-GB", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

let stamp: string | null = null;

function snapshotStamp() {
  if (!stamp) {
    const now = new Date();
    stamp = `${stampFormat.format(now)} · ${timeFormat.format(now).toLowerCase()}`;
  }
  return stamp;
}

const noop = () => () => {};

const linkClasses = cn(
  "flex items-center gap-1.5 rounded text-[13px] font-semibold whitespace-nowrap text-brand-600 hover:text-brand-700",
  focusRing,
);

const cardClasses = "rounded-xl border border-line bg-surface p-4 sm:p-5";

function CardHeader({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-lg font-bold text-ink">{title}</h2>
        <p className="mt-0.5 text-[13px] text-ink-muted">{description}</p>
      </div>
      {action}
    </div>
  );
}

function DispositionBar({
  counts,
  total,
}: {
  counts: Record<Disposition, number>;
  total: number;
}) {
  const visible = dispositionOrder.filter((key) => counts[key] > 0);
  return (
    <div className="mt-4">
      <div
        role="img"
        aria-label={dispositionOrder
          .map((key) => `${dispositionLabels[key]} ${counts[key]}`)
          .join(", ")}
        className="flex h-3 w-full gap-[2px]"
      >
        {total === 0 ? (
          <span className="h-full w-full rounded bg-[#f2f4f7]" />
        ) : (
          visible.map((key) => (
            <span
              key={key}
              className="group relative h-full first:rounded-l last:rounded-r"
              style={{
                width: `${(counts[key] / total) * 100}%`,
                backgroundColor: dispositionColors[key],
              }}
            >
              <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 rounded-md bg-ink px-2 py-1 text-[11px] font-semibold whitespace-nowrap text-white group-hover:block">
                {dispositionLabels[key]} · {counts[key]}
              </span>
            </span>
          ))
        )}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 lg:grid-cols-5">
        {dispositionOrder.map((key) => (
          <li key={key} className="flex items-start gap-2">
            <span
              aria-hidden="true"
              className="mt-1 size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: dispositionColors[key] }}
            />
            <span>
              <span className="block text-xs text-ink-muted">
                {dispositionLabels[key]}
              </span>
              <span className="mt-0.5 block text-base font-bold text-ink">
                {counts[key]}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AttentionRow({
  icon: Icon,
  tone,
  title,
  description,
  href,
  linkLabel,
}: {
  icon: LucideIcon;
  tone: string;
  title: string;
  description: string;
  href: string;
  linkLabel: string;
}) {
  return (
    <li className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0">
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-full",
          tone,
        )}
      >
        <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold text-ink">
          {title}
        </span>
        <span className="mt-0.5 block text-xs text-ink-muted">
          {description}
        </span>
      </span>
      <Link href={href} className={linkClasses}>
        {linkLabel}
        <ArrowRight className="size-3.5" aria-hidden="true" />
      </Link>
    </li>
  );
}

function ManageTile({
  href,
  icon: Icon,
  tone,
  title,
  description,
}: {
  href: string;
  icon: LucideIcon;
  tone: string;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex w-full items-center gap-3 rounded-lg border border-line px-3.5 py-3 text-left transition-colors hover:border-brand-500/40 hover:bg-brand-50/50",
        focusRing,
      )}
    >
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-full",
          tone,
        )}
      >
        <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold text-ink">
          {title}
        </span>
        <span className="mt-0.5 block text-xs text-ink-muted">
          {description}
        </span>
      </span>
      <ChevronRight
        className="size-4 shrink-0 text-ink-muted"
        aria-hidden="true"
      />
    </Link>
  );
}

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

type RoomsOperationsProps = {
  propertyId: string;
  roomTypes: ApprovedRoomType[];
};

export function RoomsOperations({
  propertyId,
  roomTypes,
}: RoomsOperationsProps) {
  const items = useDispositions(propertyId);
  const typeList = useRoomTypeList(propertyId, roomTypes);
  const asOf = useSyncExternalStore(noop, snapshotStamp, () => null);
  const propertyHref = `/properties/${propertyId}`;
  const roomsHref = `${propertyHref}/rooms`;

  const tally = (list: typeof items) =>
    Object.fromEntries(
      dispositionOrder.map((key) => [
        key,
        list.filter((item) => item.disposition === key).length,
      ]),
    ) as Record<Disposition, number>;

  const counts = tally(items);
  const total = items.length;
  const occupiedPercent = total
    ? Math.round((counts.occupied / total) * 100)
    : 0;

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-[13px] font-semibold"
      >
        <span className="text-brand-600">Rooms &amp; Inventory</span>
        <span aria-hidden="true" className="text-ink-muted">
          /
        </span>
        <span aria-current="page" className="text-ink-muted">
          Overview
        </span>
      </nav>
      <header className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">Rooms overview</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Monitor registered inventory, room readiness and operational
            availability.
          </p>
        </div>
        {asOf ? (
          <p className="flex items-center gap-2 text-[13px] text-ink-muted">
            <Clock className="size-4" strokeWidth={1.75} aria-hidden="true" />
            As of {asOf}
          </p>
        ) : null}
      </header>

      <dl className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Registered rooms"
          value={total}
          hint="Current registered physical rooms"
          icon={BedDouble}
          tone="bg-brand-50 text-brand-500"
        />
        <StatCard
          label="Occupied rooms"
          value={counts.occupied}
          hint="Current checked-in room stays"
          icon={UserRound}
          tone="bg-[#f1ebfd] text-[#7c3aed]"
        />
        <StatCard
          label="Ready for assignment"
          value={counts.ready}
          hint="Vacant, Ready and unblocked"
          icon={CircleCheck}
          tone="bg-success-50 text-success"
        />
        <StatCard
          label="Blocked rooms"
          value={counts.blocked}
          hint="Current physical blockers"
          icon={Wrench}
          tone="bg-[#fdecec] text-danger"
        />
      </dl>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-3">
        <div className="flex flex-col gap-5 lg:col-span-2">
          <section className={cardClasses}>
            <CardHeader
              title="Current room disposition"
              description="Each registered room is counted once in this snapshot."
              action={
                <Link href={`${roomsHref}/physical`} className={linkClasses}>
                  View physical rooms
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              }
            />
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <p className="text-base font-bold text-ink">
                {total} registered rooms
              </p>
              <span className="inline-flex h-6 items-center rounded-full bg-brand-50 px-2.5 text-[11px] font-semibold text-brand-700">
                {occupiedPercent}% currently occupied
              </span>
            </div>
            <DispositionBar counts={counts} total={total} />
          </section>
          <section className={cardClasses}>
            <CardHeader
              title="Room types"
              description="Current physical inventory by accommodation offer."
              action={
                <Link href={`${roomsHref}/types`} className={linkClasses}>
                  View room types
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              }
            />
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-[13px]">
                <thead>
                  <tr className="bg-canvas text-xs text-ink-muted">
                    <th
                      scope="col"
                      className="rounded-l-lg px-3 py-2.5 font-semibold"
                    >
                      Room type
                    </th>
                    {[
                      "Registered",
                      "Occupied",
                      "Ready",
                      "Not ready",
                      "Blocked",
                    ].map((column) => (
                      <th
                        key={column}
                        scope="col"
                        className="px-3 py-2.5 text-center font-semibold"
                      >
                        {column}
                      </th>
                    ))}
                    <th scope="col" className="rounded-r-lg px-3 py-2.5">
                      <span className="sr-only">Open</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {typeList.map((type) => {
                    const ofType = items.filter(
                      (item) => item.room.roomTypeId === type.id,
                    );
                    const typeCounts = tally(ofType);
                    return (
                      <tr
                        key={type.id}
                        className="border-b border-line last:border-b-0"
                      >
                        <td className="px-3 py-3.5 font-semibold text-ink">
                          {type.name}
                        </td>
                        <td className="px-3 py-3.5 text-center text-ink">
                          {ofType.length}
                        </td>
                        <td className="px-3 py-3.5 text-center text-ink">
                          {typeCounts.occupied}
                        </td>
                        <td className="px-3 py-3.5 text-center text-ink">
                          {typeCounts.ready}
                        </td>
                        <td className="px-3 py-3.5 text-center text-ink">
                          {typeCounts.dirty + typeCounts.clean}
                        </td>
                        <td className="px-3 py-3.5 text-center text-ink">
                          {typeCounts.blocked}
                        </td>
                        <td className="px-3 py-3.5 text-right">
                          <Link
                            href={`${roomsHref}/types/${type.id}`}
                            aria-label={`View ${type.name} details`}
                            className={cn(
                              "inline-flex rounded text-ink-muted hover:text-brand-600",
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
            <p className="mt-4 text-xs text-ink-muted">
              Ready, Not ready and Blocked refer to vacant rooms in this
              snapshot. Availability for a stay must be checked by date.
            </p>
          </section>
        </div>
        <div className="flex flex-col gap-5">
          <section className={cardClasses}>
            <CardHeader
              title="Needs attention"
              description="Open the relevant operational workflow."
            />
            <ul className="mt-4 divide-y divide-line">
              <AttentionRow
                icon={BrushCleaning}
                tone="bg-[#fef3e6] text-[#b25e09]"
                title={`${plural(counts.dirty, "room")} awaiting cleaning`}
                description="Vacant and unblocked"
                href={`${propertyHref}/housekeeping`}
                linkLabel="Housekeeping"
              />
              <AttentionRow
                icon={CircleCheck}
                tone="bg-brand-50 text-brand-600"
                title={`${plural(counts.clean, "room")} awaiting inspection`}
                description="Clean, not yet Ready"
                href={`${propertyHref}/housekeeping`}
                linkLabel="Housekeeping"
              />
              <AttentionRow
                icon={Wrench}
                tone="bg-[#fdecec] text-danger"
                title={`${plural(counts.blocked, "room")} blocked`}
                description="Active maintenance restrictions"
                href={`${propertyHref}/maintenance`}
                linkLabel="Maintenance"
              />
            </ul>
          </section>
          <section className={cardClasses}>
            <CardHeader
              title="Manage Rooms & Inventory"
              description="Open the area you want to manage."
            />
            <div className="mt-4 flex flex-col gap-2.5">
              <ManageTile
                href={`${roomsHref}/types`}
                icon={Layers}
                tone="bg-brand-50 text-brand-500"
                title="Room types"
                description="Accommodation offers"
              />
              <ManageTile
                href={`${roomsHref}/physical`}
                icon={BedDouble}
                tone="bg-brand-50 text-brand-500"
                title="Physical rooms"
                description="Individual room records"
              />
              <ManageTile
                href={`${roomsHref}/calendar`}
                icon={CalendarDays}
                tone="bg-success-50 text-success"
                title="Availability calendar"
                description="Availability across stay dates"
              />
              <ManageTile
                href={`${roomsHref}/physical`}
                icon={Lock}
                tone="bg-[#fef3e6] text-[#b25e09]"
                title="Room status & blocks"
                description="Manage scheduled and active restrictions"
              />
              <ManageTile
                href={`${roomsHref}/rates`}
                icon={Tag}
                tone="bg-[#f1ebfd] text-[#7c3aed]"
                title="Rates & restrictions"
                description="Nightly prices and booking rules"
              />
              <ManageTile
                href={`${roomsHref}/promotions`}
                icon={BadgePercent}
                tone="bg-brand-50 text-brand-500"
                title="Promotions & discounts"
                description="Manage property-funded campaigns"
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
