"use client";

import { useState } from "react";
import {
  Building2,
  ChevronRight,
  CircleCheck,
  LayoutGrid,
  Lock,
  Plus,
  Search,
} from "lucide-react";
import Link from "next/link";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import {
  bedConfiguration,
  guestCapacity,
  type RoomTypeStatus,
} from "@/lib/data/room-type-details";
import { formatNaira } from "@/lib/data/room-rates";
import { useRegisteredRooms } from "@/lib/rooms/registration-store";
import {
  useAllRoomTypeDetails,
  useRoomTypeList,
} from "@/lib/rooms/room-type-store";
import { cn } from "@/lib/utils/cn";
import { SelectMenu } from "../ui/select-menu";
import { StatCard, focusRing } from "../maintenance/maintenance-parts";
import { primaryButton } from "./room-parts";

const statusLabels: Record<RoomTypeStatus, string> = {
  active: "Active",
  inactive: "Inactive",
  draft: "Draft",
};

const statusOptions = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "draft", label: "Draft" },
];

const columns = [
  "Room type",
  "Guest capacity",
  "Bed configuration",
  "Registered",
  "Base rate",
  "Status",
  "Action",
];

const plural = (count: number, word: string) =>
  `${count} ${count === 1 ? word : `${word}s`}`;

export function RoomTypes({
  propertyId,
  roomTypes,
}: {
  propertyId: string;
  roomTypes: ApprovedRoomType[];
}) {
  const rooms = useRegisteredRooms(propertyId);
  const list = useRoomTypeList(propertyId, roomTypes);
  const allDetails = useAllRoomTypeDetails(propertyId, list);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const roomsHref = `/properties/${propertyId}/rooms`;

  const rows = list.map((type, index) => ({
    ...type,
    name: allDetails[index].name,
    profile: allDetails[index],
    registered: rooms.filter((room) => room.roomTypeId === type.id).length,
    rate: allDetails[index].nightlyRate,
  }));
  const active = rows.filter((row) => row.profile.status === "active").length;
  const query = search.trim().toLowerCase();
  const visible = rows.filter(
    (row) =>
      (status === "all" || row.profile.status === status) &&
      (!query ||
        row.name.toLowerCase().includes(query) ||
        row.profile.reference.toLowerCase().includes(query)),
  );

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1 text-[13px] font-semibold"
      >
        <Link
          href={roomsHref}
          className={cn(
            "rounded text-brand-600 hover:text-brand-700",
            focusRing,
          )}
        >
          Rooms &amp; Inventory
        </Link>
        <ChevronRight className="size-3.5 text-ink-muted" aria-hidden="true" />
        <span aria-current="page" className="text-ink-muted">
          Room types
        </span>
      </nav>
      <header className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">Room types</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Manage the room types guests book and the physical rooms registered
            under each type.
          </p>
        </div>
        <Link
          href={`${roomsHref}/types/new`}
          className={cn(primaryButton, "h-10 px-4 text-[13px]")}
        >
          <Plus className="size-4" aria-hidden="true" />
          Add room type
        </Link>
      </header>

      <dl className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Room types"
          value={rows.length}
          hint="Configured public offers"
          icon={LayoutGrid}
          tone="bg-brand-50 text-brand-500"
        />
        <StatCard
          label="Physical rooms"
          value={rows.reduce((total, row) => total + row.registered, 0)}
          hint="Registered under all types"
          icon={Building2}
          tone="bg-[#f1ebfd] text-[#7c3aed]"
        />
        <StatCard
          label="Active types"
          value={active}
          hint="Current operating offers"
          icon={CircleCheck}
          tone="bg-success-50 text-success"
        />
        <StatCard
          label="Inactive types"
          value={rows.length - active}
          hint="Currently inactive offers"
          icon={Lock}
          tone="bg-[#f2f4f7] text-ink-muted"
        />
      </dl>

      <section className="mt-5 rounded-xl border border-line bg-surface p-4 sm:p-5">
        <h2 className="text-lg font-bold text-ink">Room types</h2>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className="flex h-10 w-full items-center gap-2 rounded-lg border border-line bg-surface px-3 transition-colors focus-within:border-brand-500 sm:w-[300px]">
            <Search
              className="size-4 shrink-0 text-ink-muted"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name or reference"
              aria-label="Search by name or reference"
              className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-muted [&::-webkit-search-cancel-button]:hidden"
            />
          </label>
          <SelectMenu
            label="Status"
            value={status}
            options={statusOptions}
            onChange={setStatus}
            className="w-full sm:w-[180px]"
          />
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-[13px]">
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
                      column === "Registered" && "text-center",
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
                  key={row.id}
                  className="border-b border-line last:border-b-0"
                >
                  <td className="px-3 py-4 font-semibold text-ink">
                    {row.name}
                  </td>
                  <td className="px-3 py-4 text-ink">
                    {guestCapacity(row.profile)}
                  </td>
                  <td className="px-3 py-4 text-ink">
                    {bedConfiguration(row.profile)}
                  </td>
                  <td className="px-3 py-4 text-center text-ink">
                    {row.registered}
                  </td>
                  <td className="px-3 py-4 font-semibold text-ink">
                    {formatNaira(row.rate)}
                  </td>
                  <td className="px-3 py-4">
                    <span
                      className={cn(
                        "inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-semibold",
                        row.profile.status === "active"
                          ? "bg-success-50 text-success"
                          : row.profile.status === "draft"
                            ? "bg-[#fef3e6] text-[#b25e09]"
                            : "bg-[#f2f4f7] text-ink-muted",
                      )}
                    >
                      {statusLabels[row.profile.status]}
                    </span>
                  </td>
                  <td className="px-3 py-4 text-right">
                    <Link
                      href={`${roomsHref}/types/${row.id}`}
                      className={cn(
                        "inline-flex items-center gap-1 rounded text-[13px] font-semibold whitespace-nowrap text-brand-600 hover:text-brand-700",
                        focusRing,
                      )}
                    >
                      View details
                      <ChevronRight className="size-4" aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              ))}
              {visible.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-3 py-10 text-center text-[13px] text-ink-muted"
                  >
                    No room types match your search or filter.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs text-ink-muted">
          Showing {plural(visible.length, "result")}
        </p>
      </section>
    </div>
  );
}
