"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BedDouble,
  CalendarDays,
  Check,
  ChevronLeft,
  CircleAlert,
  CircleCheck,
  Clock,
  Info,
  Lock,
  Search,
  TriangleAlert,
  X,
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import {
  dueOnArrival,
  eligibilityOf,
  fullDay,
  naira,
  nightsOf,
  outstanding,
  paymentMethods,
  phoneLabel,
  pendingStays,
  readyNow,
  roomName,
  shiftKey,
  stayRange,
  typeName,
  clockTime,
  type Arrival,
  type DeskData,
  type DeskRoom,
  type RoomStay,
} from "@/lib/data/front-desk";
import {
  checkStatus,
  completeCheckIn,
  deferPayment,
  findArrival,
  recordPayment,
  resumeCheckIn,
  updateContact,
  useDeskPreview,
  type Assignment,
} from "@/lib/front-desk/front-desk-store";
import { cn } from "@/lib/utils/cn";
import { Spinner, TypeReadinessModal } from "./arrival-readiness";
import {
  Callout,
  DeskDialog,
  DialogIcon,
  HousekeepingTag,
  Pill,
  deskHrefs,
  fieldClasses,
  focusRing,
  primaryAction,
  secondaryAction,
  textLink,
} from "./front-desk-parts";

type Step =
  | { kind: "early" }
  | { kind: "no-rooms"; typeId: string }
  | { kind: "unit"; typeId: string }
  | { kind: "review" }
  | { kind: "payment" }
  | { kind: "defer" }
  | { kind: "choose"; index: number }
  | { kind: "done"; at: Date; before: number; picked: string[] }
  | { kind: "taken"; roomId: string }
  | { kind: "interrupted"; roomId: string }
  | { kind: "unconfirmed"; roomId: string }
  | { kind: "not-completed"; roomId: string }
  | { kind: "cancelled" };

function eligibleFor(data: DeskData, typeId: string) {
  return data.rooms.filter(
    (room) => room.typeId === typeId && !room.filler && readyNow(room),
  );
}

function initialStep(
  data: DeskData,
  arrival: Arrival,
  mode: "check-in" | "status",
): Step {
  if (mode === "status" && arrival.unconfirmed) {
    return { kind: "interrupted", roomId: arrival.unconfirmed.roomId };
  }
  if (arrival.early) return { kind: "early" };
  const pending = pendingStays(arrival);
  if (pending.length === 1) {
    const type = data.types.find((item) => item.id === pending[0].typeId);
    const eligible = eligibleFor(data, pending[0].typeId);
    if (eligible.length === 0) {
      return data.type === "shortlet" && type?.unit
        ? { kind: "unit", typeId: pending[0].typeId }
        : { kind: "no-rooms", typeId: pending[0].typeId };
    }
  }
  return { kind: "review" };
}

function stayLabel(arrival: Arrival, stay: RoomStay, word: string) {
  return `Booked ${word} ${arrival.stays.indexOf(stay) + 1}`;
}

function SummaryBar({
  arrival,
  aside,
  children,
}: {
  arrival: Arrival;
  aside?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-lg bg-[#eef3f9] px-3.5 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] font-semibold text-ink">
          {arrival.guest} · {arrival.reference}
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

export function CheckInFlow({
  propertyId,
  today,
  data,
  reference,
  mode = "check-in",
  onClose,
  onViewArrivals,
}: {
  propertyId: string;
  today: string;
  data: DeskData;
  reference: string;
  mode?: "check-in" | "status";
  onClose: () => void;
  onViewArrivals: (typeId?: string) => void;
}) {
  const preview = useDeskPreview();
  const hrefs = deskHrefs(propertyId);
  const live = findArrival(data, reference);
  const [snapshot] = useState(live);
  const arrival = live ?? snapshot;
  const [step, setStep] = useState<Step>(() =>
    arrival ? initialStep(data, arrival, mode) : { kind: "cancelled" },
  );
  const [confirmed, setConfirmed] = useState(false);
  const [selected, setSelected] = useState<string[]>(() =>
    arrival ? pendingStays(arrival).map((stay) => stay.id) : [],
  );
  const [assigned, setAssigned] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [contact, setContact] = useState({ email: "", phone: "" });
  const [who, setWho] = useState<"contact" | "another">("contact");
  const [lead, setLead] = useState({ name: "", phone: "" });
  const [payment, setPayment] = useState({
    amount: "",
    method: "",
    reference: "",
    note: "",
    confirmed: false,
  });
  const [permission, setPermission] = useState(false);
  const [defer, setDefer] = useState({
    due: "checkout",
    reason: "",
    confirmed: false,
  });

  const shortlet = data.type === "shortlet";
  const word = shortlet ? "unit" : "room";
  const Word = shortlet ? "Unit" : "Room";

  const chosenStays = useMemo(
    () => (arrival ? arrival.stays.filter((s) => selected.includes(s.id)) : []),
    [arrival, selected],
  );

  if (!arrival) return null;

  const multi = arrival.stays.length > 1;
  const before = arrival.stays.filter((stay) => stay.checkedIn).length;
  const continuing = multi && before > 0;
  const nights = nightsOf(arrival);
  const typeIds = [...new Set(arrival.stays.map((stay) => stay.typeId))];
  const sameType = typeIds.length === 1;
  const adults = arrival.stays.reduce((sum, stay) => sum + stay.adults, 0);
  const range = stayRange(arrival.checkIn, arrival.checkOut);
  const firstType = typeName(data, arrival.stays[0].typeId);
  const due = dueOnArrival(arrival);
  const paymentMet = due === 0;
  const role = preview.role;

  const accommodation = multi
    ? sameType
      ? `${arrival.stays.length} ${firstType} rooms`
      : `${arrival.stays.length} rooms`
    : firstType;

  const close = () => {
    if (!busy) onClose();
  };

  const goChoose = (index = 0) => {
    const stay = chosenStays[index];
    if (stay && !assigned[stay.id]) {
      const taken = new Set(Object.values(assigned));
      const room = eligibleFor(data, stay.typeId).find((r) => !taken.has(r.id));
      if (room) setAssigned({ ...assigned, [stay.id]: room.id });
    }
    setSearch("");
    setStep({ kind: "choose", index });
  };

  const complete = () => {
    setBusy(true);
    setTimeout(() => {
      const assignments: Assignment[] = chosenStays.map((stay) => ({
        stayId: stay.id,
        roomId: assigned[stay.id],
      }));
      const result = completeCheckIn(today, reference, assignments);
      setBusy(false);
      if (result.kind === "complete") {
        setStep({
          kind: "done",
          at: result.at,
          before,
          picked: assignments.map((a) => a.roomId),
        });
      } else if (result.kind === "taken") {
        setAssigned((current) => {
          const next = { ...current };
          Object.keys(next).forEach((key) => {
            if (next[key] === result.roomId) delete next[key];
          });
          return next;
        });
        setStep({ kind: "taken", roomId: result.roomId });
      } else if (result.kind === "interrupted") {
        setStep({ kind: "interrupted", roomId: result.roomId });
      } else {
        setStep({ kind: "cancelled" });
      }
    }, 900);
  };

  const runStatus = (roomId: string) => {
    setBusy(true);
    setTimeout(() => {
      const result = checkStatus(today, reference);
      setBusy(false);
      setStep(
        result === "not-completed"
          ? { kind: "not-completed", roomId }
          : { kind: "unconfirmed", roomId },
      );
    }, 900);
  };

  const backToArrivals = (
    <button type="button" onClick={close} className={secondaryAction}>
      Back to arrivals
    </button>
  );

  if (step.kind === "unit") {
    return (
      <TypeReadinessModal
        propertyId={propertyId}
        data={data}
        today={today}
        typeId={step.typeId}
        onBack={close}
        onClose={close}
        onViewArrivals={(intent) => onViewArrivals(intent.typeId)}
      />
    );
  }

  if (step.kind === "early") {
    return (
      <DeskDialog
        title="Guest arrived early"
        subtitle={`${arrival.guest} · ${arrival.reference}`}
        icon={<DialogIcon icon={Clock} tone="amber" />}
        onClose={close}
        size="sm"
      >
        <div className="grid grid-cols-2 rounded-lg border border-line">
          <div className="px-4 py-3">
            <p className="text-xs text-ink-muted">Standard check-in</p>
            <p className="mt-1 text-xl font-bold text-ink">2:00 pm</p>
          </div>
          <div className="border-l border-line px-4 py-3">
            <p className="text-xs text-ink-muted">Current time</p>
            <p className="mt-1 text-xl font-bold text-ink">11:00 am</p>
            <p className="text-xs text-ink-muted">{fullDay(today)}</p>
          </div>
        </div>
        <div className="mt-4 rounded-lg border border-[#f6d2a5] bg-[#fef3e6] px-3.5 py-3">
          <Pill tone="amber" className="bg-[#fde3c2]">
            Early check-in not available
          </Pill>
          <p className="mt-2 text-xs text-ink">
            This booking is not eligible for early check-in under the
            property&apos;s current policy.
          </p>
        </div>
        <p className="mt-4 text-[13px] text-ink">
          The reservation remains confirmed. Complete check-in when the
          permitted time begins and an eligible room is Ready.
        </p>
        <Callout tone="info" className="mt-3">
          Early arrival does not change the reservation or occupy a room.
        </Callout>
        <div className="mt-5 flex justify-end">
          <button type="button" onClick={close} className={primaryAction}>
            Back to arrivals
          </button>
        </div>
      </DeskDialog>
    );
  }

  if (step.kind === "no-rooms") {
    const blocked = data.rooms.filter(
      (room) => room.typeId === step.typeId && !room.filler && !room.occupiedBy,
    );
    return (
      <DeskDialog
        title={`No Ready ${word}s available`}
        subtitle={`${arrival.guest} · ${arrival.reference} · ${typeName(data, step.typeId)} · ${range}`}
        onClose={close}
        size="sm"
        footer={
          <>
            {backToArrivals}
            <Link href={hrefs.housekeeping} className={primaryAction}>
              View housekeeping
            </Link>
          </>
        }
      >
        <Callout tone="warning" icon={CircleAlert}>
          <span className="text-[13px] font-semibold text-[#b25e09]">
            0 eligible {word}s for check-in.
          </span>
        </Callout>
        <ul className="mt-3 flex flex-col gap-2">
          {blocked.map((room) => (
            <li
              key={room.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-line bg-[#f8f9fb] px-3.5 py-2.5"
            >
              <span className="flex items-center gap-2.5 text-[13px] font-medium text-ink">
                <BedDouble
                  className="size-4 text-ink-muted"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                {room.name}
              </span>
              <HousekeepingTag state={room.housekeeping} />
            </li>
          ))}
        </ul>
        <p className="mt-3 border-t border-line pt-3 text-xs text-ink-muted">
          These {word}s are not eligible for immediate occupancy.
        </p>
        <Callout tone="info" className="mt-3">
          The reservation remains confirmed. Coordinate with Housekeeping or
          report an accommodation issue if the booking cannot be honoured.
        </Callout>
      </DeskDialog>
    );
  }

  if (step.kind === "payment") {
    const amount = Number(payment.amount);
    const valid =
      amount > 0 &&
      payment.method !== "" &&
      payment.reference.trim() !== "" &&
      payment.confirmed;
    const methodLabel =
      paymentMethods.find((m) => m.value === payment.method)?.label ?? "";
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
              {arrival.guest} · {arrival.reference}
            </span>
          </span>
        }
        onClose={close}
        busy={busy}
        footer={
          <>
            <div className="relative mr-auto">
              {permission ? (
                <div
                  role="alert"
                  className="absolute bottom-full left-0 mb-2 w-[260px] rounded-lg border border-line bg-surface p-3 shadow-lg shadow-ink/10"
                >
                  <div className="flex items-start gap-2.5">
                    <Lock
                      className="mt-0.5 size-4 shrink-0 text-[#d27b14]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold text-ink">
                        Permission required
                      </p>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        Only the property owner or property manager can defer
                        payments.
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Dismiss"
                      onClick={() => setPermission(false)}
                      className={cn(
                        "flex size-6 items-center justify-center rounded text-ink-muted hover:bg-canvas",
                        focusRing,
                      )}
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                </div>
              ) : null}
              <button
                type="button"
                onClick={() =>
                  role === "manager"
                    ? setStep({ kind: "defer" })
                    : setPermission((open) => !open)
                }
                className={secondaryAction}
              >
                <Clock
                  className="size-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                Defer payment
              </button>
            </div>
            <button
              type="button"
              onClick={() => setStep({ kind: "review" })}
              className={secondaryAction}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!valid || busy}
              aria-busy={busy || undefined}
              onClick={() => {
                setBusy(true);
                setTimeout(() => {
                  recordPayment(today, reference, amount, methodLabel);
                  setBusy(false);
                  setPayment({
                    amount: "",
                    method: "",
                    reference: "",
                    note: "",
                    confirmed: false,
                  });
                  setStep({ kind: "review" });
                }, 700);
              }}
              className={cn(primaryAction, "min-w-[132px]")}
            >
              {busy ? <Spinner /> : "Record payment"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-3 rounded-lg bg-[#eef3f9]">
          {[
            ["Total booking", naira(arrival.total)],
            ["Amount received", naira(arrival.received)],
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
                {naira(outstanding(arrival))}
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
              value={payment.amount}
              onChange={(e) =>
                setPayment({ ...payment, amount: e.target.value })
              }
              placeholder="Enter amount received"
              className={fieldClasses}
            />
          </FormRow>
          <FormRow label="Payment method" required htmlFor="pay-method">
            <select
              id="pay-method"
              value={payment.method}
              onChange={(e) =>
                setPayment({ ...payment, method: e.target.value })
              }
              className={cn(
                fieldClasses,
                payment.method === "" && "text-ink-placeholder",
              )}
            >
              <option value="">Select payment method</option>
              {paymentMethods.map((method) => (
                <option key={method.value} value={method.value}>
                  {method.label}
                </option>
              ))}
            </select>
          </FormRow>
          <FormRow label="Transaction reference" required htmlFor="pay-ref">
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
          <FormRow label="Note (optional)" htmlFor="pay-note">
            <input
              id="pay-note"
              value={payment.note}
              onChange={(e) => setPayment({ ...payment, note: e.target.value })}
              placeholder="Add a note"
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
          This records a payment already received. It does not charge the guest.
        </p>
      </DeskDialog>
    );
  }

  if (step.kind === "defer") {
    const amount = outstanding(arrival);
    const dueOptions = [
      {
        value: "checkout",
        label: `At check-out · ${fullDay(arrival.checkOut)}`,
        due: fullDay(arrival.checkOut),
      },
      {
        value: "week",
        label: `7 days after check-out · ${fullDay(shiftKey(arrival.checkOut, 7))}`,
        due: fullDay(shiftKey(arrival.checkOut, 7)),
      },
    ];
    const choice =
      dueOptions.find((o) => o.value === defer.due) ?? dueOptions[0];
    const valid = defer.reason.trim() !== "" && defer.confirmed;
    return (
      <DeskDialog
        title="Defer payment"
        subtitle="From check-in · Step 1 of 2"
        onClose={close}
        size="lg"
        busy={busy}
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
              disabled={!valid || busy}
              aria-busy={busy || undefined}
              onClick={() => {
                setBusy(true);
                setTimeout(() => {
                  deferPayment(
                    today,
                    reference,
                    amount,
                    choice.value === "checkout"
                      ? `check-out · ${choice.due}`
                      : choice.due,
                  );
                  setBusy(false);
                  setStep({ kind: "review" });
                }, 700);
              }}
              className={cn(primaryAction, "min-w-[140px]")}
            >
              {busy ? <Spinner /> : "Confirm deferral"}
            </button>
          </>
        }
      >
        <SummaryBar
          arrival={arrival}
          aside={`${range} · ${nights} nights · ${accommodation} · ${adults} adults`}
        />
        <div className="mt-4 grid gap-4 sm:grid-cols-[200px_minmax(0,1fr)]">
          <section className="rounded-xl border border-line px-4 py-3.5">
            <h3 className="border-b border-line pb-2 text-[15px] font-bold text-ink">
              Stay summary
            </h3>
            <dl className="pt-2">
              <MoneyRow label="Total stay" value={naira(arrival.total)} />
              <MoneyRow label="Paid" value={naira(arrival.received)} />
              <MoneyRow
                label="Due on arrival"
                strong
                value={
                  <Pill tone="amber" className="font-bold">
                    {naira(due)}
                  </Pill>
                }
              />
            </dl>
          </section>
          <div className="flex flex-col gap-3">
            <FormRow label="Amount to defer" required htmlFor="defer-amount">
              <input
                id="defer-amount"
                value={naira(amount)}
                disabled
                className={fieldClasses}
              />
            </FormRow>
            <FormRow label="New due timing" required htmlFor="defer-due">
              <select
                id="defer-due"
                value={defer.due}
                onChange={(e) => setDefer({ ...defer, due: e.target.value })}
                className={fieldClasses}
              >
                {dueOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </FormRow>
            <FormRow label="Reason" required htmlFor="defer-reason">
              <textarea
                id="defer-reason"
                rows={3}
                value={defer.reason}
                onChange={(e) => setDefer({ ...defer, reason: e.target.value })}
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
            checked={defer.confirmed}
            onChange={(e) =>
              setDefer({ ...defer, confirmed: e.target.checked })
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
      paymentMet &&
      chosenStays.length > 0 &&
      (who === "contact" || lead.name.trim() !== "");
    const pendingList = pendingStays(arrival);
    const unselected = pendingList.filter((s) => !selected.includes(s.id));
    const nextLabel =
      chosenStays.length > 1 ? `Choose ${word}s` : `Choose ${word}`;
    return (
      <DeskDialog
        title={continuing ? "Continue check-in" : "Check in guest"}
        subtitle="Step 1 of 2 · Review guest and payment details"
        onClose={close}
        size="xl"
        footer={
          <>
            <button type="button" onClick={close} className={secondaryAction}>
              Cancel
            </button>
            <button
              type="button"
              disabled={!canContinue}
              onClick={() => goChoose(0)}
              className={cn(primaryAction, "min-w-[150px]")}
            >
              {nextLabel}
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          </>
        }
      >
        <SummaryBar
          arrival={arrival}
          aside={`${range} · ${nights} nights · ${
            multi ? accommodation : firstType
          } · ${adults} adults`}
        >
          {continuing ? (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
              <Pill tone="blue">
                {before} of {arrival.stays.length} room stays checked in
              </Pill>
              <span aria-hidden="true">|</span>
              {pendingList.length} room stay
              {pendingList.length === 1 ? "" : "s"} remaining
            </div>
          ) : null}
        </SummaryBar>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Panel
            title={multi ? "Guest & reservation details" : "Guest details"}
          >
            {editing ? (
              <div className="flex flex-col gap-2.5">
                <FormRow label="Email" htmlFor="contact-email" compact>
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
                <FormRow label="Phone" htmlFor="contact-phone" compact>
                  <input
                    id="contact-phone"
                    type="number"
                    value={contact.phone}
                    onChange={(e) =>
                      setContact({ ...contact, phone: e.target.value })
                    }
                    placeholder="Enter phone number"
                    className={fieldClasses}
                  />
                </FormRow>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className={cn(secondaryAction, "h-8 px-3 text-xs")}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateContact(
                        today,
                        reference,
                        contact.email,
                        contact.phone,
                      );
                      setEditing(false);
                    }}
                    className={cn(primaryAction, "h-8 px-3 text-xs")}
                  >
                    Save
                  </button>
                </div>
              </div>
            ) : (
              <>
                <dl>
                  <Row label="Booking contact" value={arrival.guest} />
                  <Row label="Email" value={arrival.email || "—"} />
                  <Row label="Phone" value={phoneLabel(arrival.phone)} />
                  <Row label="Booking source" value={arrival.source} />
                  {multi ? (
                    <>
                      <Row
                        label="Reserved accommodation"
                        value={
                          sameType
                            ? accommodation
                            : `${arrival.stays.length} rooms · ${typeIds.length} room types`
                        }
                      />
                      <Row label="Total guests" value={`${adults} adults`} />
                    </>
                  ) : null}
                </dl>
                <button
                  type="button"
                  onClick={() => {
                    setContact({ email: arrival.email, phone: arrival.phone });
                    setEditing(true);
                  }}
                  className={cn(textLink, "mt-2 underline")}
                >
                  Edit contact details
                </button>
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
                    >
                      <input
                        id="lead-name"
                        value={lead.name}
                        onChange={(e) =>
                          setLead({ ...lead, name: e.target.value })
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
                      <input
                        id="lead-phone"
                        type="number"
                        value={lead.phone}
                        onChange={(e) =>
                          setLead({ ...lead, phone: e.target.value })
                        }
                        placeholder="Enter phone number"
                        className={fieldClasses}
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

          <Panel
            title="Payment summary"
            aside={
              arrival.deferral ? (
                <>
                  <Pill tone="green" icon={CircleCheck}>
                    Payment requirement met
                  </Pill>
                  <Pill tone="amber">Partially paid</Pill>
                </>
              ) : null
            }
          >
            <dl>
              <MoneyRow
                label={multi ? "Total booking" : "Total stay"}
                value={naira(arrival.total)}
              />
              <MoneyRow
                label="Amount received"
                value={naira(arrival.received)}
              />
              {arrival.deferral ? (
                <MoneyRow
                  label="Outstanding balance"
                  value={
                    <Pill tone="amber" className="font-bold">
                      {naira(outstanding(arrival))}
                    </Pill>
                  }
                />
              ) : null}
              <MoneyRow
                label="Due on arrival"
                strong
                value={
                  arrival.deferral ? (
                    naira(0)
                  ) : (
                    <Pill
                      tone={paymentMet ? "green" : "amber"}
                      className="font-bold"
                    >
                      {naira(due)}
                    </Pill>
                  )
                }
              />
            </dl>
            {arrival.deferral ? (
              <div className="mt-2 flex items-start gap-2.5 rounded-lg border border-success/20 bg-success-50 px-3 py-2.5">
                <CircleCheck
                  className="mt-0.5 size-5 shrink-0 text-success"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-[13px] font-bold text-ink">
                    Payment deferred
                  </p>
                  <p className="mt-0.5 text-xs text-ink">
                    {naira(arrival.deferral.amount)} is due at{" "}
                    {arrival.deferral.due}.
                  </p>
                  <p className="text-xs text-ink-muted">
                    Deferred by {arrival.deferral.by}
                  </p>
                </div>
              </div>
            ) : paymentMet ? (
              <Callout tone="success" className="mt-2" icon={CircleCheck}>
                <span className="text-[13px] font-medium text-[#167a3e]">
                  {multi
                    ? "Payment requirement met"
                    : "Payment requirement met."}
                </span>
              </Callout>
            ) : (
              <div className="mt-2 flex items-center gap-2 rounded-lg border border-[#f6d2a5] bg-[#fef3e6] px-3 py-2">
                <TriangleAlert
                  className="size-4 shrink-0 text-[#d27b14]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <p className="flex-1 text-xs text-ink">
                  The remaining balance is due at check-in.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setPermission(false);
                    setStep({ kind: "payment" });
                  }}
                  className={cn(primaryAction, "h-8 px-3 text-xs")}
                >
                  Record payment
                </button>
              </div>
            )}
          </Panel>
        </div>

        {multi ? (
          <>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-muted">
              <Info className="size-3.5" aria-hidden="true" />
              {continuing
                ? "Payment is shared across all room stays."
                : `Payment is shared across all ${
                    arrival.stays.length === 3 ? "three" : arrival.stays.length
                  } booked room stays.`}
            </p>
            <h3 className="mt-4 text-[15px] font-bold text-ink">
              {continuing ? "Room stays" : "Room stays arriving now"}
            </h3>
            <p className="text-xs text-ink-muted">
              {continuing
                ? "Confirm the remaining guests have arrived."
                : "Select only the rooms whose guests have arrived."}
            </p>
            <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
              {arrival.stays.map((stay) => {
                const label = stayLabel(arrival, stay, word);
                const meta = `${typeName(data, stay.typeId)} · ${stay.adults} adults`;
                if (stay.checkedIn) {
                  return (
                    <div
                      key={stay.id}
                      className="rounded-lg border border-success/25 bg-success-50 px-3 py-2.5"
                    >
                      <p className="text-[13px] font-bold text-ink">{label}</p>
                      <p className="text-xs text-ink-muted">{meta}</p>
                      <p className="text-xs text-ink-muted">
                        {roomName(data, stay.roomId)}
                      </p>
                      <Pill tone="green" icon={CircleCheck} className="mt-1.5">
                        Checked in
                      </Pill>
                    </div>
                  );
                }
                const checked = selected.includes(stay.id);
                return (
                  <label
                    key={stay.id}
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
                            ? [...current, stay.id]
                            : current.filter((id) => id !== stay.id),
                        )
                      }
                    />
                    <span className="min-w-0">
                      <span className="block text-[13px] font-bold text-ink">
                        {label}
                      </span>
                      <span className="block text-xs text-ink-muted">
                        {meta}
                      </span>
                      {continuing ? (
                        <>
                          <span className="block text-xs text-ink-muted">
                            Not allocated
                          </span>
                          <Pill
                            tone="amber"
                            icon={CalendarDays}
                            className="mt-1.5"
                          >
                            Pending
                          </Pill>
                        </>
                      ) : null}
                    </span>
                  </label>
                );
              })}
            </div>
            <Callout tone="info" className="mt-2.5">
              <span className="text-xs text-ink">
                {continuing
                  ? `Only the remaining room stay${
                      pendingList.length === 1 ? "" : "s"
                    } will be checked in.`
                  : unselected.length === 0
                    ? `${selected.length} of ${arrival.stays.length} room stays selected.`
                    : `${selected.length} of ${arrival.stays.length} room stays selected. ${unselected
                        .map((s) => stayLabel(arrival, s, word))
                        .join(", ")} will remain pending.`}
              </span>
            </Callout>
          </>
        ) : null}

        <label className="mt-4 flex items-center gap-2.5 border-t border-line pt-4 text-[13px] text-ink">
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

  if (step.kind === "choose") {
    const stays = chosenStays;
    const index = Math.min(step.index, stays.length - 1);
    const stay = stays[index];
    const single = stays.length === 1;
    const otherSelections = new Map(
      stays
        .filter((s) => s.id !== stay.id && assigned[s.id])
        .map((s) => [assigned[s.id], s] as const),
    );
    const all = data.rooms.filter(
      (room) =>
        room.typeId === stay.typeId &&
        !room.filler &&
        (!room.occupiedBy || false),
    );
    const isEligible = (room: DeskRoom) =>
      readyNow(room) && !otherSelections.has(room.id);
    const ordered = [
      ...all.filter((room) => isEligible(room) || otherSelections.has(room.id)),
      ...all.filter(
        (room) => !isEligible(room) && !otherSelections.has(room.id),
      ),
    ].filter((room) =>
      room.name.toLowerCase().includes(search.trim().toLowerCase()),
    );
    const eligibleCount = all.filter(isEligible).length;
    const current = assigned[stay.id];
    const selectedCount = stays.filter((s) => assigned[s.id]).length;
    const remaining = pendingStays(arrival).filter(
      (s) => !selected.includes(s.id),
    );
    const stayType = typeName(data, stay.typeId);

    const availability = (room: DeskRoom) => {
      const other = otherSelections.get(room.id);
      if (other)
        return (
          <Pill tone="gray">
            Selected for{" "}
            {stayLabel(arrival, other, word).replace("Booked ", "")}
          </Pill>
        );
      const status = eligibilityOf(room, arrival.checkIn, arrival.checkOut);
      if (status === "blocked")
        return <Pill tone="gray">Maintenance blocked</Pill>;
      if (status === "date-conflict")
        return <Pill tone="gray">Date conflict</Pill>;
      return (
        <span
          className={cn(
            "font-semibold",
            status === "eligible" ? "text-[#167a3e]" : "text-ink-muted",
          )}
        >
          Available
        </span>
      );
    };

    const list = (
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
        <div role="radiogroup" aria-label={`Choose ${word}`} className="mt-3">
          <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1.2fr)_minmax(0,1fr)] px-3.5 pb-1.5 text-xs text-ink-muted">
            <span>{Word}</span>
            <span>Availability for stay</span>
            <span>Housekeeping</span>
          </div>
          <div className="flex flex-col gap-1.5">
            {ordered.map((room) => {
              const enabled = isEligible(room);
              const active = current === room.id;
              return (
                <label
                  key={room.id}
                  className={cn(
                    "grid grid-cols-[minmax(0,1.2fr)_minmax(0,1.2fr)_minmax(0,1fr)] items-center rounded-lg border px-3.5 py-2.5 text-[13px] transition-colors",
                    active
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
                      checked={active}
                      onChange={() =>
                        setAssigned((value) => ({
                          ...value,
                          [stay.id]: room.id,
                        }))
                      }
                      className="size-4 accent-brand-500 disabled:opacity-40"
                    />
                    <span className={enabled ? "text-ink" : "text-ink-muted"}>
                      {room.name}
                    </span>
                  </span>
                  <span>{availability(room)}</span>
                  <span>
                    <HousekeepingTag state={room.housekeeping} />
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

    if (single) {
      return (
        <DeskDialog
          title={`Choose a ${word} at check-in`}
          subtitle={`Step 2 of 2 · Select an eligible Ready ${stayType}.`}
          onClose={close}
          size="lg"
          busy={busy}
          footer={
            <>
              <button
                type="button"
                onClick={() => setStep({ kind: "review" })}
                className={secondaryAction}
              >
                Back
              </button>
              <button
                type="button"
                disabled={!current || busy}
                aria-busy={busy || undefined}
                onClick={complete}
                className={cn(primaryAction, "min-w-[160px]")}
              >
                {busy ? <Spinner /> : "Complete check-in"}
              </button>
            </>
          }
        >
          <SummaryBar
            arrival={arrival}
            aside={
              <>
                <span aria-hidden="true">|</span>
                <span>
                  {range} · {nights} nights
                </span>
                <PaymentMet />
              </>
            }
          >
            {multi ? (
              <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-line pt-2 text-xs text-ink-muted">
                <span className="font-semibold text-ink">
                  {stayLabel(arrival, stay, word)} · {stayType} · {stay.adults}{" "}
                  adults
                </span>
                <Pill tone="amber">Pending</Pill>
                {before > 0 ? (
                  <span>
                    {before} of {arrival.stays.length} room stays already
                    checked in
                  </span>
                ) : null}
              </div>
            ) : null}
          </SummaryBar>
          {list}
          <Callout
            tone="info"
            className="mt-4"
            title={current ? `${roomName(data, current)} selected.` : undefined}
          >
            <span className="text-xs text-ink">
              Availability and readiness are checked again when you complete
              check-in.
            </span>
            {before > 0 ? (
              <span className="mt-1 block text-xs text-ink-muted">
                Previously checked-in room stays will not be changed.
              </span>
            ) : null}
          </Callout>
        </DeskDialog>
      );
    }

    const last = index === stays.length - 1;
    return (
      <DeskDialog
        title={`Choose ${word}s at check-in`}
        subtitle={`Step 2 of 2 · Select a physical ${word} for each arriving ${word} stay.`}
        onClose={close}
        size="lg"
        busy={busy}
        footer={
          <>
            <button
              type="button"
              onClick={() =>
                index === 0
                  ? setStep({ kind: "review" })
                  : setStep({ kind: "choose", index: index - 1 })
              }
              className={secondaryAction}
            >
              {index === 0 ? "Back" : `Previous ${word}`}
            </button>
            {last ? (
              <button
                type="button"
                disabled={selectedCount < stays.length || busy}
                aria-busy={busy || undefined}
                onClick={complete}
                className={cn(primaryAction, "min-w-[200px]")}
              >
                {busy ? (
                  <Spinner />
                ) : (
                  <>
                    Complete check-in ({stays.length} {word}s)
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                disabled={!current}
                onClick={() => goChoose(index + 1)}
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
          arrival={arrival}
          aside={
            <>
              <span aria-hidden="true">|</span>
              <span>
                {range} · {nights} nights
              </span>
              <PaymentMet />
            </>
          }
        />
        <div
          className={cn(
            "mt-3 grid gap-2",
            stays.length === 2 ? "grid-cols-2" : "grid-cols-3",
          )}
        >
          {stays.map((item, position) => {
            const room = assigned[item.id];
            const active = position === index;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => goChoose(position)}
                className={cn(
                  "rounded-lg border px-3 py-2 text-left transition-colors",
                  active
                    ? "border-brand-500 bg-brand-50"
                    : "border-line bg-surface hover:border-line-strong",
                  focusRing,
                )}
              >
                {sameType ? (
                  <span className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
                    {room ? (
                      <CircleCheck
                        className="size-4 text-success"
                        aria-hidden="true"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="size-3.5 rounded-full border-2 border-[#e9a94a]"
                      />
                    )}
                    {stayLabel(arrival, item, word)} · {item.adults} adults
                  </span>
                ) : (
                  <>
                    <span className="block text-[13px] font-semibold text-ink">
                      {stayLabel(arrival, item, word)}
                    </span>
                    <span className="block text-xs text-ink-muted">
                      {typeName(data, item.typeId)}
                    </span>
                  </>
                )}
                <span
                  className={cn(
                    "mt-0.5 flex items-center gap-1 text-xs font-semibold",
                    room ? "text-[#167a3e]" : "text-[#b25e09]",
                  )}
                >
                  {!sameType ? (
                    room ? (
                      <CircleCheck className="size-3.5" aria-hidden="true" />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="size-3 rounded-full border-2 border-[#e9a94a]"
                      />
                    )
                  ) : null}
                  {room ? `${roomName(data, room)} selected` : "Not selected"}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex items-center justify-between gap-3">
          <h3 className="text-[15px] font-bold text-ink">
            Choose {word} for {stayLabel(arrival, stay, word)}
          </h3>
          <span className="text-xs text-ink-muted">
            {sameType ? stayType : `${stayType} · ${stay.adults} adults`}
          </span>
        </div>
        {list}
        <Callout
          tone="info"
          className="mt-4"
          title={`${selectedCount} of ${stays.length} physical ${word}s selected.`}
        >
          <span className="text-xs text-ink">
            {remaining.length > 0
              ? `${remaining.map((s) => stayLabel(arrival, s, word)).join(", ")} remain${
                  remaining.length === 1 ? "s" : ""
                } pending. `
              : ""}
            Availability and readiness are checked again at confirmation.
          </span>
        </Callout>
      </DeskDialog>
    );
  }

  if (step.kind === "done") {
    const time = clockTime(step.at);
    if (!multi) {
      const stay = arrival.stays[0];
      return (
        <DeskDialog
          title="Check-in completed"
          subtitle={`${arrival.guest} is checked in.`}
          icon={<ResultIcon />}
          centered
          onClose={close}
          size="md"
          footer={
            <>
              {backToArrivals}
              <Link
                href={hrefs.reservation(arrival.reference)}
                className={primaryAction}
              >
                View stay
              </Link>
            </>
          }
        >
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg bg-[#eef3f9] px-4 py-3">
            <div className="min-w-0 text-xs text-ink-muted">
              <p className="text-[15px] font-bold text-ink">
                {arrival.reference} ·{" "}
                {roomName(data, stay.roomId ?? step.picked[0])}
              </p>
              <p className="mt-0.5">{typeName(data, stay.typeId)}</p>
              <p>{range}</p>
              <p>
                Actual check-in: {fullDay(today)} · {time}
              </p>
            </div>
            <div className="flex flex-col items-start gap-1.5">
              <Pill tone="green" icon={CircleCheck}>
                Checked in
              </Pill>
              <PaymentMet />
            </div>
          </div>
        </DeskDialog>
      );
    }
    const total = arrival.stays.length;
    const done = arrival.stays.filter((s) => s.checkedIn).length;
    const allDone = done === total;
    const picked = step.picked.length;
    const newRooms = step.picked.map((id) => roomName(data, id));
    const subtitle =
      step.before === 0
        ? allDone
          ? `All ${total} room stays checked in for ${arrival.guest}.`
          : `${done} of ${total} room stays checked in for ${arrival.guest}.`
        : picked === 1
          ? `The remaining room stay has been checked in for ${arrival.guest}.`
          : `The remaining room stays have been checked in for ${arrival.guest}.`;
    const note = allDone
      ? step.before === 0
        ? "All rooms are now occupied."
        : `All ${total} room stays are now checked in. ${
            newRooms.length === 1
              ? `${newRooms[0]} is now occupied.`
              : `${newRooms.join(" and ")} are now occupied.`
          }`
      : `The remaining room stay${total - done === 1 ? "" : "s"} can be checked in when ${
          total - done === 1 ? "its" : "their"
        } guests arrive.`;
    const header =
      sameType && step.before === 0
        ? `${total} ${firstType} rooms`
        : `${total} rooms`;
    return (
      <DeskDialog
        title="Check-in successful!"
        subtitle={subtitle}
        icon={<ResultIcon />}
        centered
        onClose={close}
        size="md"
        footer={
          <>
            {backToArrivals}
            <Link
              href={hrefs.reservation(arrival.reference)}
              className={primaryAction}
            >
              View reservation
            </Link>
          </>
        }
      >
        <div className="overflow-hidden rounded-lg border border-line">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#eef3f9] px-3.5 py-2.5">
            <p className="text-[13px] font-semibold text-ink">
              {arrival.reference} · {range} · {header}
            </p>
            {step.before > 0 && allDone ? (
              <Pill tone="green" icon={CircleCheck}>
                {total} of {total} checked in
              </Pill>
            ) : null}
          </div>
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="text-xs text-ink-muted">
                <th scope="col" className="px-3.5 py-2 font-medium">
                  Room stay
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Physical room
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {arrival.stays.map((stay) => {
                const fresh = step.picked.includes(stay.roomId ?? "");
                const type = typeName(data, stay.typeId);
                return (
                  <tr
                    key={stay.id}
                    className={cn(
                      "border-t border-line",
                      step.before > 0 && fresh && "bg-brand-50",
                    )}
                  >
                    <td className="px-3.5 py-2.5 text-ink">
                      <span className="font-semibold">
                        {stayLabel(arrival, stay, word)}
                      </span>
                      {step.before > 0
                        ? ` / ${type}`
                        : sameType
                          ? ` · ${stay.adults} adults`
                          : ` / ${type} · ${stay.adults} adults`}
                    </td>
                    <td className="px-3 py-2.5 text-ink">
                      {stay.roomId ? (
                        roomName(data, stay.roomId)
                      ) : (
                        <Pill tone="gray">Not allocated</Pill>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      {stay.checkedIn ? (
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
        <Callout tone="info" className="mt-3">
          <span className="text-xs text-ink">{note}</span>
        </Callout>
      </DeskDialog>
    );
  }

  if (step.kind === "taken") {
    const room = data.rooms.find((r) => r.id === step.roomId);
    return (
      <DeskDialog
        title={`Selected ${word} no longer available`}
        subtitle={`${arrival.guest} · ${arrival.reference}`}
        icon={<DialogIcon icon={TriangleAlert} tone="amber" />}
        onClose={close}
        size="sm"
        footer={
          <>
            <button type="button" onClick={close} className={secondaryAction}>
              Cancel
            </button>
            <button
              type="button"
              onClick={() => goChoose(0)}
              className={primaryAction}
            >
              Choose another {word}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-2 rounded-lg bg-[#eef3f9]">
          <div className="px-4 py-3">
            <p className="text-xs text-ink-muted">Previously selected {word}</p>
            <p className="mt-1 text-[15px] font-bold text-ink">
              {room?.name} · {room ? typeName(data, room.typeId) : ""}
            </p>
          </div>
          <div className="border-l border-line px-4 py-3">
            <p className="text-xs text-ink-muted">Current occupancy</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              <Pill tone="blue">Occupied</Pill>
              <Pill tone="amber">Check-in not completed</Pill>
            </div>
          </div>
        </div>
        <p className="mt-4 text-[13px] text-ink">
          {room?.name} was allocated to another stay while you were reviewing
          this reservation. The guest&apos;s reservation remains confirmed.
        </p>
      </DeskDialog>
    );
  }

  if (step.kind === "interrupted" || step.kind === "unconfirmed") {
    const still = step.kind === "unconfirmed";
    const roomLabel = roomName(data, step.roomId);
    return (
      <DeskDialog
        title={
          still
            ? "Check-in status still unconfirmed"
            : "We couldn't confirm the check-in"
        }
        subtitle={`${arrival.guest} · ${arrival.reference}`}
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
              onClick={() => runStatus(step.roomId)}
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
          <span aria-hidden="true" className="text-ink-subtle">
            |
          </span>
          <span className="text-ink-muted">
            {still
              ? `Selected ${word}: ${roomLabel}`
              : `${roomLabel} (not assigned)`}
          </span>
        </div>
        <p className="mt-4 text-[13px] text-ink">
          {still
            ? "We still cannot verify whether the check-in was completed. Do not repeat the operation until its status is confirmed."
            : "The connection was interrupted. Check whether the operation was completed before retrying."}
        </p>
        <Callout tone="muted" className="mt-3">
          <span className="text-xs text-ink-muted">
            {still
              ? "Any recorded payments remain separate. You can safely check the status again or return to Arrivals."
              : "Do not repeat the check-in until its outcome is confirmed."}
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
        subtitle={`${arrival.guest} · ${arrival.reference}`}
        icon={<DialogIcon icon={Info} tone="blue" />}
        onClose={close}
        size="sm"
        footer={
          <>
            {backToArrivals}
            <button
              type="button"
              onClick={() => {
                resumeCheckIn(today, reference);
                const first = chosenStays[0];
                if (first && !assigned[first.id]) {
                  setAssigned({ ...assigned, [first.id]: step.roomId });
                }
                setStep({ kind: "choose", index: 0 });
              }}
              className={primaryAction}
            >
              Resume check-in
            </button>
          </>
        }
      >
        <div className="overflow-hidden rounded-lg border border-line">
          <p className="flex items-center gap-2 bg-[#eef3f9] px-3.5 py-2.5 text-[13px] font-semibold text-ink">
            <Info className="size-4 text-brand-500" aria-hidden="true" />
            Status verified
          </p>
          <dl className="divide-y divide-line text-[13px]">
            {[
              ["Reservation", "Confirmed"],
              ["Check-in", "Not completed"],
              [`Previously selected ${word}`, roomName(data, step.roomId)],
            ].map(([label, value]) => (
              <div key={label} className="grid grid-cols-2 px-3.5 py-2">
                <dt className="text-ink-muted">{label}</dt>
                <dd className="text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <p className="mt-4 text-[13px] text-ink">
          We verified that the previous check-in was not completed. You can
          safely resume check-in.
        </p>
        <Callout tone="muted" className="mt-3">
          <span className="text-xs text-ink-muted">
            Your payment records remain saved. Room eligibility will be checked
            again before completion.
          </span>
        </Callout>
      </DeskDialog>
    );
  }

  return (
    <DeskDialog
      title="Check-in cannot continue"
      subtitle={`${arrival.guest} · ${arrival.reference}`}
      icon={<DialogIcon icon={TriangleAlert} tone="red" />}
      onClose={close}
      size="sm"
      footer={
        <>
          {backToArrivals}
          <Link
            href={hrefs.reservation(arrival.reference)}
            className={primaryAction}
          >
            View reservation
          </Link>
        </>
      }
    >
      <dl className="divide-y divide-line rounded-lg border border-line text-[13px]">
        {[
          [
            "Guest",
            <span key="g" className="font-semibold">
              {arrival.guest}
            </span>,
          ],
          ["Stay", range],
          [`Booked ${word} type`, firstType],
          [
            "Current reservation status",
            <Pill key="s" tone="red">
              Cancelled
            </Pill>,
          ],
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
      <p className="mt-4 text-[13px] text-ink">
        This reservation was cancelled while you were reviewing the check-in. No
        room was assigned and check-in was not completed.
      </p>
      <Callout tone="info" className="mt-3">
        <span className="text-xs text-ink">
          Any recorded payments remain in the reservation&apos;s payment
          history. Refunds follow the applicable cancellation policy.
        </span>
      </Callout>
    </DeskDialog>
  );
}

function PaymentMet() {
  return (
    <Pill tone="green" icon={CircleCheck}>
      Payment requirement met
    </Pill>
  );
}

function FormRow({
  label,
  required = false,
  htmlFor,
  compact = false,
  children,
}: {
  label: string;
  required?: boolean;
  htmlFor: string;
  compact?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        compact
          ? "flex flex-col gap-1"
          : "grid items-center gap-1.5 sm:grid-cols-[170px_minmax(0,1fr)]",
      )}
    >
      <label htmlFor={htmlFor} className="text-[13px] text-ink">
        {label}
        {required ? <span className="text-danger"> *</span> : null}
      </label>
      {children}
    </div>
  );
}
