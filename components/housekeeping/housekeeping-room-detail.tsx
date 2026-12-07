"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  BedDouble,
  CheckCircle2,
  Info,
  Wrench,
} from "lucide-react";
import {
  MaintenanceIssueDialog,
} from "@/components/housekeeping/maintenance-issue-dialog";
import {
  RoomWorkflowDialog,
  type RoomWorkflowAction,
} from "@/components/housekeeping/room-workflow-dialog";
import { housekeepingMockActivities } from "@/lib/data/housekeeping";
import { useCleaningTeam } from "@/components/housekeeping/use-cleaning-team";
import {
  createRoomActivity,
  saveRoomInventory,
  type HousekeepingChecks,
  type HousekeepingCondition,
  type MaintenanceIssueRecord,
  type RoomInventoryRecord,
} from "@/lib/data/room-inventory";
import { useRoomInventory } from "@/components/rooms-inventory/use-room-inventory";
import { cn } from "@/lib/utils/cn";

const conditionStyles: Record<HousekeepingCondition, string> = {
  Dirty: "bg-amber-50 text-amber-800",
  Clean: "bg-brand-100 text-brand-700",
  Ready: "bg-success-50 text-success",
};

const defaultChecks: HousekeepingChecks = {
  roomAndSurfaces: true,
  bathroom: true,
  linenAndAmenities: true,
};

const checkItems: { key: keyof HousekeepingChecks; label: string }[] = [
  { key: "roomAndSurfaces", label: "Room and surfaces checked" },
  { key: "bathroom", label: "Bathroom checked" },
  { key: "linenAndAmenities", label: "Linen and amenities checked" },
];

function formatActivityDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function HousekeepingRoomDetail({
  propertyId,
  roomId,
}: {
  propertyId: string;
  roomId: string;
}) {
  const rooms = useRoomInventory(propertyId);
  const cleaners = useCleaningTeam(propertyId).map((cleaner) => ({
    name: cleaner.name,
    active: cleaner.status === "Active",
  }));
  const room = rooms.find((item) => item.number === roomId);
  const [workflowAction, setWorkflowAction] =
    useState<RoomWorkflowAction | null>(null);
  const [issueDialogOpen, setIssueDialogOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const queueHref = `/properties/${propertyId}/housekeeping/cleaning-queue`;
  const historyHref = `/properties/${propertyId}/housekeeping/history`;
  const maintenanceHref = `/properties/${propertyId}/maintenance`;

  const updateRoom = (change: Partial<RoomInventoryRecord>) => {
    if (!room) return;
    saveRoomInventory(
      propertyId,
      rooms.map((item) =>
        item.number === room.number ? { ...item, ...change } : item,
      ),
    );
  };

  const saveWorkflow = (change: Partial<RoomInventoryRecord>) => {
    if (!room || !workflowAction) return;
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
    saveRoomInventory(
      propertyId,
      rooms.map((item) =>
        item.number === room.number
          ? {
              ...item,
              ...change,
              activities: [
                ...(item.activities ?? []),
                createRoomActivity(
                  activity,
                  change.cleaner ?? item.cleaner,
                  change.sendBackReason ?? undefined,
                ),
              ],
            }
          : item,
      ),
    );
    setWorkflowAction(null);
  };

  const reportIssue = (issue: {
    title: string;
    description: string;
    photoName: string | null;
  }) => {
    if (!room) return;
    const newIssue: MaintenanceIssueRecord = {
      id: `${room.number}-${Date.now()}`,
      ...issue,
      status: "Reported",
      reportedAt: new Date().toISOString(),
    };
    saveRoomInventory(
      propertyId,
      rooms.map((item) =>
        item.number === room.number
          ? {
              ...item,
              maintenanceIssues: [
                ...(item.maintenanceIssues ?? []),
                newIssue,
              ],
              activities: [
                ...(item.activities ?? []),
                createRoomActivity(
                  "Maintenance issue reported",
                  item.cleaner,
                  issue.title,
                ),
              ],
            }
          : item,
      ),
    );
    setIssueDialogOpen(false);
    setToast("Issue reported to Maintenance.");
  };

  if (!room) {
    return (
      <div className="flex flex-1 flex-col gap-5 px-4 pt-7 pb-10 sm:px-6">
        <Link
          href={queueHref}
          className="text-xs font-semibold text-brand-500 hover:text-brand-700"
        >
          ← Back to cleaning queue
        </Link>
        <h1 className="text-heading font-bold text-ink">
          Room {roomId} was not found
        </h1>
        <p className="text-sm text-ink-muted">
          This room is not in the property&apos;s shared inventory.
        </p>
      </div>
    );
  }

  const checks = room.housekeepingChecks ?? defaultChecks;
  const allChecksPassed = checkItems.every(({ key }) => checks[key]);
  const assignedDirtyCount = room.cleaner
    ? rooms.filter(
        (item) =>
          item.cleaner === room.cleaner && item.condition === "Dirty",
      ).length
    : 0;
  const latestIssue = room.maintenanceIssues?.at(-1);
  const roomActivities = room.activities?.length
    ? [...room.activities].reverse()
    : [];
  const fallbackActivities = housekeepingMockActivities.filter(
    (activity) => activity.roomNumber === room.number,
  );
  const statusDescription =
    room.condition === "Dirty"
      ? room.sendBackReason
        ? "Further cleaning required before the final check."
        : "Cleaning required before the final check."
      : room.condition === "Clean"
        ? "Cleaning complete. Awaiting final check."
        : room.condition === "Ready"
          ? "Final check complete. Ready for guest assignment."
          : "Room awaiting housekeeping assessment.";

  return (
    <div className="flex flex-1 flex-col gap-5 px-4 pt-7 pb-10 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href={queueHref}
            className="text-xs font-semibold text-brand-500 hover:text-brand-700"
          >
            ← Back to cleaning queue
          </Link>
          <h1 className="mt-3 text-heading font-bold text-ink">
            Room {room.number}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {room.roomType} · Floor {room.floor}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {room.condition !== null ? (
            <button
              type="button"
              onClick={() => setIssueDialogOpen(true)}
              className="h-9 rounded-lg border border-brand-500 bg-surface px-4 text-xs font-semibold text-brand-500 transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
            >
              Report issue
            </button>
          ) : null}
          {room.condition === "Dirty" ? (
            <button
              type="button"
              onClick={() =>
                setWorkflowAction(room.cleaner ? "mark-clean" : "assign-cleaner")
              }
              className="h-9 rounded-lg bg-brand-500 px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25"
            >
              {room.cleaner ? "Mark clean" : "Assign cleaner"}
            </button>
          ) : null}
          {room.condition === "Clean" ? (
            <button
              type="button"
              disabled={room.blocker !== null || !allChecksPassed}
              onClick={() => setWorkflowAction("confirm-ready")}
              className="h-9 rounded-lg bg-brand-500 px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Confirm ready
            </button>
          ) : null}
          {room.condition === null ? (
            <Link
              href={`/properties/${propertyId}/housekeeping/assessment`}
              className="inline-flex h-9 items-center rounded-lg bg-brand-500 px-4 text-xs font-semibold text-white hover:bg-brand-600"
            >
              Assess room
            </Link>
          ) : null}
        </div>
      </div>

      <section className="grid gap-4 rounded-xl border border-line bg-surface p-4 sm:grid-cols-[minmax(210px,0.8fr)_1.2fr] sm:p-5">
        <div className="flex min-h-44 flex-col items-center justify-center rounded-lg bg-gradient-to-br from-brand-50 via-canvas to-brand-100 text-brand-500">
          <BedDouble className="size-10" strokeWidth={1.5} aria-hidden="true" />
          <span className="mt-2 text-xs font-medium">Room photo</span>
        </div>
        <div className="flex flex-col justify-center">
          <p className="text-sm font-bold text-ink">Housekeeping condition</p>
          <span
            className={cn(
              "mt-2 w-fit rounded-full px-3 py-1 text-xs font-semibold",
              room.condition
                ? conditionStyles[room.condition]
                : "bg-canvas text-ink-muted",
            )}
          >
            {room.condition ?? "Not assessed"}
          </span>
          <p className="mt-2 text-sm text-ink-muted">{statusDescription}</p>
          <div className="mt-4 grid grid-cols-2 border-t border-line pt-3">
            <div>
              <p className="text-xs text-ink-muted">Occupancy</p>
              <p className="mt-1 text-sm font-semibold text-ink">
                {room.occupancy}
              </p>
            </div>
            <div className="border-l border-line pl-4">
              <p className="text-xs text-ink-muted">Active blocker</p>
              {room.blocker ? (
                <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-danger">
                  <Wrench className="size-4" aria-hidden="true" />
                  Maintenance block
                </p>
              ) : (
                <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-success">
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  None
                </p>
              )}
            </div>
          </div>
          {room.blocker ? (
            <Link
              href={maintenanceHref}
              className="mt-2 w-fit text-xs font-semibold text-brand-500 hover:text-brand-700"
            >
              View in Maintenance →
            </Link>
          ) : null}
        </div>
      </section>

      {room.blocker ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
          <div>
            <p className="text-xs font-bold text-amber-900">Readiness is blocked</p>
            <p className="mt-0.5 text-xs text-amber-800">
              Resolve the maintenance block before confirming this room is ready.
            </p>
          </div>
        </div>
      ) : null}

      {latestIssue ? (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-4">
          <div>
            <h2 className="text-sm font-bold text-ink">
              Reported maintenance issue
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
              <span className="rounded-full bg-amber-50 px-2.5 py-1 font-semibold text-amber-800">
                {latestIssue.status}
              </span>
              <span className="font-semibold text-ink">{latestIssue.title}</span>
              <span className="text-ink-muted">Awaiting review by Maintenance</span>
            </div>
            {latestIssue.photoName ? (
              <p className="mt-1 text-[11px] text-ink-muted">
                Attachment: {latestIssue.photoName}
              </p>
            ) : null}
          </div>
          <Link
            href={maintenanceHref}
            className="text-xs font-semibold text-brand-500 hover:text-brand-700"
          >
            View issue →
          </Link>
        </section>
      ) : null}

      <section className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <article className="rounded-xl border border-line bg-surface p-4">
          <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
            <h2 className="text-sm font-bold text-ink">
              {room.condition === "Ready"
                ? "Last cleaning assignment"
                : "Cleaning assignment"}
            </h2>
            {room.condition !== "Ready" ? (
              <button
                type="button"
                onClick={() => setWorkflowAction("assign-cleaner")}
                className="h-8 rounded-md border border-brand-500 px-3 text-xs font-semibold text-brand-500 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
              >
                {room.cleaner ? "Reassign cleaner" : "Assign cleaner"}
              </button>
            ) : null}
          </div>

          <div className="mt-3 flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-full bg-brand-50 text-sm font-bold text-brand-700">
              {room.cleaner?.charAt(0) ?? "—"}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">
                {room.cleaner ?? "Unassigned"}
              </p>
              <p className="text-xs text-ink-muted">
                {room.condition === "Ready"
                  ? "Cleaning completed"
                  : room.condition === "Clean"
                    ? "Cleaning complete"
                    : room.cleaner
                      ? `${assignedDirtyCount} ${assignedDirtyCount === 1 ? "room" : "rooms"} to clean · includes this room`
                      : "Assign a cleaner to begin cleaning."}
              </p>
            </div>
            {room.condition === "Clean" || room.condition === "Ready" ? (
              <span className="rounded-full bg-success-50 px-2.5 py-1 text-[11px] font-semibold text-success">
                Cleaning complete
              </span>
            ) : null}
          </div>

          {room.condition === "Clean" ? (
            <div className="mt-4 border-t border-line pt-3">
              <h3 className="text-xs font-semibold text-ink">
                Final housekeeping check
              </h3>
              <div className="mt-2 space-y-2">
                {checkItems.map(({ key, label }) => (
                  <label
                    key={key}
                    className="flex items-center gap-2 text-xs text-ink"
                  >
                    <input
                      type="checkbox"
                      checked={checks[key]}
                      onChange={(event) =>
                        updateRoom({
                          housekeepingChecks: {
                            ...checks,
                            [key]: event.target.checked,
                          },
                        })
                      }
                      className="size-4 accent-[var(--color-brand-500)]"
                    />
                    {label}
                  </label>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setWorkflowAction("send-back")}
                className="mt-3 h-9 w-full rounded-lg border border-brand-500 px-3 text-xs font-semibold text-brand-500 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
              >
                Send back for cleaning
              </button>
            </div>
          ) : room.condition === "Ready" ? (
            <div className="mt-4 flex items-center gap-2 rounded-lg bg-success-50 px-3 py-2 text-xs font-semibold text-success">
              <CheckCircle2 className="size-4" aria-hidden="true" />
              All housekeeping checks passed
            </div>
          ) : null}

          {room.sendBackReason ? (
            <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>
                <strong className="block font-semibold">
                  Reason for further cleaning
                </strong>
                {room.sendBackReason}
              </span>
            </div>
          ) : null}
        </article>

        <article className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-4">
            <h2 className="text-sm font-bold text-ink">Room activity</h2>
            <Link
              href={historyHref}
              className="text-xs font-semibold text-brand-500 hover:text-brand-700"
            >
              View history
            </Link>
          </div>
          {roomActivities.length ? (
            <ol className="divide-y divide-line">
              {roomActivities.map((activity) => (
                <li
                  key={activity.id}
                  className="flex items-start gap-3 px-4 py-3"
                >
                  <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand-500" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-ink">
                      {activity.activity}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">
                      {activity.cleaner ?? "—"} · {activity.updatedBy}
                    </p>
                    {activity.note ? (
                      <p className="mt-1 text-[11px] text-ink-muted">
                        {activity.note}
                      </p>
                    ) : null}
                  </div>
                  <time className="whitespace-nowrap text-[11px] text-ink-muted">
                    {formatActivityDate(activity.createdAt)}
                  </time>
                </li>
              ))}
            </ol>
          ) : fallbackActivities.length ? (
            <ol className="divide-y divide-line">
              {fallbackActivities.map((activity) => (
                <li
                  key={activity.id}
                  className="flex items-start justify-between gap-3 px-4 py-3"
                >
                  <div>
                    <p className="text-xs font-semibold text-ink">
                      {activity.activity}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">
                      {activity.cleaner} · {activity.updatedBy}
                    </p>
                  </div>
                  <time className="whitespace-nowrap text-[11px] text-ink-muted">
                    {activity.date}
                  </time>
                </li>
              ))}
            </ol>
          ) : (
            <p className="px-4 py-8 text-center text-sm text-ink-muted">
              No room activity recorded yet.
            </p>
          )}
        </article>
      </section>

      {toast ? (
        <div
          role="status"
          className="fixed right-5 bottom-5 z-40 flex items-center gap-3 rounded-lg border border-success/20 bg-success-50 px-4 py-3 text-xs font-semibold text-success shadow-lg"
        >
          {toast}
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-success hover:opacity-70"
          >
            ×
          </button>
        </div>
      ) : null}

      {workflowAction ? (
        <RoomWorkflowDialog
          propertyId={propertyId}
          action={workflowAction}
          room={room}
          rooms={rooms}
          cleaners={cleaners}
          onClose={() => setWorkflowAction(null)}
          onSave={saveWorkflow}
        />
      ) : null}
      {issueDialogOpen ? (
        <MaintenanceIssueDialog
          room={room}
          onClose={() => setIssueDialogOpen(false)}
          onReport={reportIssue}
        />
      ) : null}
    </div>
  );
}
