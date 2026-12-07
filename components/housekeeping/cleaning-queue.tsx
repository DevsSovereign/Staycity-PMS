"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  BedDouble,
  BrushCleaning,
  CheckCircle2,
  Search,
  type LucideIcon,
} from "lucide-react";
import { HousekeepingPageFrame } from "@/components/housekeeping/housekeeping-page-frame";
import { RoomWorkflowDialog, type RoomWorkflowAction } from "@/components/housekeeping/room-workflow-dialog";
import { useCleaningTeam } from "@/components/housekeeping/use-cleaning-team";
import {
  createRoomActivity,
  saveRoomInventory,
  type HousekeepingCondition,
  type RoomInventoryRecord,
} from "@/lib/data/room-inventory";
import { useRoomInventory } from "@/components/rooms-inventory/use-room-inventory";
import { cn } from "@/lib/utils/cn";

type QueueFilter = "all" | "awaiting-cleaning" | "unassigned";

const conditionStyles: Record<HousekeepingCondition, string> = {
  Dirty: "bg-amber-50 text-amber-800",
  Clean: "bg-brand-50 text-brand-700",
  Ready: "bg-success-50 text-success",
};

function QueueMetric({
  title,
  count,
  detail,
  icon: Icon,
  tone,
}: {
  title: string;
  count: number;
  detail: string;
  icon: LucideIcon;
  tone: string;
}) {
  return (
    <article className="flex items-center gap-3 rounded-xl border border-line bg-surface p-4">
      <span className={cn("flex size-10 items-center justify-center rounded-full", tone)}>
        <Icon className="size-[18px]" aria-hidden="true" />
      </span>
      <div>
        <p className="text-xs font-medium text-ink-muted">{title}</p>
        <p className="text-xl leading-6 font-bold text-ink">{count}</p>
        <p className="text-[11px] text-ink-subtle">{detail}</p>
      </div>
    </article>
  );
}

export function CleaningQueue({ propertyId }: { propertyId: string }) {
  const inventory = useRoomInventory(propertyId);
  const cleaners = useCleaningTeam(propertyId).map((cleaner) => ({
    name: cleaner.name,
    active: cleaner.status === "Active",
  }));
  const rooms = inventory.filter(
    (room): room is RoomInventoryRecord & { condition: HousekeepingCondition } =>
      room.condition !== null,
  );
  const [activeFilter, setActiveFilter] = useState<QueueFilter>("all");
  const [query, setQuery] = useState("");
  const [roomTypeFilter, setRoomTypeFilter] = useState("all");
  const [floorFilter, setFloorFilter] = useState("all");
  const [activeRoom, setActiveRoom] = useState<RoomInventoryRecord | null>(null);
  const [workflowAction, setWorkflowAction] =
    useState<RoomWorkflowAction | null>(null);

  const dirtyRooms = rooms.filter((room) => room.condition === "Dirty");
  const cleanRooms = rooms.filter((room) => room.condition === "Clean");
  const unassignedRooms = dirtyRooms.filter((room) => !room.cleaner);
  const roomTypes = [...new Set(rooms.map((room) => room.roomType))].sort();
  const floors = [...new Set(rooms.map((room) => room.floor))].sort(
    (a, b) => a - b,
  );
  const searchTerm = query.trim().toLowerCase();
  const visibleRooms = rooms.filter((room) => {
    const matchesSearch =
      !searchTerm ||
      room.number.toLowerCase().includes(searchTerm) ||
      room.roomType.toLowerCase().includes(searchTerm);
    const matchesType =
      roomTypeFilter === "all" || room.roomType === roomTypeFilter;
    const matchesFloor =
      floorFilter === "all" || room.floor === Number(floorFilter);
    const matchesQueue =
      activeFilter === "all" ||
      (activeFilter === "awaiting-cleaning" && room.condition === "Dirty") ||
      (activeFilter === "unassigned" &&
        room.condition === "Dirty" &&
        !room.cleaner);
    return matchesSearch && matchesType && matchesFloor && matchesQueue;
  });

  const openWorkflow = (
    room: RoomInventoryRecord,
    action: RoomWorkflowAction,
  ) => {
    setActiveRoom(room);
    setWorkflowAction(action);
  };

  const closeWorkflow = () => {
    setActiveRoom(null);
    setWorkflowAction(null);
  };

  const saveWorkflow = (change: Partial<RoomInventoryRecord>) => {
    if (!activeRoom || !workflowAction) return;
    saveRoomInventory(
      propertyId,
      inventory.map((room) => {
        if (room.number !== activeRoom.number) return room;
        const activity =
          workflowAction === "assign-cleaner"
            ? room.cleaner
              ? "Cleaner reassigned"
              : "Cleaner assigned"
            : workflowAction === "mark-clean"
              ? "Marked Clean"
              : workflowAction === "confirm-ready"
                ? "Marked Ready"
                : "Sent back for cleaning";
        return {
          ...room,
          ...change,
          activities: [
            ...(room.activities ?? []),
            createRoomActivity(
              activity,
              change.cleaner ?? room.cleaner,
              change.sendBackReason ?? undefined,
            ),
          ],
        };
      }),
    );
    closeWorkflow();
  };

  const getRoomAction = (room: RoomInventoryRecord) => {
    if (room.condition === "Dirty") {
      return {
        label: room.cleaner ? "Mark clean" : "Assign cleaner",
        action: room.cleaner ? "mark-clean" : "assign-cleaner",
        disabled: false,
      } as const;
    }
    if (room.condition === "Clean") {
      return {
        label: room.blocker ? "Resolve blocker" : "Confirm ready",
        action: room.blocker ? null : "confirm-ready",
        disabled: room.blocker !== null,
      } as const;
    }
    return { label: "Ready", action: null, disabled: true } as const;
  };

  return (
    <HousekeepingPageFrame
      title="Cleaning Queue"
      description="View rooms awaiting cleaning, assignment and final readiness confirmation."
    >
      <div className="flex justify-end">
        <Link
          href={`/properties/${propertyId}/housekeeping/cleaners`}
          className="inline-flex h-9 items-center rounded-lg border border-brand-500 bg-surface px-4 text-xs font-semibold text-brand-500 transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
        >
          Manage cleaning team
        </Link>
      </div>

      <section
        aria-label="Cleaning queue totals"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
      >
        <QueueMetric
          title="Awaiting cleaning"
          count={dirtyRooms.length}
          detail="Dirty rooms"
          icon={BrushCleaning}
          tone="bg-brand-50 text-brand-500"
        />
        <QueueMetric
          title="Unassigned"
          count={unassignedRooms.length}
          detail="Dirty rooms without a cleaner"
          icon={BedDouble}
          tone="bg-success-50 text-success"
        />
        <QueueMetric
          title="Awaiting final check"
          count={cleanRooms.length}
          detail="Rooms marked clean"
          icon={AlertTriangle}
          tone="bg-amber-50 text-amber-600"
        />
      </section>

      <section className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 pt-3">
          <nav aria-label="Cleaning queue filters" className="flex gap-5">
            {[
              { id: "all", label: `All (${rooms.length})` },
              {
                id: "awaiting-cleaning",
                label: `Awaiting Cleaning (${dirtyRooms.length})`,
              },
              { id: "unassigned", label: `Unassigned (${unassignedRooms.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={activeFilter === tab.id}
                onClick={() => setActiveFilter(tab.id as QueueFilter)}
                className={cn(
                  "border-b-2 px-1 pb-3 text-xs font-medium transition-colors",
                  activeFilter === tab.id
                    ? "border-brand-500 text-brand-500"
                    : "border-transparent text-ink-muted hover:text-ink",
                )}
              >
                {tab.label}
              </button>
            ))}
          </nav>
          <span className="mb-2 flex items-center gap-1.5 text-xs text-ink-muted">
            <CheckCircle2 className="size-4 text-brand-500" aria-hidden="true" />
            {rooms.length} assessed rooms
          </span>
        </div>

        <div className="grid gap-2 border-b border-line p-4 sm:grid-cols-2 lg:grid-cols-[minmax(220px,1fr)_180px_140px]">
          <label className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by room number or room type..."
              aria-label="Search by room number or room type"
              className="h-10 w-full rounded-lg border border-line bg-surface pr-3 pl-9 text-xs text-ink outline-none placeholder:text-ink-subtle focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
            />
          </label>
          <select
            aria-label="Filter by room type"
            value={roomTypeFilter}
            onChange={(event) => setRoomTypeFilter(event.target.value)}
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
            onChange={(event) => setFloorFilter(event.target.value)}
            className="h-10 rounded-lg border border-line bg-surface px-3 text-xs text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
          >
            <option value="all">All floors</option>
            {floors.map((floor) => (
              <option key={floor} value={floor}>
                Floor {floor}
              </option>
            ))}
          </select>
        </div>

        {visibleRooms.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left">
              <thead className="bg-brand-50">
                <tr>
                  {[
                    "Room",
                    "Room type",
                    "Floor",
                    "Housekeeping status",
                    "Assigned cleaner",
                    "Blocker",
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
                {visibleRooms.map((room) => {
                  const action = getRoomAction(room);
                  return (
                    <tr key={room.number} className="text-[13px] text-ink">
                      <td className="px-4 py-3 font-semibold">{room.number}</td>
                      <td className="px-4 py-3">{room.roomType}</td>
                      <td className="px-4 py-3">{room.floor}</td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-1 text-xs font-semibold",
                            conditionStyles[room.condition],
                          )}
                        >
                          {room.condition}
                        </span>
                      </td>
                      <td className="px-4 py-3">{room.cleaner ?? "Unassigned"}</td>
                      <td className="px-4 py-3 text-ink-muted">
                        {room.blocker ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            disabled={action.disabled}
                            onClick={() => {
                              if (action.action) {
                                openWorkflow(room, action.action);
                              }
                            }}
                            className="h-8 whitespace-nowrap rounded-md border border-brand-500 px-3 text-xs font-semibold text-brand-500 transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 disabled:cursor-not-allowed disabled:border-line disabled:text-ink-subtle disabled:hover:bg-transparent"
                          >
                            {action.label}
                          </button>
                          <Link
                            href={`/properties/${propertyId}/housekeeping/rooms/${room.number}`}
                            className="whitespace-nowrap text-xs font-semibold text-brand-500 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
                          >
                            View room
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-5 py-12 text-center">
            <p className="text-sm font-semibold text-ink">
              {rooms.length
                ? "No rooms match those filters"
                : inventory.length
                  ? "No assessed rooms yet"
                  : "No rooms registered"}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {rooms.length
                ? "Try a different search term, status or filter."
                : inventory.length
                  ? "Assess registered rooms to add them to the cleaning queue."
                  : "Register rooms in Rooms & Inventory to start the housekeeping workflow."}
            </p>
          </div>
        )}
      </section>

      {activeRoom && workflowAction ? (
        <RoomWorkflowDialog
          propertyId={propertyId}
          action={workflowAction}
          room={activeRoom}
          rooms={inventory}
          cleaners={cleaners}
          onClose={closeWorkflow}
          onSave={saveWorkflow}
        />
      ) : null}
    </HousekeepingPageFrame>
  );
}
