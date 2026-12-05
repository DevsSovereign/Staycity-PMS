"use client";

import { useState, useTransition } from "react";
import {
  ChevronLeft,
  LoaderCircle,
  Mail,
  MapPin,
  Pencil,
  Phone,
} from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import {
  buildTimeline,
  formatGuests,
  formatPhone,
  getRoomOptions,
  priceStay,
  type ActionStamps,
  type GuestInfo,
  type LogEntry,
  type ReservationDetails,
  type Stamp,
  type StayInfo,
} from "@/lib/data/reservation-details";
import {
  getOptionLabel,
  reservationTabs,
  type Reservation,
  type ReservationStatus,
} from "@/lib/data/reservations";
import { nairaFormat, type RoomTypeAvailability } from "@/lib/data/room-types";
import { useToday } from "@/lib/hooks/use-today";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import {
  daysBetween,
  formatDate,
  formatDateRange,
  formatLongDate,
  parseDateKey,
  toDateKey,
} from "@/lib/utils/dates";
import { wait } from "@/lib/utils/wait";
import { StatusBadge } from "../status-badge";
import { CancelReservationModal } from "./cancel-reservation-modal";
import {
  Card,
  FieldGrid,
  InfoStrip,
  Pill,
  outlineButton,
  textButton,
} from "./detail-card";
import { EditGuestModal } from "./edit-guest-modal";
import { ModifyReservationModal } from "./modify-reservation-modal";
import { NoShowModal } from "./no-show-modal";
import { PaymentSummary } from "./payment-summary";
import {
  ActionsMenu,
  RoomMenu,
  type ReservationAction,
} from "./reservation-menus";
import { ReservationTimeline } from "./reservation-timeline";

type ModalId = "guest" | "modify" | "cancel" | "no-show";

type PaymentKey = Reservation["payment"];

const paymentBadges: Record<PaymentKey, { label: string; className: string }> =
  {
    "fully-paid": { label: "Paid", className: "bg-success-50 text-success" },
    "deposit-paid": {
      label: "Deposit paid",
      className: "bg-[#fef6e7] text-[#b45309]",
    },
    "pay-on-arrival": {
      label: "Unpaid",
      className: "bg-[#f2f4f7] text-ink-muted",
    },
    "refund-pending": {
      label: "Refund pending",
      className: "bg-[#fef6e7] text-[#b45309]",
    },
    "no-refund-due": {
      label: "No refund due",
      className: "bg-[#f2f4f7] text-ink-muted",
    },
  };

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

function nowStamp(): Stamp {
  const now = new Date();
  return {
    date: toDateKey(now),
    time: new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
    }).format(now),
  };
}

type ReservationDetailsViewProps = {
  propertyId: string;
  details: ReservationDetails;
  roomTypes: RoomTypeAvailability[];
  otherReservations: Reservation[];
};

export function ReservationDetailsView({
  propertyId,
  details,
  roomTypes,
  otherReservations,
}: ReservationDetailsViewProps) {
  const today = useToday();
  const [guest, setGuest] = useState<GuestInfo>({
    name: details.guest,
    email: details.email,
    countryCode: details.countryCode,
    phone: details.phone,
  });
  const [stay, setStay] = useState<StayInfo>({
    checkIn: details.checkIn,
    checkOut: details.checkOut,
    roomType: details.roomType,
    rooms: details.rooms,
    adults: details.adults,
    children: details.children,
  });
  const [status, setStatus] = useState<ReservationStatus>(details.status);
  const [stamps, setStamps] = useState<ActionStamps>({});
  const [log, setLog] = useState<LogEntry[]>([]);
  const [room, setRoom] = useState<string | null>(null);
  const [sentAt, setSentAt] = useState<string | null>(null);
  const [sending, startSending] = useTransition();
  const [modal, setModal] = useState<ModalId | null>(null);

  const closeModal = () => setModal(null);
  const addLog = (title: string, suffix = " by Front Desk") =>
    setLog((current) => [...current, { title, stamp: nowStamp(), suffix }]);

  const money = (amount: number) => nairaFormat.format(amount);
  const shortDate = (key: string) => formatDate(parseDateKey(key));
  const roomType = roomTypes.find((item) => item.id === stay.roomType);
  const roomTypeName = getOptionLabel("roomType", stay.roomType);
  const nights = daysBetween(
    parseDateKey(stay.checkIn),
    parseDateKey(stay.checkOut),
  );
  const { roomCharges, taxes, total } = priceStay(
    roomType?.nightlyRate ?? 0,
    nights,
    stay.rooms,
  );
  const received = details.payments.reduce((sum, item) => sum + item.amount, 0);
  const isClosed = status === "cancelled" || status === "no-show";
  const canEdit = status === "confirmed" || status === "checked-in";
  const due =
    isClosed || status === "checked-out" ? 0 : Math.max(total - received, 0);
  const paymentKey: PaymentKey =
    details.payment === "fully-paid" || details.payment === "deposit-paid"
      ? received >= total
        ? "fully-paid"
        : "deposit-paid"
      : details.payment;
  const receivedLabel =
    paymentKey === "deposit-paid"
      ? "Deposit already received"
      : "Amount already received";
  const source = getOptionLabel("bookingSource", details.bookingSource);
  const stayRange = formatDateRange(
    parseDateKey(stay.checkIn),
    parseDateKey(stay.checkOut),
  );
  const summaryTitle = `${details.reference} · ${guest.name}`;
  const summaryMeta = `${stayRange} · ${stay.rooms} × ${roomTypeName}`;
  const arrived = today !== null && stay.checkIn <= today;

  const timeline = buildTimeline(
    { ...details, ...stay },
    status,
    stamps,
    log,
    shortDate,
    money,
  );

  const actions: ReservationAction[] = [
    ...(status === "confirmed"
      ? [
          { id: "check-in", label: "Check in" },
          ...(arrived ? [{ id: "no-show", label: "Mark as no-show" }] : []),
          { id: "cancel", label: "Cancel reservation", danger: true },
        ]
      : []),
    ...(status === "checked-in"
      ? [{ id: "check-out", label: "Check out" }]
      : []),
    {
      id: "print",
      label: status === "checked-out" ? "Print invoice" : "Print reservation",
    },
  ];

  const changeStatus = (
    next: Exclude<ReservationStatus, "confirmed">,
    note?: string,
  ) => {
    setStamps((current) => ({ ...current, [next]: { ...nowStamp(), note } }));
    setStatus(next);
  };

  const handleAction = (id: string) => {
    if (id === "check-in") {
      changeStatus("checked-in");
      toast({
        title: "Guest checked in",
        description: `${guest.name} is now in house${room ? ` in ${room}` : ""}.`,
      });
    } else if (id === "check-out") {
      changeStatus("checked-out");
      toast({
        title: "Guest checked out",
        description: `${guest.name} has checked out. ${room ?? "The room"} is ready for housekeeping.`,
      });
    } else if (id === "cancel" || id === "no-show") {
      setModal(id);
    } else {
      window.print();
    }
  };

  const assignRoom = (next: string) => {
    setRoom(next);
    addLog(`${next} assigned`);
    toast({
      title: `${next} assigned`,
      description: `${details.reference} · ${guest.name}`,
    });
  };

  const sendConfirmation = () => {
    if (!guest.email) {
      toast({
        tone: "danger",
        title: "No email address on file",
        description: "Add the guest's email address to send a confirmation.",
      });
      setModal("guest");
      return;
    }
    startSending(async () => {
      await wait(800);
      const stamp = nowStamp();
      setSentAt(`${shortDate(stamp.date)}, ${stamp.time}`);
      addLog("Confirmation email sent", ` to ${guest.email}`);
      toast({
        title: "Confirmation email sent",
        description: `Sent to ${guest.email}.`,
      });
    });
  };

  const saveGuest = (next: GuestInfo) => {
    setGuest(next);
    closeModal();
    addLog("Guest details updated");
    toast({
      title: "Guest details updated",
      description: `Changes to ${next.name} were saved.`,
    });
  };

  const saveStay = (next: StayInfo, reason: string) => {
    if (next.roomType !== stay.roomType) setRoom(null);
    setStay(next);
    closeModal();
    addLog("Reservation modified", reason ? ` · ${reason}` : " by Front Desk");
    const nextNights = daysBetween(
      parseDateKey(next.checkIn),
      parseDateKey(next.checkOut),
    );
    toast({
      title: "Reservation updated",
      description: `${details.reference} now runs ${formatDateRange(
        parseDateKey(next.checkIn),
        parseDateKey(next.checkOut),
      )} · ${plural(nextNights, "night", "nights")}.`,
    });
  };

  const confirmCancel = (reason: string, note: string) => {
    changeStatus("cancelled", note ? `${reason} · ${note}` : reason);
    setRoom(null);
    closeModal();
    toast({
      title: "Reservation cancelled",
      description: `Inventory for ${stayRange} has been released.`,
    });
  };

  const confirmNoShow = (note: string) => {
    changeStatus("no-show", note || undefined);
    setRoom(null);
    closeModal();
    toast({
      title: "Marked as no-show",
      description: `${summaryTitle} was marked as a no-show.`,
    });
  };

  return (
    <>
      <Link
        href={`/properties/${propertyId}/reservations`}
        className={cn(textButton, "self-start")}
      >
        <ChevronLeft className="size-4" />
        Back to reservations
      </Link>

      <header className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-heading font-bold text-ink">
              Reservation Details
            </h1>
            <StatusBadge status={status} />
            <Pill className={paymentBadges[paymentKey].className}>
              {getOptionLabel("payment", paymentKey)}
            </Pill>
          </div>
          <p className="mt-1 text-sm text-ink-muted">
            View booking information, manage the reservation and take necessary
            actions.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {canEdit ? (
            <button
              type="button"
              onClick={() => setModal("modify")}
              className={cn(outlineButton, "h-11 px-5")}
            >
              <Pencil className="size-4" strokeWidth={1.75} />
              Modify Reservation
            </button>
          ) : null}
          <ActionsMenu actions={actions} onAction={handleAction} />
        </div>
      </header>

      <div className="mt-6 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card
            title="Guest Information"
            action={
              isClosed ? null : (
                <button
                  type="button"
                  onClick={() => setModal("guest")}
                  className={textButton}
                >
                  <Pencil className="size-3.5" strokeWidth={1.75} />
                  Edit
                </button>
              )
            }
          >
            <div className="mt-4 flex items-start gap-4">
              <Avatar
                name={guest.name}
                className="size-16 text-lg sm:size-20 sm:text-xl"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[15px] font-semibold text-ink">
                    {guest.name}
                  </p>
                  {details.vip ? (
                    <span className="inline-flex h-5 items-center rounded-full bg-[#fef6e7] px-2 text-[11px] font-semibold text-[#b45309]">
                      VIP Guest
                    </span>
                  ) : null}
                </div>
                <ul className="mt-2 flex flex-col gap-1.5 text-[13px] text-ink-muted">
                  {[
                    {
                      icon: Mail,
                      label: "Email",
                      value: guest.email || "No email added",
                    },
                    {
                      icon: Phone,
                      label: "Phone",
                      value:
                        formatPhone(guest.countryCode, guest.phone) ||
                        "No phone added",
                    },
                    { icon: MapPin, label: "Country", value: details.country },
                  ].map(({ icon: Icon, label, value }) => (
                    <li key={label} className="flex min-w-0 items-center gap-2">
                      <Icon
                        className="size-4 shrink-0"
                        strokeWidth={1.75}
                        aria-label={label}
                      />
                      <span className="truncate">{value}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            {isClosed ? null : (
              <InfoStrip
                label="Room assignment"
                value={room ?? "Unassigned"}
                action={
                  status === "checked-out" ? null : (
                    <RoomMenu
                      rooms={getRoomOptions(
                        stay.roomType,
                        roomType?.totalRooms ?? 0,
                      )}
                      value={room}
                      onChange={assignRoom}
                    />
                  )
                }
              />
            )}
          </Card>

          <Card title="Stay information">
            <FieldGrid
              fields={[
                {
                  label: "Check-in",
                  value: formatLongDate(parseDateKey(stay.checkIn)),
                },
                {
                  label: "Check-out",
                  value: formatLongDate(parseDateKey(stay.checkOut)),
                },
                {
                  label: "Length of stay",
                  value: plural(nights, "night", "nights"),
                },
                { label: "Room type", value: roomTypeName },
                {
                  label: "Room quantity",
                  value: plural(stay.rooms, "Room", "Rooms"),
                },
                {
                  label: "Guests",
                  value: formatGuests(stay.adults, stay.children).replace(
                    /\b\w/g,
                    (c) => c.toUpperCase(),
                  ),
                },
              ]}
            />
          </Card>

          <Card title="Booking information">
            <FieldGrid
              fields={[
                { label: "Reservation ID", value: details.reference },
                { label: "Booking source", value: source },
                { label: "Date booked", value: shortDate(details.bookedOn) },
                { label: "Entry Method", value: details.entryMethod },
                {
                  label: "Booking status",
                  value:
                    reservationTabs.find((tab) => tab.id === status)?.label ??
                    status,
                },
                { label: "Special requests", value: details.specialRequests },
              ]}
            />
            <InfoStrip
              label="Guest confirmation email"
              value={sentAt ? `Sent to ${guest.email} · ${sentAt}` : "Not sent"}
              action={
                isClosed ? null : (
                  <button
                    type="button"
                    onClick={sendConfirmation}
                    disabled={sending}
                    aria-busy={sending || undefined}
                    className={cn(outlineButton, "min-w-[150px]")}
                  >
                    {sending ? (
                      <LoaderCircle
                        className="size-4 animate-spin"
                        aria-label="Loading"
                      />
                    ) : sentAt ? (
                      "Resend confirmation"
                    ) : (
                      "Send confirmation"
                    )}
                  </button>
                )
              }
            />
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <PaymentSummary
            nights={nights}
            roomCharges={roomCharges}
            taxes={taxes}
            total={total}
            received={received}
            due={due}
            badge={paymentBadges[paymentKey]}
            payments={details.payments}
          />
          <ReservationTimeline events={timeline} />
        </div>
      </div>

      {modal === "guest" ? (
        <EditGuestModal
          onClose={closeModal}
          reference={details.reference}
          source={source}
          guest={guest}
          onSave={saveGuest}
        />
      ) : null}
      {modal === "modify" ? (
        <ModifyReservationModal
          onClose={closeModal}
          reference={details.reference}
          guest={guest.name}
          source={source}
          stay={stay}
          checkInLocked={status === "checked-in"}
          room={room}
          roomTypes={roomTypes}
          otherReservations={otherReservations}
          received={received}
          receivedLabel={receivedLabel}
          onSave={saveStay}
        />
      ) : null}
      {modal === "cancel" ? (
        <CancelReservationModal
          onClose={closeModal}
          title={summaryTitle}
          meta={summaryMeta}
          source={source}
          received={received}
          receivedLabel={receivedLabel}
          onConfirm={confirmCancel}
        />
      ) : null}
      {modal === "no-show" ? (
        <NoShowModal
          onClose={closeModal}
          title={summaryTitle}
          meta={summaryMeta}
          source={source}
          checkIn={stay.checkIn}
          onConfirm={confirmNoShow}
        />
      ) : null}
    </>
  );
}
