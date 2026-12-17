"use client";

import { useState } from "react";
import {
  CalendarDays,
  ChevronRight,
  Info,
  Layers,
  Lock,
  Search,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import {
  channelColumnLabels,
  dayLabel,
  matchesRoom,
  nightSpan,
  restrictionStatus,
  sourceLabels,
  statusLabels,
  type Restriction,
  type RestrictionStatus,
} from "@/lib/data/restriction-records";
import type {
  ApprovedRoomType,
  RegisteredRoom,
} from "@/lib/data/room-registration";
import {
  useAllRooms,
  useRegisteredRooms,
  useToday,
} from "@/lib/rooms/registration-store";
import { usePreviews, useRestrictions } from "@/lib/rooms/restriction-store";
import { useRoomTypeList } from "@/lib/rooms/room-type-store";
import { cn } from "@/lib/utils/cn";
import { Pagination } from "../reservations/pagination";
import { SelectMenu } from "../ui/select-menu";
import { StatCard } from "../maintenance/maintenance-parts";
import { RestrictionBlockModal, StopSellingModal } from "./restriction-modals";
import { outlineButton, primaryButton } from "./room-parts";
import {
  Breadcrumb,
  Pill,
  cardClasses,
  linkClasses,
  type PillTone,
} from "./type-parts";

export const listStatusTones: Record<RestrictionStatus, PillTone> = {
  active: "red",
  scheduled: "blue",
  "end-due": "amber",
  ended: "gray",
  cancelled: "gray",
};

const statusRank: Record<RestrictionStatus, number> = {
  "end-due": 0,
  active: 0,
  scheduled: 1,
  ended: 2,
  cancelled: 3,
};

export function useRestrictionRows(
  propertyId: string,
  roomTypes: ApprovedRoomType[],
) {
  const restrictions = useRestrictions(propertyId);
  const previews = usePreviews(propertyId);
  const rooms = useAllRooms(propertyId);
  const typeList = useRoomTypeList(propertyId, roomTypes);
  const today = useToday();
  return {
    today,
    typeList,
    rows: today
      ? restrictions
          .map((item) => ({
            ...item,
            status: restrictionStatus(item, previews[item.reference] ?? today),
            room: rooms.find((room) => matchesRoom(room, item.roomKey)),
            typeName:
              typeList.find((type) => type.id === item.roomTypeId)?.name ??
              "Room type",
          }))
          .sort(
            (a, b) =>
              statusRank[a.status] - statusRank[b.status] ||
              b.from.localeCompare(a.from) ||
              a.reference.localeCompare(b.reference),
          )
      : [],
  };
}

export type RestrictionRow = ReturnType<
  typeof useRestrictionRows
>["rows"][number];

export function reasonColumn(item: Restriction) {
  if (item.kind === "sale") return "Stop selling";
  if (item.kind === "admin") return "Listing reassessment";
  return item.reason;
}

export function nightsColumn(item: Restriction) {
  return item.until
    ? nightSpan(item.from, item.until)
    : `From ${dayLabel(item.from)}`;
}

const typeFilterOptions = [
  { value: "all", label: "All restriction types" },
  { value: "block", label: "Physical blocks" },
  { value: "sale", label: "Selling restrictions" },
];

const statusOptions = [
  { value: "all", label: "All statuses" },
  ...(
    [
      "active",
      "scheduled",
      "end-due",
      "ended",
      "cancelled",
    ] as RestrictionStatus[]
  ).map((value) => ({ value, label: statusLabels[value] })),
];

const dateOptions = [
  { value: "all", label: "All dates" },
  { value: "current", label: "Current & upcoming" },
  { value: "past", label: "Past" },
];

const columns = [
  "Reference",
  "Scope",
  "Reason / type",
  "First / last night",
  "Channels",
  "Status",
  "Source",
  "Action",
];

const pageSize = 8;

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

export function RoomBlocks({
  propertyId,
  roomTypes,
}: {
  propertyId: string;
  roomTypes: ApprovedRoomType[];
}) {
  const { rows, typeList } = useRestrictionRows(propertyId, roomTypes);
  const registered = useRegisteredRooms(propertyId);
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("all");
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const [dates, setDates] = useState("all");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<"block" | "sale" | null>(null);
  const roomsHref = `/properties/${propertyId}/rooms`;

  const blocks = rows.filter((row) => row.kind === "block");
  const activeBlocks = blocks.filter(
    (row) => row.status === "active" || row.status === "end-due",
  );
  const distinct = new Set(activeBlocks.map((row) => row.roomKey)).size;
  const scheduled = blocks.filter((row) => row.status === "scheduled").length;
  const sales = rows.filter(
    (row) => row.kind !== "block" && row.status === "active",
  ).length;
  const attention = rows.filter((row) => row.status === "end-due").length;

  const query = search.trim().toLowerCase();
  const filtered = rows.filter((row) => {
    const scope = row.room ? `room ${row.room.name}` : "";
    return (
      (!query ||
        row.reference.toLowerCase().includes(query) ||
        scope.includes(query) ||
        row.typeName.toLowerCase().includes(query)) &&
      (kind === "all" ||
        (kind === "block" ? row.kind === "block" : row.kind !== "block")) &&
      (status === "all" || row.status === status) &&
      (type === "all" || row.roomTypeId === type) &&
      (dates === "all" ||
        (dates === "current"
          ? row.status !== "ended" && row.status !== "cancelled"
          : row.status === "ended" || row.status === "cancelled"))
    );
  });
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pageCount);
  const visible = filtered.slice((current - 1) * pageSize, current * pageSize);
  const filter = (set: (value: string) => void) => (value: string) => {
    set(value);
    setPage(1);
  };

  const typeOptions = [
    { value: "all", label: "All room types" },
    ...typeList.map((item) => ({ value: item.id, label: item.name })),
  ];

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb
        separator="slash"
        items={[
          { label: "Rooms & Inventory", href: roomsHref },
          { label: "Room status & blocks" },
        ]}
      />
      <header className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">
            Room status &amp; blocks
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Manage physical blocks and selling restrictions. View linked
            maintenance blocks.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setModal("sale")}
            className={cn(
              outlineButton,
              "h-10 min-w-[150px] border-brand-500/50 px-4 text-[13px]",
            )}
          >
            <Lock className="size-4" strokeWidth={1.75} aria-hidden="true" />
            Stop selling
          </button>
          <button
            type="button"
            onClick={() => setModal("block")}
            className={cn(primaryButton, "h-10 min-w-[170px] px-4 text-[13px]")}
          >
            <CalendarDays
              className="size-4"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            Block dates
          </button>
        </div>
      </header>

      <dl className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active physical blocks"
          value={activeBlocks.length}
          hint={plural(distinct, "distinct room")}
          icon={Lock}
          tone="bg-[#fef3e6] text-[#b25e09]"
        />
        <StatCard
          label="Scheduled physical blocks"
          value={scheduled}
          hint={
            scheduled === 1
              ? "Upcoming physical closure"
              : "Upcoming physical closures"
          }
          icon={CalendarDays}
          tone="bg-brand-50 text-brand-500"
        />
        <StatCard
          label="Active selling restrictions"
          value={sales}
          hint={
            sales
              ? plural(sales, "active sales pause")
              : "No active sales pauses"
          }
          icon={Layers}
          tone="bg-brand-50 text-brand-500"
        />
        <StatCard
          label="Needs attention"
          value={attention}
          hint={
            attention
              ? plural(attention, "overdue release")
              : "No overdue releases"
          }
          icon={TriangleAlert}
          tone={
            attention
              ? "bg-[#fef3e6] text-[#b25e09]"
              : "bg-success-50 text-success"
          }
        />
      </dl>

      <section className={cn(cardClasses, "mt-5")}>
        <h2 className="text-lg font-bold text-ink">Restrictions</h2>
        <p className="mt-0.5 text-[13px] text-ink-muted">
          Physical blocks affect both channels. Selling restrictions apply to
          new bookings on the selected channels.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <label className="flex h-10 w-full items-center gap-2 rounded-lg border border-line bg-surface px-3 transition-colors focus-within:border-brand-500 sm:w-[280px]">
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
              placeholder="Search room, room type or reference"
              aria-label="Search room, room type or reference"
              className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-muted [&::-webkit-search-cancel-button]:hidden"
            />
          </label>
          <SelectMenu
            label="Restriction type"
            value={kind}
            options={typeFilterOptions}
            onChange={filter(setKind)}
            className="w-full sm:w-[190px]"
          />
          <SelectMenu
            label="Status"
            value={status}
            options={statusOptions}
            onChange={filter(setStatus)}
            className="w-full sm:w-[160px]"
          />
          <SelectMenu
            label="Room type"
            value={type}
            options={typeOptions}
            onChange={filter(setType)}
            className="w-full sm:w-[160px]"
          />
          <SelectMenu
            label="Dates"
            value={dates}
            options={dateOptions}
            onChange={filter(setDates)}
            className="w-full sm:w-[170px]"
          />
        </div>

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
                      index === columns.length - 1 && "rounded-r-lg text-right",
                    )}
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => (
                <tr
                  key={row.reference}
                  className="border-b border-line last:border-b-0"
                >
                  <td className="px-3 py-4 font-semibold text-ink">
                    {row.reference}
                  </td>
                  <td className="px-3 py-4">
                    {row.kind === "block" ? (
                      <>
                        <span className="font-semibold text-ink">
                          Room{" "}
                          {row.room?.name ?? row.roomKey?.split("-").at(-1)}
                        </span>
                        <span className="text-ink-muted">
                          {" "}
                          · {row.typeName}
                        </span>
                      </>
                    ) : (
                      <span className="font-semibold text-ink">
                        {row.typeName}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-4 text-ink">{reasonColumn(row)}</td>
                  <td className="px-3 py-4 text-ink">{nightsColumn(row)}</td>
                  <td className="px-3 py-4 text-ink">
                    {channelColumnLabels[row.channel]}
                  </td>
                  <td className="px-3 py-4">
                    <Pill tone={listStatusTones[row.status]}>
                      {row.status === "end-due"
                        ? "End due"
                        : statusLabels[row.status]}
                    </Pill>
                  </td>
                  <td className="px-3 py-4 text-ink">
                    {sourceLabels[row.source]}
                  </td>
                  <td className="px-3 py-4 text-right">
                    <Link
                      href={`${roomsHref}/blocks/${row.reference}`}
                      aria-label={`View ${row.reference}`}
                      className={linkClasses}
                    >
                      View
                      <ChevronRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-3 py-10 text-center text-[13px] text-ink-muted"
                  >
                    No restrictions match your search or filters.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-ink-muted">
            {filtered.length === 0
              ? "Showing 0 restrictions"
              : `Showing ${(current - 1) * pageSize + 1}–${(current - 1) * pageSize + visible.length} of ${plural(filtered.length, "restriction")}`}
          </p>
          <Pagination page={current} pageCount={pageCount} onChange={setPage} />
        </div>
      </section>

      <p className="mt-4 flex items-center gap-2 text-xs text-ink-muted">
        <Info
          className="size-4 shrink-0 text-brand-600"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        Both dates shown are restricted nights. For owner or private use,
        confirm the room is vacant before releasing it.
      </p>

      {modal === "block" ? (
        <RestrictionBlockModal
          propertyId={propertyId}
          types={typeList}
          rooms={registered}
          onClose={() => setModal(null)}
        />
      ) : null}
      {modal === "sale" ? (
        <StopSellingModal
          propertyId={propertyId}
          types={typeList.filter((item) =>
            registered.some(
              (room: RegisteredRoom) => room.roomTypeId === item.id,
            ),
          )}
          onClose={() => setModal(null)}
        />
      ) : null}
    </div>
  );
}
