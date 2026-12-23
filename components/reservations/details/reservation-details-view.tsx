"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, LoaderCircle, Mail, Pencil, Phone } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { FormAlert } from "@/components/ui/form-alert";
import { LoadError } from "@/components/ui/load-error";
import { PageSpinner } from "@/components/ui/page-spinner";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { humanize } from "@/lib/api/labels";
import { availabilityKeys } from "@/lib/api/rates";
import {
  readReservation,
  reservationKeys,
  reservationsApi,
} from "@/lib/api/reservations";
import { useToday } from "@/lib/hooks/use-today";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import {
  formatDateRange,
  formatLongDate,
  parseDateKey,
} from "@/lib/utils/dates";
import {
  formatStamp,
  formatTime,
  nightsBetween,
  offerSummary,
  plural,
  sourceLabel,
} from "../format";
import { stayAction } from "../row-actions";
import { StatusBadge } from "../status-badge";
import { useOffers } from "../use-offers";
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
import { ActionsMenu, type ReservationAction } from "./reservation-menus";
import { ReservationTimeline } from "./reservation-timeline";
import { LateArrivalModal, ReinstateModal } from "./status-modals";

type ModalId =
  "guest" | "modify" | "cancel" | "no-show" | "late-arrival" | "reinstate";

const paymentTones: Record<string, string> = {
  FULL_PAYMENT: "bg-success-50 text-success",
  DEPOSIT: "bg-[#fef6e7] text-[#b45309]",
  PAY_ON_ARRIVAL: "bg-[#f2f4f7] text-ink-muted",
};

const timelineQuery = { page: 1, pageSize: 50 };

export function ReservationDetailsView({
  reservationId,
}: {
  reservationId: string;
}) {
  const { propertyId, routeKey, can } = useWorkspace();
  const queryClient = useQueryClient();
  const browserToday = useToday();
  const [modal, setModal] = useState<ModalId | null>(null);
  const [sent, setSent] = useState<{ to: string; at: string } | null>(null);
  const offers = useOffers();

  const detail = useQuery({
    queryKey: reservationKeys.detail(propertyId, reservationId),
    queryFn: () => reservationsApi.get(propertyId, reservationId),
    select: readReservation,
  });
  const ledger = useQuery({
    queryKey: reservationKeys.ledger(propertyId, reservationId),
    queryFn: () => reservationsApi.ledger(propertyId, reservationId),
  });
  const timeline = useQuery({
    queryKey: reservationKeys.timeline(
      propertyId,
      reservationId,
      timelineQuery,
    ),
    queryFn: () =>
      reservationsApi.timeline(propertyId, reservationId, timelineQuery),
  });

  const refresh = () => {
    queryClient.invalidateQueries({
      queryKey: reservationKeys.all(propertyId),
    });
    queryClient.invalidateQueries({
      queryKey: availabilityKeys.all(propertyId),
    });
  };

  const resend = useMutation({
    mutationFn: () =>
      reservationsApi.resendConfirmation(propertyId, reservationId),
    onSuccess: (data) => {
      const stamp = formatStamp(data.requestedAt);
      setSent({ to: data.sentTo, at: `${stamp.date}, ${stamp.time}` });
      refresh();
      toast({
        title: "Confirmation email sent",
        description: `Sent to ${data.sentTo}.`,
      });
    },
  });

  if (detail.isPending) return <PageSpinner />;
  if (detail.isError) {
    return (
      <LoadError
        error={detail.error}
        onRetry={() => detail.refetch()}
        retrying={detail.isFetching}
      />
    );
  }

  const reservation = {
    ...detail.data,
    id: detail.data.id || reservationId,
  };
  const offerList = offers.data ?? [];
  const closeModal = () => setModal(null);
  const finish = (title: string, description?: string) => {
    closeModal();
    refresh();
    toast({ title, description });
  };

  const today = reservation.date ?? browserToday;
  const writable = can("reservations.write");
  const status = reservation.status;
  const stays = reservation.stays;
  const hasArrived = stays.some(
    (stay) => stay.status === "CHECKED_IN" || stay.status === "CHECKED_OUT",
  );
  const hasPending = stays.some((stay) => stay.status === "PENDING");
  const isOpen = ["ENQUIRY", "DRAFT", "CONFIRMED"].includes(status);
  const isClosed = status === "CANCELLED" || reservation.noShow;
  const canEdit =
    writable &&
    isOpen &&
    !reservation.noShow &&
    stays.some(
      (stay) =>
        stay.stayId &&
        (stay.status === null ||
          stay.status === "PENDING" ||
          stay.status === "CHECKED_IN"),
    );
  const arrived =
    today !== null &&
    reservation.checkInDate !== null &&
    reservation.checkInDate <= today;

  const nights = nightsBetween(
    reservation.checkInDate,
    reservation.checkOutDate,
  );
  const roomTypeName = offerSummary(stays, offerList) || "—";
  const source = sourceLabel(reservation.source, reservation.sourceLabel);
  const stayRange =
    reservation.checkInDate && reservation.checkOutDate
      ? formatDateRange(
          parseDateKey(reservation.checkInDate),
          parseDateKey(reservation.checkOutDate),
        )
      : "";
  const summaryTitle = `${reservation.reference} · ${reservation.leadGuestName}`;
  const summaryMeta = `${stayRange} · ${stays.length} × ${roomTypeName}`;
  const adults = stays.reduce((sum, stay) => sum + stay.adults, 0);
  const children = stays.reduce((sum, stay) => sum + stay.children, 0);
  const assignedRooms = stays
    .map((stay) => stay.room?.identifier)
    .filter(Boolean)
    .join(", ");
  const paymentBadge = reservation.paymentTerm
    ? {
        label: humanize(reservation.paymentTerm),
        className:
          paymentTones[reservation.paymentTerm] ??
          "bg-[#f2f4f7] text-ink-muted",
      }
    : null;
  const stay = can("frontdesk.write") ? stayAction(reservation) : null;
  const checkedInStay = stays.find((item) => item.status === "CHECKED_IN");
  const headerStatus = reservation.noShow
    ? "NO_SHOW"
    : checkedInStay
      ? "CHECKED_IN"
      : status;
  const headerLabel = reservation.noShow
    ? null
    : checkedInStay
      ? checkedInStay.statusLabel
      : reservation.statusLabel;

  const actions: ReservationAction[] = [
    ...(stay
      ? [
          {
            id: "stay",
            label: stay.label,
            href: `/properties/${routeKey}/front-desk/stays/${encodeURIComponent(stay.stayId)}`,
          },
        ]
      : []),
    ...(writable && status === "CONFIRMED" && !reservation.noShow && hasPending
      ? [
          { id: "late-arrival", label: "Record late arrival" },
          ...(arrived ? [{ id: "no-show", label: "Mark as no-show" }] : []),
        ]
      : []),
    ...(writable && reservation.noShow
      ? [{ id: "reinstate", label: "Reinstate reservation" }]
      : []),
    ...(writable && isOpen && !reservation.noShow && !hasArrived
      ? [{ id: "cancel", label: "Cancel reservation", danger: true }]
      : []),
    {
      id: "print",
      label: status === "COMPLETED" ? "Print invoice" : "Print reservation",
    },
  ];

  const handleAction = (id: string) => {
    if (id === "print") window.print();
    else setModal(id as ModalId);
  };

  const timelineEvents = (timeline.data?.items ?? []).map((item) => {
    const stamp = formatStamp(item.occurredAt);
    return {
      id: item.id,
      type: item.type,
      title: item.title,
      detail: [
        item.description,
        item.actorName,
        stamp.time ? `${stamp.date}, ${stamp.time}` : stamp.date,
      ]
        .filter(Boolean)
        .join(" · "),
    };
  });

  return (
    <>
      <Link
        href={`/properties/${routeKey}/reservations`}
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
            <StatusBadge status={headerStatus} label={headerLabel} />
            {paymentBadge ? (
              <Pill className={paymentBadge.className}>
                {paymentBadge.label}
              </Pill>
            ) : null}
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
              writable && !isClosed && status !== "COMPLETED" ? (
                <button
                  type="button"
                  onClick={() => setModal("guest")}
                  className={textButton}
                >
                  <Pencil className="size-3.5" strokeWidth={1.75} />
                  Edit
                </button>
              ) : null
            }
          >
            <div className="mt-4 flex items-start gap-4">
              <Avatar
                name={reservation.leadGuestName}
                className="size-16 text-lg sm:size-20 sm:text-xl"
              />
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-ink">
                  {reservation.leadGuestName}
                </p>
                <ul className="mt-2 flex flex-col gap-1.5 text-[13px] text-ink-muted">
                  {[
                    {
                      icon: Mail,
                      label: "Email",
                      value: reservation.leadGuestEmail || "No email added",
                    },
                    {
                      icon: Phone,
                      label: "Phone",
                      value: reservation.leadGuestPhone || "No phone added",
                    },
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
                value={assignedRooms || "Assigned at check-in"}
              />
            )}
          </Card>

          <Card title="Stay information">
            <FieldGrid
              fields={[
                {
                  label: "Check-in",
                  value: reservation.checkInDate
                    ? formatLongDate(parseDateKey(reservation.checkInDate))
                    : "—",
                },
                {
                  label: "Check-out",
                  value: reservation.checkOutDate
                    ? formatLongDate(parseDateKey(reservation.checkOutDate))
                    : "—",
                },
                {
                  label: "Length of stay",
                  value: plural(nights, "night", "nights"),
                },
                { label: "Room type", value: roomTypeName },
                {
                  label: "Room quantity",
                  value: plural(stays.length, "Room", "Rooms"),
                },
                {
                  label: "Guests",
                  value: [
                    plural(adults, "Adult", "Adults"),
                    children ? plural(children, "Child", "Children") : null,
                  ]
                    .filter(Boolean)
                    .join(", "),
                },
                ...(reservation.expectedArrivalTime
                  ? [
                      {
                        label: "Expected arrival time",
                        value: formatTime(reservation.expectedArrivalTime),
                      },
                    ]
                  : []),
              ]}
            />
            {reservation.lateArrivalUntil ? (
              <InfoStrip
                label="Late arrival"
                value={(() => {
                  const stamp = formatStamp(reservation.lateArrivalUntil);
                  return `Expected by ${stamp.date}, ${stamp.time}`;
                })()}
              />
            ) : null}
          </Card>

          <Card title="Booking information">
            <FieldGrid
              fields={[
                { label: "Reservation ID", value: reservation.reference },
                { label: "Booking source", value: source },
                {
                  label: "Date booked",
                  value: reservation.createdAt
                    ? formatStamp(reservation.createdAt).date
                    : "—",
                },
                {
                  label: "Entry Method",
                  value: reservation.entryMethod
                    ? humanize(reservation.entryMethod)
                    : "—",
                },
                {
                  label: "Booking status",
                  value: reservation.statusLabel || humanize(status) || "—",
                },
                { label: "Special requests", value: reservation.notes || "—" },
              ]}
            />
            <InfoStrip
              label="Guest confirmation email"
              value={
                sent
                  ? `Sent to ${sent.to} · ${sent.at}`
                  : (reservation.leadGuestEmail ?? "No email added")
              }
              action={
                writable && !isClosed ? (
                  <button
                    type="button"
                    onClick={() => resend.mutate()}
                    disabled={resend.isPending}
                    aria-busy={resend.isPending || undefined}
                    className={cn(outlineButton, "min-w-[150px]")}
                  >
                    {resend.isPending ? (
                      <LoaderCircle
                        className="size-4 animate-spin"
                        aria-label="Loading"
                      />
                    ) : (
                      "Resend confirmation"
                    )}
                  </button>
                ) : null
              }
            />
            <FormAlert error={resend.error} className="mt-3" />
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          {ledger.isPending ? (
            <Card title="Payment summary">
              <PageSpinner />
            </Card>
          ) : ledger.isError ? (
            <Card title="Payment summary">
              <LoadError
                error={ledger.error}
                onRetry={() => ledger.refetch()}
                retrying={ledger.isFetching}
                className="py-10"
              />
            </Card>
          ) : (
            <PaymentSummary ledger={ledger.data} badge={paymentBadge} />
          )}
          {timeline.isPending ? (
            <Card title="Reservation Timeline">
              <PageSpinner />
            </Card>
          ) : timeline.isError ? (
            <Card title="Reservation Timeline">
              <LoadError
                error={timeline.error}
                onRetry={() => timeline.refetch()}
                retrying={timeline.isFetching}
                className="py-10"
              />
            </Card>
          ) : (
            <ReservationTimeline events={timelineEvents} />
          )}
        </div>
      </div>

      {modal === "guest" ? (
        <EditGuestModal
          onClose={closeModal}
          reservationId={reservation.id}
          reference={reservation.reference}
          source={source}
          guest={{
            name: reservation.leadGuestName,
            email: reservation.leadGuestEmail ?? "",
            phone: reservation.leadGuestPhone ?? "",
            expectedArrivalTime: reservation.expectedArrivalTime ?? "",
          }}
          onSaved={(next) =>
            finish(
              "Guest details updated",
              `Changes to ${next.name} were saved.`,
            )
          }
        />
      ) : null}
      {modal === "modify" ? (
        <ModifyReservationModal
          onClose={closeModal}
          reservation={reservation}
          offers={offerList}
          source={source}
          onSaved={(outcome) =>
            outcome === "proposed"
              ? finish(
                  "Change offered to the guest",
                  `${reservation.reference} changes once the guest accepts.`,
                )
              : finish(
                  "Reservation updated",
                  `${reservation.reference} was updated.`,
                )
          }
        />
      ) : null}
      {modal === "cancel" ? (
        <CancelReservationModal
          onClose={closeModal}
          reservationId={reservation.id}
          title={summaryTitle}
          meta={summaryMeta}
          source={source}
          received={ledger.data ? Number(ledger.data.paidAmount) : null}
          currency={ledger.data?.currency ?? reservation.currency}
          onCancelled={() =>
            finish(
              "Reservation cancelled",
              stayRange
                ? `Inventory for ${stayRange} has been released.`
                : undefined,
            )
          }
        />
      ) : null}
      {modal === "no-show" ? (
        <NoShowModal
          onClose={closeModal}
          reservationId={reservation.id}
          title={summaryTitle}
          meta={summaryMeta}
          source={source}
          checkIn={reservation.checkInDate}
          lateArrivalUntil={reservation.lateArrivalUntil}
          onRecorded={() =>
            finish(
              "Marked as no-show",
              `${summaryTitle} was marked as a no-show.`,
            )
          }
        />
      ) : null}
      {modal === "late-arrival" ? (
        <LateArrivalModal
          onClose={closeModal}
          reservationId={reservation.id}
          title={summaryTitle}
          meta={summaryMeta}
          source={source}
          onDone={() =>
            finish("Late arrival recorded", `${summaryTitle} is being held.`)
          }
        />
      ) : null}
      {modal === "reinstate" ? (
        <ReinstateModal
          onClose={closeModal}
          reservationId={reservation.id}
          title={summaryTitle}
          meta={summaryMeta}
          source={source}
          onDone={() =>
            finish(
              "Reservation reinstated",
              `${summaryTitle} is confirmed again.`,
            )
          }
        />
      ) : null}
    </>
  );
}
