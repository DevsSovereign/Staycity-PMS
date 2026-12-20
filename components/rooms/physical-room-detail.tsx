"use client";

import { useState, type ReactNode } from "react";
import {
  ArrowRight,
  BedDouble,
  ChevronRight,
  LoaderCircle,
  Pencil,
  Search,
} from "lucide-react";
import Link from "next/link";
import type { Activity, Space } from "@/lib/api/inventory";
import { humanize } from "@/lib/api/labels";
import {
  isOccupiedSpace,
  isRetiredSpace,
  useActivities,
  useToday,
} from "@/lib/rooms/inventory";
import {
  floorLabel,
  longDayLabel,
  longStamp,
  shiftDay,
  shortStamp,
  stampDate,
  timeLabel,
} from "@/lib/rooms/format";
import { cn } from "@/lib/utils/cn";
import { Pagination } from "../reservations/pagination";
import { LoadError } from "../ui/load-error";
import { SelectMenu } from "../ui/select-menu";
import {
  BlockValue,
  ConditionPill,
  EditRoomModal,
  EventIcon,
  InventoryPill,
  OccupancyPill,
  activityBy,
  roomHref,
  spaceBlock,
} from "./physical-parts";
import { primaryButton } from "./room-parts";
import {
  ActivityDetailsModal,
  Breadcrumb,
  Note,
  Pill,
  SummaryRows,
  cardClasses,
  linkClasses,
} from "./type-parts";
import { useWorkspace } from "@/components/workspace/workspace-provider";

export type RoomType = { id: string; name: string; status?: string };

export type PhysicalRoomProps = {
  propertyId: string;
  room: Space;
  typeName: string;
  types: RoomType[];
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

function RoomBanner({ propertyId, room }: { propertyId: string; room: Space }) {
  const propertyHref = `/properties/${propertyId}`;
  const block = spaceBlock(room);
  const stay = room.currentStay;
  if (isRetiredSpace(room))
    return (
      <Note tone="warning" title="Room retired">
        This room is permanently removed from future sale. Its record and
        history are retained.
      </Note>
    );
  if (block?.state === "active")
    return (
      <Note tone="danger" title="Not eligible for guest check-in">
        <p>An active block prevents use of this room: {block.block.reason}.</p>
        <BannerLink href={`${propertyHref}/maintenance`}>
          View maintenance
        </BannerLink>
      </Note>
    );
  if (isOccupiedSpace(room))
    return (
      <Note tone="info" title="Room is currently occupied">
        <p>
          Room assignment and checkout are managed through Front Desk; this page
          is the physical-room record.
        </p>
        {stay?.reservationId ? (
          <BannerLink
            href={`${propertyHref}/reservations/${encodeURIComponent(stay.reservationId)}`}
          >
            View active stay
          </BannerLink>
        ) : null}
      </Note>
    );
  if (room.condition === "READY")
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

const conditionNotes: Record<string, string> = {
  READY: "Inspected and ready for the next assignment.",
  CLEAN: "Clean does not mean Ready. Readiness is assessed in Housekeeping.",
  DIRTY: "Awaiting housekeeping turnover before inspection.",
  NOT_ASSESSED: "Housekeeping has not yet recorded a condition for this room.",
};

export function PhysicalRoomDetail({
  propertyId,
  room,
  typeName,
}: PhysicalRoomProps) {
  const { can } = useWorkspace();
  const [editing, setEditing] = useState(false);
  const activity = useActivities({
    relatedRecordType: "SPACE",
    relatedRecordId: room.id,
    sort: "desc",
    page: 1,
    pageSize: 3,
  });
  const stay = room.currentStay;
  const block = spaceBlock(room);
  const retired = isRetiredSpace(room);
  const occupied = isOccupiedSpace(room);
  const roomsHref = `/properties/${propertyId}/rooms`;
  const href = roomHref(propertyId, room.id);
  const location = [room.building, room.locationNote]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb
        separator="slash"
        items={[
          { label: "Rooms & Inventory", href: roomsHref },
          { label: "Physical rooms", href: `${roomsHref}/physical` },
          { label: `Room ${room.identifier}` },
        ]}
      />
      <header className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">
            Room {room.identifier}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {typeName} · {floorLabel(room.floor)} · Physical room record
          </p>
        </div>
        {retired || !can("inventory.write") ? null : (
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
            <OccupancyPill space={room} />
          </StatusItem>
          <StatusItem label="Housekeeping">
            <ConditionPill space={room} />
          </StatusItem>
          <StatusItem label="Current block">
            <BlockValue space={room} pill />
          </StatusItem>
          <StatusItem label="Inventory record">
            <InventoryPill space={room} />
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
              { label: "Internal identifier", value: room.identifier },
              { label: "Room type", value: typeName },
              { label: "Floor", value: floorLabel(room.floor) },
              { label: "Location", value: location || "—" },
              { label: "Internal note", value: room.internalNotes || "—" },
              ...(retired && room.retirementReason
                ? [{ label: "Retirement reason", value: room.retirementReason }]
                : []),
            ]}
          />
        </section>

        {block ? (
          <section className={cardClasses}>
            <CardTitle title="Current block" />
            <div className="mt-4 flex items-center justify-between gap-3">
              <p className="text-[15px] font-bold text-ink">
                {block.block.reason}
              </p>
              <Pill tone={block.state === "active" ? "red" : "amber"}>
                {humanize(block.block.status)}
              </Pill>
            </div>
            <SummaryRows
              className="mt-2"
              rows={[
                ...(block.block.reference
                  ? [{ label: "Reference", value: block.block.reference }]
                  : []),
                {
                  label: "Block begins",
                  value: longDayLabel(block.block.startDate),
                },
                {
                  label: "Expected release",
                  value: block.block.expectedEndDate
                    ? longDayLabel(block.block.expectedEndDate)
                    : "Until released",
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
                  <p className="text-[15px] font-bold text-ink">
                    {stay.guestName ?? "—"}
                  </p>
                  <Pill tone="blue">In-house</Pill>
                </div>
                <SummaryRows
                  className="mt-2"
                  rows={[
                    ...(stay.reference
                      ? [{ label: "Reservation", value: stay.reference }]
                      : []),
                    {
                      label: "Check-in",
                      value: longDayLabel(stay.checkInDate),
                    },
                    {
                      label: "Expected check-out",
                      value: longDayLabel(stay.checkOutDate),
                    },
                  ]}
                />
              </>
            ) : (
              <p className="mt-4 rounded-lg bg-canvas px-3.5 py-6 text-center text-[13px] text-ink-muted">
                {retired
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
            <ConditionPill space={room} />
          </div>
          <SummaryRows
            className="mt-2"
            rows={[
              ...(room.conditionUpdatedAt
                ? [
                    {
                      label: "Last marked",
                      value: longStamp(room.conditionUpdatedAt),
                    },
                  ]
                : []),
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
            {occupied
              ? "Last recorded condition. An occupied room is not ready for a new assignment."
              : conditionNotes[room.condition]}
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
          {activity.error ? (
            <LoadError
              error={activity.error}
              onRetry={() => activity.refetch()}
              retrying={activity.isFetching}
              className="py-8"
            />
          ) : activity.isPending ? (
            <div className="flex justify-center py-8">
              <LoaderCircle
                className="size-5 animate-spin text-brand-500"
                aria-label="Loading"
              />
            </div>
          ) : activity.data.items.length === 0 ? (
            <p className="mt-4 rounded-lg bg-canvas px-3.5 py-6 text-center text-[13px] text-ink-muted">
              No activity has been recorded for this room yet.
            </p>
          ) : (
            <ol className="mt-4 flex flex-col gap-4">
              {activity.data.items.map((event, index, list) => (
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
                    {event.description ? (
                      <p className="mt-0.5 text-xs text-ink-muted">
                        {event.description}
                      </p>
                    ) : null}
                  </div>
                  <p className="shrink-0 text-xs text-ink-muted">
                    {shortStamp(event.occurredAt)}
                  </p>
                </li>
              ))}
            </ol>
          )}
          <Link href={`${href}/history`} className={cn(linkClasses, "mt-4")}>
            View room history
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </section>
      </div>

      {editing ? (
        <EditRoomModal
          space={room}
          typeName={typeName}
          onClose={() => setEditing(false)}
        />
      ) : null}
    </div>
  );
}

const historyPageSize = 8;

const moduleOptions = [
  { value: "all", label: "All event types" },
  ...["INVENTORY", "FRONT_DESK", "HOUSEKEEPING", "MAINTENANCE"].map(
    (value) => ({ value, label: humanize(value) }),
  ),
];

const rangeOptions = [
  { value: "all", label: "Date range" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
];

const historyColumns = ["Activity", "Performed by", "Date", "Time", "Action"];

export function PhysicalRoomHistory({ propertyId, room }: PhysicalRoomProps) {
  const today = useToday();
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("all");
  const [range, setRange] = useState("all");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<Activity | null>(null);
  const roomsHref = `/properties/${propertyId}/rooms`;
  const href = roomHref(propertyId, room.id);
  const term = search.trim();
  const filtered = Boolean(term) || kind !== "all" || range !== "all";

  const history = useActivities({
    relatedRecordType: "SPACE",
    relatedRecordId: room.id,
    sort: "desc",
    module: kind === "all" ? undefined : kind,
    from:
      range === "all" || !today ? undefined : shiftDay(today, -Number(range)),
    search: term || undefined,
    page,
    pageSize: historyPageSize,
  });

  const filter = (set: (value: string) => void) => (value: string) => {
    set(value);
    setPage(1);
  };
  const items = history.data?.items ?? [];
  const pagination = history.data?.pagination;
  const total = pagination?.total ?? 0;
  const pageCount = Math.max(1, pagination?.totalPages ?? 1);

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb
        separator="slash"
        items={[
          { label: "Rooms & Inventory", href: roomsHref },
          { label: "Physical rooms", href: `${roomsHref}/physical` },
          { label: `Room ${room.identifier}`, href },
          { label: "History" },
        ]}
      />
      <header className="mt-2">
        <h1 className="text-heading font-bold text-ink">
          Room {room.identifier} — Activity history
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
              placeholder="Search activity"
              aria-label="Search activity"
              className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-muted [&::-webkit-search-cancel-button]:hidden"
            />
          </label>
          <SelectMenu
            label="Event type"
            value={kind}
            options={moduleOptions}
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

        {history.error ? (
          <LoadError
            error={history.error}
            onRetry={() => history.refetch()}
            retrying={history.isFetching}
          />
        ) : history.isPending ? (
          <div className="flex justify-center py-16">
            <LoaderCircle
              className="size-6 animate-spin text-brand-500"
              aria-label="Loading"
            />
          </div>
        ) : (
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
                {items.map((event) => (
                  <tr
                    key={event.id}
                    className="border-b border-line last:border-b-0"
                  >
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        <EventIcon activity={event} />
                        <div className="min-w-0">
                          <p className="font-semibold text-ink">
                            {event.title}
                          </p>
                          {event.description ? (
                            <p className="mt-0.5 text-xs text-ink-muted">
                              {event.description}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <p className="text-ink">{activityBy(event)}</p>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        {humanize(event.module)}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-ink">
                      {stampDate(event.occurredAt)}
                    </td>
                    <td className="px-3 py-3 text-ink">
                      {timeLabel(event.occurredAt)}
                    </td>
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
                {items.length === 0 ? (
                  <tr>
                    <td
                      colSpan={historyColumns.length}
                      className="px-3 py-10 text-center text-[13px] text-ink-muted"
                    >
                      {filtered
                        ? "No activity matches your search or filters."
                        : "No activity has been recorded for this room yet."}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        )}

        {history.data ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-ink-muted">
              {total === 0
                ? "Showing 0 activities"
                : `Showing ${(page - 1) * historyPageSize + 1}–${(page - 1) * historyPageSize + items.length} of ${total} ${total === 1 ? "activity" : "activities"}`}
            </p>
            {pageCount > 1 ? (
              <Pagination
                page={page}
                pageCount={pageCount}
                onChange={setPage}
              />
            ) : null}
          </div>
        ) : null}
      </section>

      {open ? (
        <ActivityDetailsModal activity={open} onClose={() => setOpen(null)} />
      ) : null}
    </div>
  );
}
