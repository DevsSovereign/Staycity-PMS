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
import { useQuery } from "@tanstack/react-query";
import { buttonClasses } from "@/components/ui/button";
import { LoadError } from "@/components/ui/load-error";
import { Paged } from "@/components/ui/paged";
import { PageSpinner } from "@/components/ui/page-spinner";
import {
  RoomWorkflowDialog,
  type RoomWorkflowAction,
} from "@/components/housekeeping/room-workflow-dialog";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import type { SpaceCondition } from "@/lib/api/inventory";
import {
  housekeepingApi,
  housekeepingKeys,
  toHkEvent,
  toHkRoom,
  type HkEvent,
  type HkRoom,
} from "@/lib/api/operations";
import { cn } from "@/lib/utils/cn";
import {
  conditionLabel,
  formatActivityDate,
  useCanAssignCleaners,
} from "./hk-shared";

const conditionStyles: Record<SpaceCondition, string> = {
  NOT_ASSESSED: "bg-canvas text-ink-muted",
  DIRTY: "bg-amber-50 text-amber-800",
  CLEAN: "bg-brand-50 text-brand-700",
  READY: "bg-success-50 text-success",
};

const assessmentQuery = { page: 1, pageSize: 5 };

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
            <span className="text-lg leading-5 font-bold text-ink">
              {total}
            </span>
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

export function HousekeepingOverview() {
  const { propertyId, routeKey, can } = useWorkspace();
  const roomsHref = `/properties/${routeKey}/rooms`;
  const teamHref = `/properties/${routeKey}/housekeeping/cleaners`;
  const queueHref = `/properties/${routeKey}/housekeeping/cleaning-queue`;
  const historyHref = `/properties/${routeKey}/housekeeping/history`;
  const assessmentHref = `/properties/${routeKey}/housekeeping/assessment`;
  const canWrite = can("housekeeping.write");
  const canAssign = useCanAssignCleaners();
  const overview = useQuery({
    queryKey: housekeepingKeys.overview(propertyId),
    queryFn: () => housekeepingApi.overview(propertyId),
  });
  const notAssessed = Number(overview.data?.totals?.notAssessed ?? 0);
  const assessments = useQuery({
    queryKey: housekeepingKeys.assessments(propertyId, assessmentQuery),
    queryFn: () => housekeepingApi.assessments(propertyId, assessmentQuery),
    enabled: notAssessed > 0,
  });
  const [activeWorkflowRoom, setActiveWorkflowRoom] = useState<HkRoom | null>(
    null,
  );
  const [workflowAction, setWorkflowAction] =
    useState<RoomWorkflowAction | null>(null);

  if (overview.isPending || (notAssessed > 0 && assessments.isPending))
    return <PageSpinner />;
  if (overview.isError) {
    return (
      <LoadError
        error={overview.error}
        onRetry={() => overview.refetch()}
        retrying={overview.isFetching}
      />
    );
  }

  const totals = overview.data.totals;
  const roomCount = Number(totals?.rooms ?? 0);
  const roomTotals = {
    dirty: Number(totals?.dirty ?? 0),
    clean: Number(totals?.clean ?? 0),
    ready: Number(totals?.ready ?? 0),
    blocked: Number(totals?.blocked ?? 0),
    total: roomCount,
  };
  const attentionRooms = (overview.data.roomsNeedingAttention ?? [])
    .map(toHkRoom)
    .filter((room) => room.condition !== "READY");
  const recentActivities: HkEvent[] = (overview.data.recentActivity ?? [])
    .map(toHkEvent)
    .slice(0, 6);
  const assessmentRooms = (assessments.data?.items ?? []).map(toHkRoom);
  const progressTotal = Number(assessments.data?.progress?.total ?? roomCount);
  const assessedCount = Number(
    assessments.data?.progress?.assessed ?? roomCount - notAssessed,
  );
  const progress = progressTotal
    ? Math.round((assessedCount / progressTotal) * 100)
    : 0;

  const openWorkflow = (room: HkRoom, action: RoomWorkflowAction) => {
    setActiveWorkflowRoom(room);
    setWorkflowAction(action);
  };

  const closeWorkflow = () => {
    setActiveWorkflowRoom(null);
    setWorkflowAction(null);
  };

  const renderTopHeader = () => (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-heading font-bold text-ink">
          Housekeeping Overview
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Monitor room cleanliness, track housekeeping progress and manage rooms
          that need attention.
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
              {can("inventory.read") ? (
                <Link
                  href={roomsHref}
                  className={buttonClasses({
                    size: "sm",
                    className: "mt-4 h-9 px-5 text-[13px] font-semibold",
                  })}
                >
                  Go to Room &amp; Inventory
                </Link>
              ) : null}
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
              {assessedCount} of {progressTotal} rooms assessed
            </p>
            <div
              role="progressbar"
              aria-label="Room assessment progress"
              aria-valuemin={0}
              aria-valuemax={progressTotal}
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
        {canWrite ? (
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
        ) : null}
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
                {assessmentRooms.map((room) => (
                  <tr key={room.spaceId} className="text-xs text-ink">
                    <td className="px-4 py-2.5 font-semibold">
                      {room.identifier}
                    </td>
                    <td className="px-4 py-2.5">{room.roomType}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-1 text-[11px] font-medium",
                          conditionStyles[room.condition],
                        )}
                      >
                        {conditionLabel(room)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {assessments.isError ? (
            <LoadError
              error={assessments.error}
              onRetry={() => assessments.refetch()}
              retrying={assessments.isFetching}
              className="py-6"
            />
          ) : null}
          <p className="border-t border-line px-4 py-2.5 text-[11px] text-ink-muted">
            Showing {assessmentRooms.length ? 1 : 0} to {assessmentRooms.length}{" "}
            of {notAssessed} rooms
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
                ? `${assessedCount} of ${progressTotal} rooms assessed. Continue assessing to see rooms needing cleaning or a final check.`
                : "Assess your registered rooms to see which ones need cleaning or a final check."
            }
          >
            {canWrite ? (
              <Link
                href={assessmentHref}
                className={buttonClasses({
                  size: "sm",
                  className: "mt-4 h-9 px-5 text-[13px] font-semibold",
                })}
              >
                Assess rooms
              </Link>
            ) : null}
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
          <Paged
            rows={attentionRooms}
            pageSize={5}
            className="border-t border-line px-4 py-3"
          >
            {(pageRows) => (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[440px] text-left">
                  <thead className="bg-brand-50">
                    <tr>
                      {[
                        "Room",
                        "Room Type",
                        "Current condition",
                        ...(canWrite ? ["Action"] : []),
                      ].map((heading) => (
                        <th
                          key={heading}
                          scope="col"
                          className="h-9 px-3 text-[11px] font-semibold text-ink-muted"
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {pageRows.map((room) => (
                      <tr key={room.spaceId} className="text-[11px] text-ink">
                        <td className="px-3 py-2 font-semibold">
                          {room.identifier}
                        </td>
                        <td className="px-3 py-2">{room.roomType}</td>
                        <td className="px-3 py-2">
                          <span
                            className={cn(
                              "rounded-full px-2 py-1 font-semibold",
                              conditionStyles[room.condition],
                            )}
                          >
                            {conditionLabel(room)}
                          </span>
                        </td>
                        {canWrite ? (
                          <td className="px-3 py-2">
                            <button
                              type="button"
                              disabled={
                                (room.condition === "CLEAN" && room.blocked) ||
                                (room.condition === "DIRTY" &&
                                  !room.assigneeId &&
                                  (!room.taskId || !canAssign))
                              }
                              onClick={() =>
                                openWorkflow(
                                  room,
                                  room.condition === "DIRTY"
                                    ? room.assigneeId
                                      ? "mark-clean"
                                      : "assign-cleaner"
                                    : "confirm-ready",
                                )
                              }
                              className="h-7 rounded-md border border-brand-500 px-2.5 text-[11px] font-semibold text-brand-500 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 disabled:cursor-not-allowed disabled:border-line disabled:text-ink-subtle disabled:hover:bg-transparent"
                            >
                              {room.condition === "CLEAN"
                                ? room.blocked
                                  ? "Resolve blocker"
                                  : "Mark ready"
                                : room.assigneeId
                                  ? "Mark clean"
                                  : "Assign cleaner"}
                            </button>
                          </td>
                        ) : null}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Paged>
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
                {[
                  "Date & time",
                  "Room",
                  "Activity",
                  "Cleaner",
                  "Updated by",
                ].map((heading) => (
                  <th
                    key={heading}
                    scope="col"
                    className="h-8 px-3 text-[10px] font-semibold text-ink-muted"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {recentActivities.map((activity) => (
                <tr key={activity.id} className="text-[10px] text-ink">
                  <td className="whitespace-nowrap px-3 py-2">
                    {formatActivityDate(activity.at)}
                  </td>
                  <td className="px-3 py-2">
                    {activity.room
                      ? [`Room ${activity.room}`, activity.roomType]
                          .filter(Boolean)
                          .join(" · ")
                      : "—"}
                  </td>
                  <td className="px-3 py-2">{activity.title}</td>
                  <td className="px-3 py-2">{activity.cleaner ?? "—"}</td>
                  <td className="px-3 py-2">{activity.updatedBy ?? "—"}</td>
                </tr>
              ))}
              {recentActivities.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <EmptyState
                      title="No recent activity"
                      description="Room assessments, cleaning assignments and status updates will appear here."
                    />
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );

  return (
    <div className="flex flex-1 flex-col gap-5 px-4 pt-7 pb-10 sm:px-6">
      {renderTopHeader()}
      {!roomCount
        ? renderNoRoomsState()
        : notAssessed > 0
          ? renderAssessmentState()
          : renderFinalState()}

      {activeWorkflowRoom && workflowAction ? (
        <RoomWorkflowDialog
          action={workflowAction}
          room={activeWorkflowRoom}
          onClose={closeWorkflow}
        />
      ) : null}
    </div>
  );
}
