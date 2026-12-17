"use client";

import { useId, useState } from "react";
import { CircleCheck, Info } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  blockReasonOptions,
  channelNames,
  channelScopeLabels,
  nightCount,
  nightSpan,
  restrictionStatus,
  saleReasonOptions,
  shiftDay,
  type RestrictionChannel,
} from "@/lib/data/restriction-records";
import {
  blockState,
  compareRoomNames,
  housekeepingLabels,
  pluralRoomType,
  type BlockReason,
  type RegisteredRoom,
} from "@/lib/data/room-registration";
import {
  createRestriction,
  setBlockDraft,
  useRestrictions,
  type BlockDraft,
} from "@/lib/rooms/restriction-store";
import { useToday } from "@/lib/rooms/registration-store";
import { useAccount } from "@/lib/settings/settings-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { parseDateKey, toDateKey } from "@/lib/utils/dates";
import { wait } from "@/lib/utils/wait";
import { DateField } from "../reservations/new/date-field";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalLabelClasses,
} from "../ui/modal";
import { SelectMenu } from "../ui/select-menu";
import { focusRing } from "../maintenance/maintenance-parts";

const selectClasses = "[&>button]:h-10";

type TypeOption = { id: string; name: string };

function Required({ children }: { children: string }) {
  return (
    <p className={modalLabelClasses}>
      {children} <span className="text-danger">*</span>
    </p>
  );
}

function FieldError({ message }: { message?: string }) {
  return message ? <p className="mt-1 text-xs text-danger">{message}</p> : null;
}

const reasonSuffix: Partial<Record<BlockReason, string>> = {
  "owner-use": "Confirm actual end of private use before reopening.",
  renovation: "Confirm works are complete before reopening.",
};

export function RestrictionBlockModal({
  propertyId,
  types,
  rooms,
  initialRoom,
  initialDraft,
  title = "Block dates",
  onClose,
}: {
  propertyId: string;
  types: TypeOption[];
  rooms: RegisteredRoom[];
  initialRoom?: RegisteredRoom;
  initialDraft?: BlockDraft | null;
  title?: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const today = useToday() ?? toDateKey(new Date());
  const id = useId();
  const blockable = types.filter((type) =>
    rooms.some((room) => room.roomTypeId === type.id),
  );
  const [typeId, setTypeId] = useState(
    initialDraft?.roomTypeId ??
      initialRoom?.roomTypeId ??
      blockable[0]?.id ??
      "",
  );
  const typeRooms = rooms
    .filter((room) => room.roomTypeId === typeId)
    .sort((a, b) => compareRoomNames(a.name, b.name));
  const [scope, setScope] = useState<"specific" | "all">(
    initialDraft && initialDraft.roomIds.length > 1 ? "all" : "specific",
  );
  const [roomId, setRoomId] = useState(
    initialDraft?.roomIds[0] ?? initialRoom?.id ?? "",
  );
  const [from, setFrom] = useState<Date | null>(
    parseDateKey(initialDraft?.from ?? shiftDay(today, 2)),
  );
  const [until, setUntil] = useState<Date | null>(
    parseDateKey(initialDraft?.until ?? shiftDay(today, 4)),
  );
  const [reason, setReason] = useState<BlockReason>(
    initialDraft?.reason ?? "owner-use",
  );
  const [note, setNote] = useState(initialDraft?.note ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  const type = types.find((item) => item.id === typeId);
  const room = typeRooms.find((item) => item.id === roomId);
  const targets = scope === "all" ? typeRooms : room ? [room] : [];
  const fromKey = from ? toDateKey(from) : null;
  const untilKey = until ? toDateKey(until) : null;
  const nights = fromKey && untilKey ? nightCount(fromKey, untilKey) : 0;

  const roomLabel = (item: RegisteredRoom) => {
    const blocked =
      item.block &&
      blockState(item.block, today) !== "ended" &&
      !initialDraft?.roomIds.includes(item.id);
    return `Room ${item.name} · ${item.occupied ? "Occupied" : "Vacant"} · ${housekeepingLabels[item.housekeeping]}${blocked ? " · Blocked" : ""}`;
  };

  const summary =
    targets.length && fromKey && untilKey && nights > 0 && type
      ? `${
          scope === "all"
            ? `All ${typeRooms.length} ${typeRooms.length === 1 ? type.name : pluralRoomType(type.name)}`
            : `Room ${room?.name}`
        } will be restricted for ${nights} ${nights === 1 ? "night" : "nights"} (${nightSpan(fromKey, untilKey)}).${reasonSuffix[reason] ? ` ${reasonSuffix[reason]}` : ""}`
      : null;

  const checkImpact = async () => {
    const next: Record<string, string> = {};
    if (!type) next.type = "Select a room type.";
    if (!targets.length) next.room = "Select a room.";
    const clash = targets.find(
      (item) =>
        item.block &&
        blockState(item.block, today) !== "ended" &&
        !initialDraft?.roomIds.includes(item.id),
    );
    if (clash)
      next.room = `Room ${clash.name} already has a block. Open that restriction to change it.`;
    if (!fromKey) next.from = "Select the first blocked night.";
    if (!untilKey) next.until = "Select the first night after the block.";
    else if (fromKey && untilKey <= fromKey)
      next.until = "Choose a date after the first blocked night.";
    if (!initialDraft?.editing && fromKey && fromKey < today)
      next.from = "The first blocked night can't be in the past.";
    setErrors(next);
    if (Object.keys(next).length || !fromKey || !untilKey) return;
    setPending(true);
    await wait(600);
    setBlockDraft(propertyId, {
      roomTypeId: typeId,
      roomIds: targets.map((item) => item.id),
      from: fromKey,
      until: untilKey,
      reason,
      note: note.trim(),
      editing: initialDraft?.editing,
    });
    onClose();
    router.push(`/properties/${propertyId}/rooms/blocks/review`);
  };

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      size="lg"
      title={title}
      description="Create an ordinary non-booking restriction for physical rooms."
    >
      <div className="flex flex-col gap-4 border-t border-line pt-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Required>Room type</Required>
            <SelectMenu
              floating
              label="Room type"
              value={typeId}
              placeholder="Select a room type"
              onChange={(value) => {
                setTypeId(value);
                setRoomId("");
                setErrors({});
              }}
              options={blockable.map((item) => ({
                value: item.id,
                label: item.name,
              }))}
              className={selectClasses}
            />
            <FieldError message={errors.type} />
          </div>
          <div>
            <Required>Applies to</Required>
            <SelectMenu
              floating
              label="Applies to"
              value={scope}
              onChange={(value) => setScope(value as "specific" | "all")}
              options={[
                { value: "specific", label: "Specific rooms" },
                {
                  value: "all",
                  label: type
                    ? `All ${pluralRoomType(type.name)}`
                    : "All rooms",
                },
              ]}
              className={selectClasses}
            />
          </div>
        </div>

        {scope === "specific" ? (
          <div>
            <Required>Select rooms</Required>
            <SelectMenu
              floating
              label="Select rooms"
              value={roomId}
              placeholder="Select a room"
              onChange={(value) => {
                setRoomId(value);
                setErrors((current) => ({ ...current, room: "" }));
              }}
              options={typeRooms.map((item) => ({
                value: item.id,
                label: roomLabel(item),
              }))}
              className={selectClasses}
            />
            <FieldError message={errors.room} />
          </div>
        ) : (
          <FieldError message={errors.room} />
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <DateField
              label="First blocked night"
              required
              value={from}
              floating
              onChange={(value) => {
                setFrom(value);
                setErrors((current) => ({ ...current, from: "" }));
              }}
              className="sm:w-full"
            />
            <FieldError message={errors.from} />
          </div>
          <div>
            <DateField
              label="First night after block"
              required
              value={until}
              rangeStart={from}
              minDate={from}
              floating
              onChange={(value) => {
                setUntil(value);
                setErrors((current) => ({ ...current, until: "" }));
              }}
              className="sm:w-full"
            />
            <FieldError message={errors.until} />
          </div>
        </div>

        <div>
          <Required>Reason</Required>
          <SelectMenu
            floating
            label="Reason"
            value={reason}
            onChange={(value) => setReason(value as BlockReason)}
            options={blockReasonOptions}
            className={selectClasses}
          />
        </div>

        <div>
          <label htmlFor={`${id}-note`} className={modalLabelClasses}>
            Note (optional)
          </label>
          <textarea
            id={`${id}-note`}
            rows={2}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            className="w-full resize-none rounded-lg border border-line bg-surface px-3 py-2.5 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-placeholder hover:border-line-strong focus:border-brand-500"
          />
        </div>

        {summary ? (
          <p className="flex items-start gap-2 rounded-lg bg-brand-50 px-3.5 py-3 text-xs text-brand-700">
            <Info
              className="mt-px size-4 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            {summary}
          </p>
        ) : null}
        <p className="text-xs text-ink-muted">
          For repairs, use{" "}
          <Link
            href={`/properties/${propertyId}/maintenance`}
            className={cn(
              "rounded font-semibold text-brand-600 hover:text-brand-700",
              focusRing,
            )}
          >
            Report maintenance issue
          </Link>{" "}
          instead.
        </p>
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton pending={pending} onClick={checkImpact}>
          Check impact
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

const channelOptions = (
  Object.keys(channelScopeLabels) as RestrictionChannel[]
).map((value) => ({ value, label: channelScopeLabels[value] }));

export function saleImpact(
  channel: RestrictionChannel,
  typeName: string,
): string[] {
  const lines =
    channel === "all"
      ? [`New bookings for ${typeName} will be paused on all channels.`]
      : [
          `New ${channelNames[channel]} bookings for ${typeName} will be paused.`,
          `${channel === "marketplace" ? "Direct" : "Marketplace"} bookings can continue, subject to availability.`,
        ];
  return [
    ...lines,
    "Confirmed reservations and valid holds are retained.",
    "Room occupancy, housekeeping and maintenance are unchanged.",
  ];
}

export function StopSellingModal({
  propertyId,
  types,
  onClose,
}: {
  propertyId: string;
  types: TypeOption[];
  onClose: () => void;
}) {
  const router = useRouter();
  const account = useAccount();
  const today = useToday() ?? toDateKey(new Date());
  const restrictions = useRestrictions(propertyId);
  const [typeId, setTypeId] = useState(types[0]?.id ?? "");
  const [channel, setChannel] = useState<RestrictionChannel>("marketplace");
  const [from, setFrom] = useState<Date | null>(parseDateKey(today));
  const [until, setUntil] = useState<Date | null>(
    parseDateKey(shiftDay(today, 2)),
  );
  const [reason, setReason] = useState(saleReasonOptions[0].value);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const type = types.find((item) => item.id === typeId);
  const fromKey = from ? toDateKey(from) : null;
  const untilKey = until ? toDateKey(until) : null;
  const nights =
    fromKey && untilKey && untilKey > fromKey
      ? nightCount(fromKey, untilKey)
      : 0;

  const save = async () => {
    if (!type || !fromKey || !untilKey) {
      setError("Complete every required field.");
      return;
    }
    if (untilKey <= fromKey) {
      setError("Choose a first night after the restriction that is later.");
      return;
    }
    if (fromKey < today) {
      setError("The first restricted night can't be in the past.");
      return;
    }
    const overlap = restrictions.find(
      (item) =>
        item.kind !== "block" &&
        item.roomTypeId === type.id &&
        !item.closed &&
        restrictionStatus(item, today) !== "ended" &&
        (item.channel === "all" ||
          channel === "all" ||
          item.channel === channel) &&
        item.from < untilKey &&
        (!item.until || item.until > fromKey),
    );
    if (overlap) {
      setError(
        `${type.name} already has a selling restriction on these nights (${overlap.reference}).`,
      );
      return;
    }
    setPending(true);
    await wait(900);
    const reference = createRestriction(propertyId, "SALE", today, {
      kind: "sale",
      roomTypeId: type.id,
      reason,
      from: fromKey,
      until: untilKey,
      channel,
      source: "inventory",
      createdBy: account.name,
      createdAt: new Date().toISOString(),
    });
    toast({
      title: "Selling stopped",
      description: `${reference} pauses ${channelNames[channel]} sales for ${type.name}.`,
      tone: "success",
    });
    onClose();
    router.push(`/properties/${propertyId}/rooms/blocks/${reference}`);
  };

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      size="lg"
      title="Stop selling"
      description="Temporarily stop new bookings for an approved accommodation offer."
    >
      <div className="flex flex-col gap-4 border-t border-line pt-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Required>Room type</Required>
            <SelectMenu
              floating
              label="Room type"
              value={typeId}
              onChange={(value) => {
                setTypeId(value);
                setError("");
              }}
              options={types.map((item) => ({
                value: item.id,
                label: item.name,
              }))}
              className={selectClasses}
            />
          </div>
          <div>
            <Required>Sales channel</Required>
            <SelectMenu
              floating
              label="Sales channel"
              value={channel}
              onChange={(value) => {
                setChannel(value as RestrictionChannel);
                setError("");
              }}
              options={channelOptions}
              className={selectClasses}
            />
          </div>
          <DateField
            label="First restricted night"
            required
            value={from}
            floating
            onChange={(value) => {
              setFrom(value);
              setError("");
            }}
            className="sm:w-full"
          />
          <DateField
            label="First night after restriction"
            required
            value={until}
            rangeStart={from}
            minDate={from}
            floating
            onChange={(value) => {
              setUntil(value);
              setError("");
            }}
            className="sm:w-full"
          />
        </div>
        <div>
          <Required>Reason</Required>
          <SelectMenu
            floating
            label="Reason"
            value={reason}
            onChange={setReason}
            options={saleReasonOptions}
            className={selectClasses}
          />
        </div>
        {type && fromKey && untilKey && nights > 0 ? (
          <div className="rounded-lg bg-canvas px-3.5 py-3">
            <p className="text-[13px] font-bold text-ink">
              Impact for {nightSpan(fromKey, untilKey)} · {nights}{" "}
              {nights === 1 ? "night" : "nights"}
            </p>
            <ul className="mt-1.5 flex flex-col gap-1">
              {saleImpact(channel, type.name).map((line) => (
                <li
                  key={line}
                  className="flex items-start gap-2 text-xs text-ink-muted"
                >
                  <CircleCheck
                    className="mt-px size-3.5 shrink-0 text-brand-600"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  {line}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {error ? (
          <p role="alert" className="text-xs text-danger">
            {error}
          </p>
        ) : null}
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton pending={pending} onClick={save}>
          Stop selling
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}
