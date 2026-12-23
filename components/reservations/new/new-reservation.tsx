"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Calendar, ChevronLeft, Info } from "lucide-react";
import { FormAlert } from "@/components/ui/form-alert";
import { LoadError } from "@/components/ui/load-error";
import { PageSpinner } from "@/components/ui/page-spinner";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { isApiError } from "@/lib/api/errors";
import { humanize } from "@/lib/api/labels";
import { availabilityApi, availabilityKeys, ratesApi } from "@/lib/api/rates";
import {
  entryMethodFor,
  readQuote,
  readReservation,
  reservationKeys,
  reservationsApi,
  type ReservationInput,
  type ReservationRecord,
} from "@/lib/api/reservations";
import { useOperationReference } from "@/lib/api/use-operation";
import { useOptionGroup, useOptionRange } from "@/lib/api/use-options";
import { useResetOnHide } from "@/lib/hooks/use-reset-on-hide";
import {
  addDays,
  daysBetween,
  formatDateRange,
  formatDayDate,
  toDateKey,
} from "@/lib/utils/dates";
import {
  formatMoney,
  formatTime,
  joinPhone,
  nightsBetween,
  plural,
} from "../format";
import { useOffers } from "../use-offers";
import { useStaffSourceOptions } from "../use-sources";
import {
  BookingStep,
  emptyBooking,
  isBookingReady,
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

const countWords = ["No", "One", "Two", "Three", "Four", "Five", "Six"];

const cardClasses = "rounded-xl border border-line bg-surface p-5";

type Hold = { id: string; expiresAt: string; key: string };

export function NewReservation() {
  const [formKey, setFormKey] = useState(0);
  useResetOnHide(() => setFormKey((key) => key + 1));

  return <NewReservationForm key={formKey} />;
}

function NewReservationForm() {
  const { propertyId, routeKey } = useWorkspace();
  const queryClient = useQueryClient();
  const operation = useOperationReference("OP-RES");
  const [step, setStep] = useState(0);
  const [checkIn, setCheckIn] = useState<Date | null>(null);
  const [checkOut, setCheckOut] = useState<Date | null>(null);
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [rooms, setRooms] = useState(1);
  const [roomTypeId, setRoomTypeId] = useState<string | null>(null);
  const [guest, setGuest] = useState<LeadGuest>(emptyGuest);
  const [booking, setBooking] = useState<BookingDetails>(emptyBooking);
  const [sendConfirmation, setSendConfirmation] = useState(true);
  const [hold, setHold] = useState<Hold | null>(null);
  const [created, setCreated] = useState<ReservationRecord | null>(null);
  const holdRef = useRef<Hold | null>(null);

  useEffect(() => {
    holdRef.current = created ? null : hold;
  }, [hold, created]);

  useEffect(
    () => () => {
      const current = holdRef.current;
      if (current) {
        availabilityApi.releaseHold(propertyId, current.id).catch(() => null);
      }
    },
    [propertyId],
  );

  const offers = useOffers();
  const bookingSources = useStaffSourceOptions();
  const paymentMethods = useOptionGroup("reservation.paymentMethods").options;
  const adultLimits = useOptionRange("reservation.guestLimits", "adults") ?? {
    min: 1,
    max: 20,
  };
  const childLimits = useOptionRange("reservation.guestLimits", "children") ?? {
    min: 0,
    max: 20,
  };
  const roomLimits = useOptionRange("reservation.guestLimits", "rooms") ?? {
    min: 1,
    max: 10,
  };
  const hasDates = Boolean(checkIn && checkOut);
  const checkInKey = checkIn ? toDateKey(checkIn) : "";
  const checkOutKey = checkOut ? toDateKey(checkOut) : "";
  const nights = checkIn && checkOut ? daysBetween(checkIn, checkOut) : 0;
  const range = checkIn && checkOut ? formatDateRange(checkIn, checkOut) : "";

  const availability = useQuery({
    queryKey: availabilityKeys.range(propertyId, checkInKey, checkOutKey),
    queryFn: () => availabilityApi.range(propertyId, checkInKey, checkOutKey),
    enabled: hasDates,
  });

  const options: RoomOption[] = (offers.data ?? []).map((offer) => {
    const row = availability.data?.find((item) => item.offerId === offer.id);
    const days = (row?.days ?? []).filter(
      (day) => day.date.slice(0, 10) < checkOutKey,
    );
    const available = days.length
      ? Math.min(...days.map((day) => Number(day.sellableDirect) || 0))
      : row
        ? 0
        : null;
    const base = { ...offer, available };
    if (available === null) {
      return { ...base, selectable: false, status: "—" };
    }
    if (available === 0) {
      return { ...base, selectable: false, status: "Sold out" };
    }
    if (available < rooms) {
      return {
        ...base,
        selectable: false,
        status: `Only ${available} available`,
      };
    }
    if (offer.maxGuests && adults + children > offer.maxGuests * rooms) {
      return { ...base, selectable: false, status: "Too many guests" };
    }
    return { ...base, selectable: true, status: `${available} available` };
  });
  const availableCount = options.filter((option) => option.selectable).length;
  const selectedRoom = options.find(
    (option) => option.id === roomTypeId && option.selectable,
  );

  const quoteInput = selectedRoom
    ? {
        offerId: selectedRoom.id,
        checkInDate: checkInKey,
        checkOutDate: checkOutKey,
        quantity: rooms,
      }
    : null;
  const quote = useQuery({
    queryKey: [
      ...reservationKeys.all(propertyId),
      "quote",
      quoteInput,
    ] as const,
    queryFn: () => ratesApi.quote(propertyId, quoteInput!),
    enabled: Boolean(quoteInput),
    select: readQuote,
    retry: false,
  });

  const ready = hasDates && Boolean(selectedRoom) && quote.isSuccess;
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
  const currency = quote.data?.currency ?? selectedRoom?.currency ?? "NGN";
  const total = quote.data?.total ?? null;
  const amountReceived =
    booking.paymentTerm === "FULL_PAYMENT"
      ? (total ?? 0)
      : booking.paymentTerm === "DEPOSIT"
        ? booking.amount
        : 0;

  const email = guest.email.trim();
  const phone = joinPhone(guest.countryCode, guest.phone);

  const buildBody = (holdIds: string[]): ReservationInput => ({
    source: booking.source,
    entryMethod: entryMethodFor(booking.source),
    leadGuestName: guest.name.trim(),
    leadGuestEmail: email || undefined,
    leadGuestPhone: phone || undefined,
    expectedArrivalTime: booking.arrivalTime || null,
    paymentTerm: booking.paymentTerm,
    rooms: [
      {
        offerId: selectedRoom?.id ?? "",
        quantity: rooms,
        checkInDate: checkInKey,
        checkOutDate: checkOutKey,
        adults,
        children,
        spaceId: null,
        nightlyRate: null,
      },
    ],
    payments:
      booking.paymentTerm !== "PAY_ON_ARRIVAL" && amountReceived > 0
        ? [
            {
              type: "PAYMENT",
              amount: amountReceived,
              method: booking.method.trim(),
              reference: booking.reference.trim() || undefined,
            },
          ]
        : [],
    notes: booking.requests.trim() || undefined,
    holdIds,
    sendConfirmation: email ? sendConfirmation : false,
  });

  const holdKey = selectedRoom
    ? `${selectedRoom.id}:${checkInKey}:${checkOutKey}:${rooms}`
    : "";

  const takeHold = async () => {
    if (hold && hold.key === holdKey && new Date(hold.expiresAt) > new Date()) {
      return hold;
    }
    if (hold) {
      await availabilityApi.releaseHold(propertyId, hold.id).catch(() => null);
      setHold(null);
    }
    const next = await availabilityApi.hold(propertyId, {
      offerId: selectedRoom?.id ?? "",
      quantity: rooms,
      checkInDate: checkInKey,
      checkOutDate: checkOutKey,
    });
    const taken = { ...next, key: holdKey };
    setHold(taken);
    return taken;
  };

  const holdMutation = useMutation({
    mutationFn: takeHold,
    onSuccess: () => goTo(1),
  });

  const validate = useMutation({
    mutationFn: (body: ReservationInput) =>
      reservationsApi.validate(propertyId, body),
  });

  const create = useMutation({
    mutationFn: async () => {
      const current = await takeHold();
      return reservationsApi.create(propertyId, {
        ...buildBody([current.id]),
        operationReference: operation.current(),
      });
    },
    onSuccess: (data) => {
      operation.settle();
      setHold(null);
      setCreated(readReservation(data));
      queryClient.invalidateQueries({
        queryKey: reservationKeys.all(propertyId),
      });
      queryClient.invalidateQueries({
        queryKey: availabilityKeys.all(propertyId),
      });
    },
    onError: (error) => operation.settle(error),
  });

  const validatedFigures = validate.data ? readQuote(validate.data) : null;
  const reviewFigures =
    validatedFigures?.total !== null && validatedFigures?.total !== undefined
      ? validatedFigures
      : (quote.data ?? null);
  const reviewError = create.error ?? validate.error;
  const conflict = isApiError(reviewError) && reviewError.status === 409;

  const goTo = (next: number) => {
    create.reset();
    if (next === 3) validate.mutate(buildBody(hold ? [hold.id] : []));
    else validate.reset();
    setStep(next);
  };

  const roomLabel = selectedRoom ? `${rooms} × ${selectedRoom.name}` : null;
  const paymentMode = paymentModes.find(
    (mode) => mode.id === booking.paymentTerm,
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
        { label: "Email", value: email },
        { label: "Phone", value: phone },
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
        {
          label: "Entry method",
          value: humanize(entryMethodFor(booking.source)),
        },
        {
          label: "Expected arrival time",
          value: booking.arrivalTime ? formatTime(booking.arrivalTime) : null,
        },
        { label: "Special requests", value: booking.requests.trim() },
      ],
    },
    {
      title: "Payment details",
      editLabel: "Edit payment",
      onEdit: () => goTo(2),
      rows: [
        { label: "Payment status", value: paymentMode?.label },
        ...(booking.paymentTerm === "PAY_ON_ARRIVAL"
          ? []
          : [
              {
                label: "Payment method",
                value:
                  paymentMethods.find(
                    (method) => method.value === booking.method,
                  )?.label ?? booking.method.trim(),
              },
            ]),
        {
          label: "Amount received",
          value: formatMoney(amountReceived, currency),
        },
      ],
    },
  ];

  const changeCheckIn = (date: Date) => {
    setCheckIn(date);
    if (checkOut && checkOut <= date) setCheckOut(null);
  };

  if (created) {
    const stays = created.stays;
    const createdNights =
      created.checkInDate && created.checkOutDate
        ? plural(
            nightsBetween(created.checkInDate, created.checkOutDate),
            "night",
            "nights",
          )
        : nightsLabel;
    return (
      <ReservationConfirmed
        routeKey={routeKey}
        reservationId={created.id}
        reference={created.reference}
        title={
          created.status && created.status !== "CONFIRMED"
            ? "Reservation saved"
            : "Reservation confirmed"
        }
        guest={`${created.leadGuestName || guest.name.trim()} · ${guests}`}
        roomType={
          stays.length && selectedRoom
            ? `${stays.length} × ${selectedRoom.name}`
            : (roomLabel ?? "")
        }
        stayDates={`${range} · ${createdNights}`}
        currency={created.currency}
        total={created.totalAmount ?? total}
        receivedLabel={
          booking.paymentTerm === "DEPOSIT"
            ? "Deposit received"
            : booking.paymentTerm === "FULL_PAYMENT"
              ? "Amount paid"
              : "Amount received"
        }
        received={created.paidAmount ?? amountReceived}
        balance={created.balance}
        emailNote={
          email && sendConfirmation
            ? `Confirmation email requested for ${email}.`
            : "Confirmation email skipped. You can send it from the reservation."
        }
      />
    );
  }

  if (offers.isPending) return <PageSpinner />;
  if (offers.isError) {
    return (
      <LoadError
        error={offers.error}
        onRetry={() => offers.refetch()}
        retrying={offers.isFetching}
      />
    );
  }

  return (
    <>
      <Link
        href={`/properties/${routeKey}/reservations`}
        className="inline-flex items-center gap-1 rounded text-[13px] font-semibold text-brand-600 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
      >
        <ChevronLeft className="size-4" />
        Back to reservations
      </Link>
      <h1 className="mt-3 text-heading font-bold text-ink">New reservation</h1>

      <div className="mt-5">
        <BookingSteps current={step} />
      </div>

      {step === 3 && conflict ? (
        <UnavailableBanner error={reviewError} />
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
                    min={adultLimits.min}
                    max={adultLimits.max}
                  />
                  <CounterField
                    label="Children"
                    value={children}
                    onChange={setChildren}
                    min={childLimits.min}
                    max={childLimits.max}
                  />
                  <CounterField
                    label="Rooms"
                    value={rooms}
                    onChange={setRooms}
                    min={roomLimits.min}
                    max={roomLimits.max}
                  />
                </div>
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted">
                <Info className="size-3.5" aria-hidden="true" />
                Guest counts are for the whole booking.
              </p>
            </section>

            <section className={cardClasses}>
              {!hasDates ? (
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
              ) : availability.isPending ? (
                <PageSpinner />
              ) : availability.isError ? (
                <LoadError
                  error={availability.error}
                  onRetry={() => availability.refetch()}
                  retrying={availability.isFetching}
                  className="py-12"
                />
              ) : (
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
                  {quote.isError ? (
                    <FormAlert error={quote.error} className="mt-4" />
                  ) : null}
                  <p className="mt-4 text-xs text-ink-muted">
                    Nightly rates can vary. Review the full price before
                    confirming.
                  </p>
                </>
              )}
            </section>
          </div>
        ) : step === 1 ? (
          <GuestStep guest={guest} onChange={setGuest} />
        ) : step === 2 ? (
          <BookingStep
            booking={booking}
            onChange={setBooking}
            total={total}
            currency={currency}
          />
        ) : (
          <ReviewStep
            sections={reviewSections}
            email={email}
            sendConfirmation={sendConfirmation}
            onSendConfirmationChange={setSendConfirmation}
          />
        )}

        {step === 3 ? (
          <BookingSummary
            heading={conflict ? "Previous price & balance" : "Price & balance"}
            nightsLabel={nightsLabel}
            figures={reviewFigures}
            amountReceived={amountReceived}
            alert={
              reviewError && !conflict ? (
                <FormAlert error={reviewError} className="mb-3" />
              ) : null
            }
            note={
              conflict
                ? undefined
                : "PMS checks availability again before reserving the room for this stay."
            }
            actionLabel={
              conflict ? "Check availability again" : "Confirm reservation"
            }
            pending={create.isPending || validate.isPending}
            onContinue={conflict ? () => goTo(0) : () => create.mutate()}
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
            figures={quote.data ?? null}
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
            pending={step === 0 && (holdMutation.isPending || quote.isFetching)}
            alert={
              step === 0 && holdMutation.error ? (
                <FormAlert error={holdMutation.error} className="mb-3" />
              ) : null
            }
            onContinue={() => {
              if (step === 0) {
                holdMutation.mutate();
              } else {
                goTo(step + 1);
              }
            }}
            onEdit={() => goTo(0)}
          />
        )}
      </div>
    </>
  );
}
