"use client";

import { useOptionLabel } from "@/lib/api/use-options";
import { useState } from "react";
import {
  ArrowRight,
  CircleCheck,
  Ellipsis,
  Search,
  Wrench,
  X,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { Menu, menuItemClasses } from "@/components/ui/menu";
import { Modal, ModalButton, ModalFooter } from "@/components/ui/modal";
import { SelectMenu } from "@/components/ui/select-menu";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import type { Space } from "@/lib/api/inventory";
import { maintenanceApi } from "@/lib/api/operations";
import type { SetupProgress } from "@/lib/api/setup";
import {
  spaceConditionLabel,
  useInventoryRefresh,
  useSpace,
  useSpaces,
} from "@/lib/rooms/inventory";
import { formatRoomRanges, nightSpan } from "@/lib/rooms/format";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { FormAlert } from "../ui/form-alert";
import { LoadError } from "../ui/load-error";
import { PageSpinner } from "../ui/page-spinner";
import { focusRing } from "../maintenance/maintenance-parts";
import { BlockDatesModal } from "./block-dates-modal";
import { spaceBlock } from "./physical-parts";
import { BackToOverview, HousekeepingPill } from "./room-parts";

function BlockStatePill({ state }: { state: "scheduled" | "active" }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-[11px] font-semibold",
        state === "scheduled"
          ? "bg-[#fef3e6] text-[#b25e09]"
          : "bg-[#fdecec] text-danger",
      )}
    >
      {state === "scheduled" ? "Scheduled" : "Active"}
    </span>
  );
}

function blockSpan(space: Space, reasonLabel: (value: string) => string) {
  const current = spaceBlock(space);
  if (!current) return null;
  const { startDate, expectedEndDate } = current.block;
  return `${reasonLabel(current.block.reason)} · ${
    expectedEndDate ? nightSpan(startDate, expectedEndDate) : "Until released"
  }`;
}

const pageSize = 8;

const pagerButton = cn(
  "inline-flex h-9 min-w-[84px] items-center justify-center rounded-lg border px-4 text-[13px] font-semibold transition-colors disabled:pointer-events-none",
  focusRing,
);

type PhysicalRoomsProps = {
  propertyId: string;
  progress: SetupProgress;
};

export function PhysicalRooms({ propertyId, progress }: PhysicalRoomsProps) {
  const blockReason = useOptionLabel("maintenance.blockReasons");
  const { propertyId: apiPropertyId, can } = useWorkspace();
  const refresh = useInventoryRefresh();
  const searchParams = useSearchParams();
  const requestedType = searchParams.get("type") ?? "all";
  const registeredNames = (searchParams.get("registered") ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const [seenType, setSeenType] = useState(requestedType);
  const [type, setType] = useState(requestedType);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [viewingId, setViewingId] = useState<string | null>(
    searchParams.get("room"),
  );
  const [blocking, setBlocking] = useState<Space | null>(null);
  const [notice, setNotice] = useState<string[] | null>(null);
  const maintenanceHref = `/properties/${propertyId}/maintenance`;
  const canBlock = can("maintenance.write");

  if (requestedType !== seenType) {
    setSeenType(requestedType);
    setType(requestedType);
    setPage(1);
  }

  const roomTypes = progress.inventory.byOffer.map((item) => ({
    id: item.offerId,
    name: item.name,
    approved: item.approvedQuantity,
    registered: item.registered,
    remaining: item.remaining,
  }));
  const typeNames = new Map(roomTypes.map((item) => [item.id, item.name]));
  const selectedType = roomTypes.find((item) => item.id === type);
  const approved = selectedType
    ? selectedType.approved
    : progress.inventory.approved;
  const registered = selectedType
    ? selectedType.registered
    : progress.inventory.registered;
  const term = search.trim();

  const spaces = useSpaces({
    offerId: selectedType?.id,
    search: term || undefined,
    page,
    pageSize,
  });
  const visible = spaces.data?.items ?? [];
  const total = spaces.data?.pagination.total ?? 0;
  const pageCount = Math.max(1, spaces.data?.pagination.totalPages ?? 1);
  const currentPage = Math.min(page, pageCount);

  const viewing = useSpace(viewingId ?? "");
  const viewed = viewingId ? viewing.data : undefined;
  const release = useMutation({
    mutationFn: (blockId: string) =>
      maintenanceApi.releaseBlock(apiPropertyId, blockId),
    onSuccess: async () => {
      await refresh();
      toast({
        title: "Block removed",
        description: viewed
          ? `Room ${viewed.identifier} is available again.`
          : undefined,
      });
      setViewingId(null);
    },
  });

  const batchType = registeredNames.length ? selectedType : undefined;
  const batchRemaining = batchType?.remaining ?? 0;

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <BackToOverview propertyId={propertyId} />
      <header className="mt-2">
        <h1 className="text-heading font-bold text-ink">Physical Rooms</h1>
        <p className="mt-1 text-sm text-ink-muted">
          View registered rooms and their current housekeeping and block status.
        </p>
      </header>

      {notice ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-500/15 bg-brand-50 px-4 py-3.5">
          <div className="flex items-start gap-3">
            <Wrench
              className="mt-0.5 size-5 shrink-0 text-brand-600"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-brand-700">
                {notice.length === 1
                  ? `Room ${notice[0]}`
                  : `${notice.length} rooms`}{" "}
                · Dates blocked
              </p>
              {notice.length > 1 ? (
                <p className="mt-0.5 text-xs text-ink-muted">
                  Rooms {formatRoomRanges(notice)} are blocked.
                </p>
              ) : null}
            </div>
          </div>
          <Link
            href={`/properties/${propertyId}/rooms/calendar`}
            className={cn(
              "flex items-center gap-1.5 rounded text-xs font-semibold text-brand-600 hover:text-brand-700",
              focusRing,
            )}
          >
            View in Availability Calendar
            <ArrowRight className="size-4" />
          </Link>
        </div>
      ) : batchType ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-success/20 bg-success-50 px-4 py-3.5">
          <div className="flex items-start gap-3">
            <CircleCheck
              className="mt-0.5 size-5 shrink-0 text-success"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-success">
                {registeredNames.length === 1
                  ? `Room ${registeredNames[0]} registered`
                  : `${registeredNames.length} ${batchType.name} rooms registered`}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">
                {registeredNames.length === 1
                  ? ""
                  : `Rooms ${formatRoomRanges(registeredNames)} were added. `}
                {batchRemaining
                  ? `${batchRemaining} ${batchRemaining === 1 ? "room" : "rooms"} still ${batchRemaining === 1 ? "needs" : "need"} to be registered.`
                  : `${batchType.name} registration is complete.`}
              </p>
            </div>
          </div>
          <Link
            href={`/properties/${propertyId}/rooms`}
            className={cn(
              "flex items-center gap-1.5 rounded text-xs font-semibold text-brand-600 hover:text-brand-700",
              focusRing,
            )}
          >
            Back to Rooms Overview
            <ArrowRight className="size-4" />
          </Link>
        </div>
      ) : null}

      <section className="mt-5 rounded-xl border border-line bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg font-bold text-ink">
              {selectedType ? selectedType.name : "All rooms"}
            </h2>
            <span
              className={cn(
                "inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-semibold",
                registered >= approved
                  ? "bg-success-50 text-success"
                  : "bg-brand-50 text-brand-700",
              )}
            >
              {Math.min(registered, approved)} of {approved} registered
            </span>
          </div>
          {selectedType && registered < approved && can("inventory.write") ? (
            <Link
              href={`/properties/${propertyId}/rooms/register/${selectedType.id}`}
              className={cn(
                "inline-flex h-10 items-center justify-center rounded-lg bg-brand-500 px-4 text-[13px] font-semibold whitespace-nowrap text-white transition-colors hover:bg-brand-600",
                focusRing,
              )}
            >
              Continue registration
            </Link>
          ) : null}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <label className="flex h-10 w-full items-center gap-2 rounded-lg border border-line bg-surface px-3 transition-colors focus-within:border-brand-500 sm:w-[260px]">
            <Search
              className="size-4 shrink-0 text-ink-muted"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by room number or name"
              aria-label="Search by room number or name"
              className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-muted [&::-webkit-search-cancel-button]:hidden"
            />
            {search ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded text-ink-muted hover:text-ink",
                  focusRing,
                )}
              >
                <X className="size-4" />
              </button>
            ) : null}
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-[160px]">
              <SelectMenu
                label="Room type"
                value={type}
                onChange={(value) => {
                  setType(value);
                  setPage(1);
                }}
                options={[
                  { value: "all", label: "All room types" },
                  ...roomTypes.map((item) => ({
                    value: item.id,
                    label: item.name,
                  })),
                ]}
                className="[&>button]:h-10 [&>button]:text-xs"
              />
            </div>
          </div>
        </div>

        {spaces.error ? (
          <LoadError
            error={spaces.error}
            onRetry={() => spaces.refetch()}
            retrying={spaces.isFetching}
          />
        ) : spaces.isPending ? (
          <PageSpinner />
        ) : visible.length ? (
          <div className="mt-4 overflow-x-auto rounded-lg border border-line">
            <table className="w-full min-w-[680px] text-left text-[13px]">
              <thead className="bg-brand-50/70">
                <tr>
                  {["Room", "Room type", "Housekeeping", "Room blocks"].map(
                    (column) => (
                      <th
                        key={column}
                        scope="col"
                        className="h-10 px-4 text-xs font-semibold text-ink-muted"
                      >
                        {column}
                      </th>
                    ),
                  )}
                  <th
                    scope="col"
                    className="h-10 px-4 text-right text-xs font-semibold text-ink-muted"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {visible.map((room) => (
                  <tr key={room.id}>
                    <td className="h-12 px-4 font-semibold text-ink">
                      {room.identifier}
                    </td>
                    <td className="px-4 text-ink-muted">
                      {room.offer?.name ?? typeNames.get(room.offerId)}
                    </td>
                    <td className="px-4">
                      <HousekeepingPill
                        state={room.condition}
                        label={room.conditionLabel}
                      />
                    </td>
                    <td className="px-4 text-ink-muted">
                      {spaceBlock(room) ? (
                        <span className="flex items-center gap-2.5">
                          <BlockStatePill state={spaceBlock(room)!.state} />
                          <span className="font-semibold whitespace-nowrap text-ink">
                            {blockSpan(room, blockReason)}
                          </span>
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 text-right">
                      <Menu
                        floating
                        align="end"
                        className="inline-block"
                        triggerLabel={`Actions for room ${room.identifier}`}
                        triggerClassName={(open) =>
                          cn(
                            "inline-flex size-7 items-center justify-center rounded-md border bg-surface text-ink transition-colors",
                            open
                              ? "border-brand-500"
                              : "border-line-strong hover:bg-canvas",
                            focusRing,
                          )
                        }
                        trigger={<Ellipsis className="size-4" />}
                        panelClassName="w-40 p-1"
                      >
                        {(close) => (
                          <>
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                close();
                                setViewingId(room.id);
                              }}
                              className={cn(menuItemClasses, "text-[13px]")}
                            >
                              View room
                            </button>
                            {spaceBlock(room) ? (
                              can("maintenance.read") ? (
                                <Link
                                  href={maintenanceHref}
                                  role="menuitem"
                                  onClick={close}
                                  className={cn(
                                    menuItemClasses,
                                    "text-[13px] hover:bg-brand-50 hover:text-brand-700",
                                  )}
                                >
                                  Open in Maintenance
                                </Link>
                              ) : null
                            ) : canBlock ? (
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  close();
                                  setBlocking(room);
                                }}
                                className={cn(
                                  menuItemClasses,
                                  "text-[13px] hover:bg-brand-50 hover:text-brand-700",
                                )}
                              >
                                Block dates
                              </button>
                            ) : null}
                          </>
                        )}
                      </Menu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-6 flex flex-col items-center px-4 py-10 text-center">
            <p className="text-base font-bold text-ink">
              {term ? "No matching rooms" : "No rooms registered yet"}
            </p>
            <p className="mt-1 text-[13px] text-ink-muted">
              {term
                ? "Try a different room number or name."
                : "Registered rooms will appear here."}
            </p>
            {term || (selectedType && !can("inventory.write")) ? null : (
              <Link
                href={
                  selectedType
                    ? `/properties/${propertyId}/rooms/register/${selectedType.id}`
                    : `/properties/${propertyId}/rooms`
                }
                className={cn(
                  "mt-3 rounded text-[13px] font-semibold text-brand-600 hover:text-brand-700",
                  focusRing,
                )}
              >
                {selectedType ? "Register rooms" : "Go to Rooms Overview"}
              </Link>
            )}
          </div>
        )}

        {total ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-ink-muted">
              Showing {visible.length} of {total}{" "}
              {total === 1 ? "room" : "rooms"}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage(currentPage - 1)}
                disabled={currentPage === 1}
                className={cn(
                  pagerButton,
                  "border-line bg-canvas text-ink disabled:text-ink-placeholder",
                )}
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setPage(currentPage + 1)}
                disabled={currentPage === pageCount}
                className={cn(
                  pagerButton,
                  "border-brand-500/50 bg-surface text-brand-600 hover:bg-brand-50 disabled:border-line disabled:bg-canvas disabled:text-ink-placeholder",
                )}
              >
                Next
              </button>
            </div>
          </div>
        ) : null}
      </section>

      {viewingId ? (
        <Modal
          onClose={() => setViewingId(null)}
          busy={release.isPending}
          title={viewed ? `Room ${viewed.identifier}` : "Room"}
          description={
            viewed
              ? (viewed.offer?.name ?? typeNames.get(viewed.offerId))
              : undefined
          }
          size="sm"
        >
          {viewing.error ? (
            <LoadError
              error={viewing.error}
              onRetry={() => viewing.refetch()}
              retrying={viewing.isFetching}
              className="py-8"
            />
          ) : !viewed ? (
            <PageSpinner />
          ) : (
            <>
              <FormAlert error={release.error} className="mb-4" />
              <dl className="grid grid-cols-2 gap-4">
                <div>
                  <dt className="text-xs font-semibold text-ink">
                    Housekeeping
                  </dt>
                  <dd className="mt-1 text-[13px] text-ink-muted">
                    {spaceConditionLabel(viewed)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-ink">
                    Room blocks
                  </dt>
                  <dd className="mt-1 text-[13px] text-ink-muted">
                    {blockSpan(viewed, blockReason) ?? "No active block"}
                  </dd>
                </div>
                {(
                  [
                    ["Floor", viewed.floor],
                    ["Building or wing", viewed.building],
                  ] as const
                ).map(([label, value]) =>
                  value ? (
                    <div key={label}>
                      <dt className="text-xs font-semibold text-ink">
                        {label}
                      </dt>
                      <dd className="mt-1 text-[13px] text-ink-muted">
                        {value}
                      </dd>
                    </div>
                  ) : null,
                )}
                {viewed.internalNotes ? (
                  <div className="col-span-2">
                    <dt className="text-xs font-semibold text-ink">
                      Internal notes
                    </dt>
                    <dd className="mt-1 text-[13px] text-ink-muted">
                      {viewed.internalNotes}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </>
          )}
          <ModalFooter>
            {viewed?.currentBlock && spaceBlock(viewed) && canBlock ? (
              <ModalButton
                tone="secondary"
                pending={release.isPending}
                onClick={() => release.mutate(viewed.currentBlock!.id)}
              >
                Remove block
              </ModalButton>
            ) : null}
            <ModalButton
              tone={viewed && spaceBlock(viewed) ? "primary" : "secondary"}
              onClick={() => setViewingId(null)}
              disabled={release.isPending}
            >
              Close
            </ModalButton>
          </ModalFooter>
        </Modal>
      ) : null}

      {blocking ? (
        <BlockDatesModal
          propertyId={propertyId}
          initialSpaceId={blocking.id}
          onClose={() => setBlocking(null)}
          onSaved={(identifiers) => setNotice(identifiers)}
        />
      ) : null}
    </div>
  );
}
