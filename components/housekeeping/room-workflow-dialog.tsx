"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { LoaderCircle, X } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { FormAlert } from "@/components/ui/form-alert";
import { LoadError } from "@/components/ui/load-error";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import type { SpaceCondition } from "@/lib/api/inventory";
import {
  housekeepingApi,
  type HkRoom,
  type ReadinessCheck,
} from "@/lib/api/operations";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import {
  conditionLabels,
  occupancyLabel,
  useCleaners,
  useRefreshHousekeeping,
  useWorkload,
} from "./hk-shared";

export type RoomWorkflowAction =
  "assign-cleaner" | "mark-clean" | "confirm-ready" | "send-back";

type Props = {
  action: RoomWorkflowAction;
  room: HkRoom;
  checks?: ReadinessCheck[];
  onClose: () => void;
};

const conditionStyles: Record<
  Exclude<SpaceCondition, "NOT_ASSESSED">,
  string
> = {
  DIRTY: "bg-amber-50 text-amber-800",
  CLEAN: "bg-brand-50 text-brand-700",
  READY: "bg-success-50 text-success",
};

export function RoomWorkflowDialog({ action, room, checks, onClose }: Props) {
  const { propertyId, routeKey } = useWorkspace();
  const roster = useCleaners();
  const workload = useWorkload();
  const refresh = useRefreshHousekeeping();
  const [selectedCleaner, setSelectedCleaner] = useState(room.assigneeId ?? "");
  const [sendBackReason, setSendBackReason] = useState("");
  const title =
    action === "assign-cleaner"
      ? room.assigneeName
        ? "Reassign cleaner"
        : "Assign cleaner"
      : action === "mark-clean"
        ? "Mark room clean"
        : action === "confirm-ready"
          ? "Confirm room is ready"
          : "Send room back for cleaning";
  const submitLabel =
    action === "assign-cleaner"
      ? "Save assignment"
      : action === "mark-clean"
        ? "Mark clean"
        : action === "confirm-ready"
          ? "Confirm ready"
          : "Send back for cleaning";
  const activeCleaners = (roster.data?.cleaners ?? []).filter(
    (cleaner) => cleaner.assignable,
  );
  const openFor = (staffIdentityId: string | null) =>
    workload.data?.cleaners.find(
      (entry) => entry.staffIdentityId === staffIdentityId,
    )?.open ?? 0;
  const assignedRoomsLeft = room.assigneeId
    ? Math.max(0, openFor(room.assigneeId) - 1)
    : 0;
  const roomTitle = [room.identifier, room.roomType].filter(Boolean);

  const save = useMutation({
    mutationFn: () => {
      if (action === "assign-cleaner") {
        const cleaner = activeCleaners.find(
          (item) => item.staffIdentityId === selectedCleaner,
        );
        return housekeepingApi.assignTask(propertyId, room.taskId ?? "", {
          assignedToId: selectedCleaner,
          assignedToName: cleaner?.fullName,
        });
      }
      if (action === "mark-clean")
        return housekeepingApi.transition(propertyId, room.spaceId, {
          to: "CLEAN",
        });
      if (action === "confirm-ready")
        return housekeepingApi.transition(propertyId, room.spaceId, {
          to: "READY",
          ...(checks?.length ? { checks } : {}),
        });
      return housekeepingApi.transition(propertyId, room.spaceId, {
        to: "DIRTY",
        reason: sendBackReason.trim(),
      });
    },
    onSuccess: async () => {
      await refresh();
      const cleaner = activeCleaners.find(
        (item) => item.staffIdentityId === selectedCleaner,
      );
      toast(
        action === "assign-cleaner"
          ? {
              title: room.assigneeName
                ? "Cleaner reassigned"
                : "Cleaner assigned",
              description: cleaner
                ? `Room ${room.identifier} was assigned to ${cleaner.fullName}.`
                : undefined,
            }
          : action === "mark-clean"
            ? {
                title: "Room marked clean",
                description: `Room ${room.identifier} is awaiting a final check.`,
              }
            : action === "confirm-ready"
              ? {
                  title: "Room is ready",
                  description: `Room ${room.identifier} is ready for guests.`,
                }
              : {
                  title: "Room sent back for cleaning",
                  description: `Room ${room.identifier} is back in the cleaning queue.`,
                },
      );
      onClose();
    },
  });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (action === "assign-cleaner" && !selectedCleaner) return;
    if (action === "send-back" && !sendBackReason.trim()) return;
    save.mutate();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4 py-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="room-workflow-title"
        className="max-h-[calc(100dvh-3rem)] w-full max-w-md overflow-y-auto rounded-xl border border-line bg-surface p-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
          <div>
            <h2 id="room-workflow-title" className="text-lg font-bold text-ink">
              {title}
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              Room {roomTitle.join(" · ")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex size-8 items-center justify-center rounded-md text-ink-muted hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={submit}>
          {action === "assign-cleaner" ? (
            <fieldset className="mt-4 space-y-2">
              <legend className="mb-2 text-xs text-ink-muted">
                Choose a cleaner based on their current workload.
              </legend>
              {roster.isPending ? null : roster.isError ||
                roster.data?.available === false ? (
                <LoadError
                  error={roster.error}
                  onRetry={() => roster.refetch()}
                  retrying={roster.isFetching}
                  className="py-6"
                />
              ) : activeCleaners.length ? (
                activeCleaners.map((cleaner) => {
                  const workload =
                    openFor(cleaner.staffIdentityId) -
                    (cleaner.staffIdentityId === room.assigneeId ? 1 : 0);

                  return (
                    <label
                      key={cleaner.staffIdentityId}
                      className={cn(
                        "flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-2.5 transition-colors",
                        selectedCleaner === cleaner.staffIdentityId
                          ? "border-brand-500 bg-brand-50"
                          : "border-line hover:border-line-strong",
                      )}
                    >
                      <span className="flex items-center gap-2 text-xs font-semibold text-ink">
                        <input
                          type="radio"
                          name="assigned-cleaner"
                          value={cleaner.staffIdentityId}
                          checked={selectedCleaner === cleaner.staffIdentityId}
                          onChange={() =>
                            setSelectedCleaner(cleaner.staffIdentityId)
                          }
                          className="accent-[var(--color-brand-500)]"
                        />
                        {cleaner.fullName}
                      </span>
                      <span className="text-[11px] text-ink-muted">
                        {workload} {workload === 1 ? "room" : "rooms"} to clean
                      </span>
                    </label>
                  );
                })
              ) : (
                <div className="rounded-lg border border-line bg-canvas p-3">
                  <p className="text-xs font-medium text-ink">
                    No active cleaners available.
                  </p>
                  <Link
                    href={`/properties/${routeKey}/housekeeping/cleaners`}
                    className="mt-1 inline-block text-xs font-semibold text-brand-500 hover:text-brand-700"
                  >
                    Manage cleaning team
                  </Link>
                </div>
              )}
            </fieldset>
          ) : action === "mark-clean" ? (
            <div className="mt-4 space-y-3">
              <p className="text-xs font-medium text-ink">
                Confirm that cleaning of Room {room.identifier} is complete.
              </p>
              <div className="rounded-lg border border-line bg-canvas p-3">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1",
                      conditionStyles.DIRTY,
                    )}
                  >
                    {conditionLabels.DIRTY}
                  </span>
                  <span aria-hidden="true">→</span>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1",
                      conditionStyles.CLEAN,
                    )}
                  >
                    {conditionLabels.CLEAN}
                  </span>
                </div>
                <p className="mt-2 text-[11px] text-ink-muted">
                  Awaiting final check
                </p>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-ink-muted">Assigned cleaner</span>
                <span className="text-right font-semibold text-ink">
                  {room.assigneeName ?? "Unassigned"}
                  {room.assigneeName ? (
                    <span className="block font-normal text-ink-muted">
                      {assignedRoomsLeft}{" "}
                      {assignedRoomsLeft === 1 ? "room" : "rooms"} left to clean
                      after this update
                    </span>
                  ) : null}
                </span>
              </div>
            </div>
          ) : action === "confirm-ready" ? (
            <div className="mt-4 space-y-3">
              <p className="text-xs font-medium text-ink">
                Confirm that Room {room.identifier} has passed its final
                housekeeping check.
              </p>
              <div className="rounded-lg border border-line bg-canvas p-3">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1",
                      conditionStyles.CLEAN,
                    )}
                  >
                    {conditionLabels.CLEAN}
                  </span>
                  <span aria-hidden="true">→</span>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1",
                      conditionStyles.READY,
                    )}
                  >
                    {conditionLabels.READY}
                  </span>
                </div>
                <p className="mt-2 text-[11px] text-ink-muted">
                  {occupancyLabel(room)}
                  {room.blocked
                    ? ` · ${room.blocker ?? "Maintenance block"}`
                    : " · No active blockers"}
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              <p className="text-xs font-medium text-ink">
                Confirm that Room {room.identifier} needs further cleaning.
              </p>
              <div className="rounded-lg border border-line bg-canvas p-3">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1",
                      conditionStyles.CLEAN,
                    )}
                  >
                    {conditionLabels.CLEAN}
                  </span>
                  <span aria-hidden="true">→</span>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1",
                      conditionStyles.DIRTY,
                    )}
                  >
                    {conditionLabels.DIRTY}
                  </span>
                </div>
                <p className="mt-2 text-[11px] text-ink-muted">
                  Awaiting cleaning
                </p>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-ink-muted">Assigned cleaner</span>
                <span className="text-right font-semibold text-ink">
                  {room.assigneeName ?? "Unassigned"}
                  {room.assigneeName ? (
                    <span className="block font-normal text-ink-muted">
                      {assignedRoomsLeft + 1}{" "}
                      {assignedRoomsLeft + 1 === 1 ? "room" : "rooms"} to clean
                      after this update
                    </span>
                  ) : null}
                </span>
              </div>
              <label className="block text-xs font-semibold text-ink">
                Reason for further cleaning
                <textarea
                  value={sendBackReason}
                  onChange={(event) => setSendBackReason(event.target.value)}
                  required
                  rows={3}
                  placeholder="Describe what needs to be cleaned again."
                  className="mt-1.5 w-full resize-y rounded-lg border border-line bg-surface px-3 py-2 text-xs font-normal text-ink outline-none placeholder:text-ink-subtle focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
                />
              </label>
            </div>
          )}

          <FormAlert error={save.error} className="mt-4" />
          <div className="mt-5 flex justify-end gap-2 border-t border-line pt-3">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-line px-4 text-xs font-semibold text-ink hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                save.isPending ||
                (action === "assign-cleaner" && !selectedCleaner) ||
                (action === "assign-cleaner" && !activeCleaners.length) ||
                (action === "confirm-ready" && room.blocked) ||
                (action === "send-back" && !sendBackReason.trim())
              }
              className="h-9 rounded-lg bg-brand-500 px-4 text-xs font-semibold text-white hover:bg-brand-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {save.isPending ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-label="Loading"
                />
              ) : (
                submitLabel
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
