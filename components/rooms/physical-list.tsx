"use client";

import { useState } from "react";
import {
  BedDouble,
  CircleCheck,
  Plus,
  Search,
  UserRound,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import type { Space, SpaceCondition, SpaceQuery } from "@/lib/api/inventory";
import {
  conditionLabels,
  isRetiredSpace,
  offerName,
  useOffers,
  useSetupProgress,
  useSpaces,
} from "@/lib/rooms/inventory";
import { cn } from "@/lib/utils/cn";
import { Pagination } from "../reservations/pagination";
import { LoadError } from "../ui/load-error";
import { PageSpinner } from "../ui/page-spinner";
import { SelectMenu } from "../ui/select-menu";
import { RestrictionBlockModal } from "./restriction-modals";
import { PhysicalRooms } from "./physical-rooms";
import {
  BlockValue,
  ConditionPill,
  CountCard,
  EditRoomModal,
  InventoryPill,
  OccupancyPill,
  RoomActionsMenu,
  roomHref,
} from "./physical-parts";
import { primaryButton } from "./room-parts";
import { Breadcrumb, cardClasses, linkClasses } from "./type-parts";

type Props = { propertyId: string };

export function PhysicalRoomsRoute({ propertyId }: Props) {
  const progress = useSetupProgress();
  if (progress.isPending) return <PageSpinner />;
  if (progress.error)
    return (
      <LoadError
        error={progress.error}
        onRetry={() => progress.refetch()}
        retrying={progress.isFetching}
      />
    );
  return progress.data.inventory.remaining > 0 ? (
    <PhysicalRooms propertyId={propertyId} progress={progress.data} />
  ) : (
    <PhysicalRoomList propertyId={propertyId} />
  );
}

const pageSize = 8;

const occupancyOptions = [
  { value: "all", label: "All occupancy" },
  { value: "OCCUPIED", label: "Occupied" },
  { value: "VACANT", label: "Vacant" },
];

const conditionOptions = [
  { value: "all", label: "All conditions" },
  ...(["READY", "CLEAN", "DIRTY", "NOT_ASSESSED"] as SpaceCondition[]).map(
    (value) => ({ value, label: conditionLabels[value] }),
  ),
];

const blockOptions = [
  { value: "all", label: "All block statuses" },
  { value: "none", label: "None" },
  { value: "blocked", label: "Blocked" },
];

const inventoryOptions = [
  { value: "all", label: "All inventory states" },
  { value: "registered", label: "Registered" },
];

const columns = [
  "Room",
  "Room type",
  "Floor",
  "Occupancy",
  "Last room condition",
  "Current block",
  "Inventory",
  "Actions",
];

function useCount(query: SpaceQuery) {
  const result = useSpaces({ ...query, page: 1, pageSize: 1 });
  return result.data?.pagination.total ?? null;
}

function PhysicalRoomList({ propertyId }: Props) {
  const { can } = useWorkspace();
  const offers = useOffers();
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [occupancy, setOccupancy] = useState("all");
  const [condition, setCondition] = useState("all");
  const [block, setBlock] = useState("all");
  const [inventory, setInventory] = useState("all");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Space | null>(null);
  const [blocking, setBlocking] = useState<Space | null>(null);
  const roomsHref = `/properties/${propertyId}/rooms`;
  const writable = can("inventory.write");

  const registeredCount = useCount({});
  const occupiedCount = useCount({ sellingState: "OCCUPIED" });
  const readyCount = useCount({ sellingState: "VACANT_READY" });
  const blockedCount = useCount({ sellingState: "VACANT_BLOCKED" });

  const query: SpaceQuery = {
    search: search.trim() || undefined,
    offerId: type === "all" ? undefined : type,
    occupancy: occupancy === "all" ? undefined : occupancy,
    condition: condition === "all" ? undefined : (condition as SpaceCondition),
    blocked: block === "all" ? undefined : block === "blocked",
    includeRetired: inventory === "all",
    page,
    pageSize,
  };
  const spaces = useSpaces(query);
  const filtered =
    Boolean(search.trim()) ||
    type !== "all" ||
    occupancy !== "all" ||
    condition !== "all" ||
    block !== "all";

  const typeList = (offers.data ?? []).map((offer) => ({
    id: offer.id,
    name: offerName(offer),
  }));
  const typeName = (space: Space) =>
    space.offer?.name ??
    typeList.find((item) => item.id === space.offerId)?.name ??
    "Room";

  const visible = spaces.data?.items ?? [];
  const total = spaces.data?.pagination.total ?? 0;
  const pageCount = Math.max(1, spaces.data?.pagination.totalPages ?? 1);
  const current = Math.min(page, pageCount);

  const filter = (set: (value: string) => void) => (value: string) => {
    set(value);
    setPage(1);
  };
  const clearFilters = () => {
    setSearch("");
    setType("all");
    setOccupancy("all");
    setCondition("all");
    setBlock("all");
    setInventory("all");
    setPage(1);
  };

  const typeOptions = [
    { value: "all", label: "All room types" },
    ...typeList.map((item) => ({ value: item.id, label: item.name })),
  ];
  const firstType = typeList[0]?.id;

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb
        items={[
          { label: "Rooms & Inventory", href: roomsHref },
          { label: "Physical rooms" },
        ]}
      />
      <header className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">Physical rooms</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Manage individual room records and see their current operational
            status.
          </p>
        </div>
        {firstType && writable ? (
          <Link
            href={`${roomsHref}/types/${firstType}/register`}
            className={cn(primaryButton, "h-10 px-4 text-[13px]")}
          >
            <Plus className="size-4" aria-hidden="true" />
            Add rooms
          </Link>
        ) : null}
      </header>

      <dl className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <CountCard
          label="Registered rooms"
          value={registeredCount}
          hint="Current registered physical rooms"
          icon={BedDouble}
          tone="bg-brand-50 text-brand-500"
        />
        <CountCard
          label="Occupied rooms"
          value={occupiedCount}
          hint="Checked-in room stays"
          icon={UserRound}
          tone="bg-[#f1ebfd] text-[#7c3aed]"
        />
        <CountCard
          label="Ready for assignment"
          value={readyCount}
          hint="Vacant, Ready and unblocked"
          icon={CircleCheck}
          tone="bg-success-50 text-success"
        />
        <CountCard
          label="Blocked rooms"
          value={blockedCount}
          hint="Current physical restrictions"
          icon={Wrench}
          tone="bg-[#fdecec] text-danger"
        />
      </dl>

      <section className={cn(cardClasses, "mt-5")}>
        <h2 className="text-lg font-bold text-ink">All physical rooms</h2>
        <p className="mt-0.5 text-[13px] text-ink-muted">
          Search and filter by independent occupancy, housekeeping and block
          status.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <label className="flex h-10 w-full items-center gap-2 rounded-lg border border-line bg-surface px-3 transition-colors focus-within:border-brand-500 sm:w-[200px]">
            <Search
              className="size-4 shrink-0 text-ink-muted"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search room number"
              aria-label="Search room number"
              className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-muted [&::-webkit-search-cancel-button]:hidden"
            />
          </label>
          <SelectMenu
            label="Room type"
            value={type}
            options={typeOptions}
            onChange={filter(setType)}
            className="w-full sm:w-[165px]"
          />
          <SelectMenu
            label="Occupancy"
            value={occupancy}
            options={occupancyOptions}
            onChange={filter(setOccupancy)}
            className="w-full sm:w-[155px]"
          />
          <SelectMenu
            label="Condition"
            value={condition}
            options={conditionOptions}
            onChange={filter(setCondition)}
            className="w-full sm:w-[155px]"
          />
          <SelectMenu
            label="Block status"
            value={block}
            options={blockOptions}
            onChange={filter(setBlock)}
            className="w-full sm:w-[170px]"
          />
          <SelectMenu
            label="Inventory state"
            value={inventory}
            options={inventoryOptions}
            onChange={filter(setInventory)}
            className="w-full sm:w-[180px]"
          />
        </div>

        {spaces.error ? (
          <LoadError
            error={spaces.error}
            onRetry={() => spaces.refetch()}
            retrying={spaces.isFetching}
          />
        ) : spaces.isPending ? (
          <PageSpinner />
        ) : total === 0 && !filtered ? (
          <div className="mt-4 flex flex-col items-center rounded-xl border border-dashed border-line px-4 py-14 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
              <BedDouble
                className="size-5"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </span>
            <p className="mt-3 text-base font-bold text-ink">
              No rooms registered yet
            </p>
            <p className="mt-1 text-[13px] text-ink-muted">
              Registered rooms will appear here.
            </p>
          </div>
        ) : total === 0 ? (
          <div className="mt-4 flex flex-col items-center rounded-xl border border-dashed border-line px-4 py-14 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
              <Search
                className="size-5"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </span>
            <p className="mt-3 text-base font-bold text-ink">
              No matching rooms
            </p>
            <p className="mt-1 text-[13px] text-ink-muted">
              Try another room number or clear your filters.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className={cn(primaryButton, "mt-4 h-10 px-4 text-[13px]")}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-[13px]">
              <thead>
                <tr className="bg-canvas text-xs text-ink-muted">
                  {columns.map((column, index) => (
                    <th
                      key={column}
                      scope="col"
                      className={cn(
                        "px-3 py-2.5 font-semibold",
                        index === 0 && "rounded-l-lg",
                        index === columns.length - 1 &&
                          "rounded-r-lg text-right",
                      )}
                    >
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((room) => (
                  <tr
                    key={room.id}
                    className="border-b border-line last:border-b-0"
                  >
                    <td className="px-3 py-3 font-semibold text-ink">
                      {room.identifier}
                    </td>
                    <td className="px-3 py-3 text-ink">{typeName(room)}</td>
                    <td className="px-3 py-3 text-ink">{room.floor || "—"}</td>
                    <td className="px-3 py-3">
                      <OccupancyPill space={room} />
                    </td>
                    <td className="px-3 py-3">
                      <ConditionPill space={room} />
                    </td>
                    <td className="px-3 py-3 text-ink">
                      <BlockValue space={room} />
                    </td>
                    <td className="px-3 py-3">
                      <InventoryPill space={room} />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={roomHref(propertyId, room.id)}
                          aria-label={`View room ${room.identifier}`}
                          className={linkClasses}
                        >
                          View
                        </Link>
                        {isRetiredSpace(room) || !writable ? (
                          <span className="size-8" aria-hidden="true" />
                        ) : (
                          <RoomActionsMenu
                            propertyId={propertyId}
                            space={room}
                            onEdit={() => setEditing(room)}
                            onBlock={
                              can("maintenance.write")
                                ? () => setBlocking(room)
                                : undefined
                            }
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {spaces.data ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-ink-muted">
              {total === 0
                ? "Showing 0 matching rooms"
                : `Showing ${(current - 1) * pageSize + 1}–${(current - 1) * pageSize + visible.length} of ${total} ${total === 1 ? "room" : "rooms"}`}
            </p>
            {pageCount > 1 ? (
              <Pagination
                page={current}
                pageCount={pageCount}
                onChange={setPage}
              />
            ) : null}
          </div>
        ) : null}
      </section>

      {editing ? (
        <EditRoomModal
          space={editing}
          typeName={typeName(editing)}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {blocking ? (
        <RestrictionBlockModal
          propertyId={propertyId}
          initialSpaceId={blocking.id}
          initialOfferId={blocking.offerId}
          onClose={() => setBlocking(null)}
        />
      ) : null}
    </div>
  );
}
