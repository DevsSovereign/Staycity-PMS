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
import { roomFloorShort } from "@/lib/data/physical-room-records";
import {
  blockState,
  compareRoomNames,
  housekeepingLabels,
  type ApprovedRoomType,
  type HousekeepingState,
  type RegisteredRoom,
} from "@/lib/data/room-registration";
import {
  completeRegistration,
  resetRegistration,
  useAllRooms,
  useSetupComplete,
  useToday,
} from "@/lib/rooms/registration-store";
import { useRoomTypeList } from "@/lib/rooms/room-type-store";
import { useInventoryModel } from "@/lib/rooms/unit-store";
import { cn } from "@/lib/utils/cn";
import { Pagination } from "../reservations/pagination";
import { SelectMenu } from "../ui/select-menu";
import { StatCard } from "../maintenance/maintenance-parts";
import { RestrictionBlockModal } from "./restriction-modals";
import { PhysicalRooms } from "./physical-rooms";
import {
  BlockValue,
  ConditionPill,
  EditRoomModal,
  InventoryPill,
  OccupancyPill,
  RoomActionsMenu,
  currentBlock,
  roomHref,
} from "./physical-parts";
import { primaryButton } from "./room-parts";
import { SetupToggle } from "./rooms-overview";
import { PhysicalUnits } from "./unit-record";
import { Breadcrumb, cardClasses, linkClasses } from "./type-parts";

type Props = { propertyId: string; roomTypes: ApprovedRoomType[] };

export function PhysicalRoomsRoute({ propertyId, roomTypes }: Props) {
  const done = useSetupComplete(propertyId, roomTypes);
  const model = useInventoryModel();
  return (
    <>
      {done ? (
        model === "hotel" ? (
          <PhysicalRoomList propertyId={propertyId} roomTypes={roomTypes} />
        ) : (
          <PhysicalUnits key={model} propertyId={propertyId} model={model} />
        )
      ) : (
        <PhysicalRooms propertyId={propertyId} roomTypes={roomTypes} />
      )}
      <SetupToggle
        complete={done}
        onSetup={() => resetRegistration(propertyId)}
        onComplete={() => completeRegistration(propertyId, roomTypes)}
      />
    </>
  );
}

const pageSize = 8;

const occupancyOptions = [
  { value: "all", label: "All occupancy" },
  { value: "occupied", label: "Occupied" },
  { value: "vacant", label: "Vacant" },
];

const conditionOptions = [
  { value: "all", label: "All conditions" },
  ...(["ready", "clean", "dirty", "not-assessed"] as HousekeepingState[]).map(
    (value) => ({ value, label: housekeepingLabels[value] }),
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
  { value: "retired", label: "Retired" },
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

function PhysicalRoomList({ propertyId, roomTypes }: Props) {
  const all = useAllRooms(propertyId);
  const today = useToday();
  const typeList = useRoomTypeList(propertyId, roomTypes);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [occupancy, setOccupancy] = useState("all");
  const [condition, setCondition] = useState("all");
  const [block, setBlock] = useState("all");
  const [inventory, setInventory] = useState("all");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<RegisteredRoom | null>(null);
  const [blocking, setBlocking] = useState<RegisteredRoom | null>(null);
  const roomsHref = `/properties/${propertyId}/rooms`;

  const typeName = (id: string) =>
    typeList.find((item) => item.id === id)?.name ?? "Room";
  const rooms = [...all].sort(
    (a, b) =>
      Number(Boolean(a.retired)) - Number(Boolean(b.retired)) ||
      compareRoomNames(a.name, b.name),
  );
  const active = rooms.filter((room) => !room.retired);
  const activeBlock = (room: RegisteredRoom) =>
    Boolean(room.block && blockState(room.block, today) === "active");
  const occupiedCount = active.filter((room) => room.occupied).length;
  const readyCount = active.filter(
    (room) =>
      !room.occupied && room.housekeeping === "ready" && !activeBlock(room),
  ).length;
  const blockedCount = active.filter(activeBlock).length;

  const query = search.trim().toLowerCase();
  const filtered = rooms.filter(
    (room) =>
      (!query || room.name.toLowerCase().includes(query)) &&
      (type === "all" || room.roomTypeId === type) &&
      (occupancy === "all" ||
        (occupancy === "occupied") === Boolean(room.occupied)) &&
      (condition === "all" || room.housekeeping === condition) &&
      (block === "all" ||
        (block === "blocked") === Boolean(currentBlock(room, today))) &&
      (inventory === "all" ||
        (inventory === "retired") === Boolean(room.retired)),
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pageCount);
  const visible = filtered.slice((current - 1) * pageSize, current * pageSize);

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
        separator="slash"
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
        {firstType ? (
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
        <StatCard
          label="Registered rooms"
          value={active.length}
          hint="Current registered physical rooms"
          icon={BedDouble}
          tone="bg-brand-50 text-brand-500"
        />
        <StatCard
          label="Occupied rooms"
          value={occupiedCount}
          hint="Checked-in room stays"
          icon={UserRound}
          tone="bg-[#f1ebfd] text-[#7c3aed]"
        />
        <StatCard
          label="Ready for assignment"
          value={readyCount}
          hint="Vacant, Ready and unblocked"
          icon={CircleCheck}
          tone="bg-success-50 text-success"
        />
        <StatCard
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

        {filtered.length === 0 ? (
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
                      {room.name}
                    </td>
                    <td className="px-3 py-3 text-ink">
                      {typeName(room.roomTypeId)}
                    </td>
                    <td className="px-3 py-3 text-ink">
                      {roomFloorShort(room)}
                    </td>
                    <td className="px-3 py-3">
                      <OccupancyPill room={room} />
                    </td>
                    <td className="px-3 py-3">
                      <ConditionPill room={room} />
                    </td>
                    <td className="px-3 py-3 text-ink">
                      <BlockValue room={room} today={today} />
                    </td>
                    <td className="px-3 py-3">
                      <InventoryPill room={room} />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={roomHref(propertyId, room.id)}
                          aria-label={`View room ${room.name}`}
                          className={linkClasses}
                        >
                          View
                        </Link>
                        {room.retired ? (
                          <span className="size-8" aria-hidden="true" />
                        ) : (
                          <RoomActionsMenu
                            propertyId={propertyId}
                            room={room}
                            onEdit={() => setEditing(room)}
                            onBlock={() => setBlocking(room)}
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

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-ink-muted">
            {filtered.length === 0
              ? `Showing 0 matching rooms · ${active.length} registered`
              : `Showing ${(current - 1) * pageSize + 1}–${(current - 1) * pageSize + visible.length} of ${filtered.length} ${filtered.length === 1 ? "room" : "rooms"}`}
          </p>
          {pageCount > 1 ? (
            <Pagination
              page={current}
              pageCount={pageCount}
              onChange={setPage}
            />
          ) : null}
        </div>
      </section>

      {editing ? (
        <EditRoomModal
          propertyId={propertyId}
          room={editing}
          typeName={typeName(editing.roomTypeId)}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {blocking ? (
        <RestrictionBlockModal
          propertyId={propertyId}
          types={typeList}
          rooms={active}
          initialRoom={blocking}
          onClose={() => setBlocking(null)}
        />
      ) : null}
    </div>
  );
}
