"use client";

import { useState, type ReactNode } from "react";
import {
  ArrowRight,
  BedDouble,
  ChevronRight,
  Pencil,
  Search,
} from "lucide-react";
import Link from "next/link";
import {
  eventDate,
  eventKindLabels,
  eventStamp,
  eventTime,
  getRoomMaintenance,
  getRoomStay,
  lastConditionTime,
  roomFloor,
  roomLocation,
  roomNote,
  type RoomEvent,
} from "@/lib/data/physical-room-records";
import {
  blockReasonShort,
  type RegisteredRoom,
} from "@/lib/data/room-registration";
import { useRoomEvents } from "@/lib/rooms/physical-room-store";
import { useToday } from "@/lib/rooms/registration-store";
import { cn } from "@/lib/utils/cn";
import { Pagination } from "../reservations/pagination";
import { SelectMenu } from "../ui/select-menu";
import {
  BlockValue,
  ConditionPill,
  EditRoomModal,
  EventIcon,
  InventoryPill,
  OccupancyPill,
  RoomEventModal,
  currentBlock,
  roomHref,
} from "./physical-parts";
import { primaryButton } from "./room-parts";
import {
  Breadcrumb,
  Note,
  Pill,
  SummaryRows,
  cardClasses,
  linkClasses,
} from "./type-parts";

export type PhysicalRoomProps = {
  propertyId: string;
  room: RegisteredRoom;
  typeName: string;
  types?: { id: string; name: string }[];
};

function CardTitle({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div>
      <h2 className="text-base font-bold text-ink">{title}</h2>
      {description ? (
        <p className="mt-0.5 text-[13px] text-ink-muted">{description}</p>
      ) : null}
    </div>
  );
}

function StatusItem({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div>
      <p className="text-xs text-ink-muted">{label}</p>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

function BannerLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className={cn(linkClasses, "mt-1.5")}>
      {children}
      <ArrowRight className="size-3.5" aria-hidden="true" />
    </Link>
  );
}

function RoomBanner({ propertyId, room }: Omit<PhysicalRoomProps, "typeName">) {
  const today = useToday();
  const propertyHref = `/properties/${propertyId}`;
  const block = currentBlock(room, today);
  const stay = getRoomStay(room, today);
  if (room.retired)
    return (
      <Note tone="warning" title="Room retired">
        This room is permanently removed from future sale. Its record and
        history are retained.
      </Note>
    );
  if (block?.state === "active")
    return (
      <Note tone="danger" title="Not eligible for guest check-in">
        <p>
          An active {blockReasonShort[block.block.reason]} block prevents use of
          this room. Only the authorised {blockReasonShort[block.block.reason]}{" "}
          workflow can release it.
        </p>
        <BannerLink href={`${propertyHref}/maintenance`}>
          View maintenance issue
        </BannerLink>
      </Note>
    );
  if (room.occupied)
    return (
      <Note tone="info" title="Room is currently occupied">
        <p>
          Room assignment and checkout are managed through Front Desk; this page
          is the physical-room record.
        </p>
        {stay ? (
          <BannerLink href={`${propertyHref}/reservations/${stay.reference}`}>
            View active stay
          </BannerLink>
        ) : null}
      </Note>
    );
  if (room.housekeeping === "ready")
    return (
      <Note tone="success" title="Ready for assignment">
        This room is vacant, Ready and unblocked. Front Desk can assign it to an
        arriving guest.
      </Note>
    );
  return (
    <Note tone="info" title="Not ready for assignment">
      <p>
        Housekeeping must mark this room Ready before Front Desk can assign it.
      </p>
      <BannerLink href={`${propertyHref}/housekeeping`}>
        View housekeeping
      </BannerLink>
    </Note>
  );
}

const conditionNotes = {
  ready: "Inspected and ready for the next assignment.",
  clean: "Clean does not mean Ready. Readiness is assessed in Housekeeping.",
  dirty: "Awaiting housekeeping turnover before inspection.",
  "not-assessed":
    "Housekeeping has not yet recorded a condition for this room.",
};

export function PhysicalRoomDetail({
  propertyId,
  room,
  typeName,
  types,
}: PhysicalRoomProps) {
  const today = useToday();
  const [editing, setEditing] = useState(false);
  const events = useRoomEvents(
    propertyId,
    room,
    today,
    types?.find((type) => type.id === room.originalTypeId)?.name ?? typeName,
  );
  const stay = getRoomStay(room, today);
  const maintenance = getRoomMaintenance(room, today);
  const block = currentBlock(room, today);
  const roomsHref = `/properties/${propertyId}/rooms`;
  const href = roomHref(propertyId, room.id);

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb
        separator="slash"
        items={[
          { label: "Rooms & Inventory", href: roomsHref },
          { label: "Physical rooms", href: `${roomsHref}/physical` },
          { label: `Room ${room.name}` },
        ]}
      />
      <header className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">Room {room.name}</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {typeName} · {roomFloor(room)} · Physical room record
          </p>
        </div>
        {room.retired ? null : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className={cn(primaryButton, "h-10 px-4 text-[13px]")}
          >
            <Pencil className="size-4" aria-hidden="true" />
            Edit room details
          </button>
        )}
      </header>

      <section
        aria-label="Room status"
        className={cn(cardClasses, "mt-6 flex flex-wrap items-center gap-6")}
      >
        <span className="flex size-12 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
          <BedDouble className="size-6" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="grid flex-1 grid-cols-2 gap-4 sm:grid-cols-4">
          <StatusItem label="Occupancy">
            <OccupancyPill room={room} />
          </StatusItem>
          <StatusItem label="Housekeeping">
            <ConditionPill room={room} />
          </StatusItem>
          <StatusItem label="Current block">
            <BlockValue room={room} today={today} pill />
          </StatusItem>
          <StatusItem label="Inventory record">
            <InventoryPill room={room} />
          </StatusItem>
        </div>
      </section>

      <div className="mt-4">
        <RoomBanner propertyId={propertyId} room={room} />
      </div>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">
        <section className={cardClasses}>
          <CardTitle title="Room information" />
          <SummaryRows
            className="mt-2"
            rows={[
              { label: "Internal identifier", value: room.name },
              { label: "Room type", value: typeName },
              { label: "Floor", value: roomFloor(room) },
              { label: "Location", value: roomLocation(room) },
              { label: "Internal note", value: roomNote(room) },
            ]}
          />
        </section>

        {maintenance && block?.state === "active" ? (
          <section className={cardClasses}>
            <CardTitle title="Current maintenance" />
            <div className="mt-4 flex items-center justify-between gap-3">
              <p className="text-[15px] font-bold text-ink">
                {maintenance.title}
              </p>
              <Pill tone="amber">{maintenance.status}</Pill>
            </div>
            <SummaryRows
              className="mt-2"
              rows={[
                { label: "Issue reference", value: maintenance.reference },
                { label: "Block began", value: maintenance.began },
                {
                  label: "Expected resolution",
                  value: maintenance.expected,
                },
              ]}
            />
          </section>
        ) : (
          <section className={cardClasses}>
            <CardTitle title="Current stay" />
            {stay ? (
              <>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <p className="text-[15px] font-bold text-ink">{stay.guest}</p>
                  <Pill tone="blue">In-house</Pill>
                </div>
                <SummaryRows
                  className="mt-2"
                  rows={[
                    { label: "Reservation", value: stay.reference },
                    {
                      label: "Actual check-in",
                      value: eventStamp(stay.checkIn),
                    },
                    {
                      label: "Expected check-out",
                      value: eventStamp(stay.checkOut),
                    },
                  ]}
                />
              </>
            ) : (
              <p className="mt-4 rounded-lg bg-canvas px-3.5 py-6 text-center text-[13px] text-ink-muted">
                {room.retired
                  ? "Retired rooms cannot receive new stays."
                  : "No active stay. Assignment is managed through Front Desk."}
              </p>
            )}
          </section>
        )}

        <section className={cardClasses}>
          <div className="flex items-start justify-between gap-3">
            <CardTitle
              title="Housekeeping"
              description="Latest recorded room condition."
            />
            <ConditionPill room={room} />
          </div>
          <SummaryRows
            className="mt-2"
            rows={[
              {
                label: "Last marked",
                value: lastConditionTime(room, today),
              },
              {
                label: "Maintenance blocker",
                value:
                  block?.state === "active" ? (
                    <Pill tone="red">Active</Pill>
                  ) : (
                    "None"
                  ),
              },
            ]}
          />
          <p className="mt-2 rounded-lg bg-canvas px-3.5 py-3 text-xs text-ink-muted">
            {room.occupied
              ? "Last recorded condition. An occupied room is not ready for a new assignment."
              : conditionNotes[room.housekeeping]}
          </p>
          <Link
            href={`/properties/${propertyId}/housekeeping`}
            className={cn(linkClasses, "mt-4")}
          >
            View housekeeping
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </section>

        <section className={cardClasses}>
          <CardTitle title="Recent activity" />
          <ol className="mt-4 flex flex-col gap-4">
            {events.slice(0, 3).map((event, index, list) => (
              <li key={event.id} className="relative flex gap-3">
                <span className="relative flex w-2.5 shrink-0 flex-col items-center self-stretch">
                  <span
                    aria-hidden="true"
                    className="mt-1.5 size-2.5 rounded-full bg-brand-500"
                  />
                  {index < list.length - 1 ? (
                    <span
                      aria-hidden="true"
                      className="absolute top-5 -bottom-5 w-px bg-line"
                    />
                  ) : null}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold text-ink">
                    {event.title}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {event.summary}
                  </p>
                </div>
                <p className="shrink-0 text-xs text-ink-muted">
                  {eventStamp(event.at)}
                </p>
              </li>
            ))}
          </ol>
          <Link href={`${href}/history`} className={cn(linkClasses, "mt-4")}>
            View room history
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </section>
      </div>

      {editing ? (
        <EditRoomModal
          propertyId={propertyId}
          room={room}
          typeName={typeName}
          onClose={() => setEditing(false)}
        />
      ) : null}
    </div>
  );
}

const historyPageSize = 8;

const kindOptions = [
  { value: "all", label: "All event types" },
  ...(Object.keys(eventKindLabels) as RoomEvent["kind"][]).map((value) => ({
    value,
    label: eventKindLabels[value],
  })),
];

const rangeOptions = [
  { value: "all", label: "Date range" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
];

const historyColumns = ["Activity", "Performed by", "Date", "Time", "Action"];

export function PhysicalRoomHistory({
  propertyId,
  room,
  typeName,
  types,
}: PhysicalRoomProps) {
  const today = useToday();
  const events = useRoomEvents(
    propertyId,
    room,
    today,
    types?.find((type) => type.id === room.originalTypeId)?.name ?? typeName,
  );
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("all");
  const [range, setRange] = useState("all");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<RoomEvent | null>(null);
  const roomsHref = `/properties/${propertyId}/rooms`;
  const href = roomHref(propertyId, room.id);

  const query = search.trim().toLowerCase();
  const cutoff =
    range === "all" || !today
      ? null
      : new Date(
          new Date(`${today}T00:00:00`).getTime() -
            Number(range) * 24 * 60 * 60 * 1000,
        ).toISOString();
  const filtered = events.filter(
    (event) =>
      (kind === "all" || event.kind === kind) &&
      (!cutoff || event.at >= cutoff) &&
      (!query ||
        event.title.toLowerCase().includes(query) ||
        event.summary.toLowerCase().includes(query) ||
        event.by.toLowerCase().includes(query)),
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / historyPageSize));
  const current = Math.min(page, pageCount);
  const visible = filtered.slice(
    (current - 1) * historyPageSize,
    current * historyPageSize,
  );
  const filter = (set: (value: string) => void) => (value: string) => {
    set(value);
    setPage(1);
  };

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb
        separator="slash"
        items={[
          { label: "Rooms & Inventory", href: roomsHref },
          { label: "Physical rooms", href: `${roomsHref}/physical` },
          { label: `Room ${room.name}`, href },
          { label: "History" },
        ]}
      />
      <header className="mt-2">
        <h1 className="text-heading font-bold text-ink">
          Room {room.name} — Activity history
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          View the recorded changes and operational events for this physical
          room.
        </p>
      </header>

      <section className={cn(cardClasses, "mt-6")}>
        <CardTitle
          title="Room activity"
          description="Shared activity events across inventory, Front Desk, Housekeeping and Maintenance."
        />
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <label className="flex h-10 w-full items-center gap-2 rounded-lg border border-line bg-surface px-3 transition-colors focus-within:border-brand-500 sm:w-[300px]">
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
              placeholder="Search activity or performed by"
              aria-label="Search activity or performed by"
              className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-muted [&::-webkit-search-cancel-button]:hidden"
            />
          </label>
          <SelectMenu
            label="Event type"
            value={kind}
            options={kindOptions}
            onChange={filter(setKind)}
            className="w-full sm:w-[180px]"
          />
          <SelectMenu
            label="Date range"
            value={range}
            options={rangeOptions}
            onChange={filter(setRange)}
            className="w-full sm:w-[160px]"
          />
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[13px]">
            <thead>
              <tr className="bg-canvas text-xs text-ink-muted">
                {historyColumns.map((column, index) => (
                  <th
                    key={column}
                    scope="col"
                    className={cn(
                      "px-3 py-2.5 font-semibold",
                      index === 0 && "rounded-l-lg",
                      index === historyColumns.length - 1 &&
                        "rounded-r-lg text-right",
                    )}
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((event) => (
                <tr
                  key={event.id}
                  className="border-b border-line last:border-b-0"
                >
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-3">
                      <EventIcon icon={event.icon} />
                      <div className="min-w-0">
                        <p className="font-semibold text-ink">{event.title}</p>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {event.summary}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <p className="text-ink">{event.by}</p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {event.role}
                    </p>
                  </td>
                  <td className="px-3 py-3 text-ink">{eventDate(event.at)}</td>
                  <td className="px-3 py-3 text-ink">{eventTime(event.at)}</td>
                  <td className="px-3 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setOpen(event)}
                      aria-label={`View ${event.title}`}
                      className={linkClasses}
                    >
                      View
                      <ChevronRight className="size-3.5" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={historyColumns.length}
                    className="px-3 py-10 text-center text-[13px] text-ink-muted"
                  >
                    No activity matches your search or filters.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-ink-muted">
            {filtered.length === 0
              ? "Showing 0 activities"
              : `Showing ${(current - 1) * historyPageSize + 1}–${(current - 1) * historyPageSize + visible.length} of ${filtered.length} ${filtered.length === 1 ? "activity" : "activities"}`}
          </p>
          <Pagination page={current} pageCount={pageCount} onChange={setPage} />
        </div>
      </section>

      {open ? (
        <RoomEventModal
          event={open}
          roomName={room.name}
          detailsHref={href}
          onClose={() => setOpen(null)}
        />
      ) : null}
    </div>
  );
}
