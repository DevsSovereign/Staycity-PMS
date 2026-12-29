"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  CircleCheck,
  Clock,
  Minus,
} from "lucide-react";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { Checkbox } from "@/components/ui/checkbox";
import { FormAlert } from "@/components/ui/form-alert";
import {
  OptionSelect,
  useOptionRequiresNote,
} from "@/components/ui/option-select";
import { PageSpinner } from "@/components/ui/page-spinner";
import { fieldError, isApiError } from "@/lib/api/errors";
import {
  frontDeskApi,
  type CheckOutInput,
  type DeskStayRow,
} from "@/lib/api/front-desk";
import { humanize } from "@/lib/api/labels";
import { reservationsApi, type LedgerEntryInput } from "@/lib/api/reservations";
import type { OperationStatus } from "@/lib/api/types";
import { useOperationReference } from "@/lib/api/use-operation";
import {
  amount,
  departureLabel,
  fullDay,
  isUncertain,
  money,
  stampFull,
  stayRange,
  sourceLabel,
} from "@/lib/front-desk/format";
import { useOptionLabel } from "@/lib/api/use-options";
import {
  useDeskOverview,
  useOperationCheck,
  useRefreshDesk,
  useStay,
} from "@/lib/front-desk/queries";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import {
  Callout,
  DeskDialog,
  FormRow,
  IconCircle,
  Pill,
  Spinner,
  deskHrefs,
  fieldClasses,
  primaryAction,
  secondaryAction,
  textLink,
} from "./front-desk-parts";

type Step =
  | { kind: "review"; notice?: { title: string; text: string } }
  | { kind: "payment" }
  | { kind: "defer" }
  | { kind: "unsettled" }
  | { kind: "confirm" }
  | { kind: "done"; rooms: DeskStayRow[]; final: boolean }
  | { kind: "blocked"; message: string }
  | { kind: "interrupted" }
  | { kind: "unconfirmed" }
  | { kind: "not-completed"; message: string | null };

export type CheckOutMode = "check-out" | "payment";

function WarningText({ children }: { children: ReactNode }) {
  return <span className="text-xs text-[#b25e09]">{children}</span>;
}

function InfoText({ children }: { children: ReactNode }) {
  return <span className="text-xs text-brand-600">{children}</span>;
}

function StaySummary({ guest, line }: { guest: string; line: string }) {
  return (
    <div className="rounded-lg bg-[#eaf2fb] px-3.5 py-2.5">
      <p className="text-[13px] font-semibold text-ink">{guest}</p>
      <p className="mt-0.5 text-xs text-ink-muted">{line}</p>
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
  currency,
}: {
  balance: number;
  currency: string;
}) {
  const paid = balance <= 0;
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
          {money(balance, currency)}
        </span>
        <Pill
          tone={paid ? "green" : "amber"}
          className={cn("h-5 px-2 text-[11px]", !paid && "bg-[#fde3c2]")}
        >
          {paid ? "Fully paid" : "Partially paid"}
        </Pill>
      </dd>
    </div>
  );
}

function SuccessIcon() {
  return <IconCircle icon={CircleCheck} tone="green" size="lg" />;
}

const emptyPayment = {
  amount: "",
  method: "",
  reference: "",
  note: "",
  confirmed: false,
};

export function CheckOutFlow({
  rows,
  mode = "check-out",
  onClose,
  onViewStay,
  onBackToDepartures,
  standalone = false,
}: {
  rows: DeskStayRow[];
  mode?: CheckOutMode;
  onClose: () => void;
  onViewStay?: () => void;
  onBackToDepartures?: () => void;
  standalone?: boolean;
}) {
  const { propertyId, routeKey, property, can } = useWorkspace();
  const hrefs = deskHrefs(routeKey);
  const refresh = useRefreshDesk();
  const lead = rows[0];
  const details = useStay(lead.stayId);
  const overview = useDeskOverview();
  const op = useOperationReference("OP-FD");
  const statusCheck = useOperationCheck();
  const [step, setStep] = useState<Step>(() =>
    mode === "payment" ? { kind: "payment" } : { kind: "review" },
  );
  const open = rows.filter((row) => row.status === "CHECKED_IN");
  const [selected, setSelected] = useState<string[]>(() =>
    open.map((row) => row.stayId),
  );
  const [vacated, setVacated] = useState(false);
  const [departureNote, setDepartureNote] = useState("");
  const [noteMethod, setNoteMethod] = useState("");
  const [noteOutcome, setNoteOutcome] = useState("");
  const methodLabel = useOptionLabel("frontDesk.departureNoteMethods");
  const outcomeLabel = useOptionLabel("frontDesk.departureNoteOutcomes");
  const outcomeNeedsNote = useOptionRequiresNote(
    "frontDesk.departureNoteOutcomes",
    noteOutcome,
  );
  const composedNote = [
    noteMethod ? `Follow-up method: ${methodLabel(noteMethod)}` : "",
    noteOutcome ? `Outcome: ${outcomeLabel(noteOutcome)}` : "",
    departureNote.trim(),
  ]
    .filter(Boolean)
    .join(" · ");
  const [unsettled, setUnsettled] = useState({
    reason: "",
    confirmed: false,
    applied: false,
  });
  const [payment, setPayment] = useState(emptyPayment);
  const [defer, setDefer] = useState({
    amount: "",
    dueDate: "",
    reason: "",
    confirmed: false,
  });

  const shortlet = property.propertyKind === "SHORTLET";
  const Word = shortlet ? "Unit" : "Room";

  const ledger = useMutation({
    mutationFn: (body: LedgerEntryInput) =>
      reservationsApi.recordEntry(propertyId, lead.reservationId, body),
  });

  const checkOut = useMutation({
    mutationFn: (body: CheckOutInput) =>
      frontDeskApi.checkOut(propertyId, {
        ...body,
        operationReference: op.current(),
      }),
    onError: async (error) => {
      op.settle(error);
      if (isUncertain(error)) {
        setStep({ kind: "interrupted" });
        return;
      }
      if (isApiError(error) && error.code === "HMS_FD_003") {
        await refresh();
        setStep({ kind: "blocked", message: error.message });
      }
    },
  });

  const busy = ledger.isPending || checkOut.isPending || statusCheck.isPending;
  const close = () => {
    if (!busy) onClose();
  };

  if (details.error || !details.data) {
    return (
      <DeskDialog
        title={mode === "payment" ? "Record payment" : "Check out guest"}
        subtitle={`${lead.guestName} · ${lead.reservationReference}`}
        onClose={close}
        size="md"
        footer={
          details.error ? (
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
          ) : undefined
        }
      >
        {details.error ? <FormAlert error={details.error} /> : <PageSpinner />}
      </DeskDialog>
    );
  }

  const stay = details.data;
  const currency = stay.money.currency;
  const total = amount(stay.money.total);
  const received = amount(stay.money.paid);
  const balance = amount(stay.money.balance);
  const guest = stay.reservation.leadGuestName || lead.guestName;
  const reference = stay.reservation.reference;
  const multi = rows.length > 1;
  const chosen = open.filter((row) => selected.includes(row.stayId));
  const final = chosen.length === open.length;
  const today = overview.data?.date;
  const early = Boolean(today && stay.dates.checkOutDate > today);
  const roomNames = (list: DeskStayRow[]) =>
    list
      .map((row) => row.assignedRoom?.identifier)
      .filter(Boolean)
      .join(", ");
  const firstRoom = roomNames(chosen.length > 0 ? chosen : rows);
  const roomLabel = firstRoom ? `${Word} ${firstRoom}` : "";
  const line = `${reference} · ${roomLabel ? `${roomLabel} · ` : ""}${stayRange(
    stay.dates.checkInDate,
    stay.dates.checkOutDate,
  )}`;
  const expected = departureLabel(
    stay.dates.checkOutDate,
    stay.dates.expectedCheckOutTime ?? property.checkOutTime,
  );

  const finishPayment = async (title: string, text: string) => {
    await details.refetch();
    await refresh();
    if (standalone) {
      toast({ title, description: text });
      onClose();
      return;
    }
    toast({ title, description: text });
    setStep({ kind: "review", notice: { title, text } });
  };

  const submit = () =>
    checkOut.mutate(
      {
        reservationId: lead.reservationId,
        stayIds: chosen.map((row) => row.stayId),
        confirmVacated: true,
        outstandingBalanceReason: unsettled.applied
          ? unsettled.reason.trim()
          : undefined,
        departureNote: composedNote || undefined,
      },
      {
        onSuccess: async () => {
          op.settle();
          setVacated(false);
          setStep({ kind: "done", rooms: chosen, final });
          await refresh();
        },
      },
    );

  const runStatus = () =>
    statusCheck.mutate(op.current(), {
      onSuccess: async (result: OperationStatus) => {
        if (result.status === "SUCCEEDED") {
          op.settle();
          await refresh();
          setStep({ kind: "done", rooms: chosen, final });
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

  const viewStay = onViewStay ? (
    <button type="button" onClick={onViewStay} className={primaryAction}>
      View stay
    </button>
  ) : (
    <Link href={hrefs.stay(lead.stayId)} className={primaryAction}>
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

  if (step.kind === "payment") {
    const value = Number(payment.amount);
    const valid =
      value > 0 && payment.method.trim() !== "" && payment.confirmed;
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
              {guest} · {reference}
            </span>
          </span>
        }
        onClose={close}
        size="lg"
        busy={busy}
        footer={
          <>
            {can("payments.defer") && balance > 0 ? (
              <button
                type="button"
                onClick={() => {
                  ledger.reset();
                  setDefer({
                    amount: String(balance),
                    dueDate: "",
                    reason: "",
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
              onClick={() =>
                standalone ? close() : setStep({ kind: "review" })
              }
              className={secondaryAction}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!valid || busy || !can("payments.record")}
              aria-busy={ledger.isPending || undefined}
              onClick={() =>
                ledger.mutate(
                  {
                    type: "PAYMENT",
                    amount: value,
                    method: payment.method.trim(),
                    reference: payment.reference.trim() || undefined,
                    description: payment.note.trim() || undefined,
                  },
                  {
                    onSuccess: async () => {
                      setPayment(emptyPayment);
                      await finishPayment(
                        "Payment recorded",
                        `Payment of ${money(value, currency)} recorded. Payment summary updated.`,
                      );
                    },
                  },
                )
              }
              className={cn(primaryAction, "min-w-[132px]")}
            >
              {ledger.isPending ? <Spinner /> : "Record payment"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-3 rounded-lg bg-[#eaf2fb] py-3">
          {[
            ["Total booking", money(total, currency), "text-ink"],
            ["Amount received", money(received, currency), "text-ink"],
            ["Outstanding balance", money(balance, currency), "text-[#d27b14]"],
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
        <FormAlert error={ledger.error} className="mt-3" />
        <div className="mt-4 flex flex-col gap-3">
          <FormRow
            label="Amount received"
            required
            htmlFor="co-amount"
            error={fieldError(ledger.error, "amount")}
          >
            <input
              id="co-amount"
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
          <FormRow
            label="Payment method"
            required
            htmlFor="co-method"
            error={fieldError(ledger.error, "method")}
          >
            <OptionSelect
              group="frontDesk.paymentMethods"
              id="co-method"
              required
              value={payment.method}
              onChange={(method) => setPayment({ ...payment, method })}
              placeholder="Select payment method"
              className={fieldClasses}
            />
          </FormRow>
          <FormRow
            label="Transaction reference"
            htmlFor="co-ref"
            error={fieldError(ledger.error, "reference")}
          >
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
    const value = Number(defer.amount);
    const valid = value > 0 && defer.dueDate !== "" && defer.confirmed;
    return (
      <DeskDialog
        title="Defer payment"
        subtitle={`From check-out · ${guest} · ${reference}`}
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
              aria-busy={ledger.isPending || undefined}
              onClick={() =>
                ledger.mutate(
                  {
                    type: "DEFERRAL",
                    amount: value,
                    dueDate: defer.dueDate,
                    description: defer.reason.trim() || undefined,
                  },
                  {
                    onSuccess: () =>
                      finishPayment(
                        "Payment deferred",
                        `${money(value, currency)} is now due on ${fullDay(defer.dueDate)}.`,
                      ),
                  },
                )
              }
              className={cn(primaryAction, "min-w-[140px]")}
            >
              {ledger.isPending ? <Spinner /> : "Confirm deferral"}
            </button>
          </>
        }
      >
        <StaySummary guest={guest} line={line} />
        <FormAlert error={ledger.error} className="mt-3" />
        <div className="mt-4 flex flex-col gap-3">
          <FormRow
            label="Amount to defer"
            required
            htmlFor="co-defer-amount"
            error={fieldError(ledger.error, "amount")}
          >
            <input
              id="co-defer-amount"
              type="number"
              min={0}
              required
              value={defer.amount}
              onChange={(e) => setDefer({ ...defer, amount: e.target.value })}
              className={fieldClasses}
            />
          </FormRow>
          <FormRow
            label="New due date"
            required
            htmlFor="co-defer-due"
            error={fieldError(ledger.error, "dueDate")}
          >
            <input
              id="co-defer-due"
              type="date"
              required
              value={defer.dueDate}
              min={today}
              onChange={(e) => setDefer({ ...defer, dueDate: e.target.value })}
              className={fieldClasses}
            />
          </FormRow>
          <FormRow label="Reason" htmlFor="co-defer-reason">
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
        subtitle={`Step 1 of 2 · ${guest} · ${reference}${roomLabel ? ` · ${roomLabel}` : ""}`}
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
                setVacated(unsettled.confirmed);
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
        <Callout
          tone="warning"
          title={`${money(balance, currency)} outstanding`}
        >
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
          required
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
          I confirm the guest has physically vacated{" "}
          {roomLabel || "the accommodation"}.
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
    const paid = balance <= 0;
    const several = chosen.length > 1;
    const left = open.length - chosen.length;
    const handover = several
      ? `Selected ${shortlet ? "units" : "rooms"} will enter the Housekeeping Cleaning Queue. Any maintenance blocker remains unchanged.${
          left > 0
            ? ` ${left} stay${left === 1 ? " remains" : "s remain"} active.`
            : ""
        }`
      : `${roomLabel || "The room"} will enter the Housekeeping Cleaning Queue. Any maintenance blocker remains unchanged.`;
    const caption = paid
      ? "Payment requirement met"
      : !final
        ? "Not yet due · remaining stay active"
        : "Balance remains payable";
    return (
      <DeskDialog
        title="Confirm check-out"
        subtitle={`Step 2 of 2 · ${guest} · ${reference}`}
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
              disabled={
                !vacated ||
                (outcomeNeedsNote && departureNote.trim() === "") ||
                busy ||
                !can("frontdesk.write")
              }
              aria-busy={checkOut.isPending || undefined}
              onClick={submit}
              className={cn(primaryAction, "min-w-[170px]")}
            >
              {checkOut.isPending ? (
                <Spinner />
              ) : (
                <>
                  <ArrowRight className="size-4" aria-hidden="true" />
                  {several
                    ? `Check out ${chosen.length} ${shortlet ? "units" : "rooms"}`
                    : "Complete check-out"}
                </>
              )}
            </button>
          </>
        }
      >
        <StaySummary guest={guest} line={line} />
        <FormAlert error={checkOut.error} className="mt-3" />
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
              {paid ? "Fully paid" : `${money(balance, currency)} outstanding`}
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
            <Line label="Total booking" value={money(total, currency)} />
            <Line label="Received" value={money(received, currency)} />
            <Line label="Outstanding" value={money(balance, currency)} />
          </dl>
        </div>
        <h3 className="mt-4 text-[15px] font-bold text-ink">{Word} handover</h3>
        <div className="mt-2 overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[440px] border-collapse text-left text-xs">
            <thead>
              <tr className="bg-[#eef1f5] text-ink-muted">
                {[Word, "Occupancy", "Housekeeping"].map((label) => (
                  <th key={label} scope="col" className="px-3 py-2 font-medium">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {chosen.map((row) => (
                <tr key={row.stayId} className="border-t border-line">
                  <td className="px-3 py-2.5 text-[13px] font-semibold text-ink">
                    {row.assignedRoom?.identifier ?? "—"}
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
              The outstanding balance remains payable and stays visible to
              Finance.
            </WarningText>
          </Callout>
        ) : null}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="co-note-method"
              className="block text-xs font-semibold text-ink"
            >
              Follow-up method (optional)
            </label>
            <OptionSelect
              group="frontDesk.departureNoteMethods"
              id="co-note-method"
              value={noteMethod}
              onChange={setNoteMethod}
              placeholder="Select method"
              className={cn(fieldClasses, "mt-1.5")}
            />
          </div>
          <div>
            <label
              htmlFor="co-note-outcome"
              className="block text-xs font-semibold text-ink"
            >
              Outcome (optional)
            </label>
            <OptionSelect
              group="frontDesk.departureNoteOutcomes"
              id="co-note-outcome"
              value={noteOutcome}
              onChange={setNoteOutcome}
              placeholder="Select outcome"
              className={cn(fieldClasses, "mt-1.5")}
            />
          </div>
        </div>
        <label
          htmlFor="co-departure-note"
          className="mt-3 block text-xs font-semibold text-ink"
        >
          {outcomeNeedsNote ? "Departure note *" : "Departure note (optional)"}
        </label>
        <textarea
          id="co-departure-note"
          required={outcomeNeedsNote}
          rows={2}
          value={departureNote}
          onChange={(event) => setDepartureNote(event.target.value)}
          placeholder="Record any follow-up about this departure"
          className={cn(fieldClasses, "mt-1.5 h-auto py-2")}
        />
        <label className="mt-4 flex items-center gap-2.5 text-[13px] text-ink">
          <Checkbox
            checked={vacated}
            onChange={(e) => setVacated(e.target.checked)}
          />
          {several
            ? `I confirm that all selected ${shortlet ? "units" : "rooms"} have been vacated.`
            : `I confirm that the selected ${shortlet ? "unit" : "room"} has been vacated.`}
        </label>
      </DeskDialog>
    );
  }

  if (step.kind === "done") {
    const several = step.rooms.length > 1;
    const left = open.length - step.rooms.length;
    const paid = balance <= 0;
    const names = roomNames(step.rooms);
    return (
      <DeskDialog
        title={
          step.final ? "Check-out completed" : "Partial check-out completed"
        }
        subtitle={
          <span className="flex flex-col gap-1">
            <span className="text-ink">
              {guest} · {reference}
            </span>
            {stay.dates.actualCheckOutAt ? (
              <span className="text-xs">
                Actual check-out: {stampFull(stay.dates.actualCheckOutAt)}
              </span>
            ) : null}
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
            {names
              ? `${Word}${several ? "s" : ""} ${names}`
              : step.rooms[0]?.offerName}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            {several
              ? `${step.rooms.length} stays completed`
              : step.rooms[0]?.offerName}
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
                {paid ? "Fully paid" : "Partially paid"}
              </Pill>,
            ],
          ].map(([label, value]) => (
            <div key={String(label)} className="flex flex-col items-center">
              <dt className="text-xs text-ink-muted">{label}</dt>
              <dd className="mt-1.5">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 flex flex-col gap-2.5 text-left">
          {!paid ? (
            <Callout tone="warning">
              <WarningText>
                {money(balance, currency)} remains outstanding.
              </WarningText>
            </Callout>
          ) : null}
          {!step.final ? (
            <Callout tone="info">
              <InfoText>
                {left} stay{left === 1 ? " remains" : "s remain"} in-house; the
                reservation stays active.
              </InfoText>
            </Callout>
          ) : null}
          <Callout tone="info">
            <InfoText>
              {several
                ? `${shortlet ? "Units" : "Rooms"} have been added to the Housekeeping Cleaning Queue.`
                : `${Word} has been added to the Housekeeping Cleaning Queue.`}
            </InfoText>
          </Callout>
        </div>
      </DeskDialog>
    );
  }

  if (step.kind === "blocked") {
    return (
      <DeskDialog
        title="Check-out cannot continue"
        subtitle={`${guest} · ${reference}${roomLabel ? ` · ${roomLabel}` : ""}`}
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
          <InfoText>{step.message}</InfoText>
        </Callout>
        <div className="mt-3">
          <Facts
            rows={[
              ["Stay status", stay.statusLabel || humanize(stay.status)],
              ["Actual check-out", stampFull(stay.dates.actualCheckOutAt)],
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
        subtitle={`${guest} · ${reference}${roomLabel ? ` · ${roomLabel}` : ""}`}
        onClose={close}
        size="md"
        busy={busy}
        footer={
          <>
            {backToDepartures}
            <button
              type="button"
              disabled={busy}
              aria-busy={statusCheck.isPending || undefined}
              onClick={runStatus}
              className={cn(primaryAction, "min-w-[130px]")}
            >
              {statusCheck.isPending ? (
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
        <FormAlert error={statusCheck.error ?? checkOut.error} />
        <Callout tone="warning" className="mt-3">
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
              ["Reservation", reference],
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
        subtitle={`${guest} · ${reference}${roomLabel ? ` · ${roomLabel}` : ""}`}
        onClose={close}
        size="md"
        footer={
          <>
            {backToDepartures}
            <button
              type="button"
              onClick={() => setStep({ kind: "review" })}
              className={primaryAction}
            >
              Review check-out
            </button>
          </>
        }
      >
        <Callout tone="info">
          <InfoText>
            {step.message ??
              "The system confirmed that the stay is still checked in. You can safely review and retry check-out."}
          </InfoText>
        </Callout>
      </DeskDialog>
    );
  }

  const partialSelection = multi && !final;
  return (
    <DeskDialog
      title={
        multi && open.length < rows.length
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
            disabled={chosen.length === 0 || !can("frontdesk.write")}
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
      <StaySummary guest={guest} line={line} />
      <dl className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <dt className="text-xs text-ink-muted">Booking source</dt>
          <dd className="mt-0.5 text-[13px] font-semibold text-ink">
            {sourceLabel(stay.reservation.source, stay.reservation.sourceLabel)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-ink-muted">Expected check-out</dt>
          <dd className="mt-0.5 text-[13px] font-semibold text-ink">
            {expected}
          </dd>
        </div>
      </dl>

      {stay.notice ? (
        <Callout tone="warning" className="mt-3">
          <WarningText>{stay.notice}</WarningText>
        </Callout>
      ) : null}

      {early && today ? (
        <Callout tone="warning" title="Early departure" className="mt-3">
          <WarningText>
            Actual departure: {fullDay(today)}. The guest is leaving before the
            booked departure date. Existing charges and refund rules remain
            unchanged.
          </WarningText>
        </Callout>
      ) : null}

      {multi ? (
        <>
          <h3 className="mt-4 text-[15px] font-bold text-ink">
            Select {shortlet ? "units" : "rooms"} checking out
          </h3>
          <div className="mt-2 overflow-x-auto rounded-lg border border-line">
            <table className="w-full min-w-[440px] border-collapse text-left text-xs">
              <thead>
                <tr className="bg-[#eef1f5] text-ink-muted">
                  <th scope="col" className="w-16 px-3 py-2 font-medium">
                    Select
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    {Word} / type
                  </th>
                  <th scope="col" className="w-32 px-3 py-2 font-medium">
                    Stay status
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const live = row.status === "CHECKED_IN";
                  const picked = selected.includes(row.stayId);
                  return (
                    <tr
                      key={row.stayId}
                      className={cn(
                        "border-t border-line",
                        picked && live && "bg-brand-50/70",
                      )}
                    >
                      <td className="px-3 py-2.5">
                        {!live ? (
                          <span
                            aria-label={`${row.offerName} cannot be selected`}
                            className="flex size-[18px] items-center justify-center rounded border border-line bg-[#f2f4f7] text-ink-subtle"
                          >
                            <Minus className="size-3" aria-hidden="true" />
                          </span>
                        ) : (
                          <Checkbox
                            aria-label={`Select ${row.assignedRoom?.identifier ?? row.offerName}`}
                            checked={picked}
                            onChange={(e) =>
                              setSelected((current) =>
                                e.target.checked
                                  ? [...current, row.stayId]
                                  : current.filter((id) => id !== row.stayId),
                              )
                            }
                          />
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <p
                          className={cn(
                            "text-[13px] font-semibold",
                            live ? "text-ink" : "text-ink-muted",
                          )}
                        >
                          {row.assignedRoom
                            ? `${Word} ${row.assignedRoom.identifier}`
                            : "—"}
                        </p>
                        <p className="text-[11px] text-ink-subtle">
                          {row.offerName}
                        </p>
                      </td>
                      <td className="px-3 py-2.5">
                        <Pill
                          tone={live ? "green" : "gray"}
                          className="h-5 px-2 text-[11px]"
                        >
                          {row.statusLabel || humanize(row.status)}
                        </Pill>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs font-semibold text-brand-500">
            {chosen.length} of {open.length} remaining{" "}
            {shortlet ? "units" : "rooms"} selected
          </p>
        </>
      ) : null}

      <h3 className="mt-4 text-[15px] font-bold text-ink">
        Reservation payment summary
      </h3>
      <dl className="mt-2 rounded-lg border border-line px-3 py-2">
        <Line label="Total booking" value={money(total, currency)} />
        <Line label="Amount received" value={money(received, currency)} />
        <OutstandingRow balance={balance} currency={currency} />
      </dl>

      <div className="mt-3 flex flex-col gap-2.5">
        {step.notice ? (
          <Callout tone="info" title={step.notice.title}>
            <InfoText>{step.notice.text}</InfoText>
          </Callout>
        ) : null}
        {balance > 0 && final ? (
          <>
            <Callout
              tone="warning"
              action={
                can("payments.record") ? (
                  <button
                    type="button"
                    onClick={() => {
                      ledger.reset();
                      setStep({ kind: "payment" });
                    }}
                    className={cn(secondaryAction, "h-9")}
                  >
                    Record payment
                  </button>
                ) : undefined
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
        {partialSelection ? (
          <Callout tone="info">
            <InfoText>
              Only the selected {shortlet ? "units" : "rooms"} will be checked
              out. The other stays remain active.
            </InfoText>
          </Callout>
        ) : null}
      </div>
    </DeskDialog>
  );
}
