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
import { useQuery } from "@tanstack/react-query";
import { HousekeepingPageFrame } from "@/components/housekeeping/housekeeping-page-frame";
import {
  RoomWorkflowDialog,
  type RoomWorkflowAction,
} from "@/components/housekeeping/room-workflow-dialog";
import { LoadError } from "@/components/ui/load-error";
import { Paged } from "@/components/ui/paged";
import { PageSpinner } from "@/components/ui/page-spinner";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import type { SpaceCondition } from "@/lib/api/inventory";
import {
  housekeepingApi,
  housekeepingKeys,
  toHkRoom,
  type HkRoom,
} from "@/lib/api/operations";
import { cn } from "@/lib/utils/cn";
import {
  conditionLabel,
  listPageSize,
  useCanAssignCleaners,
} from "./hk-shared";

type QueueFilter = "all" | "awaiting-cleaning" | "unassigned";

const conditionStyles: Record<SpaceCondition, string> = {
  NOT_ASSESSED: "bg-canvas text-ink-muted",
  DIRTY: "bg-amber-50 text-amber-800",
  CLEAN: "bg-success-50 text-success",
  READY: "bg-brand-50 text-brand-700",
};

const queueQuery = { page: 1, pageSize: listPageSize };

const actionButtonClassName =
  "inline-flex h-8 items-center justify-center whitespace-nowrap rounded-md border border-brand-500 bg-surface px-3 text-xs font-semibold text-brand-500 transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30";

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
      <span
        className={cn(
          "flex size-10 items-center justify-center rounded-full",
          tone,
        )}
      >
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

export function CleaningQueue() {
  const { propertyId, routeKey, can } = useWorkspace();
  const canWrite = can("housekeeping.write");
  const canAssign = useCanAssignCleaners();
  const queue = useQuery({
    queryKey: housekeepingKeys.queue(propertyId, queueQuery),
    queryFn: () => housekeepingApi.queue(propertyId, queueQuery),
  });
  const overview = useQuery({
    queryKey: housekeepingKeys.overview(propertyId),
    queryFn: () => housekeepingApi.overview(propertyId),
  });
  const [activeFilter, setActiveFilter] = useState<QueueFilter>("all");
  const [query, setQuery] = useState("");
  const [roomTypeFilter, setRoomTypeFilter] = useState("all");
  const [floorFilter, setFloorFilter] = useState("all");
  const [activeRoom, setActiveRoom] = useState<HkRoom | null>(null);
  const [workflowAction, setWorkflowAction] =
    useState<RoomWorkflowAction | null>(null);

  if (queue.isPending) return <PageSpinner />;
  if (queue.isError) {
    return (
      <LoadError
        error={queue.error}
        onRetry={() => queue.refetch()}
        retrying={queue.isFetching}
      />
    );
  }

  const rooms = (queue.data.items ?? []).map(toHkRoom);
  const summary = queue.data.summary;
  const total = Number(queue.data.pagination?.total ?? rooms.length);
  const awaitingCleaning = Number(summary?.awaitingCleaning ?? 0);
  const unassigned = Number(summary?.unassigned ?? 0);
  const awaitingFinalCheck = Number(summary?.awaitingFinalCheck ?? 0);
  const totals = overview.data?.totals;
  const roomTypes = [...new Set(rooms.map((room) => room.roomType))]
    .filter(Boolean)
    .sort();
  const floors = [
    ...new Set(rooms.flatMap((room) => (room.floor ? [room.floor] : []))),
  ].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const searchTerm = query.trim().toLowerCase();
  const visibleRooms = rooms.filter((room) => {
    const matchesSearch =
      !searchTerm ||
      room.identifier.toLowerCase().includes(searchTerm) ||
      room.roomType.toLowerCase().includes(searchTerm);
    const matchesType =
      roomTypeFilter === "all" || room.roomType === roomTypeFilter;
    const matchesFloor = floorFilter === "all" || room.floor === floorFilter;
    const matchesQueue =
      activeFilter === "all" ||
      (activeFilter === "awaiting-cleaning" && room.condition === "DIRTY") ||
      (activeFilter === "unassigned" &&
        room.condition === "DIRTY" &&
        !room.assigneeId);
    return matchesSearch && matchesType && matchesFloor && matchesQueue;
  });

  const openWorkflow = (room: HkRoom, action: RoomWorkflowAction) => {
    setActiveRoom(room);
    setWorkflowAction(action);
  };

  const closeWorkflow = () => {
    setActiveRoom(null);
    setWorkflowAction(null);
  };

  const getRoomAction = (room: HkRoom) => {
    if (room.condition === "DIRTY") {
      return room.assigneeId
        ? ({
            kind: "workflow",
            label: "Mark clean",
            action: "mark-clean",
          } as const)
        : canAssign
          ? ({
              kind: "workflow",
              label: "Assign cleaner",
              action: "assign-cleaner",
            } as const)
          : ({ kind: "view", label: "View Room" } as const);
    }
    if (room.condition === "CLEAN") {
      return {
        kind: "workflow",
        label: "Confirm ready",
        action: "confirm-ready",
      } as const;
    }
    return { kind: "view", label: "View Room" } as const;
  };

  return (
    <HousekeepingPageFrame
      title="Cleaning Queue"
      description="View rooms awaiting cleaning, assignment and final readiness confirmation."
    >
      <div className="flex justify-end">
        <Link
          href={`/properties/${routeKey}/housekeeping/cleaners`}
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
          count={awaitingCleaning}
          detail="Dirty rooms"
          icon={BrushCleaning}
          tone="bg-brand-50 text-brand-500"
        />
        <QueueMetric
          title="Unassigned"
          count={unassigned}
          detail="Dirty rooms without a cleaner"
          icon={BedDouble}
          tone="bg-success-50 text-success"
        />
        <QueueMetric
          title="Awaiting final check"
          count={awaitingFinalCheck}
          detail="Rooms marked clean"
          icon={AlertTriangle}
          tone="bg-amber-50 text-amber-600"
        />
      </section>

      <section className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 pt-3">
          <nav aria-label="Cleaning queue filters" className="flex gap-5">
            {[
              { id: "all", label: `All (${total})` },
              {
                id: "awaiting-cleaning",
                label: `Awaiting Cleaning (${awaitingCleaning})`,
              },
              { id: "unassigned", label: `Unassigned (${unassigned})` },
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
            <CheckCircle2
              className="size-4 text-brand-500"
              aria-hidden="true"
            />
            {total} assessed rooms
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
          <Paged
            rows={visibleRooms}
            className="border-t border-line px-4 py-3"
            resetKey={[
              activeFilter,
              searchTerm,
              roomTypeFilter,
              floorFilter,
            ].join("|")}
          >
            {(pageRows) => (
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
                    {pageRows.map((room) => {
                      const action = getRoomAction(room);
                      return (
                        <tr
                          key={room.taskId ?? room.spaceId}
                          className="text-[13px] text-ink"
                        >
                          <td className="px-4 py-3 font-semibold">
                            <Link
                              href={`/properties/${routeKey}/housekeeping/rooms/${room.spaceId}`}
                              className="hover:text-brand-600"
                            >
                              {room.identifier}
                            </Link>
                          </td>
                          <td className="px-4 py-3">{room.roomType}</td>
                          <td className="px-4 py-3">{room.floor ?? "—"}</td>
                          <td className="px-4 py-3">
                            <span
                              className={cn(
                                "rounded-full px-2.5 py-1 text-xs font-semibold",
                                conditionStyles[room.condition],
                              )}
                            >
                              {conditionLabel(room)}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            {room.assigneeName ?? "Unassigned"}
                          </td>
                          <td
                            className={cn(
                              "px-4 py-3",
                              room.blocked
                                ? "font-medium text-danger"
                                : "text-ink-muted",
                            )}
                          >
                            {room.blocked
                              ? (room.blocker ?? "Maintenance block")
                              : "—"}
                          </td>
                          <td className="px-4 py-3">
                            {action.kind === "view" ? (
                              <Link
                                href={`/properties/${routeKey}/housekeeping/rooms/${room.spaceId}`}
                                className={actionButtonClassName}
                              >
                                {action.label}
                              </Link>
                            ) : canWrite ? (
                              <button
                                type="button"
                                onClick={() =>
                                  openWorkflow(room, action.action)
                                }
                                disabled={
                                  action.action === "assign-cleaner" &&
                                  !room.taskId
                                }
                                className={cn(
                                  actionButtonClassName,
                                  "disabled:cursor-not-allowed disabled:border-line disabled:text-ink-subtle disabled:hover:bg-transparent",
                                )}
                              >
                                {action.label}
                              </button>
                            ) : null}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Paged>
        ) : (
          <div className="px-5 py-12 text-center">
            <p className="text-sm font-semibold text-ink">
              {rooms.length
                ? "No rooms match those filters"
                : totals && !Number(totals.rooms)
                  ? "No rooms registered"
                  : totals &&
                      Number(totals.notAssessed) === Number(totals.rooms)
                    ? "No assessed rooms yet"
                    : "No rooms awaiting cleaning"}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {rooms.length
                ? "Try a different search term, status or filter."
                : totals && !Number(totals.rooms)
                  ? "Register rooms in Rooms & Inventory to start the housekeeping workflow."
                  : totals &&
                      Number(totals.notAssessed) === Number(totals.rooms)
                    ? "Assess registered rooms to add them to the cleaning queue."
                    : "Rooms that need cleaning or a final check will appear here."}
            </p>
          </div>
        )}
      </section>

      {activeRoom && workflowAction ? (
        <RoomWorkflowDialog
          action={workflowAction}
          room={activeRoom}
          onClose={closeWorkflow}
        />
      ) : null}
    </HousekeepingPageFrame>
  );
}
