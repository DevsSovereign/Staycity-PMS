"use client";

import { useId, useState, useTransition } from "react";
import {
  ArrowRight,
  BedDouble,
  Calendar as CalendarIcon,
  Check,
  ChevronDown,
  TriangleAlert,
} from "lucide-react";
import {
  Modal,
  ModalButton,
  ModalFooter,
  ModalSummary,
  modalFieldClasses,
  modalLabelClasses,
} from "@/components/ui/modal";
import {
  formatGuests,
  priceStay,
  type StayInfo,
} from "@/lib/data/reservation-details";
import type { Reservation } from "@/lib/data/reservations";
import { nairaFormat, type RoomTypeAvailability } from "@/lib/data/room-types";
import { cn } from "@/lib/utils/cn";
import {
  addDays,
  daysBetween,
  formatDayDate,
  parseDateKey,
  toDateKey,
} from "@/lib/utils/dates";
import { wait } from "@/lib/utils/wait";
import { isOnCalendar, occupiesNight } from "../calendar/stay-utils";
import { DateField } from "../new/date-field";

type ModifyReservationModalProps = {
  onClose: () => void;
  reference: string;
  guest: string;
  source: string;
  stay: StayInfo;
  checkInLocked: boolean;
  room: string | null;
  roomTypes: RoomTypeAvailability[];
  otherReservations: Reservation[];
  received: number;
  receivedLabel: string;
  onSave: (stay: StayInfo, reason: string) => void;
};

const money = (amount: number) => nairaFormat.format(amount);
const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

function SelectField({
  id,
  label,
  value,
  onChange,
  options,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={modalLabelClasses}>
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            modalFieldClasses,
            "cursor-pointer appearance-none pr-9",
          )}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-muted" />
      </div>
    </div>
  );
}

function range(from: number, to: number) {
  return Array.from({ length: Math.max(to - from + 1, 0) }, (_, index) => {
    const value = String(from + index);
    return { value, label: value };
  });
}

export function ModifyReservationModal(props: ModifyReservationModalProps) {
  const [step, setStep] = useState<"edit" | "review">("edit");
  const [draft, setDraft] = useState(props.stay);
  const [reason, setReason] = useState("");
  const [pending, startTransition] = useTransition();

  const review = step === "review";

  return (
    <Modal
      onClose={props.onClose}
      busy={pending}
      size="lg"
      title={review ? "Review changes" : "Modify reservation"}
      description={
        review
          ? "Review the proposed stay and updated balance before saving."
          : "Update the dates, room type, or guest count for this stay."
      }
    >
      {review ? (
        <ReviewStep
          {...props}
          draft={draft}
          pending={pending}
          onBack={() => setStep("edit")}
          onSave={() =>
            startTransition(async () => {
              await wait(900);
              props.onSave(draft, reason.trim());
            })
          }
        />
      ) : (
        <EditStep
          {...props}
          draft={draft}
          onDraftChange={setDraft}
          reason={reason}
          onReasonChange={setReason}
          onReview={() => setStep("review")}
        />
      )}
    </Modal>
  );
}

type EditStepProps = ModifyReservationModalProps & {
  draft: StayInfo;
  onDraftChange: (stay: StayInfo) => void;
  reason: string;
  onReasonChange: (reason: string) => void;
  onReview: () => void;
};

function EditStep({
  reference,
  guest,
  source,
  stay,
  checkInLocked,
  room,
  roomTypes,
  draft,
  onDraftChange,
  reason,
  onReasonChange,
  onReview,
  onClose,
}: EditStepProps) {
  const id = useId();
  const roomType = roomTypes.find((item) => item.id === draft.roomType);
  const maxRooms = Math.min(roomType?.totalRooms ?? 1, 5);
  const maxAdults = (roomType?.maxGuests ?? 2) * draft.rooms;
  const checkIn = parseDateKey(draft.checkIn);
  const checkOut = parseDateKey(draft.checkOut);

  const update = (patch: Partial<StayInfo>) => {
    const next = { ...draft, ...patch };
    const nextType = roomTypes.find((item) => item.id === next.roomType);
    next.rooms = Math.min(next.rooms, Math.min(nextType?.totalRooms ?? 1, 5));
    next.adults = Math.min(
      next.adults,
      (nextType?.maxGuests ?? 2) * next.rooms,
    );
    onDraftChange(next);
  };

  const changed = (Object.keys(draft) as (keyof StayInfo)[]).some(
    (key) => draft[key] !== stay[key],
  );
  const roomTypeChanged = draft.roomType !== stay.roomType;

  return (
    <>
      <ModalSummary title={`${reference} · ${guest}`} aside={source} />

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {checkInLocked ? (
          <div>
            <p className={modalLabelClasses}>Check-in</p>
            <div className="flex h-10 items-center gap-2 rounded-lg border border-line bg-field px-3 text-[13px] font-semibold text-ink-muted">
              <CalendarIcon className="size-4 shrink-0" strokeWidth={1.75} />
              {formatDayDate(checkIn)}
            </div>
            <p className="mt-1 text-[11px] text-ink-subtle">
              Guest has already checked in.
            </p>
          </div>
        ) : (
          <DateField
            floating
            label="Check-in"
            value={checkIn}
            className="sm:w-full"
            onChange={(day) => {
              const key = toDateKey(day);
              update({
                checkIn: key,
                checkOut:
                  day >= checkOut ? toDateKey(addDays(day, 1)) : draft.checkOut,
              });
            }}
          />
        )}
        <DateField
          floating
          label="Check-out"
          value={checkOut}
          rangeStart={checkIn}
          minDate={addDays(checkIn, 1)}
          className="sm:w-full"
          onChange={(day) => update({ checkOut: toDateKey(day) })}
        />
      </div>

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)_120px] gap-4 sm:grid-cols-[minmax(0,1fr)_150px]">
        <SelectField
          id={`${id}-room-type`}
          label="Room type"
          value={draft.roomType}
          onChange={(value) =>
            update({ roomType: value as StayInfo["roomType"] })
          }
          options={roomTypes.map((item) => ({
            value: item.id,
            label: item.name,
          }))}
        />
        <SelectField
          id={`${id}-rooms`}
          label="Number of rooms"
          value={String(draft.rooms)}
          onChange={(value) => update({ rooms: Number(value) })}
          options={range(1, maxRooms)}
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4">
        <SelectField
          id={`${id}-adults`}
          label="Adults"
          value={String(draft.adults)}
          onChange={(value) => update({ adults: Number(value) })}
          options={range(1, maxAdults)}
        />
        <SelectField
          id={`${id}-children`}
          label="Children"
          value={String(draft.children)}
          onChange={(value) => update({ children: Number(value) })}
          options={range(0, 4)}
        />
      </div>

      <div className="mt-4">
        <label htmlFor={`${id}-reason`} className={modalLabelClasses}>
          Reason for change (optional)
        </label>
        <input
          id={`${id}-reason`}
          type="text"
          value={reason}
          onChange={(e) => onReasonChange(e.target.value)}
          placeholder="e.g. Guest requested one additional night."
          className={modalFieldClasses}
        />
      </div>

      <div className="mt-4 flex items-start gap-3 rounded-lg bg-brand-50/60 px-3.5 py-3">
        <BedDouble
          className="mt-0.5 size-4 shrink-0 text-brand-500"
          strokeWidth={1.75}
        />
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-ink">
            {room ? `Current assignment · ${room}` : "No room assigned yet"}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            {!room
              ? "Assign a room from the reservation once the stay is final."
              : roomTypeChanged
                ? "Changing the room type removes this assignment."
                : "Provisional assignment · Kept if the room is free for the new dates."}
          </p>
        </div>
      </div>

      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose}>
          Cancel
        </ModalButton>
        <ModalButton disabled={!changed} onClick={onReview}>
          Review changes
        </ModalButton>
      </ModalFooter>
    </>
  );
}

type ReviewStepProps = ModifyReservationModalProps & {
  draft: StayInfo;
  pending: boolean;
  onBack: () => void;
  onSave: () => void;
};

function findShortfall(
  draft: StayInfo,
  roomType: RoomTypeAvailability | undefined,
  reservations: Reservation[],
) {
  const total = roomType?.totalRooms ?? 0;
  const start = parseDateKey(draft.checkIn);
  const nights = daysBetween(start, parseDateKey(draft.checkOut));
  for (let index = 0; index < nights; index++) {
    const night = addDays(start, index);
    const booked = reservations
      .filter(
        (item) =>
          isOnCalendar(item) &&
          item.roomType === draft.roomType &&
          occupiesNight(item, night),
      )
      .reduce((sum, item) => sum + item.rooms, 0);
    const free = Math.max(total - booked, 0);
    if (free < draft.rooms) return { night, free };
  }
  return null;
}

function ReviewStep({
  reference,
  guest,
  source,
  stay,
  draft,
  roomTypes,
  otherReservations,
  received,
  receivedLabel,
  pending,
  onBack,
  onSave,
}: ReviewStepProps) {
  const currentType = roomTypes.find((item) => item.id === stay.roomType);
  const nextType = roomTypes.find((item) => item.id === draft.roomType);
  const nightsOf = (value: StayInfo) =>
    daysBetween(parseDateKey(value.checkIn), parseDateKey(value.checkOut));
  const currentNights = nightsOf(stay);
  const nextNights = nightsOf(draft);
  const current = priceStay(
    currentType?.nightlyRate ?? 0,
    currentNights,
    stay.rooms,
  );
  const next = priceStay(nextType?.nightlyRate ?? 0, nextNights, draft.rooms);
  const delta = next.total - current.total;
  const nightsDiff = nextNights - currentNights;
  const onlyNights =
    draft.roomType === stay.roomType && draft.rooms === stay.rooms;
  const shortfall = findShortfall(draft, nextType, otherReservations);
  const roomName = nextType?.name ?? "This room type";

  const deltaLabel =
    delta === 0
      ? "No change in price"
      : onlyNights && nightsDiff !== 0
        ? `${nightsDiff > 0 ? "Increase" : "Decrease"} for ${plural(Math.abs(nightsDiff), "night")}, including taxes & fees`
        : `${delta > 0 ? "Increase" : "Decrease"}, including taxes & fees`;

  const rows = [
    {
      label: "Check-in date",
      from: formatDayDate(parseDateKey(stay.checkIn)),
      to: formatDayDate(parseDateKey(draft.checkIn)),
    },
    {
      label: "Check-out date",
      from: formatDayDate(parseDateKey(stay.checkOut)),
      to: formatDayDate(parseDateKey(draft.checkOut)),
    },
    {
      label: "Room type",
      from:
        stay.rooms > 1
          ? `${stay.rooms} × ${currentType?.name}`
          : (currentType?.name ?? ""),
      to:
        draft.rooms > 1
          ? `${draft.rooms} × ${nextType?.name}`
          : (nextType?.name ?? ""),
    },
    {
      label: "Length of stay",
      from: plural(currentNights, "night"),
      to: plural(nextNights, "night"),
    },
    {
      label: "Number of guests",
      from: formatGuests(stay.adults, stay.children),
      to: formatGuests(draft.adults, draft.children),
    },
  ];

  return (
    <>
      <ModalSummary title={`${reference} · ${guest}`} aside={source} />

      <div className="mt-4 rounded-xl border border-line">
        <div className="grid grid-cols-[minmax(0,1fr)_28px_minmax(0,1fr)] border-b border-line px-3.5 py-2.5 text-[13px] font-bold text-ink">
          <p>Current reservation</p>
          <span />
          <p>Proposed changes</p>
        </div>
        <dl className="divide-y divide-line px-3.5">
          {rows.map((row) => {
            const changed = row.from !== row.to;
            return (
              <div
                key={row.label}
                className="grid grid-cols-[minmax(0,1fr)_28px_minmax(0,1fr)] items-center py-2"
              >
                <div className="min-w-0">
                  <dt className="text-[11px] text-ink-muted">{row.label}</dt>
                  <dd className="text-[13px] font-semibold text-ink">
                    {row.from}
                  </dd>
                </div>
                <ArrowRight
                  aria-hidden="true"
                  className={cn(
                    "size-3.5",
                    changed ? "text-brand-500" : "text-ink-placeholder",
                  )}
                />
                <div className="min-w-0">
                  <dt className="text-[11px] text-ink-muted">{row.label}</dt>
                  <dd
                    className={cn(
                      "text-[13px] font-semibold",
                      changed ? "text-brand-600" : "text-ink",
                    )}
                  >
                    {row.to}
                    {changed ? (
                      <span className="sr-only"> (changed)</span>
                    ) : null}
                  </dd>
                </div>
              </div>
            );
          })}
        </dl>
      </div>

      <h3 className="mt-5 text-[15px] font-bold text-ink">
        Updated price &amp; balance
      </h3>
      <dl className="mt-2 flex flex-col gap-2 text-[13px]">
        <div className="flex justify-between gap-4">
          <dt className="text-ink-muted">Previous total</dt>
          <dd className="text-ink">{money(current.total)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-ink-muted">{deltaLabel}</dt>
          <dd className="text-ink">
            {delta < 0 ? `−${money(-delta)}` : money(delta)}
          </dd>
        </div>
        <div className="flex justify-between gap-4 border-t border-line pt-2">
          <dt className="font-semibold text-ink">New total</dt>
          <dd className="font-semibold text-ink">{money(next.total)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-ink-muted">{receivedLabel}</dt>
          <dd className="text-ink">{money(received)}</dd>
        </div>
        <div className="flex justify-between gap-4 border-t border-line pt-2">
          <dt className="font-semibold text-ink">
            {received > next.total ? "Refund due" : "Due on arrival"}
          </dt>
          <dd className="font-semibold text-ink">
            {money(Math.abs(next.total - received))}
          </dd>
        </div>
      </dl>

      {shortfall ? (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-lg border border-[#f7d9a4] bg-[#fef6e7] px-3.5 py-3"
        >
          <TriangleAlert
            className="mt-0.5 size-4 shrink-0 text-[#b45309]"
            strokeWidth={1.75}
          />
          <div>
            <p className="text-[13px] font-semibold text-[#92400e]">
              {roomName} is not available for these dates.
            </p>
            <p className="mt-0.5 text-xs text-[#92400e]/80">
              Only {plural(shortfall.free, "room")} free on{" "}
              {formatDayDate(shortfall.night)}. Go back to choose other dates or
              another room type.
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex items-start gap-2.5 rounded-lg bg-brand-50/60 px-3.5 py-3">
          <Check
            className="mt-0.5 size-4 shrink-0 text-success"
            strokeWidth={2}
          />
          <div>
            <p className="text-[13px] font-semibold text-ink">
              {roomName} is available for the{" "}
              {nightsDiff > 0 ? "extended" : "updated"} stay.
            </p>
            <p className="mt-0.5 text-xs text-ink-muted">
              PMS checks availability again when you save.
            </p>
          </div>
        </div>
      )}

      <ModalFooter>
        <ModalButton tone="secondary" onClick={onBack} disabled={pending}>
          Back to changes
        </ModalButton>
        <ModalButton
          pending={pending}
          disabled={Boolean(shortfall)}
          onClick={onSave}
        >
          Save changes
        </ModalButton>
      </ModalFooter>
    </>
  );
}
