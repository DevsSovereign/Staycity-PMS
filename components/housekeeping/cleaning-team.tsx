"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  AlertTriangle,
  BedDouble,
  BrushCleaning,
  Ellipsis,
  Info,
  Pencil,
  Plus,
  Search,
  UserRoundPlus,
  UserRoundX,
  UsersRound,
  X,
} from "lucide-react";
import { useRoomInventory } from "@/components/rooms-inventory/use-room-inventory";
import { useCleaningTeam } from "@/components/housekeeping/use-cleaning-team";
import {
  createCleaningTeamMember,
  saveCleaningTeam,
  type CleaningTeamMember,
  type CleaningTeamStatus,
} from "@/lib/data/cleaning-team";
import { createRoomActivity, saveRoomInventory } from "@/lib/data/room-inventory";
import { cn } from "@/lib/utils/cn";

type DialogKind = "add" | "edit" | "deactivate" | "reactivate";
type StatusFilter = "all" | CleaningTeamStatus;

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

function statusBadgeClass(status: CleaningTeamStatus) {
  return status === "Active"
    ? "bg-success-50 text-success"
    : "bg-canvas text-ink-muted";
}

export function CleaningTeam({ propertyId }: { propertyId: string }) {
  const cleaners = useCleaningTeam(propertyId);
  const rooms = useRoomInventory(propertyId);
  const [dialogKind, setDialogKind] = useState<DialogKind | null>(null);
  const [dialogCleanerId, setDialogCleanerId] = useState<string | null>(null);
  const [assignedRoomsCleanerId, setAssignedRoomsCleanerId] = useState<
    string | null
  >(null);
  const [name, setName] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const dialogCleaner =
    cleaners.find((cleaner) => cleaner.id === dialogCleanerId) ?? null;
  const assignedRoomsCleaner =
    cleaners.find((cleaner) => cleaner.id === assignedRoomsCleanerId) ?? null;
  const activeCount = cleaners.filter(
    (cleaner) => cleaner.status === "Active",
  ).length;
  const assignedRoomCount = rooms.filter(
    (room) => room.condition === "Dirty" && room.cleaner !== null,
  ).length;
  const searchTerm = query.trim().toLowerCase();
  const visibleCleaners = cleaners.filter((cleaner) => {
    const matchesName = cleaner.name.toLowerCase().includes(searchTerm);
    const matchesStatus =
      statusFilter === "all" || cleaner.status === statusFilter;
    return matchesName && matchesStatus;
  });
  const assignedRooms = assignedRoomsCleaner
    ? rooms.filter(
        (room) =>
          room.cleaner === assignedRoomsCleaner.name &&
          room.condition === "Dirty",
      )
    : [];
  const dialogAssignedRooms = dialogCleaner
    ? rooms.filter(
        (room) =>
          room.cleaner === dialogCleaner.name && room.condition === "Dirty",
      )
    : [];
  const dialogRoomNames = dialogAssignedRooms.map(
    (room) => `Room ${room.number}`,
  );
  const dialogRoomNamesText =
    dialogRoomNames.length < 2
      ? dialogRoomNames[0]
      : `${dialogRoomNames.slice(0, -1).join(", ")} and ${dialogRoomNames.at(-1)}`;

  useEffect(() => {
    if (!dialogKind && !assignedRoomsCleanerId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDialogKind(null);
        setDialogCleanerId(null);
        setAssignedRoomsCleanerId(null);
        setFormError(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dialogKind, assignedRoomsCleanerId]);

  const openDialog = (
    kind: DialogKind,
    cleaner: CleaningTeamMember | null = null,
  ) => {
    setOpenMenuId(null);
    setDialogCleanerId(cleaner?.id ?? null);
    setName(cleaner?.name ?? "");
    setFormError(null);
    setDialogKind(kind);
  };

  const closeDialog = () => {
    setDialogKind(null);
    setDialogCleanerId(null);
    setFormError(null);
  };

  const closeAssignedRooms = () => setAssignedRoomsCleanerId(null);

  const showAssignedRooms = (cleaner: CleaningTeamMember) => {
    setOpenMenuId(null);
    setAssignedRoomsCleanerId(cleaner.id);
  };

  const saveName = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError("Enter a cleaner name.");
      return;
    }

    const duplicate = cleaners.some(
      (cleaner) =>
        cleaner.id !== dialogCleanerId &&
        cleaner.name.toLowerCase() === trimmedName.toLowerCase(),
    );
    if (duplicate) {
      setFormError("A cleaner with this name is already on the team.");
      return;
    }

    if (dialogKind === "add") {
      saveCleaningTeam(propertyId, [
        ...cleaners,
        createCleaningTeamMember(trimmedName),
      ]);
      setToast(`${trimmedName} added to the cleaning team.`);
    } else if (dialogKind === "edit" && dialogCleaner) {
      saveCleaningTeam(
        propertyId,
        cleaners.map((cleaner) =>
          cleaner.id === dialogCleaner.id
            ? { ...cleaner, name: trimmedName }
            : cleaner,
        ),
      );
      if (trimmedName !== dialogCleaner.name) {
        const updatedRooms = rooms.map((room) =>
          room.cleaner === dialogCleaner.name
            ? { ...room, cleaner: trimmedName }
            : room,
        );
        if (updatedRooms.some((room, index) => room !== rooms[index])) {
          saveRoomInventory(propertyId, updatedRooms);
        }
      }
      setToast(`${trimmedName}'s details were updated.`);
    }
    closeDialog();
  };

  const deactivateCleaner = () => {
    if (!dialogCleaner) return;
    const roomsToUnassign = rooms.filter(
      (room) =>
        room.cleaner === dialogCleaner.name && room.condition === "Dirty",
    );
    saveCleaningTeam(
      propertyId,
      cleaners.map((cleaner) =>
        cleaner.id === dialogCleaner.id
          ? { ...cleaner, status: "Inactive" }
          : cleaner,
      ),
    );
    if (roomsToUnassign.length) {
      saveRoomInventory(
        propertyId,
        rooms.map((room) => {
          if (
            room.cleaner !== dialogCleaner.name ||
            room.condition !== "Dirty"
          ) {
            return room;
          }
          return {
            ...room,
            cleaner: null,
            activities: [
              ...(room.activities ?? []),
              createRoomActivity(
                "Cleaner unassigned",
                dialogCleaner.name,
                `${dialogCleaner.name} was deactivated and this room returned to the unassigned list.`,
              ),
            ],
          };
        }),
      );
    }
    setToast(
      roomsToUnassign.length
        ? `${dialogCleaner.name} was deactivated; ${roomsToUnassign.length} ${roomsToUnassign.length === 1 ? "room was" : "rooms were"} returned to the unassigned list.`
        : `${dialogCleaner.name} was deactivated.`,
    );
    closeDialog();
  };

  const reactivateCleaner = () => {
    if (!dialogCleaner) return;
    saveCleaningTeam(
      propertyId,
      cleaners.map((cleaner) =>
        cleaner.id === dialogCleaner.id
          ? { ...cleaner, status: "Active" }
          : cleaner,
      ),
    );
    setToast(`${dialogCleaner.name} is available for room assignments again.`);
    closeDialog();
  };

  return (
    <div className="flex flex-1 flex-col gap-5 px-4 pt-7 pb-10 sm:px-6">
      <Link
        href={`/properties/${propertyId}/housekeeping/cleaning-queue`}
        className="w-fit text-xs font-medium text-brand-500 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
      >
        ← Back to Cleaning Queue
      </Link>

      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-heading font-bold text-ink">Cleaning team</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Manage cleaners and distribute room cleaning assignments.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openDialog("add")}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand-500 px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25"
        >
          <Plus className="size-4" aria-hidden="true" />
          Add cleaner
        </button>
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
            <p className="text-xs font-medium text-ink-muted">Active cleaners</p>
            <p className="text-xl leading-6 font-bold text-ink">{activeCount}</p>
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
              {assignedRoomCount}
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
                  onChange={(event) =>
                    setStatusFilter(event.target.value as StatusFilter)
                  }
                  className="h-9 rounded-lg border border-line bg-surface px-3 text-xs text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
                >
                  <option value="all">All statuses</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </label>
            </div>
          ) : null}
        </div>

        {cleaners.length === 0 ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center border-t border-line px-5 py-8 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-500">
              <UsersRound className="size-6" aria-hidden="true" />
            </span>
            <h3 className="mt-2 text-sm font-semibold text-ink">
              No cleaners added yet
            </h3>
            <p className="mt-1 text-xs text-ink-muted">
              Add your cleaners to assign rooms and track their workload.
            </p>
            <button
              type="button"
              onClick={() => openDialog("add")}
              className="mt-3 inline-flex h-9 items-center gap-2 rounded-lg bg-brand-500 px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25"
            >
              <Plus className="size-4" aria-hidden="true" />
              Add cleaner
            </button>
          </div>
        ) : visibleCleaners.length ? (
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
                {visibleCleaners.map((cleaner, index) => {
                  const workload = rooms.filter(
                    (room) =>
                      room.cleaner === cleaner.name &&
                      room.condition === "Dirty",
                  ).length;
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
                              cleaner.status === "Active"
                                ? "bg-success"
                                : "bg-ink-subtle",
                            )}
                          />
                          {cleaner.status}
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
                            {cleaner.status === "Active" ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => showAssignedRooms(cleaner)}
                                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-ink hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
                                >
                                  <BedDouble className="size-3.5" aria-hidden="true" />
                                  View assigned rooms
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openDialog("edit", cleaner)}
                                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-ink hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
                                >
                                  <Pencil className="size-3.5" aria-hidden="true" />
                                  Edit cleaner
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openDialog("deactivate", cleaner)}
                                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-danger hover:bg-danger/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/30"
                                >
                                  <UserRoundX className="size-3.5" aria-hidden="true" />
                                  Deactivate cleaner
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openDialog("reactivate", cleaner)}
                                className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-brand-600 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
                              >
                                <UserRoundPlus className="size-3.5" aria-hidden="true" />
                                Reactivate cleaner
                              </button>
                            )}
                          </div>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="border-t border-line px-5 py-10 text-center">
            <p className="text-sm font-semibold text-ink">No cleaners found</p>
            <p className="mt-1 text-xs text-ink-muted">
              Try a different name or status filter.
            </p>
          </div>
        )}

        <div className="flex items-center gap-2 border-t border-line px-4 py-3 text-[11px] text-ink-muted">
          <Info className="size-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
          Cleaners can be assigned rooms without a PMS account.
        </div>
      </section>

      {dialogKind === "add" || dialogKind === "edit" ? (
        <DialogShell
          title={dialogKind === "add" ? "Add cleaner" : "Edit cleaner"}
          description={
            dialogKind === "add"
              ? "Add a person to your cleaning team."
              : "Update this cleaner's name."
          }
          onClose={closeDialog}
        >
          <form onSubmit={saveName}>
            <label className="mt-4 block text-xs font-semibold text-ink">
              Cleaner name <span className="text-danger">*</span>
              <input
                type="text"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setFormError(null);
                }}
                maxLength={60}
                required
                autoFocus
                placeholder="Enter cleaner name"
                className="mt-1.5 h-10 w-full rounded-lg border border-line bg-surface px-3 text-xs font-normal text-ink outline-none placeholder:text-ink-subtle focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
              />
            </label>
            <p className="mt-1 text-[11px] text-ink-muted">
              {dialogKind === "add"
                ? "Use a name your team can easily recognise."
                : "Changes will appear on current room assignments."}
            </p>
            {dialogKind === "add" ? (
              <p className="mt-3 flex items-start gap-2 text-[11px] text-ink-muted">
                <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                This cleaner can be assigned rooms without a PMS account.
              </p>
            ) : null}
            {formError ? (
              <p role="alert" className="mt-2 text-xs font-medium text-danger">
                {formError}
              </p>
            ) : null}
            <div className="mt-5 flex justify-end gap-2 border-t border-line pt-3">
              <button
                type="button"
                onClick={closeDialog}
                className="h-9 rounded-lg border border-line px-4 text-xs font-semibold text-ink hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 rounded-lg bg-brand-500 px-4 text-xs font-semibold text-white hover:bg-brand-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25"
              >
                {dialogKind === "add" ? "Add cleaner" : "Save changes"}
              </button>
            </div>
          </form>
        </DialogShell>
      ) : null}

      {(dialogKind === "deactivate" || dialogKind === "reactivate") &&
      dialogCleaner ? (
        <DialogShell
          title={
            dialogKind === "deactivate"
              ? "Deactivate cleaner?"
              : "Reactivate cleaner?"
          }
          onClose={closeDialog}
        >
          <div className="mt-4 flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-full bg-brand-50 text-sm font-bold text-brand-600">
              {dialogCleaner.name.charAt(0).toUpperCase()}
            </span>
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="truncate text-xs font-semibold text-ink">
                {dialogCleaner.name}
              </span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                  statusBadgeClass(dialogCleaner.status),
                )}
              >
                {dialogCleaner.status}
              </span>
              {dialogKind === "deactivate" ? (
                <span className="ml-auto whitespace-nowrap text-[11px] text-ink-muted">
                  {dialogAssignedRooms.length}{" "}
                  {dialogAssignedRooms.length === 1 ? "room" : "rooms"} to clean
                </span>
              ) : null}
            </div>
          </div>

          {dialogKind === "deactivate" ? (
            <>
              <p className="mt-3 text-xs text-ink-muted">
                {dialogCleaner.name} will no longer be available for new room
                assignments.
              </p>
              {dialogAssignedRooms.length ? (
                <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
                  <div className="flex items-start gap-2">
                    <AlertTriangle
                      className="mt-0.5 size-4 shrink-0 text-amber-600"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-xs font-semibold text-amber-900">
                        {dialogAssignedRooms.length}{" "}
                        {dialogAssignedRooms.length === 1
                          ? "room will"
                          : "rooms will"}{" "}
                        become unassigned
                      </p>
                      <p className="mt-1 text-[11px] text-amber-900/80">
                        {dialogRoomNamesText} will return to the unassigned
                        list for reassignment.
                      </p>
                    </div>
                  </div>
                </div>
              ) : null}
              <p className="mt-3 text-[11px] text-ink-muted">
                Previous cleaning activity will remain available.
              </p>
            </>
          ) : (
            <p className="mt-3 text-xs text-ink-muted">
              {dialogCleaner.name} will be available for new room assignments
              again.
            </p>
          )}

          <div className="mt-5 flex justify-end gap-2 border-t border-line pt-3">
            <button
              type="button"
              onClick={closeDialog}
              className="h-9 rounded-lg border border-line px-4 text-xs font-semibold text-ink hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={
                dialogKind === "deactivate"
                  ? deactivateCleaner
                  : reactivateCleaner
              }
              className={cn(
                "h-9 rounded-lg px-4 text-xs font-semibold text-white focus-visible:outline-none focus-visible:ring-4",
                dialogKind === "deactivate"
                  ? "bg-danger hover:bg-danger/90 focus-visible:ring-danger/25"
                  : "bg-brand-500 hover:bg-brand-600 focus-visible:ring-brand-500/25",
              )}
            >
              {dialogKind === "deactivate"
                ? "Deactivate cleaner"
                : "Reactivate cleaner"}
            </button>
          </div>
        </DialogShell>
      ) : null}

      {assignedRoomsCleaner ? (
        <DialogShell
          title={`Assigned rooms — ${assignedRoomsCleaner.name}`}
          description={`${assignedRooms.length} ${assignedRooms.length === 1 ? "room" : "rooms"} awaiting cleaning.`}
          onClose={closeAssignedRooms}
        >
          {assignedRooms.length ? (
            <ul className="mt-4 divide-y divide-line">
              {assignedRooms.map((room) => (
                <li
                  key={room.number}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div>
                    <p className="text-xs font-semibold text-ink">
                      Room {room.number}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">
                      {room.roomType} · Floor {room.floor}
                    </p>
                  </div>
                  <Link
                    href={`/properties/${propertyId}/housekeeping/rooms/${room.number}`}
                    onClick={closeAssignedRooms}
                    className="text-xs font-semibold text-brand-500 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
                  >
                    View room
                  </Link>
                </li>
              ))}
            </ul>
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
    </div>
  );
}
