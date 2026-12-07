"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BedDouble,
  BrushCleaning,
  CheckCircle2,
} from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import {
  RoomWorkflowDialog,
  type RoomWorkflowAction,
} from "@/components/housekeeping/room-workflow-dialog";
import {
  housekeepingMockActivities,
  type RoomAssessmentCondition,
} from "@/lib/data/housekeeping";
import { useCleaningTeam } from "@/components/housekeeping/use-cleaning-team";
import {
  createRoomActivity,
  saveRoomInventory,
  type HousekeepingCondition,
  type RoomInventoryRecord,
} from "@/lib/data/room-inventory";
import { useRoomInventory } from "@/components/rooms-inventory/use-room-inventory";
import { cn } from "@/lib/utils/cn";

type AttentionRoom = {
  number: string;
  roomType: string;
  condition: HousekeepingCondition;
  assigned: boolean;
  blocked: boolean;
};

const conditionStyles: Record<RoomAssessmentCondition, string> = {
  "Not assessed": "bg-canvas text-ink-muted",
  Dirty: "bg-amber-50 text-amber-800",
  Clean: "bg-brand-50 text-brand-700",
  Ready: "bg-success-50 text-success",
};

function formatActivityDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function EmptyState({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex min-h-[205px] flex-col items-center justify-center px-5 py-5 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-500">
        <BedDouble className="size-6" strokeWidth={1.8} aria-hidden="true" />
      </span>
      <h3 className="mt-2 text-sm font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-[11px]/4 text-ink-muted">
        {description}
      </p>
      {children}
    </div>
  );
}

function SummaryCard({
  label,
  detail,
  value,
  icon: Icon,
  iconClassName,
}: {
  label: string;
  detail: string;
  value: string;
  icon: typeof BedDouble;
  iconClassName: string;
}) {
  return (
    <article className="flex min-h-[62px] items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2">
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-full",
          iconClassName,
        )}
      >
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-medium text-ink">{label}</p>
        <p className="text-lg leading-5 font-bold text-ink">{value}</p>
        <p className="truncate text-[10px] text-ink-subtle">{detail}</p>
      </div>
    </article>
  );
}

function RoomStatusCard({
  totals,
}: {
  totals: {
    dirty: number;
    clean: number;
    ready: number;
    blocked: number;
    total: number;
  };
}) {
  const total = totals.total;
  const dirtyEnd = (totals.dirty / total) * 100;
  const cleanEnd = dirtyEnd + (totals.clean / total) * 100;
  const readyEnd = cleanEnd + (totals.ready / total) * 100;

  return (
    <article className="rounded-xl border border-line bg-surface p-4">
      <h2 className="text-sm font-bold text-ink">Housekeeping Status</h2>
      <p className="mt-0.5 text-[11px] text-ink-muted">
        See how rooms are progressing through the housekeeping process.
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-5">
        <div
          aria-label={`${total} rooms total`}
          className="flex size-28 items-center justify-center rounded-full"
          style={{
            background: `conic-gradient(#f59e0b 0 ${dirtyEnd}%, #0879c9 ${dirtyEnd}% ${cleanEnd}%, #17b85b ${cleanEnd}% ${readyEnd}%, #e4e7ec ${readyEnd}% 100%)`,
          }}
        >
          <div className="flex size-[76px] flex-col items-center justify-center rounded-full bg-surface">
            <span className="text-lg leading-5 font-bold text-ink">{total}</span>
            <span className="text-[10px] text-ink-muted">Rooms</span>
          </div>
        </div>
        <ul className="space-y-2 text-xs">
          {[
            ["Dirty", totals.dirty, "bg-amber-500"],
            ["Clean", totals.clean, "bg-brand-500"],
            ["Ready", totals.ready, "bg-success"],
          ].map(([label, count, color]) => (
            <li
              key={label}
              className="flex min-w-32 items-center gap-2 text-ink-muted"
            >
              <span className={`size-2 rounded-full ${color}`} />
              <span className="flex-1">{label}</span>
              <span className="font-semibold text-ink">{count} rooms</span>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}

export function HousekeepingOverview({ propertyId }: { propertyId: string }) {
  const roomsHref = `/properties/${propertyId}/rooms`;
  const teamHref = `/properties/${propertyId}/housekeeping/cleaners`;
  const queueHref = `/properties/${propertyId}/housekeeping/cleaning-queue`;
  const historyHref = `/properties/${propertyId}/housekeeping/history`;
  const assessmentHref = `/properties/${propertyId}/housekeeping/assessment`;
  const rooms = useRoomInventory(propertyId);
  const cleaners = useCleaningTeam(propertyId).map((cleaner) => ({
    name: cleaner.name,
    active: cleaner.status === "Active",
  }));
  const [activeWorkflowRoom, setActiveWorkflowRoom] =
    useState<RoomInventoryRecord | null>(null);
  const [workflowAction, setWorkflowAction] =
    useState<RoomWorkflowAction | null>(null);
  const assessmentRooms = rooms.filter((room) => room.condition === null);
  const roomTotals = {
    dirty: rooms.filter((room) => room.condition === "Dirty").length,
    clean: rooms.filter((room) => room.condition === "Clean").length,
    ready: rooms.filter((room) => room.condition === "Ready").length,
    blocked: rooms.filter((room) => room.blocker !== null).length,
    total: rooms.length,
  };
  const attentionRooms: AttentionRoom[] = rooms
    .filter(
      (room) =>
        room.condition === "Dirty" ||
        room.condition === "Clean" ||
        room.blocker !== null,
    )
    .flatMap((room) =>
      room.condition
        ? [
            {
              number: room.number,
              roomType: room.roomType,
              condition: room.condition,
              assigned: room.cleaner !== null,
              blocked: room.blocker !== null,
            },
          ]
        : [],
    );

  const recordedActivities = rooms
    .flatMap((room) =>
      (room.activities ?? []).map((activity) => ({
        id: activity.id,
        date: formatActivityDate(activity.createdAt),
        createdAt: activity.createdAt,
        roomNumber: room.number,
        roomType: room.roomType,
        activity: activity.activity,
        cleaner: activity.cleaner ?? "—",
        updatedBy: activity.updatedBy,
      })),
    )
    .sort(
      (first, second) =>
        new Date(second.createdAt).getTime() -
        new Date(first.createdAt).getTime(),
    );
  const recentActivities = recordedActivities.length
    ? recordedActivities.slice(0, 6)
    : housekeepingMockActivities.slice(0, 6);

  const allRoomsAssessed =
    rooms.length > 0 && assessmentRooms.length === 0;
  const assessedCount = rooms.length - assessmentRooms.length;
  const progress = rooms.length
    ? Math.round((assessedCount / rooms.length) * 100)
    : 0;

  const openWorkflow = (
    roomNumber: string,
    action: RoomWorkflowAction,
  ) => {
    const inventoryRoom = rooms.find((item) => item.number === roomNumber);
    if (!inventoryRoom) return;
    setActiveWorkflowRoom(inventoryRoom);
    setWorkflowAction(action);
  };

  const closeWorkflow = () => {
    setActiveWorkflowRoom(null);
    setWorkflowAction(null);
  };

  const saveWorkflow = (change: Partial<RoomInventoryRecord>) => {
    if (!activeWorkflowRoom || !workflowAction) return;
    saveRoomInventory(
      propertyId,
      rooms.map((room) => {
        if (room.number !== activeWorkflowRoom.number) return room;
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

  const renderTopHeader = () => (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-heading font-bold text-ink">
          Housekeeping Overview
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Monitor room cleanliness, track housekeeping progress and manage
          rooms that need attention.
        </p>
      </div>
      <Link
        href={teamHref}
        className={buttonClasses({
          size: "sm",
          className:
            "h-9 border border-brand-500 bg-surface px-4 text-[13px] font-semibold text-brand-500 hover:bg-brand-50",
        })}
      >
        Manage cleaning team
      </Link>
    </header>
  );

  const renderNoRoomsState = () => (
    <>
      <section
        aria-label="Housekeeping room totals"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <SummaryCard
          label="Dirty Rooms"
          value="00"
          detail="Rooms awaiting cleaning"
          icon={BrushCleaning}
          iconClassName="bg-brand-50 text-brand-500"
        />
        <SummaryCard
          label="Clean Rooms"
          value="00"
          detail="Cleaning completed"
          icon={CheckCircle2}
          iconClassName="bg-purple-50 text-purple-600"
        />
        <SummaryCard
          label="Ready rooms"
          value="00"
          detail="Rooms ready for guest assignment"
          icon={BedDouble}
          iconClassName="bg-success-50 text-success"
        />
        <SummaryCard
          label="Blocked rooms"
          value="00"
          detail="Rooms with operational blockers"
          icon={AlertTriangle}
          iconClassName="bg-amber-50 text-amber-600"
        />
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        {["Housekeeping Status", "Rooms Needing Attention"].map((title) => (
          <article
            key={title}
            className="overflow-hidden rounded-xl border border-line bg-surface"
          >
            <div className="px-4 pt-3">
              <h2 className="text-sm font-bold text-ink">{title}</h2>
            </div>
            <EmptyState
              title="No rooms registered"
              description="Register physical rooms in Rooms & Inventory to start assessing their housekeeping status."
            >
              <Link
                href={roomsHref}
                className={buttonClasses({
                  size: "sm",
                  className: "mt-4 h-9 px-5 text-[13px] font-semibold",
                })}
              >
                Go to Room &amp; Inventory
              </Link>
            </EmptyState>
          </article>
        ))}
      </section>

      <section className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="border-b border-line px-4 py-3.5">
          <div className="flex items-center gap-2">
            <Activity className="size-4 text-brand-500" aria-hidden="true" />
            <h2 className="text-sm font-bold text-ink">Recent Activity</h2>
          </div>
          <p className="mt-0.5 text-xs text-ink-muted">
            Latest housekeeping activities across this property.
          </p>
        </div>
        <EmptyState
          title="No recent activity"
          description="Register physical rooms in Rooms & Inventory to see housekeeping activity."
        />
      </section>
    </>
  );

  const renderAssessmentState = () => (
    <>
      <section
        aria-label="Registered room assessments"
        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-brand-100 bg-brand-50 px-4 py-4 sm:px-5"
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface text-brand-500">
            <BedDouble className="size-[18px]" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-ink">
              Assess registered rooms
            </p>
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
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>
        <Link
          href={assessmentHref}
          className={buttonClasses({
            size: "sm",
            className: "h-9 px-4 text-[13px] font-semibold",
          })}
        >
          Assess room
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <article className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="border-b border-line px-4 py-3">
            <h2 className="text-sm font-bold text-ink">
              Rooms awaiting assessment
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Record each room&apos;s current housekeeping status.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[380px] text-left">
              <thead className="bg-brand-50">
                <tr>
                  {["Room", "Room Type", "Housekeeping condition"].map(
                    (heading) => (
                      <th
                        key={heading}
                        scope="col"
                        className="h-9 px-4 text-[11px] font-semibold text-ink-muted"
                      >
                        {heading}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {assessmentRooms.slice(0, 5).map((room) => (
                  <tr key={room.number} className="text-xs text-ink">
                    <td className="px-4 py-2.5 font-semibold">{room.number}</td>
                    <td className="px-4 py-2.5">{room.roomType}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-1 text-[11px] font-medium",
                          conditionStyles[room.condition ?? "Not assessed"],
                        )}
                      >
                        {room.condition ?? "Not assessed"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="border-t border-line px-4 py-2.5 text-[11px] text-ink-muted">
            Showing 1 to {Math.min(5, rooms.length)} of {rooms.length} rooms
          </p>
        </article>

        <article className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface">
          <div className="border-b border-line px-4 py-3">
            <h2 className="text-sm font-bold text-ink">
              Rooms Needing Attention
            </h2>
          </div>
          <EmptyState
            title={
              assessedCount ? "Assessment in progress" : "No rooms assessed yet"
            }
            description={
              assessedCount
                ? `${assessedCount} of ${rooms.length} rooms assessed. Continue assessing to see rooms needing cleaning or a final check.`
                : "Assess your registered rooms to see which ones need cleaning or a final check."
            }
          >
            <Link
              href={assessmentHref}
              className={buttonClasses({
                size: "sm",
                className: "mt-4 h-9 px-5 text-[13px] font-semibold",
              })}
            >
              Assess rooms
            </Link>
          </EmptyState>
        </article>
      </section>

      <section className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="border-b border-line px-4 py-3.5">
          <div className="flex items-center gap-2">
            <Activity className="size-4 text-brand-500" aria-hidden="true" />
            <h2 className="text-sm font-bold text-ink">Recent Activity</h2>
          </div>
          <p className="mt-0.5 text-xs text-ink-muted">
            Latest housekeeping activities across this property.
          </p>
        </div>
        <EmptyState
          title="No recent activity"
          description="Room assessments, cleaning assignments and status updates will appear here."
        />
      </section>
    </>
  );

  const renderFinalState = () => (
    <>
      <section
        aria-label="Housekeeping room totals"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <SummaryCard
          label="Dirty Rooms"
          value={String(roomTotals.dirty).padStart(2, "0")}
          detail="Rooms awaiting cleaning"
          icon={BrushCleaning}
          iconClassName="bg-brand-50 text-brand-500"
        />
        <SummaryCard
          label="Clean Rooms"
          value={String(roomTotals.clean).padStart(2, "0")}
          detail="Cleaning completed"
          icon={CheckCircle2}
          iconClassName="bg-purple-50 text-purple-600"
        />
        <SummaryCard
          label="Ready rooms"
          value={String(roomTotals.ready).padStart(2, "0")}
          detail="Rooms ready for guest assignment"
          icon={BedDouble}
          iconClassName="bg-success-50 text-success"
        />
        <SummaryCard
          label="Blocked rooms"
          value={String(roomTotals.blocked).padStart(2, "0")}
          detail="Rooms with operational blockers"
          icon={AlertTriangle}
          iconClassName="bg-amber-50 text-amber-600"
        />
      </section>

      <section className="grid gap-4 xl:grid-cols-[1fr_1.2fr]">
        <RoomStatusCard totals={roomTotals} />
        <article className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
            <h2 className="text-sm font-bold text-ink">
              Rooms Needing Attention
            </h2>
            <Link
              href={queueHref}
              className="text-[11px] font-semibold text-brand-500 hover:text-brand-700"
            >
              View Cleaning Queue <ArrowRight className="ml-1 inline size-3" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[440px] text-left">
              <thead className="bg-brand-50">
                <tr>
                  {["Room", "Room Type", "Current condition", "Action"].map(
                    (heading) => (
                      <th
                        key={heading}
                        scope="col"
                        className="h-9 px-3 text-[11px] font-semibold text-ink-muted"
                      >
                        {heading}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {attentionRooms
                  .filter((room) => room.condition !== "Ready")
                  .map((room) => (
                    <tr key={room.number} className="text-[11px] text-ink">
                      <td className="px-3 py-2 font-semibold">{room.number}</td>
                      <td className="px-3 py-2">{room.roomType}</td>
                      <td className="px-3 py-2">
                        <span
                          className={cn(
                            "rounded-full px-2 py-1 font-semibold",
                            conditionStyles[room.condition],
                          )}
                        >
                          {room.condition}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <button
                          type="button"
                          disabled={room.condition === "Clean" && room.blocked}
                          onClick={() =>
                            openWorkflow(
                              room.number,
                              room.condition === "Dirty"
                                ? room.assigned
                                  ? "mark-clean"
                                  : "assign-cleaner"
                                : "confirm-ready",
                            )
                          }
                          className="h-7 rounded-md border border-brand-500 px-2.5 text-[11px] font-semibold text-brand-500 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 disabled:cursor-not-allowed disabled:border-line disabled:text-ink-subtle disabled:hover:bg-transparent"
                        >
                          {room.condition === "Clean"
                            ? room.blocked
                              ? "Resolve blocker"
                              : "Mark ready"
                            : room.assigned
                              ? "Mark clean"
                              : "Assign cleaner"}
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </article>
      </section>

      <section className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div>
            <h2 className="text-sm font-bold text-ink">Recent Activity</h2>
            <p className="mt-0.5 text-[11px] text-ink-muted">
              Latest housekeeping activities across this property.
            </p>
          </div>
          <Link
            href={historyHref}
            className="text-[11px] font-semibold text-brand-500 hover:text-brand-700"
          >
            View All History <ArrowRight className="ml-1 inline size-3" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left">
            <thead className="bg-brand-50">
              <tr>
                {["Date & time", "Room", "Activity", "Cleaner", "Updated by"].map(
                  (heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="h-8 px-3 text-[10px] font-semibold text-ink-muted"
                    >
                      {heading}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {recentActivities.map((activity) => (
                <tr key={activity.id} className="text-[10px] text-ink">
                  <td className="whitespace-nowrap px-3 py-2">
                    {activity.date}
                  </td>
                  <td className="px-3 py-2">
                    Room {activity.roomNumber} · {activity.roomType}
                  </td>
                  <td className="px-3 py-2">{activity.activity}</td>
                  <td className="px-3 py-2">{activity.cleaner}</td>
                  <td className="px-3 py-2">{activity.updatedBy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );

  return (
    <div className="flex flex-1 flex-col gap-5 px-4 pt-7 pb-10 sm:px-6">
      {renderTopHeader()}
      {!rooms.length
        ? renderNoRoomsState()
        : allRoomsAssessed
          ? renderFinalState()
          : renderAssessmentState()}

      {activeWorkflowRoom && workflowAction ? (
        <RoomWorkflowDialog
          propertyId={propertyId}
          action={workflowAction}
          room={activeWorkflowRoom}
          rooms={rooms}
          cleaners={cleaners}
          onClose={closeWorkflow}
          onSave={saveWorkflow}
        />
      ) : null}
    </div>
  );
}
