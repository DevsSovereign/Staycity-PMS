"use client";

import { useState, useTransition } from "react";
import {
  ArrowRight,
  CircleCheck,
  Ellipsis,
  Search,
  Wrench,
  X,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Menu, menuItemClasses } from "@/components/ui/menu";
import { Modal, ModalButton, ModalFooter } from "@/components/ui/modal";
import { SelectMenu } from "@/components/ui/select-menu";
import {
  blockReasonNoun,
  blockReasonShort,
  blockReasons,
  blockState,
  compareRoomNames,
  describeBlockedNights,
  formatNightRange,
  formatRoomRanges,
  housekeepingLabels,
  pluralRoomType,
  type ApprovedRoomType,
  type RegisteredRoom,
  type RoomBlock,
} from "@/lib/data/room-registration";
import {
  setRoomBlocks,
  useRegisteredRooms,
  useRegistrationBatch,
  useToday,
} from "@/lib/rooms/registration-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import { focusRing } from "../maintenance/maintenance-parts";
import { BlockDatesModal } from "./block-dates-modal";
import { BackToOverview, HousekeepingPill } from "./room-parts";

function BlockStatePill({ state }: { state: "scheduled" | "active" }) {
  return (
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
  );
}

const pageSize = 8;

const sorts = [
  { value: "recent", label: "Recently added" },
  { value: "number", label: "Room number" },
];

const pagerButton = cn(
  "inline-flex h-9 min-w-[84px] items-center justify-center rounded-lg border px-4 text-[13px] font-semibold transition-colors disabled:pointer-events-none",
  focusRing,
);

type PhysicalRoomsProps = {
  propertyId: string;
  roomTypes: ApprovedRoomType[];
};

export function PhysicalRooms({ propertyId, roomTypes }: PhysicalRoomsProps) {
  const rooms = useRegisteredRooms(propertyId);
  const searchParams = useSearchParams();
  const requestedType = searchParams.get("type") ?? "all";
  const batch = useRegistrationBatch(propertyId, searchParams.get("batch"));
  const [seenType, setSeenType] = useState(requestedType);
  const [type, setType] = useState(requestedType);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("recent");
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState<RegisteredRoom | null>(null);
  const requestedRoom = searchParams.get("room");
  const [seenRoom, setSeenRoom] = useState<string | null>(null);
  const [blocking, setBlocking] = useState<RegisteredRoom | null>(null);
  const [notice, setNotice] = useState<{
    names: string[];
    block: RoomBlock;
  } | null>(null);
  const [removing, startRemoving] = useTransition();
  const today = useToday();
  const liveBlock = (room: RegisteredRoom) =>
    room.block && blockState(room.block, today) !== "ended" ? room.block : null;
  const maintenanceHref = `/properties/${propertyId}/maintenance`;

  if (requestedType !== seenType) {
    setSeenType(requestedType);
    setType(requestedType);
    setPage(1);
  }

  if (requestedRoom && requestedRoom !== seenRoom) {
    const match = rooms.find((room) => room.id === requestedRoom);
    if (match) {
      setSeenRoom(requestedRoom);
      setViewing(match);
    }
  }

  const typeNames = new Map(roomTypes.map((item) => [item.id, item.name]));
  const selectedType = roomTypes.find((item) => item.id === type);
  const scoped = selectedType
    ? rooms.filter((room) => room.roomTypeId === selectedType.id)
    : rooms;
  const approved = selectedType
    ? selectedType.approved
    : roomTypes.reduce((total, item) => total + item.approved, 0);
  const term = search.trim().toLowerCase();
  const results = scoped
    .filter((room) => !term || room.name.toLowerCase().includes(term))
    .sort((a, b) =>
      sort === "number"
        ? compareRoomNames(a.name, b.name)
        : b.addedAt - a.addedAt,
    );
  const pageCount = Math.max(1, Math.ceil(results.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visible = results.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  const batchType = batch
    ? roomTypes.find((item) => item.id === batch.roomTypeId)
    : undefined;
  const batchRemaining = batchType
    ? Math.max(
        batchType.approved -
          rooms.filter((room) => room.roomTypeId === batchType.id).length,
        0,
      )
    : 0;

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <BackToOverview propertyId={propertyId} />
      <header className="mt-2">
        <h1 className="text-heading font-bold text-ink">Physical Rooms</h1>
        <p className="mt-1 text-sm text-ink-muted">
          View registered rooms and their current housekeeping and block status.
        </p>
      </header>

      {notice ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-500/15 bg-brand-50 px-4 py-3.5">
          <div className="flex items-start gap-3">
            <Wrench
              className="mt-0.5 size-5 shrink-0 text-brand-600"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-brand-700">
                {notice.names.length === 1
                  ? `Room ${notice.names[0]}`
                  : `${notice.names.length} rooms`}{" "}
                ·{" "}
                {blockState(notice.block, today) === "scheduled"
                  ? `Scheduled ${blockReasonNoun[notice.block.reason]}`
                  : `Blocked for ${blockReasonNoun[notice.block.reason]}`}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">
                {notice.names.length === 1
                  ? `Room ${notice.names[0]} is`
                  : `Rooms ${formatRoomRanges(notice.names)} are`}{" "}
                blocked for{" "}
                {describeBlockedNights(notice.block.from, notice.block.until)}.
              </p>
            </div>
          </div>
          <Link
            href={`/properties/${propertyId}/rooms/calendar`}
            className={cn(
              "flex items-center gap-1.5 rounded text-xs font-semibold text-brand-600 hover:text-brand-700",
              focusRing,
            )}
          >
            View in Availability Calendar
            <ArrowRight className="size-4" />
          </Link>
        </div>
      ) : batch && batchType ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-success/20 bg-success-50 px-4 py-3.5">
          <div className="flex items-start gap-3">
            <CircleCheck
              className="mt-0.5 size-5 shrink-0 text-success"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-success">
                {batch.names.length === 1
                  ? `Room ${batch.names[0]} registered`
                  : `${batch.names.length} ${pluralRoomType(batchType.name)} registered`}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">
                {batch.names.length === 1
                  ? ""
                  : `Rooms ${formatRoomRanges(batch.names)} were added. `}
                {batchRemaining
                  ? `${batchRemaining} ${batchRemaining === 1 ? batchType.name : pluralRoomType(batchType.name)} still ${batchRemaining === 1 ? "needs" : "need"} to be registered.`
                  : `${batchType.name} registration is complete.`}
              </p>
            </div>
          </div>
          <Link
            href={`/properties/${propertyId}/rooms`}
            className={cn(
              "flex items-center gap-1.5 rounded text-xs font-semibold text-brand-600 hover:text-brand-700",
              focusRing,
            )}
          >
            Back to Rooms Overview
            <ArrowRight className="size-4" />
          </Link>
        </div>
      ) : null}

      <section className="mt-5 rounded-xl border border-line bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg font-bold text-ink">
              {selectedType ? selectedType.name : "All rooms"}
            </h2>
            <span
              className={cn(
                "inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-semibold",
                scoped.length >= approved
                  ? "bg-success-50 text-success"
                  : "bg-brand-50 text-brand-700",
              )}
            >
              {Math.min(scoped.length, approved)} of {approved} registered
            </span>
          </div>
          {selectedType && scoped.length < approved ? (
            <Link
              href={`/properties/${propertyId}/rooms/register/${selectedType.id}`}
              className={cn(
                "inline-flex h-10 items-center justify-center rounded-lg bg-brand-500 px-4 text-[13px] font-semibold whitespace-nowrap text-white transition-colors hover:bg-brand-600",
                focusRing,
              )}
            >
              Continue registration
            </Link>
          ) : null}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <label className="flex h-10 w-full items-center gap-2 rounded-lg border border-line bg-surface px-3 transition-colors focus-within:border-brand-500 sm:w-[260px]">
            <Search
              className="size-4 shrink-0 text-ink-muted"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by room number or name"
              aria-label="Search by room number or name"
              className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-muted [&::-webkit-search-cancel-button]:hidden"
            />
            {search ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch("")}
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded text-ink-muted hover:text-ink",
                  focusRing,
                )}
              >
                <X className="size-4" />
              </button>
            ) : null}
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-[160px]">
              <SelectMenu
                label="Room type"
                value={type}
                onChange={(value) => {
                  setType(value);
                  setPage(1);
                }}
                options={[
                  { value: "all", label: "All room types" },
                  ...roomTypes.map((item) => ({
                    value: item.id,
                    label: item.name,
                  })),
                ]}
                className="[&>button]:h-10 [&>button]:text-xs"
              />
            </div>
            <div className="w-[160px]">
              <SelectMenu
                label="Sort by"
                value={sort}
                onChange={(value) => {
                  setSort(value);
                  setPage(1);
                }}
                options={sorts}
                align="end"
                className="[&>button]:h-10 [&>button]:text-xs"
              />
            </div>
          </div>
        </div>

        {visible.length ? (
          <div className="mt-4 overflow-x-auto rounded-lg border border-line">
            <table className="w-full min-w-[680px] text-left text-[13px]">
              <thead className="bg-brand-50/70">
                <tr>
                  {["Room", "Room type", "Housekeeping", "Room blocks"].map(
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
                  <th
                    scope="col"
                    className="h-10 px-4 text-right text-xs font-semibold text-ink-muted"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {visible.map((room) => (
                  <tr key={room.id}>
                    <td className="h-12 px-4 font-semibold text-ink">
                      {room.name}
                    </td>
                    <td className="px-4 text-ink-muted">
                      {typeNames.get(room.roomTypeId)}
                    </td>
                    <td className="px-4">
                      <HousekeepingPill state={room.housekeeping} />
                    </td>
                    <td className="px-4 text-ink-muted">
                      {liveBlock(room) ? (
                        <span className="flex items-center gap-2.5">
                          <BlockStatePill
                            state={
                              blockState(room.block!, today) === "active"
                                ? "active"
                                : "scheduled"
                            }
                          />
                          <span className="font-semibold whitespace-nowrap text-ink">
                            {blockReasonShort[room.block!.reason]} ·{" "}
                            {formatNightRange(
                              room.block!.from,
                              room.block!.until,
                            )}
                          </span>
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 text-right">
                      <Menu
                        floating
                        align="end"
                        className="inline-block"
                        triggerLabel={`Actions for room ${room.name}`}
                        triggerClassName={(open) =>
                          cn(
                            "inline-flex size-7 items-center justify-center rounded-md border bg-surface text-ink transition-colors",
                            open
                              ? "border-brand-500"
                              : "border-line-strong hover:bg-canvas",
                            focusRing,
                          )
                        }
                        trigger={<Ellipsis className="size-4" />}
                        panelClassName="w-40 p-1"
                      >
                        {(close) => (
                          <>
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                close();
                                setViewing(room);
                              }}
                              className={cn(menuItemClasses, "text-[13px]")}
                            >
                              View room
                            </button>
                            {liveBlock(room) ? (
                              <Link
                                href={maintenanceHref}
                                role="menuitem"
                                onClick={close}
                                className={cn(
                                  menuItemClasses,
                                  "text-[13px] hover:bg-brand-50 hover:text-brand-700",
                                )}
                              >
                                Open in Maintenance
                              </Link>
                            ) : (
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  close();
                                  setBlocking(room);
                                }}
                                className={cn(
                                  menuItemClasses,
                                  "text-[13px] hover:bg-brand-50 hover:text-brand-700",
                                )}
                              >
                                Block dates
                              </button>
                            )}
                          </>
                        )}
                      </Menu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-6 flex flex-col items-center px-4 py-10 text-center">
            <p className="text-base font-bold text-ink">
              {scoped.length ? "No matching rooms" : "No rooms registered yet"}
            </p>
            <p className="mt-1 text-[13px] text-ink-muted">
              {scoped.length
                ? "Try a different room number or name."
                : "Registered rooms will appear here."}
            </p>
            {scoped.length ? null : (
              <Link
                href={
                  selectedType
                    ? `/properties/${propertyId}/rooms/register/${selectedType.id}`
                    : `/properties/${propertyId}/rooms`
                }
                className={cn(
                  "mt-3 rounded text-[13px] font-semibold text-brand-600 hover:text-brand-700",
                  focusRing,
                )}
              >
                {selectedType ? "Register rooms" : "Go to Rooms Overview"}
              </Link>
            )}
          </div>
        )}

        {results.length ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-ink-muted">
              Showing {visible.length} of {results.length}{" "}
              {results.length === 1 ? "room" : "rooms"}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage(currentPage - 1)}
                disabled={currentPage === 1}
                className={cn(
                  pagerButton,
                  "border-line bg-canvas text-ink disabled:text-ink-placeholder",
                )}
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setPage(currentPage + 1)}
                disabled={currentPage === pageCount}
                className={cn(
                  pagerButton,
                  "border-brand-500/50 bg-surface text-brand-600 hover:bg-brand-50 disabled:border-line disabled:bg-canvas disabled:text-ink-placeholder",
                )}
              >
                Next
              </button>
            </div>
          </div>
        ) : null}
      </section>

      {viewing ? (
        <Modal
          onClose={() => setViewing(null)}
          title={`Room ${viewing.name}`}
          description={typeNames.get(viewing.roomTypeId)}
          size="sm"
        >
          <dl className="grid grid-cols-2 gap-4">
            <div>
              <dt className="text-xs font-semibold text-ink">Housekeeping</dt>
              <dd className="mt-1 text-[13px] text-ink-muted">
                {housekeepingLabels[viewing.housekeeping]}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-ink">Room blocks</dt>
              <dd className="mt-1 text-[13px] text-ink-muted">
                {liveBlock(viewing)
                  ? `${blockReasonShort[viewing.block!.reason]} · ${formatNightRange(viewing.block!.from, viewing.block!.until)}`
                  : "No active block"}
              </dd>
            </div>
            {(
              [
                ["Floor", viewing.floor],
                ["Building or wing", viewing.building],
              ] as const
            ).map(([label, value]) =>
              value ? (
                <div key={label}>
                  <dt className="text-xs font-semibold text-ink">{label}</dt>
                  <dd className="mt-1 text-[13px] text-ink-muted">{value}</dd>
                </div>
              ) : null,
            )}
            {viewing.notes ? (
              <div className="col-span-2">
                <dt className="text-xs font-semibold text-ink">
                  Internal notes
                </dt>
                <dd className="mt-1 text-[13px] text-ink-muted">
                  {viewing.notes}
                </dd>
              </div>
            ) : null}
            {liveBlock(viewing) ? (
              <div className="col-span-2">
                <dt className="text-xs font-semibold text-ink">Block reason</dt>
                <dd className="mt-1 text-[13px] text-ink-muted">
                  {viewing.block!.note ??
                    blockReasons.find(
                      (item) => item.value === viewing.block!.reason,
                    )?.label}
                </dd>
              </div>
            ) : null}
          </dl>
          <ModalFooter>
            {liveBlock(viewing) ? (
              <ModalButton
                tone="secondary"
                pending={removing}
                onClick={() =>
                  startRemoving(async () => {
                    await wait(800);
                    setRoomBlocks(propertyId, [viewing.id], null);
                    toast({
                      title: "Block removed",
                      description: `Room ${viewing.name} is available again.`,
                    });
                    setViewing(null);
                  })
                }
              >
                Remove block
              </ModalButton>
            ) : null}
            <ModalButton
              tone={liveBlock(viewing) ? "primary" : "secondary"}
              onClick={() => setViewing(null)}
              disabled={removing}
            >
              Close
            </ModalButton>
          </ModalFooter>
        </Modal>
      ) : null}

      {blocking ? (
        <BlockDatesModal
          propertyId={propertyId}
          roomTypes={roomTypes}
          rooms={rooms}
          initialRoom={blocking}
          onClose={() => setBlocking(null)}
          onSaved={(roomIds, block) =>
            setNotice({
              names: rooms
                .filter((room) => roomIds.includes(room.id))
                .map((room) => room.name),
              block,
            })
          }
        />
      ) : null}
    </div>
  );
}
