"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { BedDouble, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { HousekeepingPageFrame } from "@/components/housekeeping/housekeeping-page-frame";
import {
  createRoomActivity,
  saveRoomInventory,
  type HousekeepingCondition,
} from "@/lib/data/room-inventory";
import { useRoomInventory } from "@/components/rooms-inventory/use-room-inventory";
import { cn } from "@/lib/utils/cn";

const pageSize = 5;

const conditionStyles = {
  Dirty: "bg-amber-50 text-amber-800",
  Clean: "bg-brand-50 text-brand-700",
  Ready: "bg-brand-100 text-brand-700",
  "Not assessed": "bg-canvas text-ink-muted",
};

const conditionDescriptions: Record<HousekeepingCondition, string> = {
  Dirty: "The room needs cleaning.",
  Clean: "Cleaning is complete; the final room check is still needed.",
  Ready: "The room has passed its final housekeeping check.",
};

export function RoomAssessmentList({ propertyId }: { propertyId: string }) {
  const rooms = useRoomInventory(propertyId);
  const [query, setQuery] = useState("");
  const [roomTypeFilter, setRoomTypeFilter] = useState("all");
  const [floorFilter, setFloorFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("number-ascending");
  const [currentPage, setCurrentPage] = useState(1);
  const [activeRoomNumber, setActiveRoomNumber] = useState<string | null>(null);
  const [condition, setCondition] = useState<HousekeepingCondition>("Dirty");

  const roomTypes = useMemo(
    () => [...new Set(rooms.map((room) => room.roomType))].sort(),
    [rooms],
  );
  const floors = useMemo(
    () => [...new Set(rooms.map((room) => room.floor))].sort((a, b) => a - b),
    [rooms],
  );
  const filteredRooms = useMemo(() => {
    const searchTerm = query.trim().toLowerCase();
    return rooms
      .filter((room) => {
        const matchesSearch =
          !searchTerm ||
          room.number.toLowerCase().includes(searchTerm) ||
          room.roomType.toLowerCase().includes(searchTerm);
        const matchesType =
          roomTypeFilter === "all" || room.roomType === roomTypeFilter;
        const matchesFloor =
          floorFilter === "all" || room.floor === Number(floorFilter);
        return matchesSearch && matchesType && matchesFloor;
      })
      .sort((a, b) =>
        sortOrder === "number-descending"
          ? b.number.localeCompare(a.number, undefined, { numeric: true })
          : a.number.localeCompare(b.number, undefined, { numeric: true }),
      );
  }, [floorFilter, query, roomTypeFilter, rooms, sortOrder]);

  const pageCount = Math.max(1, Math.ceil(filteredRooms.length / pageSize));
  const visibleRooms = filteredRooms.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const assessedCount = rooms.filter((room) => room.condition !== null).length;
  const allRoomsAssessed = rooms.length > 0 && assessedCount === rooms.length;
  const activeRoom = rooms.find((room) => room.number === activeRoomNumber);
  const firstVisibleRoom = filteredRooms.length
    ? (currentPage - 1) * pageSize + 1
    : 0;
  const lastVisibleRoom = Math.min(currentPage * pageSize, filteredRooms.length);
  const roomsHref = `/properties/${propertyId}/rooms`;

  const openAssessment = (roomNumber: string) => {
    const room = rooms.find((item) => item.number === roomNumber);
    if (!room) return;

    setActiveRoomNumber(room.number);
    setCondition(room.condition ?? "Dirty");
  };

  const saveAssessment = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeRoom) return;

    saveRoomInventory(
      propertyId,
      rooms.map((room) => {
        if (room.number !== activeRoom.number) return room;
        const activity = createRoomActivity(
          `Assessed as ${condition}`,
          room.cleaner,
        );
        return {
          ...room,
          condition,
          activities: [...(room.activities ?? []), activity],
          ...(condition !== "Dirty"
            ? {
                housekeepingChecks: {
                  roomAndSurfaces: true,
                  bathroom: true,
                  linenAndAmenities: true,
                },
              }
            : {}),
        };
      }),
    );
    setActiveRoomNumber(null);
  };

  return (
    <HousekeepingPageFrame
      title="Rooms awaiting assessment"
      description="Record the housekeeping condition of the approved physical rooms."
    >
      <section
        aria-label="Registered room assessments"
        className="flex flex-wrap items-center gap-4 rounded-xl border border-brand-100 bg-brand-50 px-4 py-4 sm:px-5"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface text-brand-500">
          <BedDouble className="size-[18px]" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink">Assess registered rooms</p>
          <p className="mt-0.5 text-xs text-ink-muted">
            {assessedCount} of {rooms.length} rooms assessed
          </p>
          <div
            role="progressbar"
            aria-label="Room assessment progress"
            aria-valuemin={0}
            aria-valuemax={rooms.length}
            aria-valuenow={assessedCount}
            className="mt-2 h-1.5 max-w-md overflow-hidden rounded-full bg-brand-100"
          >
            <span
              className="block h-full rounded-full bg-brand-500 transition-[width]"
              style={{
                width: `${rooms.length ? (assessedCount / rooms.length) * 100 : 0}%`,
              }}
            />
          </div>
        </div>
        {allRoomsAssessed ? (
          <Link
            href={roomsHref}
            className="inline-flex h-9 items-center rounded-lg bg-brand-500 px-4 text-[13px] font-semibold text-white transition-colors hover:bg-brand-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25"
          >
            Back to setup
          </Link>
        ) : null}
      </section>

      <section className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(220px,1fr)_180px_140px_140px]">
          <label className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by room number or room type..."
              aria-label="Search by room number or room type"
              className="h-10 w-full rounded-lg border border-line bg-surface pr-3 pl-9 text-xs text-ink outline-none placeholder:text-ink-subtle focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
            />
          </label>
          <select
            aria-label="Filter by room type"
            value={roomTypeFilter}
            onChange={(event) => {
              setRoomTypeFilter(event.target.value);
              setCurrentPage(1);
            }}
            className="h-10 rounded-lg border border-line bg-surface px-3 text-xs text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
          >
            <option value="all">All room types</option>
            {roomTypes.map((roomType) => (
              <option key={roomType} value={roomType}>
                {roomType}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by floor"
            value={floorFilter}
            onChange={(event) => {
              setFloorFilter(event.target.value);
              setCurrentPage(1);
            }}
            className="h-10 rounded-lg border border-line bg-surface px-3 text-xs text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
          >
            <option value="all">All floors</option>
            {floors.map((floor) => (
              <option key={floor} value={floor}>
                Floor {floor}
              </option>
            ))}
          </select>
          <select
            aria-label="Sort rooms"
            value={sortOrder}
            onChange={(event) => setSortOrder(event.target.value)}
            className="h-10 rounded-lg border border-line bg-surface px-3 text-xs text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
          >
            <option value="number-ascending">Room number ↑</option>
            <option value="number-descending">Room number ↓</option>
          </select>
        </div>

        <article className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="border-b border-line px-4 py-3">
            <h2 className="text-sm font-bold text-ink">
              Rooms awaiting assessment
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Record each room&apos;s current housekeeping status.
            </p>
          </div>
          {visibleRooms.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[690px] text-left">
                <thead className="bg-brand-50">
                  <tr>
                    {[
                      "Room",
                      "Room Type",
                      "Floor",
                      "Housekeeping condition",
                      "Action",
                    ].map((heading) => (
                      <th
                        key={heading}
                        scope="col"
                        className="h-10 px-4 text-xs font-semibold text-ink-muted"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {visibleRooms.map((room) => (
                    <tr key={room.number} className="text-[13px] text-ink">
                      <td className="px-4 py-3 font-semibold">{room.number}</td>
                      <td className="px-4 py-3">{room.roomType}</td>
                      <td className="px-4 py-3">Floor {room.floor}</td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-1 text-xs font-semibold",
                            conditionStyles[room.condition ?? "Not assessed"],
                          )}
                        >
                          {room.condition ?? "Not assessed"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {room.condition === null ? (
                          <button
                            type="button"
                            onClick={() => openAssessment(room.number)}
                            className="h-8 rounded-md border border-brand-500 px-3 text-xs font-semibold text-brand-500 transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
                          >
                            Assess Room
                          </button>
                        ) : (
                          <span className="inline-flex h-8 items-center rounded-md border border-brand-500 px-3 text-xs font-semibold text-brand-500">
                            Assessed
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-5 py-12 text-center">
              <p className="text-sm font-semibold text-ink">
                {rooms.length
                  ? "No rooms match those filters"
                  : "No rooms registered yet"}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {rooms.length
                  ? "Try a different search term or filter."
                  : "Register rooms in Rooms & Inventory before starting assessments."}
              </p>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-xs text-ink-muted">
            <p>
              Showing {firstVisibleRoom} to {lastVisibleRoom} of{" "}
              {filteredRooms.length} rooms
            </p>
            <nav aria-label="Room assessment pages" className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                disabled={currentPage === 1}
                aria-label="Previous page"
                className="size-8 rounded-md text-ink-muted hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="mx-auto size-4" aria-hidden="true" />
              </button>
              {Array.from({ length: pageCount }, (_, index) => index + 1).map(
                (page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setCurrentPage(page)}
                    aria-current={currentPage === page ? "page" : undefined}
                    className={cn(
                      "size-8 rounded-md border text-xs font-semibold",
                      currentPage === page
                        ? "border-brand-500 bg-brand-500 text-white"
                        : "border-line text-ink hover:bg-canvas",
                    )}
                  >
                    {page}
                  </button>
                ),
              )}
              <button
                type="button"
                onClick={() =>
                  setCurrentPage((page) => Math.min(pageCount, page + 1))
                }
                disabled={currentPage === pageCount}
                aria-label="Next page"
                className="size-8 rounded-md text-ink-muted hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="mx-auto size-4" aria-hidden="true" />
              </button>
            </nav>
          </div>
        </article>
      </section>

      {activeRoom ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4 py-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setActiveRoomNumber(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="assessment-dialog-title"
            className="w-full max-w-md rounded-xl border border-line bg-surface p-5 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
              <div>
                <h2
                  id="assessment-dialog-title"
                  className="text-lg font-bold text-ink"
                >
                  Assess Room {activeRoom.number}
                </h2>
                <p className="mt-1 text-xs text-ink-muted">
                  {activeRoom.roomType} · Floor {activeRoom.floor}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveRoomNumber(null)}
                aria-label="Close assessment"
                className="flex size-8 items-center justify-center rounded-md text-ink-muted hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-ink">
              Current condition
              <span
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-medium",
                  conditionStyles[activeRoom.condition ?? "Not assessed"],
                )}
              >
                {activeRoom.condition ?? "Not assessed"}
              </span>
            </p>
            <form onSubmit={saveAssessment}>
              <fieldset className="mt-4 space-y-2">
                <legend className="mb-2 text-xs text-ink-muted">
                  Record the condition you found.
                </legend>
                {(["Dirty", "Clean", "Ready"] as const).map((option) => (
                  <label
                    key={option}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 transition-colors",
                      condition === option
                        ? "border-brand-500 bg-brand-50"
                        : "border-line hover:border-line-strong",
                    )}
                  >
                    <input
                      type="radio"
                      name="room-condition"
                      value={option}
                      checked={condition === option}
                      onChange={() => setCondition(option)}
                      className="mt-0.5 accent-[var(--color-brand-500)]"
                    />
                    <span>
                      <span className="block text-xs font-semibold text-ink">
                        {option}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-ink-muted">
                        {conditionDescriptions[option]}
                      </span>
                    </span>
                  </label>
                ))}
              </fieldset>
              <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                <button
                  type="button"
                  onClick={() => setActiveRoomNumber(null)}
                  className="text-xs font-semibold text-brand-500 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
                >
                  Defer assessment
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveRoomNumber(null)}
                    className="h-9 rounded-lg border border-line px-4 text-xs font-semibold text-ink hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-9 rounded-lg bg-brand-500 px-4 text-xs font-semibold text-white hover:bg-brand-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25"
                  >
                    Save condition
                  </button>
                </div>
              </div>
            </form>
          </section>
        </div>
      ) : null}
    </HousekeepingPageFrame>
  );
}
