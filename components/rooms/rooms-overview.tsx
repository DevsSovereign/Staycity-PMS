"use client";

import {
  ArrowRight,
  BedDouble,
  CalendarDays,
  ChevronRight,
  CircleCheck,
  Clock,
  Tag,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import {
  formatRoomRanges,
  type ApprovedRoomType,
} from "@/lib/data/room-registration";
import {
  completeRegistration,
  resetRegistration,
  useRegisteredRooms,
  useSetupComplete,
} from "@/lib/rooms/registration-store";
import { cn } from "@/lib/utils/cn";
import { StatCard, focusRing } from "../maintenance/maintenance-parts";
import {
  ProgressRing,
  RoomTypePhoto,
  outlineButton,
  primaryButton,
} from "./room-parts";
import { RoomsOperations } from "./rooms-operations";

type RoomsOverviewProps = {
  propertyId: string;
  roomTypes: ApprovedRoomType[];
};

const tileClasses = cn(
  "flex w-full items-center gap-3 rounded-lg border border-line bg-canvas/60 px-3.5 py-3 text-left transition-colors hover:border-brand-500/40 hover:bg-brand-50/50",
  focusRing,
);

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
          "flex size-8 shrink-0 items-center justify-center rounded-full",
          tone,
        )}
      >
        <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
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
        className="size-4 shrink-0 text-brand-600"
        aria-hidden="true"
      />
    </>
  );
}

export function RoomsOverview({ propertyId, roomTypes }: RoomsOverviewProps) {
  const done = useSetupComplete(propertyId, roomTypes);
  return (
    <>
      {done ? (
        <RoomsOperations propertyId={propertyId} roomTypes={roomTypes} />
      ) : (
        <RoomsSetup propertyId={propertyId} roomTypes={roomTypes} />
      )}
      <SetupToggle
        complete={done}
        onSetup={() => resetRegistration(propertyId)}
        onComplete={() => completeRegistration(propertyId, roomTypes)}
      />
    </>
  );
}

export function SetupToggle({
  complete,
  onSetup,
  onComplete,
}: {
  complete: boolean;
  onSetup: () => void;
  onComplete: () => void;
}) {
  const option = (active: boolean) =>
    cn(
      "h-8 rounded-full px-3.5 text-xs font-semibold whitespace-nowrap transition-colors",
      active
        ? "bg-brand-500 text-white"
        : "text-ink-muted hover:bg-canvas hover:text-ink",
      focusRing,
    );
  return (
    <div
      role="group"
      aria-label="Rooms setup preview"
      className="fixed right-5 bottom-5 z-30 flex items-center gap-1 rounded-full border border-line bg-surface p-1 shadow-lg shadow-ink/10"
    >
      <span className="px-2.5 text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
        Preview
      </span>
      <button
        type="button"
        aria-pressed={!complete}
        onClick={() => !complete || onSetup()}
        className={option(!complete)}
      >
        Initial setup
      </button>
      <button
        type="button"
        aria-pressed={complete}
        onClick={() => complete || onComplete()}
        className={option(complete)}
      >
        Completed setup
      </button>
    </div>
  );
}

function RoomsSetup({ propertyId, roomTypes }: RoomsOverviewProps) {
  const rooms = useRegisteredRooms(propertyId);
  const roomsHref = `/properties/${propertyId}/rooms`;

  const rows = roomTypes.map((type) => {
    const names = rooms
      .filter((room) => room.roomTypeId === type.id)
      .map((room) => room.name);
    return {
      ...type,
      names,
      registered: names.length,
      remaining: Math.max(type.approved - names.length, 0),
    };
  });
  const approved = rows.reduce((total, row) => total + row.approved, 0);
  const registered = rows.reduce(
    (total, row) => total + Math.min(row.registered, row.approved),
    0,
  );
  const remaining = approved - registered;
  const percent = approved ? Math.round((registered / approved) * 100) : 0;
  const started = rows.filter((row) => row.registered > 0);

  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      <header>
        <h1 className="text-heading font-bold text-ink">Rooms Overview</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Set up the physical rooms for your approved room types.
        </p>
      </header>

      <dl className="mt-6 grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Approved rooms"
          value={approved}
          hint={`Across ${roomTypes.length} approved room ${roomTypes.length === 1 ? "type" : "types"}`}
          icon={BedDouble}
          tone="bg-brand-50 text-brand-500"
        />
        <StatCard
          label="Registered rooms"
          value={registered}
          hint="Saved in Rooms & Inventory"
          icon={CircleCheck}
          tone="bg-success-50 text-success"
        />
        <StatCard
          label="Remaining to register"
          value={remaining}
          hint="Required for Marketplace setup"
          icon={Clock}
          tone="bg-[#f1ebfd] text-[#7c3aed]"
        />
      </dl>

      <section className="mt-5 rounded-xl border border-line bg-surface p-4 sm:p-5">
        <h2 className="text-xl font-bold text-ink">Room registration</h2>
        <p className="mt-1 text-[13px] text-ink-muted">
          Add rooms by number or name, individually or in bulk.
        </p>

        {started.length ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg bg-brand-50 px-4 py-3">
            <p className="text-xs text-ink-muted">
              <span className="mr-2 font-semibold text-brand-700">
                Already registered
              </span>
              {started
                .map((row) => `${row.name} ${formatRoomRanges(row.names)}`)
                .join(" · ")}
            </p>
            <Link
              href={`${roomsHref}/physical`}
              className={cn(
                "flex items-center gap-1.5 rounded text-xs font-semibold text-brand-600 hover:text-brand-700",
                focusRing,
              )}
            >
              View registered rooms
              <ArrowRight className="size-4" />
            </Link>
          </div>
        ) : null}

        <div className="mt-5 grid items-center gap-5 md:grid-cols-[200px_minmax(0,1fr)]">
          <div className="flex justify-center md:h-full md:items-center md:border-r md:border-line">
            <ProgressRing percent={percent} />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-[13px]">
              <thead>
                <tr className="bg-brand-50/80">
                  <th
                    scope="col"
                    className="h-10 rounded-l-lg px-3 text-xs font-semibold text-ink-muted"
                  >
                    Approved room type
                  </th>
                  {["Approved", "Registered", "Remaining"].map((column) => (
                    <th
                      key={column}
                      scope="col"
                      className="h-10 px-3 text-center text-xs font-semibold text-ink-muted"
                    >
                      {column}
                    </th>
                  ))}
                  <th scope="col" className="h-10 rounded-r-lg px-3">
                    <span className="sr-only">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((row) => {
                  const inProgress = row.registered > 0 && row.remaining > 0;
                  const complete = row.remaining === 0;
                  const emphasise = inProgress || !started.length;
                  return (
                    <tr key={row.id}>
                      <td className="px-3 py-2">
                        <span className="flex items-center gap-3">
                          <RoomTypePhoto
                            name={row.name}
                            sizes="64px"
                            className="h-10 w-14 shrink-0 rounded-md"
                          />
                          <span className="font-semibold text-ink">
                            {row.name}
                          </span>
                        </span>
                      </td>
                      <td className="px-3 text-center font-semibold text-ink">
                        {row.approved}
                      </td>
                      <td className="px-3 text-center font-semibold text-ink">
                        {row.registered}
                      </td>
                      <td className="px-3 text-center font-semibold text-ink">
                        {row.remaining}
                      </td>
                      <td className="px-3 text-right">
                        <Link
                          href={
                            complete
                              ? `${roomsHref}/physical?type=${row.id}`
                              : `${roomsHref}/register/${row.id}`
                          }
                          className={cn(
                            "h-9 w-[160px] px-3 text-xs",
                            emphasise && !complete
                              ? primaryButton
                              : outlineButton,
                          )}
                        >
                          {complete
                            ? "View rooms"
                            : inProgress
                              ? "Continue registration"
                              : "Register rooms"}
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="mt-5 rounded-xl border border-line bg-surface p-4 sm:p-5">
        <h2 className="text-xl font-bold text-ink">
          Manage Rooms &amp; Inventory
        </h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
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
