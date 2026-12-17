"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  CircleCheck,
  Clock,
  Lock,
  Minus,
  X,
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import {
  fullDay,
  naira,
  paymentMethods,
  shiftKey,
} from "@/lib/data/front-desk";
import {
  balanceOf,
  expectedLabel,
  openRooms,
  remainingRooms,
  stampFull,
  stayLine,
  totalOf,
  type Departure,
  type DepartureData,
  type DepartureRoom,
} from "@/lib/data/front-desk-departures";
import { useDeskPreview } from "@/lib/front-desk/front-desk-store";
import {
  checkCheckOutStatus,
  completeCheckOut,
  deferDeparturePayment,
  findDeparture,
  recordDeparturePayment,
  resumeCheckOut,
} from "@/lib/front-desk/departures-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { Spinner } from "./arrival-readiness";
import {
  Callout,
  DeskDialog,
  IconCircle,
  Pill,
  fieldClasses,
  focusRing,
  primaryAction,
  secondaryAction,
  textLink,
} from "./front-desk-parts";

type Notice = { title: string; text: string };

type Step =
  | { kind: "review"; notice?: Notice }
  | { kind: "payment" }
  | { kind: "defer" }
  | { kind: "unsettled" }
  | { kind: "confirm" }
  | { kind: "done"; at: Date; rooms: DepartureRoom[]; final: boolean }
  | { kind: "taken" }
  | { kind: "payment-changed"; before: number; after: number }
  | { kind: "stay-changed"; before: string; after: string }
  | { kind: "interrupted" }
  | { kind: "unconfirmed" }
  | { kind: "not-completed" };

export type CheckOutMode = "check-out" | "status" | "payment";

function initialStep(departure: Departure, mode: CheckOutMode): Step {
  if (mode === "status" && departure.unconfirmed) {
    return { kind: "interrupted" };
  }
  if (mode === "payment" && balanceOf(departure) > 0) {
    return { kind: "payment" };
  }
  return { kind: "review" };
}

function WarningText({ children }: { children: ReactNode }) {
  return <span className="text-xs text-[#b25e09]">{children}</span>;
}

function InfoText({ children }: { children: ReactNode }) {
  return <span className="text-xs text-brand-600">{children}</span>;
}

function StaySummary({ departure }: { departure: Departure }) {
  return (
    <div className="rounded-lg bg-[#eaf2fb] px-3.5 py-2.5">
      <p className="text-[13px] font-semibold text-ink">
        {departure.guest} · {departure.reference}
      </p>
      <p className="mt-0.5 text-xs text-ink-muted">{stayLine(departure)}</p>
    </div>
  );
}

function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="rounded-lg border border-line px-3.5 py-2">
      {rows.map(([label, value]) => (
        <div
          key={label}
          className="flex items-center justify-between gap-3 py-1 text-xs"
        >
          <dt className="text-ink-muted">{label}</dt>
          <dd className="font-semibold text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1 text-xs">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="font-semibold text-ink">{value}</dd>
    </div>
  );
}

function OutstandingRow({
  balance,
  deferred,
}: {
  balance: number;
  deferred: boolean;
}) {
  const paid = balance === 0;
  return (
    <div
      className={cn(
        "mt-1 flex items-center justify-between gap-3 rounded-md px-2.5 py-2",
        paid ? "bg-success-50" : "bg-[#fef3e6]",
      )}
    >
      <dt
        className={cn(
          "text-xs font-semibold",
          paid ? "text-[#167a3e]" : "text-[#b25e09]",
        )}
      >
        Outstanding balance
      </dt>
      <dd className="flex items-center gap-3">
        <span
          className={cn(
            "text-[15px] font-bold",
            paid ? "text-[#167a3e]" : "text-[#b25e09]",
          )}
        >
          {naira(balance)}
        </span>
        <Pill
          tone={paid ? "green" : "amber"}
          className={cn("h-5 px-2 text-[11px]", !paid && "bg-[#fde3c2]")}
        >
          {paid
            ? "Fully paid"
            : deferred
              ? "Payment deferred"
              : "Partially paid"}
        </Pill>
      </dd>
    </div>
  );
}

function SuccessIcon() {
  return <IconCircle icon={CircleCheck} tone="green" size="lg" />;
}

export function CheckOutFlow({
  date,
  today,
  data,
  reference,
  mode = "check-out",
  stayHref,
  onClose,
  onViewStay,
  onBackToDepartures,
  standalone = false,
}: {
  date: string;
  today: string;
  data: DepartureData;
  reference: string;
  mode?: CheckOutMode;
  stayHref: string;
  onClose: () => void;
  onViewStay?: () => void;
  onBackToDepartures?: () => void;
  standalone?: boolean;
}) {
  const preview = useDeskPreview();
  const live = findDeparture(data, reference);
  const [snapshot] = useState(live);
  const departure = live ?? snapshot;
  const [step, setStep] = useState<Step>(() =>
    departure ? initialStep(departure, mode) : { kind: "review" },
  );
  const [selected, setSelected] = useState<string[]>(() => {
    if (!departure) return [];
    const open = remainingRooms(departure).map((room) => room.id);
    const suggested = departure.suggested?.filter((id) => open.includes(id));
    return suggested && suggested.length > 0 ? suggested : open;
  });
  const [firstRoom] = useState(() =>
    departure ? (remainingRooms(departure)[0] ?? departure.rooms[0]) : null,
  );
  const [busy, setBusy] = useState(false);
  const [vacated, setVacated] = useState(false);
  const [unsettled, setUnsettled] = useState({
    reason: "",
    confirmed: false,
    applied: false,
  });
  const [payment, setPayment] = useState({
    amount: "",
    method: "",
    reference: "",
    note: "",
    confirmed: false,
  });
  const [permission, setPermission] = useState(false);
  const [defer, setDefer] = useState({
    due: "week",
    reason: "",
    confirmed: false,
  });

  if (!departure || !firstRoom) return null;

  const remaining = remainingRooms(departure);
  const multi = departure.rooms.length > 1;
  const continuing = multi && remaining.length < departure.rooms.length;
  const chosen = remaining.filter((room) => selected.includes(room.id));
  const final = chosen.length === openRooms(departure).length;
  const balance = balanceOf(departure);
  const deferredAmount = departure.deferred?.amount ?? 0;
  const dueNow = final ? Math.max(0, balance - deferredAmount) : 0;
  const early = departure.checkOut > date;
  const total = totalOf(departure);
  const shownRoom =
    departure.rooms.find((room) => room.id === firstRoom.id) ?? firstRoom;
  const roomLabel = `Room ${shownRoom.number}`;

  const close = () => {
    if (!busy) onClose();
  };

  const viewStay = onViewStay ? (
    <button type="button" onClick={onViewStay} className={primaryAction}>
      View stay
    </button>
  ) : (
    <Link href={stayHref} className={primaryAction}>
      View stay
    </Link>
  );

  const backToDepartures = (
    <button
      type="button"
      onClick={() => {
        if (busy) return;
        if (onBackToDepartures) onBackToDepartures();
        else onClose();
      }}
      className={cn(secondaryAction, "mr-auto")}
    >
      Back to departures
    </button>
  );

  const submit = () => {
    setBusy(true);
    setTimeout(() => {
      const rooms = chosen;
      const result = completeCheckOut(
        date,
        today,
        reference,
        rooms.map((room) => room.id),
        unsettled.applied ? unsettled.reason.trim() : null,
        balance,
      );
      setBusy(false);
      setVacated(false);
      if (result.kind === "complete") {
        setStep({ kind: "done", at: result.at, rooms, final });
      } else if (result.kind === "payment-changed") {
        setUnsettled({ reason: "", confirmed: false, applied: false });
        setStep({
          kind: "payment-changed",
          before: result.before,
          after: result.after,
        });
      } else if (result.kind === "stay-changed") {
        setStep({
          kind: "stay-changed",
          before: result.before,
          after: result.after,
        });
      } else {
        setStep({ kind: result.kind });
      }
    }, 900);
  };

  const runStatus = () => {
    setBusy(true);
    setTimeout(() => {
      const result = checkCheckOutStatus(date, today, reference);
      setBusy(false);
      setStep({ kind: result });
    }, 900);
  };

  if (step.kind === "payment") {
    const amount = Number(payment.amount);
    const valid =
      amount > 0 &&
      payment.method !== "" &&
      payment.reference.trim() !== "" &&
      payment.confirmed;
    return (
      <DeskDialog
        title="Record payment"
        subtitle={
          <span className="flex flex-col items-start gap-2">
            {standalone ? null : (
              <button
                type="button"
                onClick={() => setStep({ kind: "review" })}
                className={cn(textLink, "text-xs")}
              >
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                Back to check-out
              </button>
            )}
            <span className="font-semibold text-ink">
              {departure.guest} · {departure.reference}
            </span>
          </span>
        }
        onClose={close}
        size="lg"
        busy={busy}
        footer={
          <>
            <div className="relative mr-auto">
              {permission ? (
                <div
                  role="alert"
                  className="absolute bottom-full left-0 mb-3 w-[260px] rounded-lg border border-line bg-surface p-3 shadow-lg shadow-ink/10"
                >
                  <div className="flex items-start gap-2.5">
                    <Lock
                      className="mt-0.5 size-4 shrink-0 text-brand-500"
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
                  preview.role === "manager"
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
              onClick={() =>
                standalone ? close() : setStep({ kind: "review" })
              }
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
                  const methodLabel =
                    paymentMethods.find((m) => m.value === payment.method)
                      ?.label ?? "POS";
                  recordDeparturePayment(
                    date,
                    today,
                    reference,
                    amount,
                    methodLabel,
                    payment.reference.trim(),
                  );
                  setBusy(false);
                  if (standalone) {
                    toast({
                      title: `Payment recorded successfully · ${naira(amount)} received via ${methodLabel}.`,
                    });
                    onClose();
                    return;
                  }
                  setPermission(false);
                  setPayment({
                    amount: "",
                    method: "",
                    reference: "",
                    note: "",
                    confirmed: false,
                  });
                  setStep({
                    kind: "review",
                    notice: {
                      title: "Payment recorded",
                      text: `Payment of ${naira(amount)} recorded. Payment summary updated.`,
                    },
                  });
                }, 700);
              }}
              className={cn(primaryAction, "min-w-[132px]")}
            >
              {busy ? <Spinner /> : "Record payment"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-3 rounded-lg bg-[#eaf2fb] py-3">
          {[
            ["Total booking", naira(total), "text-ink"],
            ["Amount received", naira(departure.received), "text-ink"],
            ["Outstanding balance", naira(balance), "text-[#d27b14]"],
          ].map(([label, value, color]) => (
            <div
              key={label}
              className="px-4 not-first:border-l not-first:border-[#cfdcec]"
            >
              <p className="text-xs text-ink-muted">{label}</p>
              <p className={cn("mt-1 text-xl font-bold", color)}>{value}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-col gap-3">
          <FormRow label="Amount received" required htmlFor="co-amount">
            <input
              id="co-amount"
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
          <FormRow label="Payment method" required htmlFor="co-method">
            <select
              id="co-method"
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
          <FormRow label="Transaction reference" required htmlFor="co-ref">
            <input
              id="co-ref"
              value={payment.reference}
              onChange={(e) =>
                setPayment({ ...payment, reference: e.target.value })
              }
              placeholder="Enter transaction reference"
              className={fieldClasses}
            />
          </FormRow>
          <FormRow label="Note (optional)" htmlFor="co-note">
            <input
              id="co-note"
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
        <Callout tone="info" className="mt-3">
          <InfoText>
            This records a payment already received. It does not charge the
            guest.
          </InfoText>
        </Callout>
      </DeskDialog>
    );
  }

  if (step.kind === "defer") {
    const amount = Math.max(0, balance - deferredAmount);
    const options = [
      { value: "week", days: 7, label: "7 days after check-out" },
      { value: "fortnight", days: 14, label: "14 days after check-out" },
    ].map((option) => ({
      ...option,
      due: fullDay(shiftKey(departure.checkOut, option.days)),
    }));
    const choice = options.find((o) => o.value === defer.due) ?? options[0];
    const valid = defer.reason.trim() !== "" && defer.confirmed;
    return (
      <DeskDialog
        title="Defer payment"
        subtitle={`From check-out · ${departure.guest} · ${departure.reference}`}
        onClose={close}
        size="lg"
        busy={busy}
        footer={
          <>
            <button
              type="button"
              onClick={() => setStep({ kind: "payment" })}
              className={cn(secondaryAction, "mr-auto")}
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
                  if (standalone) {
                    deferDeparturePayment(
                      date,
                      today,
                      reference,
                      amount,
                      choice.due,
                    );
                    setBusy(false);
                    toast({
                      title: `Payment deferred · ${naira(amount)} due on ${choice.due}.`,
                    });
                    onClose();
                    return;
                  }
                  deferDeparturePayment(
                    date,
                    today,
                    reference,
                    amount,
                    choice.due,
                  );
                  setBusy(false);
                  setStep({
                    kind: "review",
                    notice: {
                      title: "Payment deferred",
                      text: `${naira(amount)} is now due on ${choice.due}. Check-out can continue.`,
                    },
                  });
                }, 700);
              }}
              className={cn(primaryAction, "min-w-[140px]")}
            >
              {busy ? <Spinner /> : "Confirm deferral"}
            </button>
          </>
        }
      >
        <StaySummary departure={departure} />
        <div className="mt-4 flex flex-col gap-3">
          <FormRow label="Amount to defer" required htmlFor="co-defer-amount">
            <input
              id="co-defer-amount"
              value={naira(amount)}
              disabled
              className={fieldClasses}
            />
          </FormRow>
          <FormRow label="New due date" required htmlFor="co-defer-due">
            <select
              id="co-defer-due"
              value={defer.due}
              onChange={(e) => setDefer({ ...defer, due: e.target.value })}
              className={fieldClasses}
            >
              {options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label} · {option.due}
                </option>
              ))}
            </select>
          </FormRow>
          <FormRow label="Reason" required htmlFor="co-defer-reason">
            <textarea
              id="co-defer-reason"
              rows={3}
              value={defer.reason}
              onChange={(e) => setDefer({ ...defer, reason: e.target.value })}
              placeholder="Add a reason for the deferral"
              className={cn(fieldClasses, "h-auto py-2")}
            />
          </FormRow>
        </div>
        <label className="mt-4 flex items-center gap-2.5 border-t border-line pt-4 text-[13px] text-ink">
          <Checkbox
            checked={defer.confirmed}
            onChange={(e) =>
              setDefer({ ...defer, confirmed: e.target.checked })
            }
          />
          I confirm that this amount will be collected at the new payment due
          date.
        </label>
        <Callout tone="info" className="mt-3">
          <InfoText>
            Deferral changes the payment due terms only. The outstanding balance
            remains payable and will be visible in Finance.
          </InfoText>
        </Callout>
      </DeskDialog>
    );
  }

  if (step.kind === "unsettled") {
    const valid = unsettled.reason.trim() !== "" && unsettled.confirmed;
    return (
      <DeskDialog
        title="Check out with outstanding balance"
        subtitle={`Step 1 of 2 · ${departure.guest} · ${departure.reference} · ${roomLabel}`}
        onClose={close}
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setStep({ kind: "review" })}
              className={cn(secondaryAction, "mr-auto min-w-[88px]")}
            >
              Back
            </button>
            <button
              type="button"
              disabled={!valid}
              onClick={() => {
                setUnsettled({ ...unsettled, applied: true });
                setStep({ kind: "confirm" });
              }}
              className={cn(primaryAction, "min-w-[110px]")}
            >
              <ArrowRight className="size-4" aria-hidden="true" />
              Continue
            </button>
          </>
        }
      >
        <Callout tone="warning" title={`${naira(balance)} outstanding`}>
          <WarningText>
            The guest has physically departed without settling the remaining
            balance.
          </WarningText>
        </Callout>
        <label
          htmlFor="co-unsettled-reason"
          className="mt-4 block text-[13px] font-semibold text-ink"
        >
          Reason <span className="text-danger">*</span>
        </label>
        <input
          id="co-unsettled-reason"
          value={unsettled.reason}
          onChange={(e) =>
            setUnsettled({ ...unsettled, reason: e.target.value })
          }
          placeholder="Enter reason"
          className={cn(fieldClasses, "mt-1.5")}
        />
        <label className="mt-4 flex items-center gap-2.5 text-[13px] text-ink">
          <Checkbox
            checked={unsettled.confirmed}
            onChange={(e) =>
              setUnsettled({ ...unsettled, confirmed: e.target.checked })
            }
          />
          I confirm the guest has physically vacated {roomLabel}.
        </label>
        <Callout tone="info" className="mt-4">
          <InfoText>
            The balance remains payable. This does not defer, waive or write off
            any amount.
          </InfoText>
        </Callout>
      </DeskDialog>
    );
  }

  if (step.kind === "confirm") {
    const paid = balance === 0;
    const several = chosen.length > 1;
    const left = remaining.length - chosen.length;
    const blocked = chosen.some((room) => room.blocked);
    const handover = several
      ? `Selected rooms will enter the Housekeeping Cleaning Queue. Any maintenance blocker remains unchanged.${
          left > 0
            ? ` ${left} room stay${left === 1 ? " remains" : "s remain"} active.`
            : ""
        }`
      : `Room ${chosen[0]?.number} will enter the Housekeeping Cleaning Queue. ${
          blocked
            ? "The maintenance block remains active."
            : "Any maintenance blocker remains unchanged."
        }`;
    const caption = paid
      ? "Payment requirement met"
      : departure.deferred
        ? `Payment deferred to ${departure.deferred.due}`
        : !final
          ? "Not yet due · remaining stay active"
          : "Balance remains payable";
    return (
      <DeskDialog
        title="Confirm check-out"
        subtitle={`Step 2 of 2 · ${departure.guest} · ${departure.reference}`}
        onClose={close}
        size="lg"
        busy={busy}
        footer={
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                setStep(
                  unsettled.applied
                    ? { kind: "unsettled" }
                    : { kind: "review" },
                )
              }
              className={cn(secondaryAction, "mr-auto min-w-[88px]")}
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back
            </button>
            <button
              type="button"
              disabled={!vacated || busy}
              aria-busy={busy || undefined}
              onClick={submit}
              className={cn(primaryAction, "min-w-[170px]")}
            >
              {busy ? (
                <Spinner />
              ) : (
                <>
                  <ArrowRight className="size-4" aria-hidden="true" />
                  {several
                    ? `Check out ${chosen.length} rooms`
                    : "Complete check-out"}
                </>
              )}
            </button>
          </>
        }
      >
        <StaySummary departure={departure} />
        {early ? (
          <Callout tone="warning" className="mt-3">
            <WarningText>
              Early departure will be recorded against the actual departure
              time. Original booked dates are preserved.
            </WarningText>
          </Callout>
        ) : null}
        <div
          className={cn(
            "mt-3 grid gap-3 rounded-lg px-4 py-3 sm:grid-cols-2",
            paid ? "bg-success-50" : "bg-[#fef3e6]",
          )}
        >
          <div className="self-center">
            <p
              className={cn(
                "text-lg font-bold",
                paid ? "text-[#167a3e]" : "text-[#b25e09]",
              )}
            >
              {paid ? "Fully paid" : `${naira(balance)} outstanding`}
            </p>
            <p
              className={cn(
                "mt-0.5 text-xs",
                paid ? "text-[#167a3e]" : "text-[#b25e09]",
              )}
            >
              {caption}
            </p>
          </div>
          <dl
            className={cn(
              "sm:border-l sm:pl-4",
              paid ? "border-success/20" : "border-[#f6d2a5]",
            )}
          >
            <Line label="Total booking" value={naira(total)} />
            <Line label="Received" value={naira(departure.received)} />
            <Line label="Outstanding" value={naira(balance)} />
          </dl>
        </div>
        <h3 className="mt-4 text-[15px] font-bold text-ink">Room handover</h3>
        <div className="mt-2 overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[440px] border-collapse text-left text-xs">
            <thead>
              <tr className="bg-[#eef1f5] text-ink-muted">
                {["Room", "Occupancy", "Housekeeping", "Maintenance"].map(
                  (label) => (
                    <th
                      key={label}
                      scope="col"
                      className="px-3 py-2 font-medium"
                    >
                      {label}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {chosen.map((room) => (
                <tr key={room.id} className="border-t border-line">
                  <td className="px-3 py-2.5 text-[13px] font-semibold text-ink">
                    {room.number}
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="flex items-center gap-1.5">
                      <Pill tone="blue" className="h-5 px-2 text-[11px]">
                        Occupied
                      </Pill>
                      <span aria-hidden="true" className="text-ink-muted">
                        →
                      </span>
                      <span className="sr-only">to</span>
                      <Pill tone="gray" className="h-5 px-2 text-[11px]">
                        Vacant
                      </Pill>
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <Pill tone="amber" className="h-5 px-2 text-[11px]">
                      Dirty
                    </Pill>
                  </td>
                  <td className="px-3 py-2.5">
                    {room.blocked ? (
                      <Pill tone="red" className="h-5 px-2 text-[11px]">
                        Blocked
                      </Pill>
                    ) : (
                      <Pill tone="gray" className="h-5 px-2 text-[11px]">
                        No blocker
                      </Pill>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Callout tone="info" className="mt-3">
          <InfoText>{handover}</InfoText>
        </Callout>
        {unsettled.applied ? (
          <Callout
            tone="warning"
            title="Departure without settlement"
            className="mt-3"
          >
            <WarningText>
              Management and Finance will be notified. The outstanding balance
              remains payable.
            </WarningText>
          </Callout>
        ) : null}
        <label className="mt-4 flex items-center gap-2.5 text-[13px] text-ink">
          <Checkbox
            checked={vacated}
            onChange={(e) => setVacated(e.target.checked)}
          />
          {several
            ? "I confirm that all selected rooms have been vacated."
            : "I confirm that the selected room has been vacated."}
        </label>
      </DeskDialog>
    );
  }

  if (step.kind === "done") {
    const several = step.rooms.length > 1;
    const after = departure.rooms.filter((room) => room.checkedOut).length;
    const left = departure.rooms.length - after;
    const paid = balance === 0;
    const notes: ReactNode[] = [];
    if (!paid && departure.deferred) {
      notes.push(
        <Callout key="deferred" tone="warning">
          <WarningText>
            {naira(balance)} remains outstanding. Payment is deferred to{" "}
            {departure.deferred.due}.
          </WarningText>
        </Callout>,
      );
    } else if (!paid) {
      notes.push(
        <Callout key="owing" tone="warning">
          <WarningText>
            {naira(balance)} remains outstanding.{" "}
            {step.final
              ? "Management and Finance have been notified."
              : "The balance remains on the active reservation."}
          </WarningText>
        </Callout>,
      );
    }
    if (!step.final) {
      notes.push(
        <Callout key="partial" tone="info">
          <InfoText>
            {after} of {departure.rooms.length} rooms checked out. {left} room
            {left === 1 ? " remains" : "s remain"} occupied; reservation stays
            active.
          </InfoText>
        </Callout>,
      );
    } else if (multi && step.rooms.length < departure.rooms.length) {
      notes.push(
        <Callout key="all" tone="info" icon={CircleCheck}>
          <InfoText>
            All {departure.rooms.length} room stays have been checked out.
            Reservation is complete.
          </InfoText>
        </Callout>,
      );
    }
    notes.push(
      <Callout key="queue" tone="info">
        <InfoText>
          {several
            ? "Rooms have been added to the Housekeeping Cleaning Queue."
            : "Room has been added to the Housekeeping Cleaning Queue."}
        </InfoText>
      </Callout>,
    );
    const hour = String(step.at.getHours()).padStart(2, "0");
    const minute = String(step.at.getMinutes()).padStart(2, "0");
    return (
      <DeskDialog
        title={
          step.final ? "Check-out completed" : "Partial check-out completed"
        }
        subtitle={
          <span className="flex flex-col gap-1">
            <span className="text-ink">
              {departure.guest} · {departure.reference}
            </span>
            <span className="text-xs">
              Actual check-out: {stampFull(`${date}T${hour}:${minute}`)}
            </span>
          </span>
        }
        icon={<SuccessIcon />}
        centered
        onClose={close}
        size="md"
        footer={
          <>
            {backToDepartures}
            {viewStay}
          </>
        }
      >
        <div className="rounded-lg bg-[#eaf2fb] px-4 py-3 text-center">
          <p className="text-xl font-bold text-ink">
            {several
              ? `Rooms ${step.rooms.map((room) => room.number).join(", ")}`
              : `Room ${step.rooms[0]?.number}`}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            {several
              ? `${step.rooms.length} room stays completed`
              : step.rooms[0]?.typeName}
          </p>
        </div>
        <dl className="mt-4 grid grid-cols-3 border-y border-line py-3 text-center">
          {[
            [
              "Occupancy",
              <Pill key="o" tone="gray" className="h-5 px-2 text-[11px]">
                Vacant
              </Pill>,
            ],
            [
              "Housekeeping",
              <Pill key="h" tone="amber" className="h-5 px-2 text-[11px]">
                Dirty
              </Pill>,
            ],
            [
              "Payment",
              <Pill
                key="p"
                tone={paid ? "green" : "amber"}
                className="h-5 px-2 text-[11px]"
              >
                {paid
                  ? "Fully paid"
                  : departure.deferred
                    ? "Payment deferred"
                    : "Partially paid"}
              </Pill>,
            ],
          ].map(([label, value]) => (
            <div key={String(label)} className="flex flex-col items-center">
              <dt className="text-xs text-ink-muted">{label}</dt>
              <dd className="mt-1.5">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 flex flex-col gap-2.5 text-left">{notes}</div>
      </DeskDialog>
    );
  }

  if (step.kind === "taken") {
    return (
      <DeskDialog
        title="Guest already checked out"
        subtitle={`${departure.guest} · ${departure.reference} · ${roomLabel}`}
        onClose={close}
        size="md"
        footer={
          <>
            {backToDepartures}
            {viewStay}
          </>
        }
      >
        <Callout tone="info">
          <InfoText>
            This stay was already checked out by another staff member. No
            further check-out is required.
          </InfoText>
        </Callout>
        <div className="mt-3">
          <Facts
            rows={[
              [
                "Check-out status",
                <Pill key="s" tone="green" className="h-5 px-2 text-[11px]">
                  Checked out
                </Pill>,
              ],
              [
                "Actual check-out",
                departure.checkedOutAt
                  ? stampFull(departure.checkedOutAt)
                  : "—",
              ],
              ["Performed by", departure.checkedOutBy ?? "—"],
            ]}
          />
        </div>
      </DeskDialog>
    );
  }

  if (step.kind === "payment-changed") {
    return (
      <DeskDialog
        title="Payment summary has changed"
        subtitle={`${departure.guest} · ${departure.reference} · ${roomLabel}`}
        onClose={close}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={close}
              className={cn(secondaryAction, "mr-auto")}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => setStep({ kind: "review" })}
              className={primaryAction}
            >
              Review updated balance
            </button>
          </>
        }
      >
        <Callout tone="warning">
          <WarningText>
            A charge or payment was updated while you were reviewing this stay.
            Check the latest balance before continuing.
          </WarningText>
        </Callout>
        <div className="mt-3">
          <Facts
            rows={[
              ["Previously reviewed balance", naira(step.before)],
              [
                "Updated balance",
                <span key="u" className="text-[#b25e09]">
                  {naira(step.after)}
                </span>,
              ],
            ]}
          />
        </div>
      </DeskDialog>
    );
  }

  if (step.kind === "stay-changed") {
    return (
      <DeskDialog
        title="Stay details have changed"
        subtitle={`${departure.guest} · ${departure.reference}`}
        onClose={close}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={close}
              className={cn(secondaryAction, "mr-auto")}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => setStep({ kind: "review" })}
              className={primaryAction}
            >
              Review stay
            </button>
          </>
        }
      >
        <Callout tone="warning">
          <WarningText>
            The room assignment or stay information changed after this review
            began. Review the current stay before checking out.
          </WarningText>
        </Callout>
        <div className="mt-3">
          <Facts
            rows={[
              ["Previously reviewed room", step.before],
              ["Current assigned room", step.after],
            ]}
          />
        </div>
      </DeskDialog>
    );
  }

  if (step.kind === "interrupted" || step.kind === "unconfirmed") {
    const first = step.kind === "interrupted";
    return (
      <DeskDialog
        title={
          first
            ? "Unable to confirm check-out"
            : "Check-out status still unconfirmed"
        }
        subtitle={`${departure.guest} · ${departure.reference} · ${roomLabel}`}
        onClose={close}
        size="md"
        busy={busy}
        footer={
          <>
            {backToDepartures}
            <button
              type="button"
              disabled={busy}
              aria-busy={busy || undefined}
              onClick={runStatus}
              className={cn(primaryAction, "min-w-[130px]")}
            >
              {busy ? (
                <Spinner />
              ) : first ? (
                "Check status"
              ) : (
                "Check status again"
              )}
            </button>
          </>
        }
      >
        <Callout tone="warning">
          <WarningText>
            {first
              ? "We could not confirm whether this check-out was completed. Check the latest status before trying again."
              : "We are still unable to verify the result. Do not submit another check-out until the status is confirmed."}
          </WarningText>
        </Callout>
        <div className="mt-3">
          <Facts
            rows={[
              [
                "Operation status",
                <Pill key="s" tone="amber" className="h-5 px-2 text-[11px]">
                  Status unconfirmed
                </Pill>,
              ],
              first
                ? ["Room", `${shownRoom.number} · ${shownRoom.typeName}`]
                : ["Reservation", departure.reference],
            ]}
          />
        </div>
      </DeskDialog>
    );
  }

  if (step.kind === "not-completed") {
    return (
      <DeskDialog
        title="Check-out was not completed"
        subtitle={`${departure.guest} · ${departure.reference} · ${roomLabel}`}
        onClose={close}
        size="md"
        footer={
          <>
            {backToDepartures}
            <button
              type="button"
              onClick={() => {
                resumeCheckOut(date, today, reference);
                setStep({ kind: "review" });
              }}
              className={primaryAction}
            >
              Review check-out
            </button>
          </>
        }
      >
        <Callout tone="info">
          <InfoText>
            The system confirmed that the stay is still checked in. You can
            safely review and retry check-out.
          </InfoText>
        </Callout>
        <div className="mt-3">
          <Facts
            rows={[
              [
                "Stay status",
                <Pill key="s" tone="green" className="h-5 px-2 text-[11px]">
                  Checked in
                </Pill>,
              ],
              [
                "Occupancy",
                <Pill key="o" tone="blue" className="h-5 px-2 text-[11px]">
                  Occupied
                </Pill>,
              ],
            ]}
          />
        </div>
      </DeskDialog>
    );
  }

  const canContinue = chosen.length > 0 && dueNow === 0;
  const partialSelection = multi && !final;
  return (
    <DeskDialog
      title={
        continuing
          ? "Continue check-out"
          : multi
            ? "Check out guests"
            : "Check out guest"
      }
      subtitle="Step 1 of 2 · Review stay and payments"
      onClose={close}
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={close}
            className={cn(secondaryAction, "mr-auto min-w-[88px]")}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canContinue}
            onClick={() => {
              setVacated(false);
              setStep({ kind: "confirm" });
            }}
            className={cn(primaryAction, "min-w-[110px]")}
          >
            <ArrowRight className="size-4" aria-hidden="true" />
            Continue
          </button>
        </>
      }
    >
      <StaySummary departure={departure} />
      <dl className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <dt className="text-xs text-ink-muted">Booking source</dt>
          <dd className="mt-0.5 text-[13px] font-semibold text-ink">
            {departure.source}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-ink-muted">Expected check-out</dt>
          <dd className="mt-0.5 text-[13px] font-semibold text-ink">
            {expectedLabel(departure)}
          </dd>
        </div>
      </dl>

      {early ? (
        <Callout tone="warning" title="Early departure" className="mt-3">
          <WarningText>
            Actual departure: {fullDay(date)}. The guest is leaving before the
            booked departure date. Existing charges and refund rules remain
            unchanged.
          </WarningText>
        </Callout>
      ) : null}

      {multi ? (
        <>
          <h3 className="mt-4 text-[15px] font-bold text-ink">
            Select rooms checking out
          </h3>
          <div className="mt-2 overflow-x-auto rounded-lg border border-line">
            <table className="w-full min-w-[440px] border-collapse text-left text-xs">
              <thead>
                <tr className="bg-[#eef1f5] text-ink-muted">
                  <th scope="col" className="w-16 px-3 py-2 font-medium">
                    Select
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Room / room type
                  </th>
                  <th scope="col" className="w-32 px-3 py-2 font-medium">
                    Stay status
                  </th>
                </tr>
              </thead>
              <tbody>
                {departure.rooms.map((room) => {
                  const picked = selected.includes(room.id);
                  return (
                    <tr
                      key={room.id}
                      className={cn(
                        "border-t border-line",
                        picked &&
                          room.checkedIn &&
                          !room.checkedOut &&
                          "bg-brand-50/70",
                      )}
                    >
                      <td className="px-3 py-2.5">
                        {room.checkedOut || !room.checkedIn ? (
                          <span
                            aria-label={`Room ${room.number} cannot be selected`}
                            className="flex size-[18px] items-center justify-center rounded border border-line bg-[#f2f4f7] text-ink-subtle"
                          >
                            <Minus className="size-3" aria-hidden="true" />
                          </span>
                        ) : (
                          <Checkbox
                            aria-label={`Select Room ${room.number}`}
                            checked={picked}
                            onChange={(e) =>
                              setSelected((current) =>
                                e.target.checked
                                  ? [...current, room.id]
                                  : current.filter((id) => id !== room.id),
                              )
                            }
                          />
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <p
                          className={cn(
                            "text-[13px] font-semibold",
                            room.checkedOut || !room.checkedIn
                              ? "text-ink-muted"
                              : "text-ink",
                          )}
                        >
                          Room {room.number}
                        </p>
                        <p className="text-[11px] text-ink-subtle">
                          {room.typeName} · {room.adults} adults
                        </p>
                      </td>
                      <td className="px-3 py-2.5">
                        {!room.checkedIn ? (
                          <Pill tone="amber" className="h-5 px-2 text-[11px]">
                            Awaiting check-in
                          </Pill>
                        ) : room.checkedOut ? (
                          <Pill tone="gray" className="h-5 px-2 text-[11px]">
                            Checked out
                          </Pill>
                        ) : (
                          <Pill tone="green" className="h-5 px-2 text-[11px]">
                            Checked in
                          </Pill>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs font-semibold text-brand-500">
            {chosen.length} of {remaining.length} remaining rooms selected
          </p>
        </>
      ) : null}

      <h3 className="mt-4 text-[15px] font-bold text-ink">
        Reservation payment summary
      </h3>
      <dl className="mt-2 rounded-lg border border-line px-3 py-2">
        {multi ? null : (
          <div className="border-b border-line pb-1.5">
            <Line
              label="Accommodation"
              value={naira(departure.accommodation)}
            />
            <Line
              label="Additional charges"
              value={naira(departure.additional)}
            />
            <Line label="Taxes and fees" value={naira(departure.taxes)} />
          </div>
        )}
        <div className={multi ? "" : "pt-1.5"}>
          <Line label="Total booking" value={naira(total)} />
          <Line label="Amount received" value={naira(departure.received)} />
        </div>
        <OutstandingRow
          balance={balance}
          deferred={Boolean(departure.deferred)}
        />
        {multi && balance > 0 ? (
          <div className="pt-1">
            <Line label="Due now" value={naira(dueNow)} />
          </div>
        ) : null}
      </dl>

      <div className="mt-3 flex flex-col gap-2.5">
        {step.notice ? (
          <Callout tone="info" title={step.notice.title}>
            <InfoText>{step.notice.text}</InfoText>
          </Callout>
        ) : null}
        {dueNow > 0 ? (
          <>
            <Callout
              tone="warning"
              action={
                <button
                  type="button"
                  onClick={() => setStep({ kind: "payment" })}
                  className={cn(secondaryAction, "h-9")}
                >
                  Record payment
                </button>
              }
            >
              <WarningText>
                Settle the amount due before completing check-out.
              </WarningText>
            </Callout>
            <button
              type="button"
              onClick={() => setStep({ kind: "unsettled" })}
              className={cn(textLink, "self-start text-xs")}
            >
              Guest has departed without settling
              <ChevronRight className="size-3.5" aria-hidden="true" />
            </button>
          </>
        ) : null}
        {partialSelection && balance > 0 && !departure.deferred ? (
          <Callout tone="info">
            <InfoText>
              The remaining balance is due at final room check-out. It stays on
              the active reservation.
            </InfoText>
          </Callout>
        ) : null}
        {partialSelection ? (
          <Callout tone="info">
            <InfoText>
              Only the selected rooms will be checked out. The other room stays
              remain active.
            </InfoText>
          </Callout>
        ) : null}
      </div>
    </DeskDialog>
  );
}

function FormRow({
  label,
  required = false,
  htmlFor,
  children,
}: {
  label: string;
  required?: boolean;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="grid items-center gap-1.5 sm:grid-cols-[150px_minmax(0,1fr)]">
      <label htmlFor={htmlFor} className="text-[13px] font-semibold text-ink">
        {label}
        {required ? <span className="text-ink"> *</span> : null}
      </label>
      {children}
    </div>
  );
}
