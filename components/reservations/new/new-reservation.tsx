"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Calendar, ChevronLeft, Info } from "lucide-react";
import type { KnownGuest } from "@/lib/data/reservations";
import { nairaFormat, type RoomTypeAvailability } from "@/lib/data/room-types";
import { useResetOnHide } from "@/lib/hooks/use-reset-on-hide";
import {
  addDays,
  daysBetween,
  formatDateRange,
  formatDayDate,
  toDateKey,
} from "@/lib/utils/dates";
import { wait } from "@/lib/utils/wait";
import {
  BookingStep,
  bookingSources,
  emptyBooking,
  isBookingReady,
  paymentMethods,
  paymentModes,
  type BookingDetails,
} from "./booking-step";
import { BookingSteps } from "./booking-steps";
import { BookingSummary } from "./booking-summary";
import { CounterField } from "./counter-field";
import { DateField } from "./date-field";
import { GuestStep, emptyGuest, type LeadGuest } from "./guest-step";
import { ReservationConfirmed } from "./reservation-confirmed";
import { ReviewStep, UnavailableBanner } from "./review-step";
import { RoomTypeList, type RoomOption } from "./room-type-list";
import { StaySummary } from "./stay-summary";

type NewReservationProps = {
  propertyId: string;
  roomTypes: RoomTypeAvailability[];
  knownGuests: KnownGuest[];
  nextReference: string;
};

const countWords = ["No", "One", "Two", "Three", "Four", "Five", "Six"];

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

const cardClasses = "rounded-xl border border-line bg-surface p-5";

const taxRate = 0.075;

function toRoomOption(
  room: RoomTypeAvailability,
  rooms: number,
  guests: number,
): RoomOption {
  if (room.available === 0) {
    return { ...room, selectable: false, status: "Sold out" };
  }
  if (room.available < rooms) {
    return {
      ...room,
      selectable: false,
      status: `Only ${room.available} available`,
    };
  }
  if (guests > room.maxGuests * rooms) {
    return { ...room, selectable: false, status: "Too many guests" };
  }
  return { ...room, selectable: true, status: `${room.available} available` };
}

export function NewReservation(props: NewReservationProps) {
  const [formKey, setFormKey] = useState(0);
  useResetOnHide(() => setFormKey((key) => key + 1));

  return <NewReservationForm key={formKey} {...props} />;
}

function NewReservationForm({
  propertyId,
  roomTypes,
  knownGuests,
  nextReference,
}: NewReservationProps) {
  const [step, setStep] = useState(0);
  const [checkIn, setCheckIn] = useState<Date | null>(null);
  const [checkOut, setCheckOut] = useState<Date | null>(null);
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [rooms, setRooms] = useState(1);
  const [roomTypeId, setRoomTypeId] = useState<string | null>(null);
  const [guest, setGuest] = useState<LeadGuest>(emptyGuest);
  const [booking, setBooking] = useState<BookingDetails>(emptyBooking);
  const [sendConfirmation, setSendConfirmation] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [soldOut, setSoldOut] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();
  const [confirmed, setConfirmed] = useState(false);

  const hasDates = Boolean(checkIn && checkOut);
  const nights = checkIn && checkOut ? daysBetween(checkIn, checkOut) : 0;
  const range = checkIn && checkOut ? formatDateRange(checkIn, checkOut) : "";
  const stayKey =
    checkIn && checkOut ? `${toDateKey(checkIn)}:${toDateKey(checkOut)}` : "";
  const options = roomTypes.map((room) =>
    toRoomOption(
      soldOut.includes(`${room.id}:${stayKey}`)
        ? { ...room, available: 0 }
        : room,
      rooms,
      adults + children,
    ),
  );
  const availableCount = options.filter((option) => option.selectable).length;
  const selectedRoom = options.find(
    (option) => option.id === roomTypeId && option.selectable,
  );
  const ready = hasDates && Boolean(selectedRoom);
  const guestReady =
    guest.name.trim() !== "" &&
    (guest.phone.trim() !== "" || guest.email.trim() !== "");

  const guests = [
    plural(adults, "adult", "adults"),
    children ? plural(children, "child", "children") : null,
  ]
    .filter(Boolean)
    .join(", ");

  const nightsLabel = plural(nights, "night", "nights");
  const roomCharges = selectedRoom
    ? selectedRoom.nightlyRate * nights * rooms
    : 0;
  const taxes = Math.round(roomCharges * taxRate);
  const amountReceived =
    booking.paymentMode === "full"
      ? roomCharges + taxes
      : booking.paymentMode === "deposit"
        ? booking.amount
        : 0;

  const goTo = (next: number) => {
    setConflict(false);
    setStep(next);
  };

  const confirmReservation = () => {
    startTransition(async () => {
      await wait(800);
      if (selectedRoom && rooms >= selectedRoom.available) {
        setConflict(true);
        return;
      }
      setConfirmed(true);
    });
  };

  const checkAvailabilityAgain = () => {
    if (selectedRoom) {
      setSoldOut((current) => [...current, `${selectedRoom.id}:${stayKey}`]);
    }
    goTo(0);
  };

  const roomLabel = selectedRoom ? `${rooms} × ${selectedRoom.name}` : null;
  const paymentMode = paymentModes.find(
    (mode) => mode.id === booking.paymentMode,
  );
  const reviewSections = [
    {
      title: "Stay details",
      editLabel: "Edit stay",
      onEdit: () => goTo(0),
      rows: [
        { label: "Check-in", value: checkIn && formatDayDate(checkIn) },
        { label: "Check-out", value: checkOut && formatDayDate(checkOut) },
        { label: "Room type", value: roomLabel },
        { label: "Guests", value: guests },
      ],
    },
    {
      title: "Lead guest",
      editLabel: "Edit guest",
      onEdit: () => goTo(1),
      rows: [
        { label: "Full name", value: guest.name.trim() },
        { label: "Email", value: guest.email.trim() },
        {
          label: "Phone",
          value: guest.phone && `${guest.countryCode} ${guest.phone}`,
        },
      ],
    },
    {
      title: "Booking details",
      editLabel: "Edit booking",
      onEdit: () => goTo(2),
      rows: [
        {
          label: "Booking source",
          value: bookingSources.find((item) => item.value === booking.source)
            ?.label,
        },
        { label: "Entry method", value: "Manual entry" },
        { label: "Special requests", value: booking.requests.trim() },
      ],
    },
    {
      title: "Payment details",
      editLabel: "Edit payment",
      onEdit: () => goTo(2),
      rows: [
        { label: "Payment status", value: paymentMode?.label },
        ...(booking.paymentMode === "arrival"
          ? []
          : [
              {
                label: "Payment method",
                value: paymentMethods.find(
                  (item) => item.value === booking.method,
                )?.label,
              },
            ]),
        { label: "Amount received", value: nairaFormat.format(amountReceived) },
      ],
    },
  ];

  const changeCheckIn = (date: Date) => {
    setCheckIn(date);
    if (checkOut && checkOut <= date) setCheckOut(null);
  };

  if (confirmed) {
    const email = guest.email.trim();
    return (
      <ReservationConfirmed
        propertyId={propertyId}
        reference={nextReference}
        guest={`${guest.name.trim()} · ${guests}`}
        roomType={roomLabel ?? ""}
        stayDates={`${range} · ${nightsLabel}`}
        total={roomCharges + taxes}
        receivedLabel={
          booking.paymentMode === "deposit"
            ? "Deposit received"
            : booking.paymentMode === "full"
              ? "Amount paid"
              : "Amount received"
        }
        received={amountReceived}
        emailNote={
          email && sendConfirmation
            ? `Confirmation email sent to ${email}.`
            : "Confirmation email skipped. You can send it from the reservation."
        }
      />
    );
  }

  return (
    <>
      <Link
        href={`/properties/${propertyId}/reservations`}
        className="inline-flex items-center gap-1 rounded text-[13px] font-semibold text-brand-600 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
      >
        <ChevronLeft className="size-4" />
        Back to reservations
      </Link>
      <h1 className="mt-3 text-heading font-bold text-ink">New reservation</h1>

      <div className="mt-5">
        <BookingSteps current={step} />
      </div>

      {step === 3 && conflict && selectedRoom && checkOut ? (
        <UnavailableBanner
          roomName={selectedRoom.name}
          range={range.replace(` ${checkOut.getFullYear()}`, "")}
        />
      ) : null}

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        {step === 0 ? (
          <div className="flex flex-col gap-4">
            <section className={cardClasses}>
              <h2 className="text-lg font-bold text-ink">Stay details</h2>
              <p className="mt-0.5 text-[13px] text-ink-muted">
                Enter dates and guest numbers to find rooms for the full stay.
              </p>
              <div className="relative mt-4 flex flex-wrap gap-x-3 gap-y-4">
                <div className="grid flex-1 grid-cols-2 gap-3 sm:flex sm:flex-none">
                  <DateField
                    label="Check-in"
                    value={checkIn}
                    onChange={changeCheckIn}
                  />
                  <DateField
                    label="Check-out"
                    value={checkOut}
                    onChange={setCheckOut}
                    rangeStart={checkIn}
                    minDate={checkIn ? addDays(checkIn, 1) : null}
                  />
                </div>
                <div className="flex flex-wrap gap-3">
                  <CounterField
                    label="Adults"
                    value={adults}
                    onChange={setAdults}
                    min={1}
                    max={20}
                  />
                  <CounterField
                    label="Children"
                    value={children}
                    onChange={setChildren}
                    min={0}
                    max={20}
                  />
                  <CounterField
                    label="Rooms"
                    value={rooms}
                    onChange={setRooms}
                    min={1}
                    max={10}
                  />
                </div>
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted">
                <Info className="size-3.5" aria-hidden="true" />
                Guest counts are for the whole booking.
              </p>
            </section>

            <section className={cardClasses}>
              {hasDates ? (
                <>
                  <h2 className="text-lg font-bold text-ink">
                    Choose a room type
                  </h2>
                  <p className="mt-0.5 mb-4 text-[13px] text-ink-muted">
                    {countWords[availableCount] ?? availableCount}{" "}
                    {availableCount === 1 ? "room type" : "room types"}{" "}
                    available for {range}.
                  </p>
                  <RoomTypeList
                    options={options}
                    value={selectedRoom?.id ?? null}
                    onChange={setRoomTypeId}
                  />
                  <p className="mt-4 text-xs text-ink-muted">
                    Nightly rates can vary. Review the full price before
                    confirming.
                  </p>
                </>
              ) : (
                <div className="flex flex-col items-center py-12 text-center">
                  <div className="flex size-11 items-center justify-center rounded-full bg-brand-50">
                    <Calendar
                      className="size-5 text-brand-500"
                      strokeWidth={1.75}
                    />
                  </div>
                  <h2 className="mt-3 text-lg font-bold text-ink">
                    Select dates to see available rooms
                  </h2>
                  <p className="mt-1 text-[13px] text-ink-muted">
                    Room types and nightly rates appear once both dates are
                    selected.
                  </p>
                </div>
              )}
            </section>
          </div>
        ) : step === 1 ? (
          <GuestStep
            propertyId={propertyId}
            guest={guest}
            onChange={setGuest}
            knownGuests={knownGuests}
          />
        ) : step === 2 ? (
          <BookingStep
            booking={booking}
            onChange={setBooking}
            total={roomCharges + taxes}
          />
        ) : (
          <ReviewStep
            sections={reviewSections}
            email={guest.email.trim()}
            sendConfirmation={sendConfirmation}
            onSendConfirmationChange={setSendConfirmation}
          />
        )}

        {step === 3 ? (
          <BookingSummary
            heading={conflict ? "Previous price & balance" : "Price & balance"}
            nightsLabel={nightsLabel}
            roomCharges={roomCharges}
            taxes={taxes}
            amountReceived={amountReceived}
            note={
              conflict
                ? undefined
                : "PMS checks availability again before reserving the room for this stay."
            }
            actionLabel={
              conflict ? "Check availability again" : "Confirm reservation"
            }
            pending={pending}
            onContinue={conflict ? checkAvailabilityAgain : confirmReservation}
          />
        ) : step === 2 ? (
          <BookingSummary
            heading="Booking summary"
            details={
              <>
                <p className="mt-1 text-[13px] font-semibold text-ink">
                  {guest.name.trim()} · {guests}
                </p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {range} · {roomLabel}
                </p>
              </>
            }
            nightsLabel={nightsLabel}
            roomCharges={roomCharges}
            taxes={taxes}
            amountReceived={amountReceived}
            actionLabel="Review reservation"
            ready={isBookingReady(booking)}
            onContinue={() => goTo(3)}
            backLabel="Back to guest details"
            onBack={() => goTo(1)}
          />
        ) : (
          <StaySummary
            dates={hasDates ? `${range} · ${nightsLabel}` : null}
            guests={guests}
            roomType={roomLabel}
            step={step}
            ready={step === 0 ? ready : guestReady}
            onContinue={() => goTo(step + 1)}
            onEdit={() => goTo(0)}
          />
        )}
      </div>
    </>
  );
}
