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
import { useQuery } from "@tanstack/react-query";
import { MaintenanceIssueDialog } from "@/components/housekeeping/maintenance-issue-dialog";
import {
  RoomWorkflowDialog,
  type RoomWorkflowAction,
} from "@/components/housekeeping/room-workflow-dialog";
import { LoadError } from "@/components/ui/load-error";
import { Paged } from "@/components/ui/paged";
import { PageSpinner } from "@/components/ui/page-spinner";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { inventoryApi, inventoryKeys } from "@/lib/api/inventory";
import type { SpaceCondition } from "@/lib/api/inventory";
import {
  activitiesApi,
  activityKeys,
  housekeepingApi,
  housekeepingKeys,
  maintenanceApi,
  maintenanceKeys,
  toHkEvent,
  toHkRoom,
  toIssue,
  type HkRoom,
  type ReadinessCheck,
} from "@/lib/api/operations";
import { statusLabels } from "@/lib/maintenance/model";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import {
  checkLabel,
  occupancyLabel,
  conditionLabel,
  listPageSize,
  useCanAssignCleaners,
  useReadinessChecks,
  useWorkload,
} from "./hk-shared";

const conditionStyles: Record<SpaceCondition, string> = {
  NOT_ASSESSED: "bg-canvas text-ink-muted",
  DIRTY: "bg-amber-50 text-amber-800",
  CLEAN: "bg-brand-100 text-brand-700",
  READY: "bg-success-50 text-success",
};

const queueQuery = { page: 1, pageSize: listPageSize };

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

export function HousekeepingRoomDetail({ roomId }: { roomId: string }) {
  const { propertyId, routeKey, can } = useWorkspace();
  const canWrite = can("housekeeping.write");
  const canAssign = useCanAssignCleaners();
  const space = useQuery({
    queryKey: inventoryKeys.space(propertyId, roomId),
    queryFn: () => inventoryApi.space(propertyId, roomId),
    select: toHkRoom,
  });
  const queue = useQuery({
    queryKey: housekeepingKeys.queue(propertyId, queueQuery),
    queryFn: () => housekeepingApi.queue(propertyId, queueQuery),
    select: (data) =>
      (data.items ?? [])
        .map(toHkRoom)
        .find((item) => item.spaceId === roomId) ?? null,
  });
  const activityQuery = {
    relatedRecordType: "SPACE",
    relatedRecordId: roomId,
    sort: "desc" as const,
    pageSize: 20,
  };
  const activity = useQuery({
    queryKey: activityKeys.list(propertyId, activityQuery),
    queryFn: () => activitiesApi.list(propertyId, activityQuery),
    select: (data) => (data.items ?? []).map(toHkEvent),
  });
  const issueQuery = { spaceId: roomId, pageSize: 20 };
  const issues = useQuery({
    queryKey: maintenanceKeys.issues(propertyId, issueQuery),
    queryFn: () => maintenanceApi.issues(propertyId, issueQuery),
    select: (data) => (data.items ?? []).map(toIssue),
  });
  const workload = useWorkload();
  const readiness = useReadinessChecks();
  const [workflowAction, setWorkflowAction] =
    useState<RoomWorkflowAction | null>(null);
  const [issueDialogOpen, setIssueDialogOpen] = useState(false);
  const [unchecked, setUnchecked] = useState<ReadinessCheck[]>([]);
  const queueHref = `/properties/${routeKey}/housekeeping/cleaning-queue`;
  const historyHref = `/properties/${routeKey}/housekeeping/history`;
  const maintenanceHref = `/properties/${routeKey}/maintenance`;

  if (space.isPending) return <PageSpinner />;
  if (space.isError) {
    return (
      <div className="flex flex-1 flex-col gap-5 px-4 pt-7 pb-10 sm:px-6">
        <Link
          href={queueHref}
          className="text-xs font-semibold text-brand-500 hover:text-brand-700"
        >
          ← Back to cleaning queue
        </Link>
        <LoadError
          error={space.error}
          onRetry={() => space.refetch()}
          retrying={space.isFetching}
        />
      </div>
    );
  }

  const task = queue.data;
  const room: HkRoom = {
    ...space.data,
    spaceId: space.data.spaceId || roomId,
    taskId: task?.taskId ?? space.data.taskId,
    assigneeId: task?.assigneeId ?? space.data.assigneeId,
    assigneeName: task?.assigneeName ?? space.data.assigneeName,
    reason: task?.reason ?? space.data.reason,
  };
  const checks = readiness.checks
    .map((check) => check.key)
    .filter((check) => !unchecked.includes(check));
  const allChecksPassed =
    !readiness.required || checks.length === readiness.checks.length;
  const assignedDirtyCount = room.assigneeId
    ? (workload.data?.cleaners.find(
        (entry) => entry.staffIdentityId === room.assigneeId,
      )?.open ?? 0)
    : 0;
  const latestIssue = (issues.data ?? []).find(
    (issue) => issue.status !== "RESOLVED",
  );
  const roomActivities = activity.data ?? [];
  const sendBackReason = room.condition === "DIRTY" ? room.reason : null;
  const statusDescription =
    room.condition === "DIRTY"
      ? sendBackReason
        ? "Further cleaning required before the final check."
        : "Cleaning required before the final check."
      : room.condition === "CLEAN"
        ? "Cleaning complete. Awaiting final check."
        : room.condition === "READY"
          ? "Final check complete. Ready for guest assignment."
          : "Room awaiting housekeeping assessment.";

  const toggleCheck = (check: ReadinessCheck, value: boolean) =>
    setUnchecked((current) =>
      value ? current.filter((item) => item !== check) : [...current, check],
    );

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
            Room {room.identifier}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {[room.roomType, room.floor ? `Floor ${room.floor}` : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {room.condition !== "NOT_ASSESSED" && can("maintenance.report") ? (
            <button
              type="button"
              onClick={() => setIssueDialogOpen(true)}
              className="h-9 rounded-lg border border-brand-500 bg-surface px-4 text-xs font-semibold text-brand-500 transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
            >
              Report issue
            </button>
          ) : null}
          {room.condition === "DIRTY" &&
          canWrite &&
          (room.assigneeId || (room.taskId && canAssign)) ? (
            <button
              type="button"
              onClick={() =>
                setWorkflowAction(
                  room.assigneeId ? "mark-clean" : "assign-cleaner",
                )
              }
              className="h-9 rounded-lg bg-brand-500 px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25"
            >
              {room.assigneeId ? "Mark clean" : "Assign cleaner"}
            </button>
          ) : null}
          {room.condition === "CLEAN" && canWrite ? (
            <button
              type="button"
              disabled={room.blocked || !allChecksPassed}
              onClick={() => setWorkflowAction("confirm-ready")}
              className="h-9 rounded-lg bg-brand-500 px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Confirm ready
            </button>
          ) : null}
          {room.condition === "NOT_ASSESSED" && canWrite ? (
            <Link
              href={`/properties/${routeKey}/housekeeping/assessment`}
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
              conditionStyles[room.condition],
            )}
          >
            {conditionLabel(room)}
          </span>
          <p className="mt-2 text-sm text-ink-muted">{statusDescription}</p>
          <div className="mt-4 grid grid-cols-2 border-t border-line pt-3">
            <div>
              <p className="text-xs text-ink-muted">Occupancy</p>
              <p className="mt-1 text-sm font-semibold text-ink">
                {occupancyLabel(room)}
              </p>
            </div>
            <div className="border-l border-line pl-4">
              <p className="text-xs text-ink-muted">Active blocker</p>
              {room.blocked ? (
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
          {room.blocked && can("maintenance.read") ? (
            <Link
              href={maintenanceHref}
              className="mt-2 w-fit text-xs font-semibold text-brand-500 hover:text-brand-700"
            >
              View in Maintenance →
            </Link>
          ) : null}
        </div>
      </section>

      {room.blocked ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
          <div>
            <p className="text-xs font-bold text-amber-900">
              Readiness is blocked
            </p>
            <p className="mt-0.5 text-xs text-amber-800">
              Resolve the maintenance block before confirming this room is
              ready.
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
                {latestIssue.statusLabel || statusLabels[latestIssue.status]}
              </span>
              <span className="font-semibold text-ink">
                {latestIssue.title}
              </span>
              {latestIssue.status === "REPORTED" ? (
                <span className="text-ink-muted">
                  Awaiting review by Maintenance
                </span>
              ) : null}
            </div>
            {latestIssue.evidence[0] ? (
              <p className="mt-1 text-[11px] text-ink-muted">
                Attachment: {latestIssue.evidence[0].name}
              </p>
            ) : null}
          </div>
          {can("maintenance.read") ? (
            <Link
              href={`${maintenanceHref}/issues/${latestIssue.id}`}
              className="text-xs font-semibold text-brand-500 hover:text-brand-700"
            >
              View issue →
            </Link>
          ) : null}
        </section>
      ) : null}

      <section className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <article className="rounded-xl border border-line bg-surface p-4">
          <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
            <h2 className="text-sm font-bold text-ink">
              {room.condition === "READY"
                ? "Last cleaning assignment"
                : "Cleaning assignment"}
            </h2>
            {room.condition !== "READY" && canAssign && room.taskId ? (
              <button
                type="button"
                onClick={() => setWorkflowAction("assign-cleaner")}
                className="h-8 rounded-md border border-brand-500 px-3 text-xs font-semibold text-brand-500 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
              >
                {room.assigneeName ? "Reassign cleaner" : "Assign cleaner"}
              </button>
            ) : null}
          </div>

          <div className="mt-3 flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-full bg-brand-50 text-sm font-bold text-brand-700">
              {room.assigneeName?.charAt(0) ?? "—"}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">
                {room.assigneeName ?? "Unassigned"}
              </p>
              <p className="text-xs text-ink-muted">
                {room.condition === "READY"
                  ? "Cleaning completed"
                  : room.condition === "CLEAN"
                    ? "Cleaning complete"
                    : room.assigneeName
                      ? `${assignedDirtyCount} ${assignedDirtyCount === 1 ? "room" : "rooms"} to clean · includes this room`
                      : "Assign a cleaner to begin cleaning."}
              </p>
            </div>
            {room.condition === "CLEAN" || room.condition === "READY" ? (
              <span className="rounded-full bg-success-50 px-2.5 py-1 text-[11px] font-semibold text-success">
                Cleaning complete
              </span>
            ) : null}
          </div>

          {room.condition === "CLEAN" && canWrite ? (
            <div className="mt-4 border-t border-line pt-3">
              <h3 className="text-xs font-semibold text-ink">
                Final housekeeping check
              </h3>
              <div className="mt-2 space-y-2">
                {readiness.checks.map((check) => (
                  <label
                    key={check.key}
                    className="flex items-center gap-2 text-xs text-ink"
                  >
                    <input
                      type="checkbox"
                      checked={!unchecked.includes(check.key)}
                      onChange={(event) =>
                        toggleCheck(check.key, event.target.checked)
                      }
                      className="size-4 accent-[var(--color-brand-500)]"
                    />
                    {checkLabel(check)}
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
          ) : room.condition === "READY" ? (
            <div className="mt-4 flex items-center gap-2 rounded-lg bg-success-50 px-3 py-2 text-xs font-semibold text-success">
              <CheckCircle2 className="size-4" aria-hidden="true" />
              All housekeeping checks passed
            </div>
          ) : null}

          {sendBackReason ? (
            <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>
                <strong className="block font-semibold">
                  Reason for further cleaning
                </strong>
                {sendBackReason}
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
          {activity.isError ? (
            <LoadError
              error={activity.error}
              onRetry={() => activity.refetch()}
              retrying={activity.isFetching}
              className="py-8"
            />
          ) : activity.isPending ? (
            <PageSpinner />
          ) : roomActivities.length ? (
            <Paged
              rows={roomActivities}
              className="border-t border-line px-4 py-3"
              pageSize={5}
            >
              {(pageRows) => (
                <ol className="divide-y divide-line">
                  {pageRows.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-start gap-3 px-4 py-3"
                    >
                      <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand-500" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-ink">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-ink-muted">
                          {item.cleaner ?? "—"} · {item.updatedBy ?? "—"}
                        </p>
                        {item.note ? (
                          <p className="mt-1 text-[11px] text-ink-muted">
                            {item.note}
                          </p>
                        ) : null}
                      </div>
                      <time className="whitespace-nowrap text-[11px] text-ink-muted">
                        {formatActivityDate(item.at)}
                      </time>
                    </li>
                  ))}
                </ol>
              )}
            </Paged>
          ) : (
            <p className="px-4 py-8 text-center text-sm text-ink-muted">
              No room activity recorded yet.
            </p>
          )}
        </article>
      </section>

      {workflowAction ? (
        <RoomWorkflowDialog
          action={workflowAction}
          room={room}
          checks={workflowAction === "confirm-ready" ? checks : undefined}
          onClose={() => setWorkflowAction(null)}
        />
      ) : null}
      {issueDialogOpen ? (
        <MaintenanceIssueDialog
          room={room}
          onClose={() => setIssueDialogOpen(false)}
          onReported={() => {
            setIssueDialogOpen(false);
            toast({ title: "Issue reported to Maintenance." });
          }}
        />
      ) : null}
    </div>
  );
}
