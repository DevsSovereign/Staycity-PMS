"use client";

import { useState } from "react";
import {
  Archive,
  BedDouble,
  Building2,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Lock,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  blockReasonShort,
  blockState,
  compareRoomNames,
  housekeepingLabels,
  type ApprovedRoomType,
  type HousekeepingState,
} from "@/lib/data/room-registration";
import { formatNaira } from "@/lib/data/room-rates";
import {
  bedConfiguration,
  floorLabel,
  guestCapacity,
  type ActivityKind,
  type RoomTypeActivity,
  type RoomTypeDetails,
} from "@/lib/data/room-type-details";
import { useToday } from "@/lib/rooms/registration-store";
import {
  useRoomTypeActivity,
  useRoomTypeDetails,
  useSaveNotice,
} from "@/lib/rooms/room-type-store";
import { cn } from "@/lib/utils/cn";
import { parseDateKey } from "@/lib/utils/dates";
import { Menu, menuItemClasses } from "../ui/menu";
import { SelectMenu } from "../ui/select-menu";
import { focusRing } from "../maintenance/maintenance-parts";
import {
  AssessRoomsModal,
  requirementTones,
  useActivation,
  type RequirementStatus,
} from "./activate-room-type";
import { comingSoon } from "./rates-restrictions";
import { primaryButton } from "./room-parts";
import { useDispositions } from "./rooms-operations";
import {
  ActivityDetailsModal,
  ActivityRow,
  Breadcrumb,
  BulletList,
  CheckChips,
  GalleryModal,
  Note,
  PhotoCard,
  Pill,
  TypePhoto,
  cardClasses,
  linkClasses,
  smallOutlineButton,
  type PillTone,
} from "./type-parts";

type TabKey = "overview" | "rooms" | "amenities" | "activity";

type DetailProps = {
  propertyId: string;
  roomType: ApprovedRoomType;
};

const conditionTones: Record<HousekeepingState, PillTone> = {
  ready: "green",
  clean: "blue",
  dirty: "amber",
  "not-assessed": "gray",
};

function InfoBox({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg bg-canvas px-3 py-2.5">
      <Icon
        className="mt-0.5 size-4 shrink-0 text-ink-muted"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <div className="min-w-0">
        <p className="text-[11px] text-ink-muted">{label}</p>
        <p className="mt-0.5 text-[13px] font-semibold text-ink">{value}</p>
      </div>
    </div>
  );
}

function MenuEntry({
  icon: Icon,
  title,
  description,
  danger,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  danger?: boolean;
}) {
  return (
    <>
      <Icon
        className={cn(
          "mt-0.5 size-4 shrink-0 self-start",
          danger ? "text-danger" : "text-ink-muted",
        )}
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <span className="min-w-0">
        <span
          className={cn(
            "block text-[13px] font-semibold",
            danger ? "text-danger" : "text-brand-600",
          )}
        >
          {title}
        </span>
        <span className="block text-xs text-ink-muted">{description}</span>
      </span>
    </>
  );
}

export function RoomTypeDetail({ propertyId, roomType }: DetailProps) {
  const searchParams = useSearchParams();
  const details = useRoomTypeDetails(propertyId, roomType);
  const notice = useSaveNotice(propertyId, roomType.id);
  const items = useDispositions(propertyId).filter(
    (item) => item.room.roomTypeId === roomType.id,
  );
  const [gallery, setGallery] = useState<number | null>(null);
  const [openActivity, setOpenActivity] = useState<RoomTypeActivity | null>(
    null,
  );

  const requested = searchParams.get("tab");
  const tab: TabKey =
    requested === "rooms" ||
    requested === "amenities" ||
    requested === "activity"
      ? requested
      : "overview";
  const showNotice = searchParams.get("saved") === "1" && notice;
  const roomsHref = `/properties/${propertyId}/rooms`;
  const typeHref = `${roomsHref}/types/${roomType.id}`;
  const tabs: { key: TabKey; label: string }[] = [
    { key: "overview", label: "Overview" },
    { key: "rooms", label: `Physical rooms (${items.length})` },
    { key: "amenities", label: "Amenities & Images" },
    { key: "activity", label: "Activity" },
  ];

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb
        items={[
          { label: "Rooms & Inventory", href: roomsHref },
          { label: "Room types", href: `${roomsHref}/types` },
          { label: details.name },
        ]}
      />
      <header className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">{details.name}</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {details.accommodationType}
          </p>
        </div>
        {details.status === "draft" ? (
          <Link
            href={`${typeHref}/register`}
            className={cn(primaryButton, "h-10 px-4 text-[13px]")}
          >
            <Plus className="size-4" aria-hidden="true" />
            Register rooms
          </Link>
        ) : (
          <div className="flex items-center gap-3">
            <Menu
              align="end"
              triggerClassName={(open) =>
                cn(
                  "inline-flex h-10 items-center rounded-lg border bg-surface px-4 text-[13px] font-semibold text-brand-600 transition-colors hover:bg-brand-50",
                  open ? "border-brand-500" : "border-line-strong",
                  focusRing,
                )
              }
              trigger="More actions"
              panelClassName="w-[290px] p-1.5"
            >
              {(close) => (
                <>
                  <Link
                    role="menuitem"
                    href={`${typeHref}/edit`}
                    onClick={close}
                    className={cn(menuItemClasses, "items-start")}
                  >
                    <MenuEntry
                      icon={Pencil}
                      title="Edit room type"
                      description="Update public information and photos"
                    />
                  </Link>
                  <Link
                    role="menuitem"
                    href={`${typeHref}/register`}
                    onClick={close}
                    className={cn(menuItemClasses, "items-start")}
                  >
                    <MenuEntry
                      icon={Plus}
                      title="Add physical rooms"
                      description="Register actual rooms under this type"
                    />
                  </Link>
                  <Link
                    role="menuitem"
                    href={`${roomsHref}/rates`}
                    onClick={close}
                    className={cn(menuItemClasses, "items-start")}
                  >
                    <MenuEntry
                      icon={SlidersHorizontal}
                      title="Rates & restrictions"
                      description="Configure rate and booking rules"
                    />
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      close();
                      comingSoon("Stop selling");
                    }}
                    className={cn(menuItemClasses, "items-start")}
                  >
                    <MenuEntry
                      icon={Lock}
                      title="Stop selling"
                      description="Pause new bookings by channel/date"
                    />
                  </button>
                  <Link
                    role="menuitem"
                    href={`${typeHref}/retire`}
                    onClick={close}
                    className={cn(menuItemClasses, "items-start")}
                  >
                    <MenuEntry
                      icon={Archive}
                      title="Retire room type"
                      description="Protect commitments and retain history"
                      danger
                    />
                  </Link>
                </>
              )}
            </Menu>
            <Link
              href={`${typeHref}/edit`}
              className={cn(primaryButton, "h-10 px-4 text-[13px]")}
            >
              <Pencil className="size-4" aria-hidden="true" />
              Edit room type
            </Link>
          </div>
        )}
      </header>

      <section className="mt-5 flex flex-col gap-5 rounded-xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:p-5">
        <button
          type="button"
          onClick={() => details.photos.length && setGallery(0)}
          aria-label={`Open ${details.name} photos`}
          className={cn("shrink-0 overflow-hidden rounded-lg", focusRing)}
        >
          <TypePhoto
            photo={details.photos[0]}
            sizes="240px"
            priority
            className="aspect-[4/3] w-full sm:w-[230px]"
          />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-bold text-ink">{details.name}</h2>
            <Pill
              tone={
                details.status === "active"
                  ? "green"
                  : details.status === "draft"
                    ? "amber"
                    : "gray"
              }
            >
              {details.status === "active"
                ? "Active"
                : details.status === "draft"
                  ? "Setup incomplete"
                  : "Inactive"}
            </Pill>
          </div>
          <p className="mt-1 text-[13px] text-ink-muted">
            {details.description}
          </p>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
            <InfoBox
              icon={UserRound}
              label="Guest capacity"
              value={guestCapacity(details)}
            />
            <InfoBox
              icon={BedDouble}
              label="Bed configuration"
              value={bedConfiguration(details)}
            />
            <InfoBox
              icon={Building2}
              label="Physical rooms"
              value={`${items.length} registered`}
            />
          </div>
        </div>
      </section>

      <nav
        aria-label="Room type sections"
        className="mt-5 flex gap-6 overflow-x-auto border-b border-line"
      >
        {tabs.map((item) => (
          <Link
            key={item.key}
            href={
              item.key === "overview" ? typeHref : `${typeHref}?tab=${item.key}`
            }
            scroll={false}
            aria-current={tab === item.key ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-0.5 pb-2.5 text-[13px] font-semibold whitespace-nowrap transition-colors",
              tab === item.key
                ? "border-brand-500 text-brand-600"
                : "border-transparent text-ink-muted hover:text-ink",
              focusRing,
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {showNotice ? (
        <Note tone="success" title="Changes saved" className="mt-5">
          {notice}
        </Note>
      ) : null}

      <div className="mt-5">
        {tab === "overview" ? (
          <OverviewTab
            details={details}
            items={items}
            propertyId={propertyId}
            roomType={roomType}
            onOpenActivity={setOpenActivity}
          />
        ) : tab === "rooms" ? (
          <RoomsTab
            items={items}
            propertyId={propertyId}
            roomType={{ ...roomType, name: details.name }}
          />
        ) : tab === "amenities" ? (
          <AmenitiesTab
            details={details}
            propertyId={propertyId}
            onOpenGallery={setGallery}
          />
        ) : (
          <ActivityTab
            propertyId={propertyId}
            roomType={roomType}
            onOpenActivity={setOpenActivity}
          />
        )}
      </div>

      {gallery !== null ? (
        <GalleryModal
          name={details.name}
          photos={details.photos}
          start={gallery}
          onClose={() => setGallery(null)}
        />
      ) : null}
      {openActivity ? (
        <ActivityDetailsModal
          activity={openActivity}
          onClose={() => setOpenActivity(null)}
        />
      ) : null}
    </div>
  );
}

type Items = ReturnType<typeof useDispositions>;

function OverviewTab({
  details,
  items,
  propertyId,
  roomType,
  onOpenActivity,
}: {
  details: RoomTypeDetails;
  items: Items;
  propertyId: string;
  roomType: ApprovedRoomType;
  onOpenActivity: (activity: RoomTypeActivity) => void;
}) {
  const activity = useRoomTypeActivity(propertyId, roomType);
  const latest = activity[0];
  const count = (key: string) =>
    items.filter((item) => item.disposition === key).length;
  const occupied = count("occupied");
  const summary = [
    { label: "Registered", value: String(items.length) },
    { label: "Occupied", value: String(occupied) },
    { label: "Vacant · Ready", value: String(count("ready")) },
    {
      label: "Vacant · Not Ready",
      value: String(count("dirty") + count("clean")),
    },
    { label: "Vacant · Blocked", value: String(count("blocked")) },
    {
      label: "Current occupancy",
      value: items.length
        ? `${Math.round((occupied / items.length) * 100)}%`
        : "—",
    },
  ];
  const typeHref = `/properties/${propertyId}/rooms/types/${roomType.id}`;
  const info = [
    { label: "Public name", value: details.name },
    { label: "Description", value: details.description },
    { label: "Accommodation type", value: details.accommodationType },
    { label: "Maximum adults", value: String(details.maxAdults) },
    { label: "Maximum children", value: String(details.maxChildren) },
    { label: "Bed configuration", value: bedConfiguration(details) },
  ];

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex flex-col gap-5">
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">Room Type Information</h2>
          <dl className="mt-3">
            {info.map((row) => (
              <div
                key={row.label}
                className="grid grid-cols-[minmax(0,180px)_minmax(0,1fr)] gap-4 py-3 text-[13px]"
              >
                <dt className="text-ink-muted">{row.label}</dt>
                <dd className="text-right font-semibold text-ink">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-2 border-t border-line pt-4">
            <h3 className="text-sm font-bold text-ink">Amenities</h3>
            <CheckChips items={details.amenities} />
          </div>
          <div className="mt-4 border-t border-line pt-4">
            <h3 className="text-sm font-bold text-ink">Included services</h3>
            <CheckChips items={details.services} />
          </div>
          <div className="mt-4 border-t border-line pt-4">
            <h3 className="text-sm font-bold text-ink">Accommodation rules</h3>
            <BulletList items={details.rules} />
          </div>
        </section>

        <section className={cardClasses}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-ink">Recent activity</h2>
            <Link
              href={`${typeHref}?tab=activity`}
              className={smallOutlineButton}
            >
              View activity
            </Link>
          </div>
          {latest ? (
            <ul className="mt-1">
              <ActivityRow
                activity={latest}
                onOpen={() => onOpenActivity(latest)}
              />
            </ul>
          ) : null}
        </section>
      </div>

      <div className="flex flex-col gap-5">
        <section className="rounded-xl border border-brand-500/15 bg-brand-50/70 p-4 sm:p-5">
          <h2 className="text-lg font-bold text-ink">Room Type Summary</h2>
          <dl className="mt-4 grid grid-cols-2 gap-2.5">
            {summary.map((tile) => (
              <div
                key={tile.label}
                className="flex flex-col-reverse rounded-lg border border-line bg-surface px-3 py-3"
              >
                <dt className="mt-1 text-[11px] text-ink-muted">
                  {tile.label}
                </dt>
                <dd className="text-xl leading-none font-bold text-ink">
                  {tile.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {details.status === "draft" ? (
          <ActivationCard propertyId={propertyId} roomType={roomType} />
        ) : (
          <section className={cardClasses}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-ink">Rates &amp; sales</h2>
              <Link
                href={`/properties/${propertyId}/rooms/rates`}
                className={smallOutlineButton}
              >
                View rates
              </Link>
            </div>
            <dl className="mt-2 divide-y divide-line">
              <div className="flex items-center justify-between gap-4 py-3 text-[13px]">
                <dt className="text-ink-muted">Standard nightly rate</dt>
                <dd className="font-semibold text-ink">
                  {formatNaira(details.nightlyRate)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3 text-[13px]">
                <dt className="text-ink-muted">Direct sales</dt>
                <dd>
                  <Pill tone="green">Open</Pill>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 pt-3 text-[13px]">
                <dt className="text-ink-muted">Marketplace sales</dt>
                <dd>
                  <Pill tone="green">Open</Pill>
                </dd>
              </div>
            </dl>
          </section>
        )}
      </div>
    </div>
  );
}

function ActivationCard({
  propertyId,
  roomType,
}: {
  propertyId: string;
  roomType: ApprovedRoomType;
}) {
  const activation = useActivation(propertyId, roomType);
  const [assessing, setAssessing] = useState(false);
  const typeHref = `/properties/${propertyId}/rooms/types/${roomType.id}`;
  const pending = activation.rooms.filter(
    (room) => room.housekeeping === "not-assessed",
  );
  const rows: { label: string; status: RequirementStatus | "Draft" }[] = [
    { label: "Listing information", status: activation.listing },
    { label: "Physical registration", status: activation.registration },
    { label: "Room assessment", status: activation.assessment },
    { label: "Offer status", status: "Draft" },
  ];

  return (
    <section className={cardClasses}>
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg font-bold text-ink">Activation requirements</h2>
        {activation.registration !== "Complete" ? (
          <Link href={`${typeHref}/register`} className={smallOutlineButton}>
            Register rooms
          </Link>
        ) : pending.length ? (
          <button
            type="button"
            onClick={() => setAssessing(true)}
            className={smallOutlineButton}
          >
            Record assessment
          </button>
        ) : activation.listing !== "Complete" ? (
          <Link href={`${typeHref}/edit`} className={smallOutlineButton}>
            Complete listing
          </Link>
        ) : (
          <Link
            href={`${typeHref}/activate`}
            className={cn(primaryButton, "h-9 px-3.5 text-[13px]")}
          >
            Activate
          </Link>
        )}
      </div>
      <dl className="mt-2 divide-y divide-line">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-4 py-3 text-[13px] last:pb-0"
          >
            <dt className="text-ink-muted">{row.label}</dt>
            <dd>
              <Pill
                tone={
                  row.status === "Draft" ? "gray" : requirementTones[row.status]
                }
              >
                {row.status}
              </Pill>
            </dd>
          </div>
        ))}
      </dl>
      {assessing ? (
        <AssessRoomsModal
          propertyId={propertyId}
          rooms={pending}
          onClose={() => setAssessing(false)}
        />
      ) : null}
    </section>
  );
}

const pageSize = 6;

const occupancyOptions = [
  { value: "all", label: "All occupancy" },
  { value: "occupied", label: "Occupied" },
  { value: "vacant", label: "Vacant" },
];

const conditionOptions = [
  { value: "all", label: "All conditions" },
  { value: "ready", label: "Ready" },
  { value: "clean", label: "Clean" },
  { value: "dirty", label: "Dirty" },
  { value: "not-assessed", label: "Not assessed" },
];

const blockOptions = [
  { value: "all", label: "All blocks" },
  { value: "blocked", label: "Blocked" },
  { value: "none", label: "Not blocked" },
];

function RoomsTab({
  items,
  propertyId,
  roomType,
}: {
  items: Items;
  propertyId: string;
  roomType: ApprovedRoomType;
}) {
  const today = useToday();
  const [search, setSearch] = useState("");
  const [occupancy, setOccupancy] = useState("all");
  const [condition, setCondition] = useState("all");
  const [block, setBlock] = useState("all");
  const [page, setPage] = useState(1);
  const roomsHref = `/properties/${propertyId}/rooms`;

  const rows = [...items]
    .sort((a, b) => compareRoomNames(a.room.name, b.room.name))
    .map(({ room, disposition }) => {
      const currentBlock =
        room.block && blockState(room.block, today) !== "ended"
          ? room.block
          : null;
      return {
        room,
        occupied: disposition === "occupied",
        currentBlock,
      };
    });
  const query = search.trim().toLowerCase();
  const filtered = rows.filter(
    (row) =>
      (!query || row.room.name.toLowerCase().includes(query)) &&
      (occupancy === "all" || (occupancy === "occupied") === row.occupied) &&
      (condition === "all" || row.room.housekeeping === condition) &&
      (block === "all" || (block === "blocked") === Boolean(row.currentBlock)),
  );
  const pages = Math.max(Math.ceil(filtered.length / pageSize), 1);
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * pageSize, current * pageSize);
  const filter = (set: (value: string) => void) => (value: string) => {
    set(value);
    setPage(1);
  };

  if (!items.length) {
    return (
      <section
        className={cn(
          cardClasses,
          "flex flex-col items-center pt-10 text-center",
        )}
      >
        <BedDouble
          className="size-6 text-ink-muted"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <p className="mt-2 text-[13px] font-semibold text-ink">
          No physical rooms registered
        </p>
        <p className="mt-0.5 text-xs text-ink-muted">
          Register the physical rooms that will be sold under {roomType.name}.
        </p>
        <Link
          href={`${roomsHref}/types/${roomType.id}/register`}
          className={cn(
            primaryButton,
            "mt-5 h-11 w-full justify-start px-4 text-[13px]",
          )}
        >
          <Plus className="size-4" aria-hidden="true" />
          Add rooms
        </Link>
      </section>
    );
  }

  return (
    <section className={cardClasses}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink">Physical rooms</h2>
          <p className="mt-0.5 text-[13px] text-ink-muted">
            Manage registered rooms in this accommodation.
          </p>
        </div>
        <Link
          href={`${roomsHref}/types/${roomType.id}/register`}
          className={cn(primaryButton, "h-10 px-4 text-[13px]")}
        >
          <Plus className="size-4" aria-hidden="true" />
          Add rooms
        </Link>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <label className="flex h-9 w-full items-center gap-2 rounded-lg border border-line bg-surface px-3 transition-colors focus-within:border-brand-500 sm:w-[220px]">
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
          label="Occupancy"
          value={occupancy}
          options={occupancyOptions}
          onChange={filter(setOccupancy)}
          className="w-full sm:w-[160px]"
        />
        <SelectMenu
          label="Condition"
          value={condition}
          options={conditionOptions}
          onChange={filter(setCondition)}
          className="w-full sm:w-[160px]"
        />
        <SelectMenu
          label="Block"
          value={block}
          options={blockOptions}
          onChange={filter(setBlock)}
          className="w-full sm:w-[150px]"
        />
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-[13px]">
          <thead>
            <tr className="bg-canvas text-xs text-ink-muted">
              {[
                "Room",
                "Type",
                "Location",
                "Occupancy",
                "Last condition",
                "Current block",
                "Action",
              ].map((column, index, all) => (
                <th
                  key={column}
                  scope="col"
                  className={cn(
                    "px-3 py-2.5 font-semibold",
                    index === 0 && "rounded-l-lg",
                    index === all.length - 1 && "rounded-r-lg",
                  )}
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map(({ room, occupied, currentBlock }) => (
              <tr
                key={room.id}
                className="border-b border-line last:border-b-0"
              >
                <td className="px-3 py-3 font-semibold text-ink">
                  {room.name}
                </td>
                <td className="px-3 py-3 text-ink">{roomType.name}</td>
                <td className="px-3 py-3 text-ink">
                  {room.floor || floorLabel(room.name)}
                </td>
                <td className="px-3 py-3">
                  <Pill tone={occupied ? "blue" : "gray"}>
                    {occupied ? "Occupied" : "Vacant"}
                  </Pill>
                </td>
                <td className="px-3 py-3">
                  <Pill tone={conditionTones[room.housekeeping]}>
                    {housekeepingLabels[room.housekeeping]}
                  </Pill>
                </td>
                <td className="px-3 py-3 text-ink">
                  {currentBlock ? (
                    <Pill tone="red">
                      {blockReasonShort[currentBlock.reason]}
                    </Pill>
                  ) : (
                    "None"
                  )}
                </td>
                <td className="px-3 py-3">
                  <Link
                    href={`${roomsHref}/physical/${encodeURIComponent(room.id)}`}
                    className={linkClasses}
                  >
                    View details
                    <ChevronRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </td>
              </tr>
            ))}
            {visible.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-3 py-10 text-center text-[13px] text-ink-muted"
                >
                  No rooms match your search or filters.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink-muted">
          Showing {visible.length} of {filtered.length}{" "}
          {filtered.length === 1 ? "room" : "rooms"} · Page {current} of {pages}
        </p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Previous page"
            disabled={current === 1}
            onClick={() => setPage(current - 1)}
            className={cn(
              "flex size-8 items-center justify-center rounded-lg border border-line text-ink-muted transition-colors hover:bg-canvas disabled:opacity-40",
              focusRing,
            )}
          >
            <ChevronLeft className="size-4" />
          </button>
          {Array.from({ length: pages }, (_, index) => index + 1).map(
            (number) => (
              <button
                key={number}
                type="button"
                aria-label={`Page ${number}`}
                aria-current={number === current ? "page" : undefined}
                onClick={() => setPage(number)}
                className={cn(
                  "flex size-8 items-center justify-center rounded-lg border text-xs font-semibold transition-colors",
                  number === current
                    ? "border-brand-500 bg-brand-500 text-white"
                    : "border-line text-ink hover:bg-canvas",
                  focusRing,
                )}
              >
                {number}
              </button>
            ),
          )}
          <button
            type="button"
            aria-label="Next page"
            disabled={current === pages}
            onClick={() => setPage(current + 1)}
            className={cn(
              "flex size-8 items-center justify-center rounded-lg border border-line text-ink-muted transition-colors hover:bg-canvas disabled:opacity-40",
              focusRing,
            )}
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
    </section>
  );
}

function AmenitiesTab({
  details,
  propertyId,
  onOpenGallery,
}: {
  details: RoomTypeDetails;
  propertyId: string;
  onOpenGallery: (index: number) => void;
}) {
  const previews = details.photos.slice(0, 4);
  return (
    <div className="flex flex-col gap-5">
      <section className={cardClasses}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-ink">
              Listing photos ({details.photos.length})
            </h2>
            <p className="mt-0.5 text-[13px] text-ink-muted">
              Photos that represent this accommodation and appear on eligible
              public listings.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenGallery(0)}
            disabled={!details.photos.length}
            className={smallOutlineButton}
          >
            View all {details.photos.length} photos
          </button>
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {previews.map((photo, index) => (
            <li key={photo.id}>
              <PhotoCard photo={photo} onOpen={() => onOpenGallery(index)} />
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-ink-muted">
          Showing {previews.length} photo previews. Open the gallery to browse
          all {details.photos.length} photos.
        </p>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">
            Amenities &amp; services
          </h2>
          <h3 className="mt-3 text-sm font-bold text-ink">
            Included amenities
          </h3>
          <CheckChips items={details.amenities} />
          <div className="mt-4 border-t border-line pt-4">
            <h3 className="text-sm font-bold text-ink">Included services</h3>
            <CheckChips items={details.services} />
          </div>
        </section>
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">Rules</h2>
          <h3 className="mt-3 text-sm font-bold text-ink">
            Accommodation rules
          </h3>
          <BulletList items={details.rules} />
          <div className="mt-4 border-t border-line pt-4">
            <h3 className="text-sm font-bold text-ink">Property rules</h3>
            <p className="mt-1.5 text-[13px] text-ink-muted">
              Quiet hours · 10:00 pm–7:00 am. Manage property-wide rules in{" "}
              <Link
                href={`/properties/${propertyId}/settings/stay-policies`}
                className={cn(
                  "rounded font-semibold text-brand-600 hover:text-brand-700",
                  focusRing,
                )}
              >
                Property Settings
              </Link>
              .
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

const actionOptions: { value: "all" | ActivityKind; label: string }[] = [
  { value: "all", label: "All actions" },
  { value: "photos", label: "Photos updated" },
  { value: "details", label: "Listing details updated" },
  { value: "rooms", label: "Rooms registered" },
  { value: "registered", label: "Accommodation registered" },
];

const dateOptions = [
  { value: "all", label: "All dates" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
];

function ActivityTab({
  propertyId,
  roomType,
  onOpenActivity,
}: {
  propertyId: string;
  roomType: ApprovedRoomType;
  onOpenActivity: (activity: RoomTypeActivity) => void;
}) {
  const activity = useRoomTypeActivity(propertyId, roomType);
  const today = useToday();
  const [action, setAction] = useState("all");
  const [range, setRange] = useState("all");

  const cutoff =
    today && range !== "all"
      ? parseDateKey(today).getTime() - (Number(range) - 1) * 86400000
      : null;
  const visible = activity.filter(
    (item) =>
      (action === "all" || item.kind === action) &&
      (cutoff === null || new Date(item.at).getTime() >= cutoff),
  );

  return (
    <section className={cardClasses}>
      <h2 className="text-lg font-bold text-ink">Activity history</h2>
      <div className="mt-3 flex flex-wrap gap-2.5">
        <SelectMenu
          label="Action"
          value={action}
          options={actionOptions}
          onChange={setAction}
          className="w-full sm:w-[200px]"
        />
        <SelectMenu
          label="Date"
          value={range}
          options={dateOptions}
          onChange={setRange}
          className="w-full sm:w-[160px]"
        />
      </div>
      {visible.length ? (
        <ul className="mt-2 divide-y divide-line">
          {visible.map((item) => (
            <ActivityRow
              key={item.id}
              activity={item}
              onOpen={() => onOpenActivity(item)}
            />
          ))}
        </ul>
      ) : (
        <div className="mt-4 flex flex-col items-center rounded-lg bg-canvas px-4 py-10 text-center">
          <CircleCheck
            className="size-6 text-ink-muted"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <p className="mt-2 text-[13px] font-semibold text-ink">
            No activity found
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            No activity matches these filters.
          </p>
        </div>
      )}
    </section>
  );
}
