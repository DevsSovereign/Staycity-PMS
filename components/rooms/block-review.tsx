"use client";

import { useState } from "react";
import { CircleCheck, Info, LoaderCircle, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { confirmedOn, holdsOn } from "@/lib/data/availability-records";
import {
  blockReasonLabels,
  countWord,
  dayLabel,
  joinAnd,
  nightCount,
  shiftDay,
  stayRange,
} from "@/lib/data/restriction-records";
import {
  pluralRoomType,
  type ApprovedRoomType,
  type RegisteredRoom,
} from "@/lib/data/room-registration";
import { recordRoomEvent } from "@/lib/rooms/physical-room-store";
import {
  setRoomBlocks,
  useRegisteredRooms,
  useToday,
} from "@/lib/rooms/registration-store";
import {
  createRestriction,
  setBlockDraft,
  updateRestriction,
  useBlockDraft,
  type BlockDraft,
} from "@/lib/rooms/restriction-store";
import { useRoomTypeList } from "@/lib/rooms/room-type-store";
import { useAccount } from "@/lib/settings/settings-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { daysBetween, parseDateKey } from "@/lib/utils/dates";
import { wait } from "@/lib/utils/wait";
import { RestrictionBlockModal } from "./restriction-modals";
import { outlineButton, primaryButton } from "./room-parts";
import { Breadcrumb, Pill, cardClasses } from "./type-parts";

const buttonSize = "h-10 min-w-[150px] px-4 text-[13px]";

function covers(room: RegisteredRoom, night: string) {
  return Boolean(
    room.block && room.block.from <= night && night < room.block.until,
  );
}

export function useBlockImpact(propertyId: string, draft: BlockDraft | null) {
  const rooms = useRegisteredRooms(propertyId);
  const today = useToday();
  if (!draft || !today) return [];
  const typeRooms = rooms.filter(
    (room) => room.roomTypeId === draft.roomTypeId,
  );
  const capacity = typeRooms.length;
  return Array.from(
    { length: nightCount(draft.from, draft.until) },
    (_, index) => {
      const night = shiftDay(draft.from, index);
      const offset = daysBetween(parseDateKey(today), parseDateKey(night));
      const confirmed =
        offset <= 0
          ? typeRooms.filter((room) => room.occupied).length
          : confirmedOn(draft.roomTypeId, offset, capacity);
      const holds = offset > 0 ? holdsOn(draft.roomTypeId, offset) : 0;
      const other = typeRooms.filter(
        (room) => !draft.roomIds.includes(room.id) && covers(room, night),
      ).length;
      const added = draft.roomIds.length;
      const after = capacity - confirmed - holds - other - added;
      return { night, capacity, confirmed, holds, other, added, after };
    },
  );
}

function nightList(keys: string[]) {
  const dates = keys.map(parseDateKey);
  if (dates.every((date) => date.getMonth() === dates[0].getMonth())) {
    const days = dates.map((date) => String(date.getDate()));
    days[days.length - 1] = dayLabel(keys[keys.length - 1]);
    return joinAnd(days);
  }
  return joinAnd(keys.map(dayLabel));
}

const columns = [
  "Night",
  "Capacity",
  "Confirmed",
  "Active holds",
  "Other blocks",
  "New block",
  "After block",
  "Result",
];

export function BlockReview({
  propertyId,
  roomTypes,
}: {
  propertyId: string;
  roomTypes: ApprovedRoomType[];
}) {
  const router = useRouter();
  const account = useAccount();
  const today = useToday();
  const draft = useBlockDraft(propertyId);
  const rooms = useRegisteredRooms(propertyId);
  const typeList = useRoomTypeList(propertyId, roomTypes);
  const impact = useBlockImpact(propertyId, draft);
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const roomsHref = `/properties/${propertyId}/rooms`;
  const blocksHref = `${roomsHref}/blocks`;

  const crumbs = [
    { label: "Rooms & Inventory", href: roomsHref },
    { label: "Room status & blocks", href: blocksHref },
    { label: "Block dates" },
  ];

  if (!draft || !today)
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <p className="text-xl font-bold text-ink">No block to review</p>
        <p className="mt-1 text-sm text-ink-muted">
          Start from Block dates to check the impact of a new block.
        </p>
        <Link
          href={blocksHref}
          className={cn(primaryButton, buttonSize, "mt-4")}
        >
          Room status &amp; blocks
        </Link>
      </div>
    );

  const typeName =
    typeList.find((type) => type.id === draft.roomTypeId)?.name ?? "Room";
  const targets = rooms.filter((room) => draft.roomIds.includes(room.id));
  const conflicts = impact.filter((row) => row.after < 0);
  const nights = nightCount(draft.from, draft.until);
  const scope =
    targets.length === 1
      ? `Room ${targets[0].name} · ${typeName}`
      : `${targets.length} ${pluralRoomType(typeName)}`;
  const minimum = Math.min(...impact.map((row) => row.after));
  const conflictRequired = conflicts.map(
    (row) => row.confirmed + row.holds + row.other + row.added,
  );
  const sameRequired = conflictRequired.every(
    (value) => value === conflictRequired[0],
  );

  const save = async () => {
    setPending(true);
    await wait(1000);
    const block = {
      from: draft.from,
      until: draft.until,
      reason: draft.reason,
      note: draft.note || undefined,
    };
    const references = targets.map((room) => {
      if (draft.editing) {
        updateRestriction(propertyId, draft.editing, {
          from: draft.from,
          until: draft.until,
          blockReason: draft.reason,
          reason: blockReasonLabels[draft.reason],
          note: draft.note || undefined,
        });
        return draft.editing;
      }
      return createRestriction(propertyId, "BLK", today, {
        kind: "block",
        roomKey: room.id,
        roomTypeId: room.roomTypeId,
        blockReason: draft.reason,
        reason: blockReasonLabels[draft.reason],
        note: draft.note || undefined,
        from: draft.from,
        until: draft.until,
        channel: "all",
        source: "inventory",
        createdBy: account.name,
        createdAt: new Date().toISOString(),
      });
    });
    setRoomBlocks(propertyId, draft.roomIds, block);
    targets.forEach((room, index) =>
      recordRoomEvent(propertyId, room.id, {
        kind: "inventory",
        icon: "block",
        title: draft.editing ? "Block updated" : "Dates blocked",
        summary: `${references[index]} · ${blockReasonLabels[draft.reason]}`,
        by: account.name,
        role: "Property Manager",
        changes: [
          {
            label: "Restricted nights",
            value: stayRange(draft.from, draft.until),
          },
          { label: "Reason", value: blockReasonLabels[draft.reason] },
        ],
        reason: draft.note || undefined,
      }),
    );
    toast({
      title: draft.editing ? "Block updated" : "Block saved",
      description: `${references[0]} restricts ${targets.length === 1 ? `Room ${targets[0].name}` : `${targets.length} rooms`} for ${nights} ${nights === 1 ? "night" : "nights"}.`,
      tone: "success",
    });
    setBlockDraft(propertyId, null);
    router.push(`${blocksHref}/${references[0]}`);
  };

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb separator="slash" items={crumbs} />
      <header className="mt-2">
        <h1 className="text-heading font-bold text-ink">
          {conflicts.length ? "Block cannot be saved" : "Review block impact"}
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Check commitments across every affected night before applying a new
          block.
        </p>
      </header>

      <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-brand-50 px-4 py-3">
        <Info
          className="mt-0.5 size-4 shrink-0 text-brand-600"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <div>
          <p className="text-[13px] font-semibold text-brand-700">{scope}</p>
          <p className="mt-0.5 text-xs text-ink-muted">
            {stayRange(draft.from, draft.until)} · {nights}{" "}
            {nights === 1 ? "night" : "nights"} ·{" "}
            {blockReasonLabels[draft.reason]}
          </p>
        </div>
      </div>

      <section className={cn(cardClasses, "mt-5")}>
        <h2 className="text-lg font-bold text-ink">Night-by-night impact</h2>
        <p className="mt-0.5 text-[13px] text-ink-muted">
          Capacity is calculated from existing registered inventory,
          commitments, holds and distinct blockers.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[13px]">
            <thead>
              <tr className="bg-canvas text-xs text-ink-muted">
                {columns.map((column, index) => (
                  <th
                    key={column}
                    scope="col"
                    className={cn(
                      "px-3 py-2.5 font-semibold",
                      index === 0 && "rounded-l-lg",
                      index === columns.length - 1 && "rounded-r-lg",
                    )}
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {impact.map((row) => (
                <tr
                  key={row.night}
                  className="border-b border-line last:border-b-0"
                >
                  <td className="px-3 py-4 font-semibold text-ink">
                    {dayLabel(row.night)}
                  </td>
                  <td className="px-3 py-4 text-ink">{row.capacity}</td>
                  <td className="px-3 py-4 text-ink">{row.confirmed}</td>
                  <td className="px-3 py-4 text-ink">{row.holds}</td>
                  <td className="px-3 py-4 text-ink">{row.other}</td>
                  <td className="px-3 py-4 text-ink">{row.added}</td>
                  <td className="px-3 py-4 font-bold text-ink">
                    {Math.max(0, row.after)}
                  </td>
                  <td className="px-3 py-4">
                    {row.after < 0 ? (
                      <Pill tone="red">Conflict</Pill>
                    ) : (
                      <Pill tone="green">Fits</Pill>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {conflicts.length ? (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-danger/20 bg-[#fdecec] px-4 py-3"
          >
            <TriangleAlert
              className="mt-0.5 size-4 shrink-0 text-danger"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <div>
              <p className="text-[13px] font-semibold text-danger">
                Insufficient capacity on{" "}
                {nightList(conflicts.map((row) => row.night))}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">
                {sameRequired ? "" : "Up to "}
                {Math.max(...conflictRequired)} rooms would be committed or
                restricted against {conflicts[0].capacity} registered rooms
                {sameRequired && conflicts.length > 1
                  ? " on each night"
                  : sameRequired
                    ? ` on ${dayLabel(conflicts[0].night)}`
                    : " on the busiest night"}
                . The block has not been saved.
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-success/20 bg-success-50 px-4 py-3">
            <CircleCheck
              className="mt-0.5 size-4 shrink-0 text-success"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <div>
              <p className="text-[13px] font-semibold text-success">
                No current capacity conflict
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">
                {countWord(minimum)} {typeName}{" "}
                {minimum === 1 ? "room remains" : "rooms remain"} available on
                each affected night. Availability will be checked again when you
                save.
              </p>
            </div>
          </div>
        )}
      </section>

      <section className={cn(cardClasses, "mt-5")}>
        <h2 className="text-lg font-bold text-ink">
          {conflicts.length ? "Next step" : "Before saving"}
        </h2>
        <p className="mt-2 text-[13px] text-ink-muted">
          {conflicts.length
            ? `Change the room or dates, or review the existing reservations. Choosing another ${typeName} room does not fix a room-type capacity shortage. A valid active hold is also protected.`
            : "Existing reservations and holds will not be moved or cancelled. The selected nights are reserved from sale immediately; physical restriction activates at the planned start."}
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          {conflicts.length ? (
            <>
              <Link
                href={`/properties/${propertyId}/reservations`}
                className={cn(outlineButton, buttonSize, "border-brand-500/50")}
              >
                Review reservations
              </Link>
              <button
                type="button"
                onClick={() => setEditing(true)}
                className={cn(primaryButton, buttonSize)}
              >
                Edit block
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setEditing(true)}
                disabled={pending}
                className={cn(outlineButton, buttonSize, "border-brand-500/50")}
              >
                Back
              </button>
              <button
                type="button"
                onClick={save}
                disabled={pending}
                aria-busy={pending || undefined}
                className={cn(primaryButton, buttonSize)}
              >
                {pending ? (
                  <LoaderCircle
                    className="size-4 animate-spin"
                    aria-label="Loading"
                  />
                ) : (
                  "Save block"
                )}
              </button>
            </>
          )}
        </div>
      </section>

      {editing ? (
        <RestrictionBlockModal
          propertyId={propertyId}
          types={typeList}
          rooms={rooms}
          initialDraft={draft}
          title={draft.editing ? "Edit block" : "Block dates"}
          onClose={() => setEditing(false)}
        />
      ) : null}
    </div>
  );
}
