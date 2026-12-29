"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  CircleCheck,
  Clock,
  Info,
  Search,
  TriangleAlert,
  X,
} from "lucide-react";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { Checkbox } from "@/components/ui/checkbox";
import { FormAlert } from "@/components/ui/form-alert";
import { OptionSelect } from "@/components/ui/option-select";
import { PageSpinner } from "@/components/ui/page-spinner";
import { fieldError, isApiError } from "@/lib/api/errors";
import {
  frontDeskApi,
  frontDeskKeys,
  type CandidateRoom,
  type CheckInInput,
  type DeskStayRow,
  type PaymentLine,
} from "@/lib/api/front-desk";
import { reservationsApi } from "@/lib/api/reservations";
import type { OperationStatus } from "@/lib/api/types";
import { useOperationReference } from "@/lib/api/use-operation";
import {
  amount,
  clock,
  fullDay,
  isUncertain,
  money,
  nightsBetween,
  stampFull,
  stayRange,
  sourceLabel,
} from "@/lib/front-desk/format";
import { useOptionLabel } from "@/lib/api/use-options";
import { joinPhone, splitPhone } from "@/components/reservations/format";
import {
  PhoneField,
  usePhoneCodes,
} from "@/components/reservations/phone-field";
import {
  useOperationCheck,
  useRefreshDesk,
  useStay,
} from "@/lib/front-desk/queries";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import {
  Callout,
  DeskDialog,
  DialogIcon,
  FormRow,
  HousekeepingTag,
  Pill,
  Spinner,
  deskHrefs,
  fieldClasses,
  focusRing,
  primaryAction,
  secondaryAction,
  textLink,
} from "./front-desk-parts";

type Step =
  | { kind: "review" }
  | { kind: "payment" }
  | { kind: "defer" }
  | { kind: "choose"; index: number }
  | { kind: "done" }
  | { kind: "blocked"; message: string }
  | { kind: "interrupted" }
  | { kind: "unconfirmed" }
  | { kind: "not-completed"; message: string | null };

type Picked = { spaceId: string; identifier: string };

type Deferral = { amount: number; dueDate: string; note: string };

const emptyPayment = {
  amount: "",
  method: "",
  reference: "",
  confirmed: false,
};

function SummaryBar({
  guest,
  reference,
  aside,
  children,
}: {
  guest: string;
  reference: string;
  aside?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-lg bg-[#eef3f9] px-3.5 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] font-semibold text-ink">
          {guest} · {reference}
        </p>
        {aside ? (
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
            {aside}
          </div>
        ) : null}
      </div>
      {children}
    </div>
  );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="grid grid-cols-[112px_minmax(0,1fr)] gap-2 py-1 text-[13px]">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="min-w-0 break-words text-ink">{value}</dd>
    </div>
  );
}

function MoneyRow({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: ReactNode;
  strong?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 text-[13px]">
      <dt className={strong ? "font-semibold text-ink" : "text-ink-muted"}>
        {label}
      </dt>
      <dd className="font-semibold text-ink">{value}</dd>
    </div>
  );
}

function Panel({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-xl border border-line px-4 py-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
        <h3 className="text-[15px] font-bold text-ink">{title}</h3>
        {aside ? <div className="flex gap-1.5">{aside}</div> : null}
      </div>
      <div className="pt-2">{children}</div>
    </section>
  );
}

function ResultIcon() {
  return (
    <span className="flex size-12 items-center justify-center rounded-full bg-success-50 text-success">
      <Check className="size-6" strokeWidth={2.5} aria-hidden="true" />
    </span>
  );
}

function done(row: DeskStayRow) {
  return row.status === "CHECKED_IN" || row.status === "CHECKED_OUT";
}

export function CheckInFlow({
  rows,
  onClose,
}: {
  rows: DeskStayRow[];
  onClose: () => void;
}) {
  const { propertyId, routeKey, property, can } = useWorkspace();
  const hrefs = deskHrefs(routeKey);
  const refresh = useRefreshDesk();
  const lead = rows[0];
  const details = useStay(lead.stayId);
  const op = useOperationReference("OP-FD");
  const statusCheck = useOperationCheck();

  const [step, setStep] = useState<Step>({ kind: "review" });
  const [confirmed, setConfirmed] = useState(false);
  const [selected, setSelected] = useState<string[]>(() =>
    rows.filter((row) => !done(row)).map((row) => row.stayId),
  );
  const [assigned, setAssigned] = useState<Record<string, Picked>>({});
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(false);
  const methodLabel = useOptionLabel("frontDesk.paymentMethods");
  const phoneCodes = usePhoneCodes();
  const [contact, setContact] = useState({
    email: "",
    countryCode: "",
    phone: "",
  });
  const [who, setWho] = useState<"contact" | "another">("contact");
  const [occupant, setOccupant] = useState({
    name: "",
    countryCode: "",
    phone: "",
  });
  const [early, setEarly] = useState(false);
  const [payments, setPayments] = useState<PaymentLine[]>([]);
  const [payment, setPayment] = useState(emptyPayment);
  const [deferral, setDeferral] = useState<Deferral | null>(null);
  const [deferDraft, setDeferDraft] = useState({
    amount: "",
    dueDate: "",
    note: "",
    confirmed: false,
  });
  const [roomError, setRoomError] = useState<unknown>(null);

  const shortlet = property.propertyKind === "SHORTLET";
  const word = shortlet ? "unit" : "room";
  const Word = shortlet ? "Unit" : "Room";

  const chosen = rows.filter((row) => selected.includes(row.stayId));
  const needsRoom = chosen.filter((row) => !row.assignedRoom);
  const chooseIndex =
    step.kind === "choose"
      ? Math.min(step.index, Math.max(needsRoom.length - 1, 0))
      : 0;
  const active = needsRoom[chooseIndex];

  const candidates = useQuery({
    queryKey: frontDeskKeys.candidates(propertyId, active?.stayId ?? ""),
    queryFn: () => frontDeskApi.candidateRooms(propertyId, active.stayId),
    enabled: step.kind === "choose" && Boolean(active),
  });

  const contactMutation = useMutation({
    mutationFn: () =>
      reservationsApi.updateContact(propertyId, lead.reservationId, {
        leadGuestEmail: contact.email.trim() || undefined,
        leadGuestPhone:
          joinPhone(contact.countryCode, contact.phone) || undefined,
      }),
    onSuccess: async () => {
      await details.refetch();
      toast({ title: "Guest contact updated" });
      setEditing(false);
    },
  });

  const checkIn = useMutation({
    mutationFn: (body: CheckInInput) =>
      frontDeskApi.checkIn(propertyId, {
        ...body,
        operationReference: op.current(),
      }),
    onSuccess: async () => {
      op.settle();
      setStep({ kind: "done" });
      await refresh();
    },
    onError: async (error) => {
      op.settle(error);
      if (isUncertain(error)) {
        setStep({ kind: "interrupted" });
        return;
      }
      if (!isApiError(error)) return;
      if (error.code === "HMS_FD_005") {
        setRoomError(error);
        setAssigned({});
        await refresh();
        setStep({ kind: "choose", index: 0 });
        return;
      }
      if (error.code === "HMS_FD_002" || error.code === "HMS_FD_001") {
        await refresh();
        setStep({ kind: "blocked", message: error.message });
      }
    },
  });

  const close = () => {
    if (!checkIn.isPending && !statusCheck.isPending) onClose();
  };

  if (details.error) {
    return (
      <DeskDialog
        title="Check in guest"
        subtitle={`${lead.guestName} · ${lead.reservationReference}`}
        onClose={close}
        size="md"
        footer={
          <>
            <button type="button" onClick={close} className={secondaryAction}>
              Close
            </button>
            <button
              type="button"
              disabled={details.isFetching}
              onClick={() => details.refetch()}
              className={cn(primaryAction, "min-w-[104px]")}
            >
              {details.isFetching ? <Spinner /> : "Try again"}
            </button>
          </>
        }
      >
        <FormAlert error={details.error} />
      </DeskDialog>
    );
  }

  if (!details.data) {
    return (
      <DeskDialog
        title="Check in guest"
        subtitle={`${lead.guestName} · ${lead.reservationReference}`}
        onClose={close}
        size="md"
      >
        <PageSpinner />
      </DeskDialog>
    );
  }

  const stay = details.data;
  const currency = stay.money.currency;
  const total = amount(stay.money.total);
  const paid = amount(stay.money.paid);
  const balance = amount(stay.money.balance);
  const queued = payments.reduce((sum, line) => sum + amount(line.amount), 0);
  const deferred = deferral?.amount ?? 0;
  const remaining = Math.max(0, balance - queued - deferred);
  const multi = rows.length > 1;
  const before = rows.filter(done).length;
  const continuing = multi && before > 0;
  const nights = nightsBetween(lead.checkInDate, lead.checkOutDate);
  const range = stayRange(lead.checkInDate, lead.checkOutDate);
  const offers = [...new Set(rows.map((row) => row.offerName))];
  const sameType = offers.length === 1;
  const adults = stay.guests.adults;
  const guest = stay.reservation.leadGuestName || lead.guestName;
  const reference = stay.reservation.reference;
  const accommodation = multi
    ? sameType
      ? `${rows.length} ${offers[0]} ${word}s`
      : `${rows.length} ${word}s`
    : offers[0];
  const stayLabel = (row: DeskStayRow) =>
    `Booked ${word} ${rows.indexOf(row) + 1}`;

  const submit = () => {
    setRoomError(null);
    checkIn.mutate({
      reservationId: lead.reservationId,
      stays: chosen.map((row, index) => ({
        stayId: row.stayId,
        spaceId: row.assignedRoom ? undefined : assigned[row.stayId]?.spaceId,
        occupants:
          index === 0 && !multi && who === "another"
            ? [
                {
                  fullName: occupant.name.trim(),
                  phone:
                    joinPhone(occupant.countryCode, occupant.phone) ||
                    undefined,
                },
              ]
            : undefined,
      })),
      earlyArrivalApproved: early || undefined,
      payments: payments.length > 0 ? payments : undefined,
      deferPayment: deferral
        ? {
            amount: deferral.amount,
            dueDate: deferral.dueDate,
            note: deferral.note.trim() || undefined,
          }
        : undefined,
    });
  };

  const goNext = () => {
    if (needsRoom.length === 0) {
      submit();
      return;
    }
    setSearch("");
    setStep({ kind: "choose", index: 0 });
  };

  const runStatus = () =>
    statusCheck.mutate(op.current(), {
      onSuccess: async (result: OperationStatus) => {
        if (result.status === "SUCCEEDED") {
          op.settle();
          await refresh();
          setStep({ kind: "done" });
        } else if (result.status === "FAILED") {
          op.settle(new Error());
          setStep({
            kind: "not-completed",
            message: result.failure?.message ?? null,
          });
        } else {
          setStep({ kind: "unconfirmed" });
        }
      },
    });

  const backToArrivals = (
    <button type="button" onClick={close} className={secondaryAction}>
      Back to arrivals
    </button>
  );

  const paymentPill =
    remaining === 0 ? (
      <Pill tone="green" icon={CircleCheck}>
        No balance due now
      </Pill>
    ) : (
      <Pill tone="amber">{money(remaining, currency)} outstanding</Pill>
    );

  if (step.kind === "payment") {
    const value = Number(payment.amount);
    const valid =
      value > 0 && payment.method.trim() !== "" && payment.confirmed;
    return (
      <DeskDialog
        title="Record payment"
        subtitle={
          <span className="flex flex-col items-start gap-1">
            <button
              type="button"
              onClick={() => setStep({ kind: "review" })}
              className={cn(textLink, "text-xs")}
            >
              <ChevronLeft className="size-3.5" aria-hidden="true" />
              Back to check-in
            </button>
            <span className="font-semibold text-ink">
              {guest} · {reference}
            </span>
          </span>
        }
        onClose={close}
        footer={
          <>
            {can("payments.defer") ? (
              <button
                type="button"
                onClick={() => {
                  setDeferDraft({
                    amount: String(remaining),
                    dueDate: lead.checkOutDate,
                    note: "",
                    confirmed: false,
                  });
                  setStep({ kind: "defer" });
                }}
                className={cn(secondaryAction, "mr-auto")}
              >
                <Clock
                  className="size-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                Defer payment
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setStep({ kind: "review" })}
              className={secondaryAction}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!valid}
              onClick={() => {
                setPayments((list) => [
                  ...list,
                  {
                    amount: value,
                    method: payment.method.trim(),
                    reference: payment.reference.trim() || undefined,
                  },
                ]);
                setPayment(emptyPayment);
                setStep({ kind: "review" });
              }}
              className={cn(primaryAction, "min-w-[132px]")}
            >
              Record payment
            </button>
          </>
        }
      >
        <div className="grid grid-cols-3 rounded-lg bg-[#eef3f9]">
          {[
            ["Total booking", money(total, currency)],
            ["Amount received", money(paid + queued, currency)],
          ].map(([label, value]) => (
            <div
              key={label}
              className="px-4 py-3 not-first:border-l not-first:border-line"
            >
              <p className="text-xs text-ink-muted">{label}</p>
              <p className="mt-1 text-lg font-bold text-ink">{value}</p>
            </div>
          ))}
          <div className="border-l border-line px-4 py-3">
            <p className="text-xs text-ink-muted">Outstanding balance</p>
            <p className="mt-1">
              <Pill tone="amber" className="h-7 text-base font-bold">
                {money(remaining, currency)}
              </Pill>
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-col gap-3">
          <FormRow label="Amount received" required htmlFor="pay-amount">
            <input
              id="pay-amount"
              type="number"
              min={0}
              required
              value={payment.amount}
              onChange={(e) =>
                setPayment({ ...payment, amount: e.target.value })
              }
              placeholder="Enter amount received"
              className={fieldClasses}
            />
          </FormRow>
          <FormRow label="Payment method" required htmlFor="pay-method">
            <OptionSelect
              group="frontDesk.paymentMethods"
              id="pay-method"
              required
              value={payment.method}
              onChange={(method) => setPayment({ ...payment, method })}
              placeholder="Select payment method"
              className={fieldClasses}
            />
          </FormRow>
          <FormRow label="Transaction reference" htmlFor="pay-ref">
            <input
              id="pay-ref"
              value={payment.reference}
              onChange={(e) =>
                setPayment({ ...payment, reference: e.target.value })
              }
              placeholder="Enter transaction reference"
              className={fieldClasses}
            />
          </FormRow>
        </div>
        <label className="mt-4 flex items-center gap-2.5 border-t border-line pt-4 text-[13px] text-ink">
          <Checkbox
            checked={payment.confirmed}
            onChange={(e) =>
              setPayment({ ...payment, confirmed: e.target.checked })
            }
          />
          I confirm this payment has been received.
        </label>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-muted">
          <Info className="size-3.5 text-brand-500" aria-hidden="true" />
          The payment is saved together with the check-in. It does not charge
          the guest.
        </p>
      </DeskDialog>
    );
  }

  if (step.kind === "defer") {
    const value = Number(deferDraft.amount);
    const valid =
      value > 0 && deferDraft.dueDate !== "" && deferDraft.confirmed;
    return (
      <DeskDialog
        title="Defer payment"
        subtitle="From check-in · Step 1 of 2"
        onClose={close}
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setStep({ kind: "payment" })}
              className={secondaryAction}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!valid}
              onClick={() => {
                setDeferral({
                  amount: value,
                  dueDate: deferDraft.dueDate,
                  note: deferDraft.note,
                });
                setStep({ kind: "review" });
              }}
              className={cn(primaryAction, "min-w-[140px]")}
            >
              Confirm deferral
            </button>
          </>
        }
      >
        <SummaryBar
          guest={guest}
          reference={reference}
          aside={`${range} · ${nights} nights · ${accommodation} · ${adults} adults`}
        />
        <div className="mt-4 grid gap-4 sm:grid-cols-[200px_minmax(0,1fr)]">
          <section className="rounded-xl border border-line px-4 py-3.5">
            <h3 className="border-b border-line pb-2 text-[15px] font-bold text-ink">
              Stay summary
            </h3>
            <dl className="pt-2">
              <MoneyRow label="Total stay" value={money(total, currency)} />
              <MoneyRow label="Paid" value={money(paid + queued, currency)} />
              <MoneyRow
                label="Outstanding"
                strong
                value={
                  <Pill tone="amber" className="font-bold">
                    {money(Math.max(0, balance - queued), currency)}
                  </Pill>
                }
              />
            </dl>
          </section>
          <div className="flex flex-col gap-3">
            <FormRow label="Amount to defer" required htmlFor="defer-amount">
              <input
                id="defer-amount"
                type="number"
                min={0}
                required
                value={deferDraft.amount}
                onChange={(e) =>
                  setDeferDraft({ ...deferDraft, amount: e.target.value })
                }
                className={fieldClasses}
              />
            </FormRow>
            <FormRow label="New due date" required htmlFor="defer-due">
              <input
                id="defer-due"
                type="date"
                required
                value={deferDraft.dueDate}
                min={lead.checkInDate}
                onChange={(e) =>
                  setDeferDraft({ ...deferDraft, dueDate: e.target.value })
                }
                className={fieldClasses}
              />
            </FormRow>
            <FormRow label="Reason" htmlFor="defer-reason">
              <textarea
                id="defer-reason"
                rows={3}
                value={deferDraft.note}
                onChange={(e) =>
                  setDeferDraft({ ...deferDraft, note: e.target.value })
                }
                placeholder="Add a reason for the deferral"
                className={cn(fieldClasses, "h-auto py-2")}
              />
            </FormRow>
          </div>
        </div>
        <Callout tone="info" className="mt-4">
          Deferral changes the payment due terms only. The outstanding balance
          remains payable and will be visible in Finance.
        </Callout>
        <label className="mt-4 flex items-center gap-2.5 text-[13px] text-ink">
          <Checkbox
            checked={deferDraft.confirmed}
            onChange={(e) =>
              setDeferDraft({ ...deferDraft, confirmed: e.target.checked })
            }
          />
          I confirm that this amount will be collected at the new payment due
          date.
        </label>
      </DeskDialog>
    );
  }

  if (step.kind === "review") {
    const canContinue =
      confirmed &&
      chosen.length > 0 &&
      (who === "contact" || occupant.name.trim() !== "") &&
      can("frontdesk.write");
    const pendingRows = rows.filter((row) => !done(row));
    const unselected = pendingRows.filter(
      (row) => !selected.includes(row.stayId),
    );
    const nextLabel =
      needsRoom.length === 0
        ? "Complete check-in"
        : needsRoom.length > 1
          ? `Choose ${word}s`
          : `Choose ${word}`;
    const contactEditable =
      stay.reservation.contactEditable && can("reservations.write");
    return (
      <DeskDialog
        title={continuing ? "Continue check-in" : "Check in guest"}
        subtitle="Step 1 of 2 · Review guest and payment details"
        onClose={close}
        size="xl"
        busy={checkIn.isPending}
        footer={
          <>
            <button type="button" onClick={close} className={secondaryAction}>
              Cancel
            </button>
            <button
              type="button"
              disabled={!canContinue || checkIn.isPending}
              aria-busy={checkIn.isPending || undefined}
              onClick={goNext}
              className={cn(primaryAction, "min-w-[150px]")}
            >
              {checkIn.isPending ? (
                <Spinner />
              ) : (
                <>
                  {nextLabel}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </>
              )}
            </button>
          </>
        }
      >
        <SummaryBar
          guest={guest}
          reference={reference}
          aside={`${range} · ${nights} nights · ${accommodation} · ${adults} adults`}
        >
          {continuing ? (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
              <Pill tone="blue">
                {before} of {rows.length} {word} stays checked in
              </Pill>
              <span aria-hidden="true">|</span>
              {pendingRows.length} {word} stay
              {pendingRows.length === 1 ? "" : "s"} remaining
            </div>
          ) : null}
        </SummaryBar>

        {stay.notice ? (
          <Callout tone="warning" className="mt-3">
            <span className="text-xs text-[#b25e09]">{stay.notice}</span>
          </Callout>
        ) : null}
        <FormAlert error={checkIn.error} className="mt-3" />

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Panel
            title={multi ? "Guest & reservation details" : "Guest details"}
          >
            {editing ? (
              <div className="flex flex-col gap-2.5">
                <FormAlert error={contactMutation.error} />
                <FormRow
                  label="Email"
                  htmlFor="contact-email"
                  compact
                  error={fieldError(contactMutation.error, "leadGuestEmail")}
                >
                  <input
                    id="contact-email"
                    type="email"
                    value={contact.email}
                    onChange={(e) =>
                      setContact({ ...contact, email: e.target.value })
                    }
                    className={fieldClasses}
                  />
                </FormRow>
                <FormRow
                  label="Phone"
                  htmlFor="contact-phone"
                  compact
                  error={fieldError(contactMutation.error, "leadGuestPhone")}
                >
                  <PhoneField
                    id="contact-phone"
                    value={contact}
                    onChange={(next) => setContact({ ...contact, ...next })}
                  />
                </FormRow>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={contactMutation.isPending}
                    onClick={() => setEditing(false)}
                    className={cn(secondaryAction, "h-8 px-3 text-xs")}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={contactMutation.isPending}
                    aria-busy={contactMutation.isPending || undefined}
                    onClick={() => contactMutation.mutate()}
                    className={cn(
                      primaryAction,
                      "h-8 min-w-[60px] px-3 text-xs",
                    )}
                  >
                    {contactMutation.isPending ? <Spinner /> : "Save"}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <dl>
                  <Row label="Booking contact" value={guest} />
                  <Row
                    label="Email"
                    value={stay.reservation.leadGuestEmail || "—"}
                  />
                  <Row
                    label="Phone"
                    value={stay.reservation.leadGuestPhone || "—"}
                  />
                  <Row
                    label="Booking source"
                    value={sourceLabel(
                      stay.reservation.source,
                      stay.reservation.sourceLabel,
                    )}
                  />
                  {multi ? (
                    <>
                      <Row
                        label="Reserved accommodation"
                        value={
                          sameType
                            ? accommodation
                            : `${rows.length} ${word}s · ${offers.length} ${word} types`
                        }
                      />
                      <Row label="Total guests" value={`${adults} adults`} />
                    </>
                  ) : null}
                </dl>
                {contactEditable ? (
                  <button
                    type="button"
                    onClick={() => {
                      setContact({
                        email: stay.reservation.leadGuestEmail ?? "",
                        ...splitPhone(
                          stay.reservation.leadGuestPhone,
                          phoneCodes,
                        ),
                      });
                      contactMutation.reset();
                      setEditing(true);
                    }}
                    className={cn(textLink, "mt-2 underline")}
                  >
                    Edit contact details
                  </button>
                ) : null}
              </>
            )}
            {!multi && !editing ? (
              <div
                role="radiogroup"
                aria-labelledby="who-label"
                className="mt-3 border-t border-line pt-3"
              >
                <p
                  id="who-label"
                  className="text-[13px] font-semibold text-ink"
                >
                  Who is checking in?
                </p>
                <div className="mt-1.5 flex flex-col gap-1.5">
                  {(
                    [
                      ["contact", "Booking contact"],
                      ["another", "Another guest"],
                    ] as const
                  ).map(([value, label]) => (
                    <label
                      key={value}
                      className="flex items-center gap-2 text-[13px] text-ink"
                    >
                      <input
                        type="radio"
                        name="who"
                        checked={who === value}
                        onChange={() => setWho(value)}
                        className="size-4 accent-brand-500"
                      />
                      {label}
                    </label>
                  ))}
                </div>
                {who === "another" ? (
                  <div className="mt-2.5 flex flex-col gap-2.5">
                    <FormRow
                      label="Actual lead guest full name"
                      required
                      htmlFor="lead-name"
                      compact
                      error={fieldError(
                        checkIn.error,
                        "stays.0.occupants.0.fullName",
                      )}
                    >
                      <input
                        id="lead-name"
                        required
                        value={occupant.name}
                        onChange={(e) =>
                          setOccupant({ ...occupant, name: e.target.value })
                        }
                        placeholder="Enter full name"
                        className={fieldClasses}
                      />
                    </FormRow>
                    <FormRow
                      label="Phone (optional)"
                      htmlFor="lead-phone"
                      compact
                    >
                      <PhoneField
                        id="lead-phone"
                        value={occupant}
                        onChange={(next) =>
                          setOccupant({ ...occupant, ...next })
                        }
                      />
                    </FormRow>
                    <p className="flex items-center gap-1.5 text-xs text-ink-muted">
                      <Info className="size-3.5" aria-hidden="true" />
                      The booking contact will remain unchanged.
                    </p>
                  </div>
                ) : null}
              </div>
            ) : null}
          </Panel>

          <Panel title="Payment summary" aside={paymentPill}>
            <dl>
              <MoneyRow
                label={multi ? "Total booking" : "Total stay"}
                value={money(total, currency)}
              />
              <MoneyRow label="Amount received" value={money(paid, currency)} />
              {payments.map((line, index) => (
                <MoneyRow
                  key={index}
                  label={`Payment at check-in · ${methodLabel(line.method)}`}
                  value={
                    <span className="flex items-center gap-1.5">
                      {money(line.amount, currency)}
                      <button
                        type="button"
                        aria-label="Remove payment"
                        onClick={() =>
                          setPayments((list) =>
                            list.filter((_, i) => i !== index),
                          )
                        }
                        className={cn(
                          "flex size-5 items-center justify-center rounded text-ink-muted hover:bg-canvas",
                          focusRing,
                        )}
                      >
                        <X className="size-3.5" />
                      </button>
                    </span>
                  }
                />
              ))}
              <MoneyRow
                label="Outstanding balance"
                strong
                value={
                  <Pill
                    tone={remaining === 0 ? "green" : "amber"}
                    className="font-bold"
                  >
                    {money(remaining, currency)}
                  </Pill>
                }
              />
            </dl>
            {deferral ? (
              <div className="mt-2 flex items-start gap-2.5 rounded-lg border border-success/20 bg-success-50 px-3 py-2.5">
                <CircleCheck
                  className="mt-0.5 size-5 shrink-0 text-success"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-bold text-ink">
                    Payment deferred
                  </p>
                  <p className="mt-0.5 text-xs text-ink">
                    {money(deferral.amount, currency)} is due on{" "}
                    {fullDay(deferral.dueDate)}.
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Remove deferral"
                  onClick={() => setDeferral(null)}
                  className={cn(
                    "flex size-6 items-center justify-center rounded text-ink-muted hover:bg-canvas",
                    focusRing,
                  )}
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ) : null}
            {remaining > 0 && can("payments.record") ? (
              <div className="mt-2 flex items-center gap-2 rounded-lg border border-[#f6d2a5] bg-[#fef3e6] px-3 py-2">
                <TriangleAlert
                  className="size-4 shrink-0 text-[#d27b14]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <p className="flex-1 text-xs text-ink">
                  Record any amount collected now. It is saved with the
                  check-in.
                </p>
                <button
                  type="button"
                  onClick={() => setStep({ kind: "payment" })}
                  className={cn(primaryAction, "h-8 px-3 text-xs")}
                >
                  Record payment
                </button>
              </div>
            ) : remaining === 0 ? (
              <Callout tone="success" className="mt-2" icon={CircleCheck}>
                <span className="text-[13px] font-medium text-[#167a3e]">
                  No balance is outstanding.
                </span>
              </Callout>
            ) : null}
          </Panel>
        </div>

        {multi ? (
          <>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-muted">
              <Info className="size-3.5" aria-hidden="true" />
              Payment is shared across all {word} stays.
            </p>
            <h3 className="mt-4 text-[15px] font-bold text-ink">
              {continuing ? `${Word} stays` : `${Word} stays arriving now`}
            </h3>
            <p className="text-xs text-ink-muted">
              {continuing
                ? "Confirm the remaining guests have arrived."
                : `Select only the ${word}s whose guests have arrived.`}
            </p>
            <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
              {rows.map((row) => {
                const label = stayLabel(row);
                if (done(row)) {
                  return (
                    <div
                      key={row.stayId}
                      className="rounded-lg border border-success/25 bg-success-50 px-3 py-2.5"
                    >
                      <p className="text-[13px] font-bold text-ink">{label}</p>
                      <p className="text-xs text-ink-muted">{row.offerName}</p>
                      <p className="text-xs text-ink-muted">
                        {row.assignedRoom
                          ? `${Word} ${row.assignedRoom.identifier}`
                          : ""}
                      </p>
                      <Pill tone="green" icon={CircleCheck} className="mt-1.5">
                        Checked in
                      </Pill>
                    </div>
                  );
                }
                const checked = selected.includes(row.stayId);
                return (
                  <label
                    key={row.stayId}
                    className={cn(
                      "flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2.5 transition-colors",
                      checked
                        ? "border-brand-500/40 bg-brand-50"
                        : "border-line bg-surface hover:border-line-strong",
                    )}
                  >
                    <Checkbox
                      className="mt-0.5"
                      checked={checked}
                      onChange={(e) =>
                        setSelected((current) =>
                          e.target.checked
                            ? [...current, row.stayId]
                            : current.filter((id) => id !== row.stayId),
                        )
                      }
                    />
                    <span className="min-w-0">
                      <span className="block text-[13px] font-bold text-ink">
                        {label}
                      </span>
                      <span className="block text-xs text-ink-muted">
                        {row.offerName}
                      </span>
                      {continuing ? (
                        <Pill
                          tone="amber"
                          icon={CalendarDays}
                          className="mt-1.5"
                        >
                          Pending
                        </Pill>
                      ) : null}
                    </span>
                  </label>
                );
              })}
            </div>
            <Callout tone="info" className="mt-2.5">
              <span className="text-xs text-ink">
                {unselected.length === 0
                  ? `${selected.length} of ${pendingRows.length} ${word} stays selected.`
                  : `${selected.length} of ${pendingRows.length} ${word} stays selected. ${unselected
                      .map(stayLabel)
                      .join(", ")} will remain pending.`}
              </span>
            </Callout>
          </>
        ) : null}

        <label className="mt-4 flex items-center gap-2.5 border-t border-line pt-4 text-[13px] text-ink">
          <Checkbox
            checked={early}
            onChange={(e) => setEarly(e.target.checked)}
          />
          Approve early arrival if the guest is checking in before{" "}
          {clock(property.checkInTime)}.
        </label>
        <label className="mt-3 flex items-center gap-2.5 text-[13px] text-ink">
          <Checkbox
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
          />
          {multi
            ? "I have confirmed the details of the guests checking in now."
            : who === "another"
              ? "I have confirmed the staying guest's details."
              : "I have confirmed the guest's details."}
        </label>
      </DeskDialog>
    );
  }

  if (step.kind === "choose" && active) {
    const single = needsRoom.length === 1;
    const otherSelections = new Map(
      needsRoom
        .filter((row) => row.stayId !== active.stayId && assigned[row.stayId])
        .map((row) => [assigned[row.stayId].spaceId, row] as const),
    );
    const rooms = candidates.data?.rooms ?? [];
    const isEligible = (room: CandidateRoom) =>
      room.eligible && !otherSelections.has(room.spaceId);
    const query = search.trim().toLowerCase();
    const ordered = [
      ...rooms.filter((room) => isEligible(room)),
      ...rooms.filter((room) => !isEligible(room)),
    ].filter((room) => room.identifier.toLowerCase().includes(query));
    const eligibleCount = rooms.filter(isEligible).length;
    const current = assigned[active.stayId];
    const selectedCount = needsRoom.filter(
      (row) => assigned[row.stayId],
    ).length;
    const last = chooseIndex === needsRoom.length - 1;

    const availability = (room: CandidateRoom) => {
      const other = otherSelections.get(room.spaceId);
      if (other)
        return (
          <Pill tone="gray">
            Selected for {stayLabel(other).replace("Booked ", "")}
          </Pill>
        );
      if (!room.eligible)
        return (
          <span className="text-xs text-ink-muted">
            {room.reason ?? "Not eligible"}
          </span>
        );
      return <span className="font-semibold text-[#167a3e]">Available</span>;
    };

    const list = candidates.error ? (
      <FormAlert error={candidates.error} className="mt-4" />
    ) : !candidates.data ? (
      <PageSpinner />
    ) : (
      <>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <label className="relative block w-full max-w-[240px]">
            <span className="sr-only">Search {word} number</span>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${word} number`}
              className={cn(fieldClasses, "h-9 pl-9")}
            />
          </label>
          <p className="text-xs font-semibold text-ink-muted">
            {eligibleCount} eligible {word}
            {eligibleCount === 1 ? "" : "s"}
          </p>
        </div>
        {eligibleCount === 0 ? (
          <Callout
            tone="warning"
            className="mt-3"
            action={
              can("housekeeping.read") ? (
                <Link
                  href={hrefs.housekeeping}
                  className={cn(secondaryAction, "h-8 px-3 text-xs")}
                >
                  View housekeeping
                </Link>
              ) : undefined
            }
          >
            <span className="text-[13px] font-semibold text-[#b25e09]">
              0 eligible {word}s for check-in.
            </span>
          </Callout>
        ) : null}
        <div role="radiogroup" aria-label={`Choose ${word}`} className="mt-3">
          <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1.2fr)_minmax(0,1fr)] px-3.5 pb-1.5 text-xs text-ink-muted">
            <span>{Word}</span>
            <span>Availability for stay</span>
            <span>Housekeeping</span>
          </div>
          <div className="flex flex-col gap-1.5">
            {ordered.map((room) => {
              const enabled = isEligible(room);
              const picked = current?.spaceId === room.spaceId;
              return (
                <label
                  key={room.spaceId}
                  className={cn(
                    "grid grid-cols-[minmax(0,1.2fr)_minmax(0,1.2fr)_minmax(0,1fr)] items-center rounded-lg border px-3.5 py-2.5 text-[13px] transition-colors",
                    picked
                      ? "border-brand-500 bg-brand-50"
                      : enabled
                        ? "cursor-pointer border-line hover:border-line-strong"
                        : "border-line bg-[#f2f4f7] text-ink-muted",
                  )}
                >
                  <span className="flex items-center gap-2.5 font-semibold">
                    <input
                      type="radio"
                      name="room"
                      disabled={!enabled}
                      checked={picked}
                      onChange={() =>
                        setAssigned((value) => ({
                          ...value,
                          [active.stayId]: {
                            spaceId: room.spaceId,
                            identifier: room.identifier,
                          },
                        }))
                      }
                      className="size-4 accent-brand-500 disabled:opacity-40"
                    />
                    <span className={enabled ? "text-ink" : "text-ink-muted"}>
                      {Word} {room.identifier}
                    </span>
                  </span>
                  <span>{availability(room)}</span>
                  <span>
                    <HousekeepingTag
                      state={room.condition}
                      label={room.conditionLabel}
                    />
                  </span>
                </label>
              );
            })}
            {ordered.length === 0 ? (
              <p className="py-6 text-center text-[13px] text-ink-muted">
                No {word}s match your search.
              </p>
            ) : null}
          </div>
        </div>
      </>
    );

    const busy = checkIn.isPending;
    const back = (
      <button
        type="button"
        disabled={busy}
        onClick={() =>
          chooseIndex === 0
            ? setStep({ kind: "review" })
            : setStep({ kind: "choose", index: chooseIndex - 1 })
        }
        className={secondaryAction}
      >
        {chooseIndex === 0 ? "Back" : `Previous ${word}`}
      </button>
    );
    const complete = (
      <button
        type="button"
        disabled={selectedCount < needsRoom.length || busy}
        aria-busy={busy || undefined}
        onClick={submit}
        className={cn(
          primaryAction,
          single ? "min-w-[160px]" : "min-w-[200px]",
        )}
      >
        {busy ? (
          <Spinner />
        ) : single ? (
          "Complete check-in"
        ) : (
          <>
            Complete check-in ({chosen.length} {word}s)
            <ArrowRight className="size-4" aria-hidden="true" />
          </>
        )}
      </button>
    );

    return (
      <DeskDialog
        title={
          single
            ? `Choose a ${word} at check-in`
            : `Choose ${word}s at check-in`
        }
        subtitle={
          single
            ? `Step 2 of 2 · Select an eligible Ready ${active.offerName}.`
            : `Step 2 of 2 · Select a physical ${word} for each arriving ${word} stay.`
        }
        onClose={close}
        size="lg"
        busy={busy}
        footer={
          <>
            {back}
            {last ? (
              complete
            ) : (
              <button
                type="button"
                disabled={!current}
                onClick={() => {
                  setSearch("");
                  setStep({ kind: "choose", index: chooseIndex + 1 });
                }}
                className={cn(primaryAction, "min-w-[160px]")}
              >
                Select next {word}
                <ArrowRight className="size-4" aria-hidden="true" />
              </button>
            )}
          </>
        }
      >
        <SummaryBar
          guest={guest}
          reference={reference}
          aside={
            <>
              <span aria-hidden="true">|</span>
              <span>
                {range} · {nights} nights
              </span>
              {paymentPill}
            </>
          }
        />
        <FormAlert error={roomError ?? checkIn.error} className="mt-3" />
        {!single ? (
          <>
            <div
              className={cn(
                "mt-3 grid gap-2",
                needsRoom.length === 2 ? "grid-cols-2" : "grid-cols-3",
              )}
            >
              {needsRoom.map((row, position) => {
                const room = assigned[row.stayId];
                const current = position === chooseIndex;
                return (
                  <button
                    key={row.stayId}
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setStep({ kind: "choose", index: position });
                    }}
                    className={cn(
                      "rounded-lg border px-3 py-2 text-left transition-colors",
                      current
                        ? "border-brand-500 bg-brand-50"
                        : "border-line bg-surface hover:border-line-strong",
                      focusRing,
                    )}
                  >
                    <span className="block text-[13px] font-semibold text-ink">
                      {stayLabel(row)}
                    </span>
                    <span className="block text-xs text-ink-muted">
                      {row.offerName}
                    </span>
                    <span
                      className={cn(
                        "mt-0.5 flex items-center gap-1 text-xs font-semibold",
                        room ? "text-[#167a3e]" : "text-[#b25e09]",
                      )}
                    >
                      {room ? (
                        <CircleCheck className="size-3.5" aria-hidden="true" />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="size-3 rounded-full border-2 border-[#e9a94a]"
                        />
                      )}
                      {room
                        ? `${Word} ${room.identifier} selected`
                        : "Not selected"}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex items-center justify-between gap-3">
              <h3 className="text-[15px] font-bold text-ink">
                Choose {word} for {stayLabel(active)}
              </h3>
              <span className="text-xs text-ink-muted">{active.offerName}</span>
            </div>
          </>
        ) : null}
        {list}
        <Callout
          tone="info"
          className="mt-4"
          title={
            single
              ? current
                ? `${Word} ${current.identifier} selected.`
                : undefined
              : `${selectedCount} of ${needsRoom.length} physical ${word}s selected.`
          }
        >
          <span className="text-xs text-ink">
            Availability and readiness are checked again when you complete
            check-in.
          </span>
          {before > 0 ? (
            <span className="mt-1 block text-xs text-ink-muted">
              Previously checked-in {word} stays will not be changed.
            </span>
          ) : null}
        </Callout>
      </DeskDialog>
    );
  }

  if (step.kind === "done") {
    const roomFor = (row: DeskStayRow) =>
      row.assignedRoom?.identifier ?? assigned[row.stayId]?.identifier ?? null;
    if (!multi) {
      const room = roomFor(lead);
      return (
        <DeskDialog
          title="Check-in completed"
          subtitle={`${guest} is checked in.`}
          icon={<ResultIcon />}
          centered
          onClose={close}
          size="md"
          footer={
            <>
              {backToArrivals}
              <Link href={hrefs.stay(lead.stayId)} className={primaryAction}>
                View stay
              </Link>
            </>
          }
        >
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg bg-[#eef3f9] px-4 py-3">
            <div className="min-w-0 text-xs text-ink-muted">
              <p className="text-[15px] font-bold text-ink">
                {reference}
                {room ? ` · ${Word} ${room}` : ""}
              </p>
              <p className="mt-0.5">{lead.offerName}</p>
              <p>{range}</p>
              {stay.dates.actualCheckInAt ? (
                <p>Actual check-in: {stampFull(stay.dates.actualCheckInAt)}</p>
              ) : null}
            </div>
            <div className="flex flex-col items-start gap-1.5">
              <Pill tone="green" icon={CircleCheck}>
                Checked in
              </Pill>
            </div>
          </div>
        </DeskDialog>
      );
    }
    const picked = new Set(chosen.map((row) => row.stayId));
    return (
      <DeskDialog
        title="Check-in successful!"
        subtitle={`${chosen.length} ${word} stay${chosen.length === 1 ? "" : "s"} checked in for ${guest}.`}
        icon={<ResultIcon />}
        centered
        onClose={close}
        size="md"
        footer={
          <>
            {backToArrivals}
            {can("reservations.read") ? (
              <Link
                href={hrefs.reservation(lead.reservationId)}
                className={primaryAction}
              >
                View reservation
              </Link>
            ) : null}
          </>
        }
      >
        <div className="overflow-hidden rounded-lg border border-line">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#eef3f9] px-3.5 py-2.5">
            <p className="text-[13px] font-semibold text-ink">
              {reference} · {range} · {accommodation}
            </p>
          </div>
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="text-xs text-ink-muted">
                <th scope="col" className="px-3.5 py-2 font-medium">
                  {Word} stay
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Physical {word}
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const checkedIn = done(row) || picked.has(row.stayId);
                const room = roomFor(row);
                return (
                  <tr
                    key={row.stayId}
                    className={cn(
                      "border-t border-line",
                      picked.has(row.stayId) && before > 0 && "bg-brand-50",
                    )}
                  >
                    <td className="px-3.5 py-2.5 text-ink">
                      <span className="font-semibold">{stayLabel(row)}</span>
                      {` / ${row.offerName}`}
                    </td>
                    <td className="px-3 py-2.5 text-ink">
                      {room ? (
                        `${Word} ${room}`
                      ) : (
                        <Pill tone="gray">Not allocated</Pill>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      {checkedIn ? (
                        <Pill tone="green" icon={CircleCheck}>
                          Checked in
                        </Pill>
                      ) : (
                        <Pill tone="amber" icon={CalendarDays}>
                          Pending
                        </Pill>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </DeskDialog>
    );
  }

  if (step.kind === "blocked") {
    return (
      <DeskDialog
        title="Check-in cannot continue"
        subtitle={`${guest} · ${reference}`}
        icon={<DialogIcon icon={TriangleAlert} tone="red" />}
        onClose={close}
        size="sm"
        footer={
          <>
            {backToArrivals}
            {can("reservations.read") ? (
              <Link
                href={hrefs.reservation(lead.reservationId)}
                className={primaryAction}
              >
                View reservation
              </Link>
            ) : null}
          </>
        }
      >
        <dl className="divide-y divide-line rounded-lg border border-line text-[13px]">
          {[
            [
              "Guest",
              <span key="g" className="font-semibold">
                {guest}
              </span>,
            ],
            ["Stay", range],
            [`Booked ${word} type`, offers.join(", ")],
          ].map(([label, value]) => (
            <div
              key={String(label)}
              className="grid grid-cols-2 items-center px-3.5 py-2"
            >
              <dt className="text-ink-muted">{label}</dt>
              <dd className="text-ink">{value}</dd>
            </div>
          ))}
        </dl>
        <Callout tone="danger" className="mt-4">
          <span className="text-xs text-danger">{step.message}</span>
        </Callout>
      </DeskDialog>
    );
  }

  if (step.kind === "interrupted" || step.kind === "unconfirmed") {
    const still = step.kind === "unconfirmed";
    const busy = statusCheck.isPending;
    return (
      <DeskDialog
        title={
          still
            ? "Check-in status still unconfirmed"
            : "We couldn't confirm the check-in"
        }
        subtitle={`${guest} · ${reference}`}
        icon={<DialogIcon icon={Info} tone="blue" />}
        onClose={close}
        size="sm"
        busy={busy}
        footer={
          <>
            {backToArrivals}
            <button
              type="button"
              disabled={busy}
              aria-busy={busy || undefined}
              onClick={runStatus}
              className={cn(primaryAction, "min-w-[150px]")}
            >
              {busy ? (
                <Spinner />
              ) : still ? (
                "Check status again"
              ) : (
                "Check status"
              )}
            </button>
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[#eef3f9] px-3.5 py-2.5 text-[13px]">
          <Clock className="size-4 text-brand-500" aria-hidden="true" />
          <span className="font-semibold text-ink">
            {still ? "Outcome not confirmed" : "Checking current status"}
          </span>
        </div>
        <FormAlert
          error={statusCheck.error ?? checkIn.error}
          className="mt-3"
        />
        <p className="mt-4 text-[13px] text-ink">
          {still
            ? "We still cannot verify whether the check-in was completed. Do not repeat the operation until its status is confirmed."
            : "The connection was interrupted. Check whether the operation was completed before retrying."}
        </p>
        <Callout tone="muted" className="mt-3">
          <span className="text-xs text-ink-muted">
            Do not repeat the check-in until its outcome is confirmed.
          </span>
        </Callout>
        {still ? (
          <p className="mt-3 text-xs text-ink-muted">
            If this persists, contact{" "}
            <Link href={hrefs.help} className={textLink}>
              Help &amp; Support
            </Link>
            .
          </p>
        ) : null}
      </DeskDialog>
    );
  }

  if (step.kind === "not-completed") {
    return (
      <DeskDialog
        title="Check-in was not completed"
        subtitle={`${guest} · ${reference}`}
        icon={<DialogIcon icon={Info} tone="blue" />}
        onClose={close}
        size="sm"
        footer={
          <>
            {backToArrivals}
            <button
              type="button"
              onClick={() => setStep({ kind: "review" })}
              className={primaryAction}
            >
              Resume check-in
            </button>
          </>
        }
      >
        {step.message ? (
          <Callout tone="muted">
            <span className="text-xs text-ink">{step.message}</span>
          </Callout>
        ) : null}
        <p className="mt-4 text-[13px] text-ink">
          We verified that the previous check-in was not completed. You can
          safely resume check-in.
        </p>
        <Callout tone="muted" className="mt-3">
          <span className="text-xs text-ink-muted">
            Room eligibility will be checked again before completion.
          </span>
        </Callout>
      </DeskDialog>
    );
  }

  return null;
}
