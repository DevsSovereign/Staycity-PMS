"use client";

import { useState } from "react";
import {
  Archive,
  ArrowLeftRight,
  BedDouble,
  BrushCleaning,
  CircleCheck,
  DoorClosed,
  DoorOpen,
  History,
  Info,
  Lock,
  MoreHorizontal,
  Pencil,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import {
  eventKindLabels,
  eventLongStamp,
  roomFloor,
  roomLocation,
  roomNote,
  type RoomEvent,
  type RoomEventIcon,
} from "@/lib/data/physical-room-records";
import {
  blockReasonShort,
  blockState,
  housekeepingLabels,
  type HousekeepingState,
  type RegisteredRoom,
} from "@/lib/data/room-registration";
import { recordRoomEvent } from "@/lib/rooms/physical-room-store";
import { updateRoomRecord, useAllRooms } from "@/lib/rooms/registration-store";
import { useAccount } from "@/lib/settings/settings-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import { Menu, menuItemClasses } from "../ui/menu";
import { Modal, ModalButton, ModalFooter } from "../ui/modal";
import { focusRing } from "../maintenance/maintenance-parts";
import { Pill, fieldInput, fieldLabel, type PillTone } from "./type-parts";

export const conditionTones: Record<HousekeepingState, PillTone> = {
  ready: "green",
  clean: "blue",
  dirty: "amber",
  "not-assessed": "gray",
};

export function roomHref(propertyId: string, roomId: string) {
  return `/properties/${propertyId}/rooms/physical/${encodeURIComponent(roomId)}`;
}

export function OccupancyPill({ room }: { room: RegisteredRoom }) {
  return (
    <Pill tone={room.occupied ? "blue" : "gray"}>
      {room.occupied ? "Occupied" : "Vacant"}
    </Pill>
  );
}

export function ConditionPill({ room }: { room: RegisteredRoom }) {
  return (
    <Pill tone={conditionTones[room.housekeeping]}>
      {housekeepingLabels[room.housekeeping]}
    </Pill>
  );
}

export function currentBlock(room: RegisteredRoom, today: string | null) {
  if (!room.block) return null;
  const state = blockState(room.block, today);
  return state === "ended" ? null : { block: room.block, state };
}

export function BlockValue({
  room,
  today,
  pill = false,
}: {
  room: RegisteredRoom;
  today: string | null;
  pill?: boolean;
}) {
  const current = currentBlock(room, today);
  if (!current)
    return pill ? (
      <Pill tone="gray">None</Pill>
    ) : (
      <span className="text-ink-muted">None</span>
    );
  return (
    <Pill tone={current.state === "active" ? "red" : "amber"}>
      {current.state === "active"
        ? blockReasonShort[current.block.reason]
        : "Scheduled"}
    </Pill>
  );
}

export function InventoryPill({ room }: { room: RegisteredRoom }) {
  return (
    <Pill tone={room.retired ? "red" : "gray"}>
      {room.retired ? "Retired" : "Registered"}
    </Pill>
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
            danger ? "text-danger" : "text-ink",
          )}
        >
          {title}
        </span>
        <span className="block text-xs text-ink-muted">{description}</span>
      </span>
    </>
  );
}

export function RoomActionsMenu({
  propertyId,
  room,
  onEdit,
  onBlock,
}: {
  propertyId: string;
  room: RegisteredRoom;
  onEdit: () => void;
  onBlock: () => void;
}) {
  const href = roomHref(propertyId, room.id);
  return (
    <Menu
      floating
      align="end"
      triggerLabel={`More actions for room ${room.name}`}
      triggerClassName={(open) =>
        cn(
          "flex size-8 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-canvas hover:text-ink",
          open && "bg-brand-50 text-brand-600",
          focusRing,
        )
      }
      trigger={<MoreHorizontal className="size-4" aria-hidden="true" />}
      panelClassName="w-[240px] p-1.5"
    >
      {(close) => (
        <>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close();
              onEdit();
            }}
            className={cn(menuItemClasses, "items-start")}
          >
            <MenuEntry
              icon={Pencil}
              title="Edit internal details"
              description="Identifier, floor and notes"
            />
          </button>
          <Link
            role="menuitem"
            href={`${href}/change-type`}
            onClick={close}
            className={cn(menuItemClasses, "items-start")}
          >
            <MenuEntry
              icon={ArrowLeftRight}
              title="Change room type"
              description="Reclassify safely"
            />
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close();
              onBlock();
            }}
            className={cn(menuItemClasses, "items-start")}
          >
            <MenuEntry
              icon={Lock}
              title="Block dates"
              description="Temporary physical closure"
            />
          </button>
          <Link
            role="menuitem"
            href={`${href}/retire`}
            onClick={close}
            className={cn(menuItemClasses, "items-start")}
          >
            <MenuEntry
              icon={Archive}
              title="Retire room"
              description="Permanent removal from sale"
              danger
            />
          </Link>
        </>
      )}
    </Menu>
  );
}

export function EditRoomModal({
  propertyId,
  room,
  typeName,
  onClose,
}: {
  propertyId: string;
  room: RegisteredRoom;
  typeName: string;
  onClose: () => void;
}) {
  const account = useAccount();
  const all = useAllRooms(propertyId);
  const [name, setName] = useState(room.name);
  const [floor, setFloor] = useState(roomFloor(room));
  const [location, setLocation] = useState(roomLocation(room));
  const initialNote = roomNote(room) === "—" ? "" : roomNote(room);
  const [note, setNote] = useState(initialNote);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const save = async () => {
    const identifier = name.trim();
    if (!identifier) {
      setError("Enter a room number or identifier.");
      return;
    }
    if (
      all.some(
        (item) =>
          item.id !== room.id &&
          item.name.toLowerCase() === identifier.toLowerCase(),
      )
    ) {
      setError(`Room ${identifier} is already registered.`);
      return;
    }
    const changes = [
      identifier !== room.name
        ? [
            { label: "Previous identifier", value: room.name },
            { label: "New identifier", value: identifier },
          ]
        : [],
      floor.trim() !== roomFloor(room)
        ? [{ label: "Floor", value: floor.trim() || "—" }]
        : [],
      location.trim() !== roomLocation(room)
        ? [{ label: "Location", value: location.trim() || "—" }]
        : [],
      note.trim() !== initialNote
        ? [{ label: "Internal note", value: note.trim() || "—" }]
        : [],
    ].flat();
    if (!changes.length) {
      onClose();
      return;
    }
    setPending(true);
    await wait(800);
    updateRoomRecord(propertyId, room.id, {
      name: identifier,
      floor: floor.trim(),
      building: location.trim(),
      notes: note.trim(),
    });
    recordRoomEvent(propertyId, room.id, {
      kind: "inventory",
      icon: "edit",
      title:
        identifier !== room.name
          ? "Room identifier updated"
          : "Room details updated",
      summary:
        identifier !== room.name
          ? "Internal identifier correction"
          : "Internal details updated",
      by: account.name,
      role: "Property Manager",
      changes,
      reason: reason.trim() || undefined,
    });
    toast({
      title: "Room details saved",
      description: `Room ${identifier} was updated.`,
      tone: "success",
    });
    onClose();
  };

  const field = (
    id: string,
    label: string,
    value: string,
    onChange: (value: string) => void,
  ) => (
    <div className="mt-3">
      <label htmlFor={id} className={fieldLabel}>
        {label}
      </label>
      <input
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={fieldInput}
      />
    </div>
  );

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      title="Edit room details"
      description="Update internal operational details for this room."
      size="lg"
    >
      <div className="rounded-lg bg-brand-50 px-3.5 py-3">
        <p className="text-[13px] font-semibold text-ink">
          Room {room.name} · {typeName}
        </p>
        <p className="mt-0.5 text-xs text-ink-muted">
          Room type and guest-facing details are not editable here.
        </p>
      </div>
      <div className="mt-3">
        <label htmlFor="room-identifier" className={fieldLabel}>
          Room number / identifier <span className="text-danger">*</span>
        </label>
        <input
          id="room-identifier"
          value={name}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "room-identifier-error" : undefined}
          onChange={(event) => {
            setName(event.target.value);
            setError("");
          }}
          className={fieldInput}
        />
        {error ? (
          <p id="room-identifier-error" className="mt-1 text-xs text-danger">
            {error}
          </p>
        ) : null}
      </div>
      {field("room-floor", "Floor (optional)", floor, setFloor)}
      {field("room-location", "Location (optional)", location, setLocation)}
      {field("room-note", "Internal note (optional)", note, setNote)}
      <div className="mt-3">
        <label htmlFor="room-reason" className={fieldLabel}>
          Reason for change (optional)
        </label>
        <textarea
          id="room-reason"
          rows={2}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          className={cn(fieldInput, "h-auto resize-none py-2.5")}
        />
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted">
        <Info className="size-3.5 text-brand-600" aria-hidden="true" />
        Room identity, reservations and previous history will be preserved.
      </p>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton onClick={save} pending={pending}>
          Save changes
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

const eventIcons: Record<RoomEventIcon, LucideIcon> = {
  "check-in": DoorOpen,
  "check-out": DoorClosed,
  ready: CircleCheck,
  clean: BrushCleaning,
  dirty: History,
  maintenance: Wrench,
  edit: Pencil,
  registered: BedDouble,
  type: ArrowLeftRight,
  retired: Archive,
  block: Lock,
};

export function EventIcon({
  icon,
  className,
}: {
  icon: RoomEventIcon;
  className?: string;
}) {
  const Icon = eventIcons[icon];
  return (
    <span
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600",
        className,
      )}
    >
      <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
    </span>
  );
}

export function RoomEventModal({
  event,
  roomName,
  detailsHref,
  onClose,
}: {
  event: RoomEvent;
  roomName: string;
  detailsHref: string;
  onClose: () => void;
}) {
  return (
    <Modal onClose={onClose} title="Activity details">
      <div className="flex items-center gap-3 border-y border-line py-4">
        <EventIcon icon={event.icon} className="size-11" />
        <div>
          <p className="text-base font-bold text-ink">{event.title}</p>
          <p className="text-xs text-ink-muted">
            Room {roomName} · {eventKindLabels[event.kind]}
          </p>
        </div>
      </div>
      <dl className="divide-y divide-line text-[13px]">
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-ink-muted">Performed by</dt>
          <dd className="text-right font-semibold text-ink">
            {event.by} · {event.role}
          </dd>
        </div>
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-ink-muted">Date and time</dt>
          <dd className="text-right font-semibold text-ink">
            {eventLongStamp(event.at)}
          </dd>
        </div>
      </dl>
      <div className="mt-1 rounded-lg bg-canvas px-3.5 py-3">
        <p className="text-[13px] font-semibold text-ink">
          {event.changes.length ? "Recorded changes" : "Details"}
        </p>
        {event.changes.length ? (
          <dl className="mt-1.5 text-[13px]">
            {event.changes.map((change) => (
              <div
                key={change.label}
                className="flex justify-between gap-4 py-1.5"
              >
                <dt className="text-ink-muted">{change.label}</dt>
                <dd className="text-right font-semibold text-ink">
                  {change.value}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="mt-1 text-[13px] text-ink-muted">{event.summary}</p>
        )}
      </div>
      {event.reason ? (
        <p className="mt-3 text-xs text-ink-muted">Reason: {event.reason}</p>
      ) : null}
      <ModalFooter className="border-t-0">
        <Link
          href={detailsHref}
          onClick={onClose}
          className={cn(
            "inline-flex h-10 min-w-[180px] items-center justify-center rounded-lg border border-brand-500/50 px-4 text-[13px] font-semibold text-brand-600 transition-colors hover:bg-brand-50",
            focusRing,
          )}
        >
          View room details
        </Link>
      </ModalFooter>
    </Modal>
  );
}
