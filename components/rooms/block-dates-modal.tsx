"use client";

import { useId, useState, useTransition } from "react";
import { CalendarDays, Lock } from "lucide-react";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalFieldClasses,
  modalLabelClasses,
} from "@/components/ui/modal";
import { SelectMenu } from "@/components/ui/select-menu";
import {
  blockReasons,
  compareRoomNames,
  formatNightRange,
  nightsBetween,
  pluralRoomType,
  type ApprovedRoomType,
  type BlockReason,
  type RegisteredRoom,
  type RoomBlock,
} from "@/lib/data/room-registration";
import { setRoomBlocks } from "@/lib/rooms/registration-store";
import { toast } from "@/lib/toast/toast-store";
import { addDays, startOfDay, toDateKey } from "@/lib/utils/dates";
import { wait } from "@/lib/utils/wait";
import { DateField } from "../reservations/new/date-field";

const selectClasses = "[&>button]:h-10";

export function ModalIcon({ icon: Icon }: { icon: typeof Lock }) {
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
      <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
    </span>
  );
}

type BlockDatesModalProps = {
  propertyId: string;
  roomTypes: ApprovedRoomType[];
  rooms: RegisteredRoom[];
  initialRoom?: RegisteredRoom;
  onClose: () => void;
  onSaved?: (roomIds: string[], block: RoomBlock) => void;
};

export function BlockDatesModal({
  propertyId,
  roomTypes,
  rooms,
  initialRoom,
  onClose,
  onSaved,
}: BlockDatesModalProps) {
  const id = useId();
  const blockable = roomTypes.filter((type) =>
    rooms.some((room) => room.roomTypeId === type.id),
  );
  const [typeId, setTypeId] = useState(
    initialRoom?.roomTypeId ?? blockable[0]?.id ?? "",
  );
  const [scope, setScope] = useState<"specific" | "all">("specific");
  const typeRooms = rooms
    .filter((room) => room.roomTypeId === typeId)
    .sort((a, b) => compareRoomNames(a.name, b.name));
  const [roomId, setRoomId] = useState(
    initialRoom?.id ?? typeRooms[0]?.id ?? "",
  );
  const [from, setFrom] = useState<Date | null>(null);
  const [until, setUntil] = useState<Date | null>(null);
  const [reason, setReason] = useState<BlockReason>("maintenance");
  const [note, setNote] = useState("");
  const [pending, startTransition] = useTransition();

  const roomType = roomTypes.find((type) => type.id === typeId);
  const room = typeRooms.find((item) => item.id === roomId);
  const targets = scope === "all" ? typeRooms : room ? [room] : [];
  const fromKey = from ? toDateKey(from) : null;
  const untilKey = until ? toDateKey(until) : null;
  const nights = fromKey && untilKey ? nightsBetween(fromKey, untilKey) : 0;
  const ready = targets.length > 0 && nights > 0 && !pending;

  const summary =
    ready && fromKey && untilKey && roomType
      ? `${
          scope === "all"
            ? `All ${typeRooms.length} ${typeRooms.length === 1 ? roomType.name : pluralRoomType(roomType.name)}`
            : `Room ${room?.name}`
        } will be blocked for ${nights} ${nights === 1 ? "night" : "nights"}, ${formatNightRange(fromKey, untilKey, "long")}.`
      : null;

  const save = () =>
    startTransition(async () => {
      if (!fromKey || !untilKey || !targets.length) return;
      await wait(800);
      const block: RoomBlock = {
        from: fromKey,
        until: untilKey,
        reason,
        note: note.trim() || undefined,
      };
      const roomIds = targets.map((item) => item.id);
      setRoomBlocks(propertyId, roomIds, block);
      toast({
        title: "Dates blocked",
        description: summary ?? "The selected rooms were blocked.",
      });
      onSaved?.(roomIds, block);
      onClose();
    });

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      size="lg"
      icon={<ModalIcon icon={Lock} />}
      title="Block dates"
      description="Remove rooms from availability for repairs, owner use or other closures."
    >
      <div className="flex flex-col gap-4 border-t border-line pt-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className={modalLabelClasses}>Room type</p>
            <SelectMenu
              floating
              label="Room type"
              value={typeId}
              placeholder="Select a room type"
              onChange={(value) => {
                setTypeId(value);
                const first = rooms
                  .filter((item) => item.roomTypeId === value)
                  .sort((a, b) => compareRoomNames(a.name, b.name))[0];
                setRoomId(first?.id ?? "");
              }}
              options={blockable.map((type) => ({
                value: type.id,
                label: type.name,
              }))}
              className={selectClasses}
            />
          </div>
          <div>
            <p className={modalLabelClasses}>Applies to</p>
            <SelectMenu
              floating
              label="Applies to"
              value={scope}
              onChange={(value) => setScope(value as "specific" | "all")}
              options={[
                { value: "specific", label: "Specific rooms" },
                {
                  value: "all",
                  label: roomType
                    ? `All ${pluralRoomType(roomType.name)}`
                    : "All rooms",
                },
              ]}
              className={selectClasses}
            />
          </div>
        </div>

        {scope === "specific" ? (
          <div>
            <p className={modalLabelClasses}>Rooms</p>
            <SelectMenu
              floating
              label="Rooms"
              value={roomId}
              placeholder="Select a room"
              onChange={setRoomId}
              options={typeRooms.map((item) => ({
                value: item.id,
                label: item.name,
              }))}
              className={selectClasses}
            />
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <DateField
            label="First blocked night"
            value={from}
            floating
            onChange={(value) => {
              setFrom(value);
              if (until && until <= value) setUntil(null);
            }}
            className="sm:w-full"
          />
          <DateField
            label="First night after block"
            value={until}
            rangeStart={from}
            minDate={
              from ? addDays(from, 1) : addDays(startOfDay(new Date()), 1)
            }
            floating
            onChange={setUntil}
            className="sm:w-full"
          />
        </div>

        <div>
          <p className={modalLabelClasses}>Reason</p>
          <SelectMenu
            floating
            label="Reason"
            value={reason}
            onChange={(value) => setReason(value as BlockReason)}
            options={blockReasons}
            className={selectClasses}
          />
        </div>

        <div>
          <label htmlFor={`${id}-note`} className={modalLabelClasses}>
            Note (optional)
          </label>
          <input
            id={`${id}-note`}
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Repair the bathroom door"
            className={modalFieldClasses}
          />
        </div>

        {summary ? (
          <p className="flex items-center gap-2 rounded-lg bg-brand-50 px-3.5 py-3 text-xs font-semibold text-brand-700">
            <CalendarDays className="size-4 shrink-0" strokeWidth={1.75} />
            {summary}
          </p>
        ) : null}
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton pending={pending} disabled={!ready} onClick={save}>
          Save block
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}
