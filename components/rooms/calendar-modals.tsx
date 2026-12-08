"use client";

import { useId, useState, useTransition } from "react";
import { CalendarDays, Check, Plus } from "lucide-react";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalFieldClasses,
  modalLabelClasses,
} from "@/components/ui/modal";
import { SelectMenu } from "@/components/ui/select-menu";
import { currentUser } from "@/lib/data/current-user";
import {
  formatDayKey,
  formatStayRange,
  nightsBetween,
  pluralRoomType,
  type ApprovedRoomType,
} from "@/lib/data/room-registration";
import { confirmCalendar, recordBooking } from "@/lib/rooms/registration-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { addDays, toDateKey } from "@/lib/utils/dates";
import { wait } from "@/lib/utils/wait";
import { DateField } from "../reservations/new/date-field";
import { focusRing } from "../maintenance/maintenance-parts";
import { ModalIcon } from "./block-dates-modal";

const roomLabel = (count: number, name: string) =>
  `${count} ${count === 1 ? name : pluralRoomType(name)}`;

type RecordBookingModalProps = {
  propertyId: string;
  roomTypes: ApprovedRoomType[];
  available: (roomTypeId: string, night: string) => number;
  onClose: () => void;
};

export function RecordBookingModal({
  propertyId,
  roomTypes,
  available,
  onClose,
}: RecordBookingModalProps) {
  const id = useId();
  const [guest, setGuest] = useState("");
  const [typeId, setTypeId] = useState(roomTypes[0]?.id ?? "");
  const [rooms, setRooms] = useState(1);
  const [checkIn, setCheckIn] = useState<Date | null>(null);
  const [checkOut, setCheckOut] = useState<Date | null>(null);
  const [pending, startTransition] = useTransition();

  const roomType = roomTypes.find((type) => type.id === typeId);
  const inKey = checkIn ? toDateKey(checkIn) : null;
  const outKey = checkOut ? toDateKey(checkOut) : null;
  const nights = inKey && outKey ? nightsBetween(inKey, outKey) : 0;

  let shortage: { night: string; free: number } | null = null;
  if (checkIn && nights > 0 && roomType) {
    for (let index = 0; index < nights; index += 1) {
      const night = toDateKey(addDays(checkIn, index));
      const free = available(roomType.id, night);
      if (free < rooms) {
        shortage = { night, free: Math.max(free, 0) };
        break;
      }
    }
  }

  const ready =
    guest.trim().length > 0 &&
    Boolean(roomType) &&
    rooms > 0 &&
    nights > 0 &&
    !shortage &&
    !pending;

  const save = () =>
    startTransition(async () => {
      if (!roomType || !inKey || !outKey) return;
      await wait(800);
      recordBooking(propertyId, {
        guest: guest.trim(),
        roomTypeId: roomType.id,
        rooms,
        checkIn: inKey,
        checkOut: outKey,
      });
      toast({
        title: "Booking recorded",
        description: `${guest.trim()} · ${roomLabel(rooms, roomType.name)}, ${formatStayRange(inKey, outKey)}.`,
      });
      onClose();
    });

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      size="lg"
      icon={<ModalIcon icon={Plus} />}
      title="Record existing booking"
      description="Add a stay that was booked before opening on Marketplace so those rooms aren't sold twice."
    >
      <div className="flex flex-col gap-4 border-t border-line pt-4">
        <div>
          <label htmlFor={`${id}-guest`} className={modalLabelClasses}>
            Guest name
          </label>
          <input
            id={`${id}-guest`}
            type="text"
            value={guest}
            onChange={(e) => setGuest(e.target.value)}
            placeholder="e.g. Kemi Ajayi"
            className={modalFieldClasses}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_140px]">
          <div>
            <p className={modalLabelClasses}>Room type</p>
            <SelectMenu
              floating
              label="Room type"
              value={typeId}
              onChange={setTypeId}
              options={roomTypes.map((type) => ({
                value: type.id,
                label: type.name,
              }))}
              className="[&>button]:h-10"
            />
          </div>
          <div>
            <label htmlFor={`${id}-rooms`} className={modalLabelClasses}>
              Rooms
            </label>
            <input
              id={`${id}-rooms`}
              type="number"
              min={1}
              value={rooms}
              onChange={(e) =>
                setRooms(Math.max(1, Math.floor(Number(e.target.value)) || 1))
              }
              className={modalFieldClasses}
            />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <DateField
            label="Check-in"
            value={checkIn}
            floating
            onChange={(value) => {
              setCheckIn(value);
              if (checkOut && checkOut <= value) setCheckOut(null);
            }}
            className="sm:w-full"
          />
          <DateField
            label="Check-out"
            value={checkOut}
            rangeStart={checkIn}
            minDate={checkIn ? addDays(checkIn, 1) : null}
            floating
            onChange={setCheckOut}
            className="sm:w-full"
          />
        </div>
        {shortage && roomType ? (
          <p className="rounded-lg bg-[#fef3e6] px-3.5 py-3 text-xs font-semibold text-[#b25e09]">
            Only {roomLabel(shortage.free, roomType.name)}{" "}
            {shortage.free === 1 ? "is" : "are"} free on the night of{" "}
            {formatDayKey(shortage.night)}.
          </p>
        ) : ready && roomType && inKey && outKey ? (
          <p className="flex items-center gap-2 rounded-lg bg-brand-50 px-3.5 py-3 text-xs font-semibold text-brand-700">
            <CalendarDays className="size-4 shrink-0" strokeWidth={1.75} />
            {roomLabel(rooms, roomType.name)} will be held for {nights}{" "}
            {nights === 1 ? "night" : "nights"},{" "}
            {formatStayRange(inKey, outKey)}.
          </p>
        ) : null}
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton pending={pending} disabled={!ready} onClick={save}>
          Save booking
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

type ConfirmCalendarModalProps = {
  propertyId: string;
  propertyName: string;
  bookings: number;
  blocks: number;
  onClose: () => void;
  onReviewReservations: () => void;
  onReviewBlocks: () => void;
  onRecordBooking: () => void;
  onBlockDates: () => void;
};

export function ConfirmCalendarModal({
  propertyId,
  propertyName,
  bookings,
  blocks,
  onClose,
  onReviewReservations,
  onReviewBlocks,
  onRecordBooking,
  onBlockDates,
}: ConfirmCalendarModalProps) {
  const [checked, setChecked] = useState(false);
  const [pending, startTransition] = useTransition();
  const empty = bookings === 0 && blocks === 0;

  const confirm = () =>
    startTransition(async () => {
      await wait(800);
      confirmCalendar(propertyId, {
        by: currentUser.name,
        at: new Date().toISOString(),
      });
      toast({
        title: "Opening calendar confirmed",
        description: "The calendar check for Marketplace setup is complete.",
      });
      onClose();
    });

  const linkClasses = cn(
    "mt-2 w-fit rounded text-xs font-semibold text-brand-600 hover:text-brand-700",
    focusRing,
  );

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      size="lg"
      icon={<ModalIcon icon={CalendarDays} />}
      title="Confirm opening calendar"
      description={`Review any existing stays and unavailable dates for ${propertyName}.`}
    >
      <p className="text-xs font-semibold text-ink">
        Current and upcoming records across all dates
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col rounded-lg border border-line bg-canvas/60 p-3.5">
          <p className="text-2xl leading-none font-bold text-ink">{bookings}</p>
          <p className="mt-2 text-[13px] font-semibold text-ink">
            Existing bookings
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            {bookings
              ? "Reservations already confirmed"
              : "No existing bookings recorded"}
          </p>
          <button
            type="button"
            onClick={bookings ? onReviewReservations : onRecordBooking}
            className={linkClasses}
          >
            {bookings ? "Review reservations" : "Record existing booking"}
          </button>
        </div>
        <div className="flex flex-col rounded-lg border border-line bg-canvas/60 p-3.5">
          <p className="text-2xl leading-none font-bold text-ink">{blocks}</p>
          <p className="mt-2 text-[13px] font-semibold text-ink">
            Unavailable date blocks
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            {blocks
              ? "Includes maintenance and other closures"
              : "No date blocks recorded"}
          </p>
          <button
            type="button"
            onClick={blocks ? onReviewBlocks : onBlockDates}
            className={linkClasses}
          >
            {blocks ? "Review date blocks" : "Block dates"}
          </button>
        </div>
      </div>

      <label
        className={cn(
          "relative mt-4 flex cursor-pointer items-start gap-3 rounded-lg border px-3.5 py-3 transition-colors",
          checked
            ? "border-brand-500/30 bg-brand-50"
            : "border-line bg-surface hover:border-line-strong",
        )}
      >
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => setChecked(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={cn(
            "mt-px flex size-[18px] shrink-0 items-center justify-center rounded border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500/30",
            checked
              ? "border-brand-500 bg-brand-500 text-white"
              : "border-line-strong bg-surface",
          )}
        >
          {checked ? <Check className="size-3" strokeWidth={3} /> : null}
        </span>
        <span className="text-[13px] font-semibold text-ink">
          {empty
            ? "I confirm there are no existing bookings or unavailable dates to record."
            : "I confirm all existing bookings and unavailable dates have been recorded."}
        </span>
      </label>
      <p className="mt-3 text-xs text-ink-muted">
        This completes the calendar check for Marketplace setup.
      </p>

      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton pending={pending} disabled={!checked} onClick={confirm}>
          Confirm calendar
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}
