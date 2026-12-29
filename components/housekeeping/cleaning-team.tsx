"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import {
  BedDouble,
  BrushCleaning,
  Ellipsis,
  Info,
  Search,
  UserRoundCog,
  UsersRound,
  X,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { LoadError } from "@/components/ui/load-error";
import { Paged } from "@/components/ui/paged";
import { PageSpinner } from "@/components/ui/page-spinner";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { humanize } from "@/lib/api/labels";
import {
  housekeepingApi,
  housekeepingKeys,
  toHkRoom,
  type RosterMember,
} from "@/lib/api/operations";
import { cn } from "@/lib/utils/cn";
import { listPageSize, useCleaners, useWorkload } from "./hk-shared";

const queueQuery = { page: 1, pageSize: listPageSize };

function DialogShell({
  title,
  description,
  onClose,
  children,
}: {
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
}) {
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
        aria-labelledby="cleaning-team-dialog-title"
        className="max-h-[calc(100dvh-3rem)] w-full max-w-md overflow-y-auto rounded-xl border border-line bg-surface p-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
          <div>
            <h2
              id="cleaning-team-dialog-title"
              className="text-base font-bold text-ink"
            >
              {title}
            </h2>
            {description ? (
              <p className="mt-1 text-xs text-ink-muted">{description}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex size-8 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

function statusBadgeClass(status: string) {
  return status === "ACTIVE"
    ? "bg-success-50 text-success"
    : "bg-canvas text-ink-muted";
}

export function CleaningTeam() {
  const { propertyId, routeKey, can } = useWorkspace();
  const roster = useCleaners();
  const workload = useWorkload();
  const queue = useQuery({
    queryKey: housekeepingKeys.queue(propertyId, queueQuery),
    queryFn: () => housekeepingApi.queue(propertyId, queueQuery),
    select: (data) => (data.items ?? []).map(toHkRoom),
  });
  const [assignedRoomsCleanerId, setAssignedRoomsCleanerId] = useState<
    string | null
  >(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  useEffect(() => {
    if (!assignedRoomsCleanerId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setAssignedRoomsCleanerId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [assignedRoomsCleanerId]);

  if (roster.isPending) return <PageSpinner />;
  if (roster.isError) {
    return (
      <LoadError
        error={roster.error}
        onRetry={() => roster.refetch()}
        retrying={roster.isFetching}
      />
    );
  }

  const staffHref = `/properties/${routeKey}/staff`;
  const unavailable = !roster.data.available;
  const cleaners = (roster.data.cleaners ?? []).map((cleaner) => ({
    ...cleaner,
    id: cleaner.staffIdentityId,
    name: cleaner.fullName,
  }));
  const statuses = [...new Set(cleaners.map((cleaner) => cleaner.status))];
  const workloadFor = (id: string) =>
    workload.data?.cleaners.find((entry) => entry.staffIdentityId === id);
  const roomsFor = (id: string) => {
    const entry = workloadFor(id);
    if (entry?.rooms.length) return entry.rooms;
    return (queue.data ?? []).filter(
      (room) => room.assigneeId === id && room.condition === "DIRTY",
    );
  };
  const assignedRoomsCleaner =
    cleaners.find((cleaner) => cleaner.id === assignedRoomsCleanerId) ?? null;
  const activeCount = cleaners.filter(
    (cleaner) => cleaner.status === "ACTIVE",
  ).length;
  const assignedRoomCount = workload.data
    ? Math.max(0, workload.data.outstanding - workload.data.unassigned)
    : null;
  const searchTerm = query.trim().toLowerCase();
  const visibleCleaners = cleaners.filter((cleaner) => {
    const matchesName = cleaner.name.toLowerCase().includes(searchTerm);
    const matchesStatus =
      statusFilter === "all" || cleaner.status === statusFilter;
    return matchesName && matchesStatus;
  });
  const assignedRooms = assignedRoomsCleaner
    ? roomsFor(assignedRoomsCleaner.id)
    : [];

  const closeAssignedRooms = () => setAssignedRoomsCleanerId(null);

  const showAssignedRooms = (cleaner: RosterMember) => {
    setOpenMenuId(null);
    setAssignedRoomsCleanerId(cleaner.staffIdentityId);
  };

  return (
    <div className="flex flex-1 flex-col gap-5 px-4 pt-7 pb-10 sm:px-6">
      <Link
        href={`/properties/${routeKey}/housekeeping/cleaning-queue`}
        className="w-fit text-xs font-medium text-brand-500 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
      >
        ← Back to Cleaning Queue
      </Link>

      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-heading font-bold text-ink">Cleaning team</h1>
          <p className="mt-1 text-sm text-ink-muted">
            View cleaners and distribute room cleaning assignments.
          </p>
        </div>
        {can("staff.read") ? (
          <Link
            href={staffHref}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand-500 px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25"
          >
            <UserRoundCog className="size-4" aria-hidden="true" />
            Manage in Staff
          </Link>
        ) : null}
      </header>

      <section
        aria-label="Cleaning team totals"
        className="grid gap-3 sm:grid-cols-2"
      >
        <article className="flex items-center gap-3 rounded-xl border border-line bg-surface p-4">
          <span className="flex size-10 items-center justify-center rounded-full bg-brand-50 text-brand-500">
            <UsersRound className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-medium text-ink-muted">
              Active cleaners
            </p>
            <p className="text-xl leading-6 font-bold text-ink">
              {unavailable ? "—" : activeCount}
            </p>
          </div>
        </article>
        <article className="flex items-center gap-3 rounded-xl border border-line bg-surface p-4">
          <span className="flex size-10 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <BrushCleaning className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-medium text-ink-muted">
              Assigned rooms to clean
            </p>
            <p className="text-xl leading-6 font-bold text-ink">
              {assignedRoomCount ?? "—"}
            </p>
          </div>
        </article>
      </section>

      <section className="overflow-visible rounded-xl border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4">
          <h2 className="text-base font-bold text-ink">Your cleaners</h2>
          {cleaners.length ? (
            <div className="flex flex-wrap items-center gap-2">
              <label className="relative">
                <span className="sr-only">Search cleaners by name</span>
                <Search
                  className="absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-ink-subtle"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search by name"
                  className="h-9 w-40 rounded-lg border border-line bg-surface pr-3 pl-8 text-xs text-ink outline-none placeholder:text-ink-subtle focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 sm:w-44"
                />
              </label>
              <label>
                <span className="sr-only">Filter cleaners by status</span>
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="h-9 rounded-lg border border-line bg-surface px-3 text-xs text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
                >
                  <option value="all">All statuses</option>
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {humanize(status)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          ) : null}
        </div>

        {unavailable ? (
          <LoadError
            error={null}
            onRetry={() => roster.refetch()}
            retrying={roster.isFetching}
            className="border-t border-line py-12"
          />
        ) : cleaners.length === 0 ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center border-t border-line px-5 py-8 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-500">
              <UsersRound className="size-6" aria-hidden="true" />
            </span>
            <h3 className="mt-2 text-sm font-semibold text-ink">
              No cleaners added yet
            </h3>
            <p className="mt-1 text-xs text-ink-muted">
              Give staff the Housekeeping role in Staff to assign them rooms.
            </p>
            {can("staff.read") ? (
              <Link
                href={staffHref}
                className="mt-3 inline-flex h-9 items-center gap-2 rounded-lg bg-brand-500 px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25"
              >
                <UserRoundCog className="size-4" aria-hidden="true" />
                Manage in Staff
              </Link>
            ) : null}
          </div>
        ) : visibleCleaners.length ? (
          <Paged
            rows={visibleCleaners}
            className="border-t border-line px-4 py-3"
            resetKey={`${searchTerm}|${statusFilter}`}
          >
            {(pageRows) => (
              <div className="overflow-x-auto border-t border-line">
                <table className="w-full min-w-[560px] text-left">
                  <thead className="bg-brand-50">
                    <tr>
                      {["Cleaner", "Rooms to clean", "Status", "Action"].map(
                        (heading) => (
                          <th
                            key={heading}
                            scope="col"
                            className="h-10 px-4 text-xs font-semibold text-ink-muted"
                          >
                            {heading}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {pageRows.map((cleaner) => {
                      const index = visibleCleaners.indexOf(cleaner);
                      const entry = workloadFor(cleaner.id);
                      const workload = entry
                        ? entry.open
                        : roomsFor(cleaner.id).length;
                      const avatarColors = [
                        "bg-brand-50 text-brand-600",
                        "bg-purple-50 text-purple-600",
                        "bg-amber-50 text-amber-700",
                      ];

                      return (
                        <tr key={cleaner.id} className="text-[13px] text-ink">
                          <td className="px-4 py-3">
                            <span className="flex items-center gap-3 font-semibold">
                              <span
                                className={cn(
                                  "flex size-8 items-center justify-center rounded-full text-xs font-bold",
                                  avatarColors[index % avatarColors.length],
                                )}
                              >
                                {cleaner.name.charAt(0).toUpperCase()}
                              </span>
                              {cleaner.name}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            {workload ? (
                              <button
                                type="button"
                                onClick={() => showAssignedRooms(cleaner)}
                                className="font-semibold text-brand-500 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
                                aria-label={`View ${workload} ${workload === 1 ? "room" : "rooms"} assigned to ${cleaner.name}`}
                              >
                                {workload} {workload === 1 ? "room" : "rooms"}
                              </button>
                            ) : (
                              <span className="text-ink-muted">0 rooms</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold",
                                statusBadgeClass(cleaner.status),
                              )}
                            >
                              <span
                                className={cn(
                                  "size-1.5 rounded-full",
                                  cleaner.status === "ACTIVE"
                                    ? "bg-success"
                                    : "bg-ink-subtle",
                                )}
                              />
                              {humanize(cleaner.status)}
                            </span>
                          </td>
                          <td className="relative px-4 py-2 text-right">
                            <button
                              type="button"
                              aria-label={`Actions for ${cleaner.name}`}
                              aria-expanded={openMenuId === cleaner.id}
                              onClick={() =>
                                setOpenMenuId((current) =>
                                  current === cleaner.id ? null : cleaner.id,
                                )
                              }
                              className="inline-flex size-8 items-center justify-center rounded-md text-ink-muted hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
                            >
                              <Ellipsis className="size-4" aria-hidden="true" />
                            </button>
                            {openMenuId === cleaner.id ? (
                              <div className="absolute top-10 right-3 z-20 w-44 rounded-lg border border-line bg-surface p-1 shadow-lg">
                                <button
                                  type="button"
                                  onClick={() => showAssignedRooms(cleaner)}
                                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-ink hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
                                >
                                  <BedDouble
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                  View assigned rooms
                                </button>
                                {can("staff.read") ? (
                                  <Link
                                    href={staffHref}
                                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-ink hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
                                  >
                                    <UserRoundCog
                                      className="size-3.5"
                                      aria-hidden="true"
                                    />
                                    Manage in Staff
                                  </Link>
                                ) : null}
                              </div>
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
          <div className="border-t border-line px-5 py-10 text-center">
            <p className="text-sm font-semibold text-ink">No cleaners found</p>
            <p className="mt-1 text-xs text-ink-muted">
              Try a different name or status filter.
            </p>
          </div>
        )}

        <div className="flex items-center gap-2 border-t border-line px-4 py-3 text-[11px] text-ink-muted">
          <Info
            className="size-3.5 shrink-0 text-ink-subtle"
            aria-hidden="true"
          />
          Cleaners are staff members with housekeeping access. Manage them in
          Staff.
        </div>
      </section>

      {assignedRoomsCleaner ? (
        <DialogShell
          title={`Assigned rooms — ${assignedRoomsCleaner.name}`}
          description={`${assignedRooms.length} ${assignedRooms.length === 1 ? "room" : "rooms"} awaiting cleaning.`}
          onClose={closeAssignedRooms}
        >
          {assignedRooms.length ? (
            <Paged rows={assignedRooms}>
              {(pageRows) => (
                <ul className="mt-4 divide-y divide-line">
                  {pageRows.map((room) => (
                    <li
                      key={room.taskId ?? room.spaceId}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div>
                        <p className="text-xs font-semibold text-ink">
                          Room {room.identifier}
                        </p>
                        <p className="mt-0.5 text-[11px] text-ink-muted">
                          {[
                            room.roomType,
                            room.floor ? `Floor ${room.floor}` : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <Link
                        href={`/properties/${routeKey}/housekeeping/rooms/${room.spaceId}`}
                        onClick={closeAssignedRooms}
                        className="text-xs font-semibold text-brand-500 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
                      >
                        View room
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Paged>
          ) : (
            <div className="flex flex-col items-center py-8 text-center">
              <span className="flex size-10 items-center justify-center rounded-full bg-canvas text-ink-muted">
                <BedDouble className="size-5" aria-hidden="true" />
              </span>
              <p className="mt-2 text-xs font-semibold text-ink">
                No rooms currently assigned
              </p>
            </div>
          )}
          <div className="mt-3 flex justify-end border-t border-line pt-3">
            <button
              type="button"
              onClick={closeAssignedRooms}
              className="h-9 rounded-lg border border-line px-4 text-xs font-semibold text-ink hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
            >
              Close
            </button>
          </div>
        </DialogShell>
      ) : null}
    </div>
  );
}
