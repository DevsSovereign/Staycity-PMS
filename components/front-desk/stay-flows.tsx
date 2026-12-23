"use client";

import { useState, type ReactNode } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { CircleCheck, Lock } from "lucide-react";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { FormAlert } from "@/components/ui/form-alert";
import {
  OptionSelect,
  useOptionRequiresNote,
} from "@/components/ui/option-select";
import { PageSpinner } from "@/components/ui/page-spinner";
import { fieldError, isApiError } from "@/lib/api/errors";
import {
  frontDeskApi,
  frontDeskKeys,
  type ExtensionAvailability,
  type ExtensionResult,
  type StayDetails,
} from "@/lib/api/front-desk";
import { humanize } from "@/lib/api/labels";
import { reservationsApi } from "@/lib/api/reservations";
import type { OperationStatus } from "@/lib/api/types";
import { useOperationReference } from "@/lib/api/use-operation";
import {
  amount,
  clock,
  departureLabel,
  fullDay,
  isUncertain,
  money,
  nightsBetween,
  nightsText,
  record,
  shiftKey,
  stampFull,
  text,
  sourceLabel,
} from "@/lib/front-desk/format";
import {
  useOperationCheck,
  useRefreshDesk,
  useStay,
} from "@/lib/front-desk/queries";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import {
  DeskDialog,
  IconCircle,
  Spinner,
  fieldClasses,
  primaryAction,
  secondaryAction,
} from "./front-desk-parts";
import { Facts, Highlight, Note, StayBox } from "./stay-parts";

function Field({
  label,
  htmlFor,
  required = false,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block text-xs font-semibold text-ink"
      >
        {label}
        {required ? " *" : ""}
      </label>
      {children}
      {error ? (
        <p role="alert" className="mt-1 text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function Locked({ id, value }: { id: string; value: string }) {
  return (
    <div className="relative">
      <input
        id={id}
        value={value}
        readOnly
        disabled
        className={cn(fieldClasses, "pr-9")}
      />
      <Lock
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-muted"
        strokeWidth={1.75}
        aria-hidden="true"
      />
    </div>
  );
}

function SuccessIcon() {
  return <IconCircle icon={CircleCheck} tone="green" size="lg" />;
}

function SuccessBox({ title, caption }: { title: string; caption: string }) {
  return (
    <div className="rounded-lg bg-[#eaf2fb] px-4 py-3 text-center">
      <p className="text-xl font-bold text-ink">{title}</p>
      <p className="mt-0.5 text-xs text-ink-muted">{caption}</p>
    </div>
  );
}

function CompareTable({
  head,
  rows,
}: {
  head: [string, string, string];
  rows: [string, ReactNode, ReactNode][];
}) {
  return (
    <div className="mt-3 overflow-x-auto rounded-lg border border-line">
      <table className="w-full min-w-[420px] border-collapse text-left text-xs">
        <thead>
          <tr className="bg-[#eef1f5] text-ink-muted">
            {head.map((label) => (
              <th key={label} scope="col" className="px-3 py-2 font-medium">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="text-[13px]">
          {rows.map(([label, was, next]) => (
            <tr key={label} className="border-t border-line">
              <th scope="row" className="px-3 py-2.5 font-semibold text-ink">
                {label}
              </th>
              <td className="px-3 py-2.5 text-ink-muted">{was}</td>
              <td className="px-3 py-2.5 font-semibold text-ink">{next}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Changed({ children }: { children: ReactNode }) {
  return <span className="font-semibold text-brand-500">{children}</span>;
}

function useWord() {
  const { property } = useWorkspace();
  return property.propertyKind === "SHORTLET" ? "Unit" : "Room";
}

function stayLine(stay: StayDetails, Word: string) {
  return `${stay.room ? `${Word} ${stay.room.identifier} · ` : ""}${stay.offer.name} · ${sourceLabel(stay.reservation.source, stay.reservation.sourceLabel)}`;
}

function Loading({
  title,
  error,
  onClose,
}: {
  title: string;
  error: unknown;
  onClose: () => void;
}) {
  return (
    <DeskDialog title={title} onClose={onClose} size="md">
      {error ? <FormAlert error={error} /> : <PageSpinner />}
    </DeskDialog>
  );
}

export function LateCheckOutFlow({
  stayId,
  onClose,
  onBackToDepartures,
  onViewStay,
}: {
  stayId: string;
  onClose: () => void;
  onBackToDepartures: () => void;
  onViewStay: () => void;
}) {
  const { propertyId, can } = useWorkspace();
  const Word = useWord();
  const details = useStay(stayId);
  const refresh = useRefreshDesk();
  const op = useOperationReference("OP-FD");
  const availability = useQuery({
    queryKey: frontDeskKeys.lateCheckOut(propertyId, stayId),
    queryFn: () => frontDeskApi.lateCheckOutAvailability(propertyId, stayId),
  });
  const [time, setTime] = useState("");
  const [charge, setCharge] = useState("");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const noteRequired = useOptionRequiresNote(
    "frontDesk.lateCheckOutReasons",
    reason,
  );
  const [done, setDone] = useState<{ time: string; from: string } | null>(null);
  const confirm = useMutation({
    mutationFn: () =>
      frontDeskApi.lateCheckOut(propertyId, {
        stayId,
        expectedCheckOutTime: time,
        chargeAmount: Number(charge) > 0 ? Number(charge) : undefined,
        reason: reason || undefined,
        note: noteRequired ? note.trim() : undefined,
        operationReference: op.current(),
      }),
    onSuccess: async () => {
      op.settle();
      const from = details.data?.dates.expectedCheckOutTime ?? "";
      await refresh();
      setDone({ time, from });
    },
    onError: (error) => {
      op.settle(error);
      if (isApiError(error) && error.status === 409) availability.refetch();
    },
  });

  if (
    details.error ||
    availability.error ||
    !details.data ||
    !availability.data
  ) {
    return (
      <Loading
        title="Late check-out"
        error={details.error ?? availability.error}
        onClose={onClose}
      />
    );
  }

  const stay = details.data;
  const result = availability.data;
  const currency = stay.money.currency;
  const guest = stay.reservation.leadGuestName;
  const reference = stay.reservation.reference;
  const standard = stay.dates.expectedCheckOutTime ?? result.standardTime;
  const current = departureLabel(stay.dates.checkOutDate, standard);
  const box = (
    <StayBox guest={guest} reference={reference} line={stayLine(stay, Word)} />
  );

  if (done) {
    const balance = amount(stay.money.balance);
    return (
      <DeskDialog
        title="Late check-out confirmed"
        subtitle={`${guest} · ${reference}`}
        icon={<SuccessIcon />}
        centered
        onClose={onClose}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={onBackToDepartures}
              className={cn(secondaryAction, "mr-auto")}
            >
              Back to departures
            </button>
            <button
              type="button"
              onClick={onViewStay}
              className={primaryAction}
            >
              View stay
            </button>
          </>
        }
      >
        <SuccessBox
          title={departureLabel(stay.dates.checkOutDate, done.time)}
          caption="New expected check-out"
        />
        <Facts
          className="mt-3"
          rows={[
            ["Previous check-out", clock(done.from || result.standardTime)],
            ["Late check-out charge", money(Number(charge) || 0, currency)],
            [
              "Outstanding balance",
              <span key="b" className="text-[#d27b14]">
                {money(balance, currency)}
              </span>,
            ],
          ]}
        />
        <Note tone="info" className="mt-3">
          {Number(charge) > 0
            ? "Charge added to the reservation. Record payment only when money is actually received."
            : "The room remains occupied. Complete check-out only once the guest has vacated."}
        </Note>
      </DeskDialog>
    );
  }

  if (result.outcome === "none" || result.outcome === "unavailable") {
    const none = result.outcome === "none";
    return (
      <DeskDialog
        title="No late check-out available"
        subtitle="A later departure cannot be accommodated today."
        onClose={onClose}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={onClose}
              className={cn(secondaryAction, "mr-auto min-w-[88px]")}
            >
              Close
            </button>
            <button type="button" onClick={onClose} className={primaryAction}>
              Back to stay
            </button>
          </>
        }
      >
        {box}
        <Note
          tone="warning"
          title={none ? "Late check-out not offered" : "No eligible later time"}
          className="mt-3"
        >
          {none ? result.reason : (result.conflict?.reason ?? result.reason)}
        </Note>
        <Facts
          className="mt-3"
          rows={[
            ["Current expected check-out", current],
            ["Latest allowed", clock(result.latestAllowed)],
          ]}
        />
        <Note tone="info" title="Existing departure unchanged" className="mt-3">
          Return to the stay and follow up with the guest. Do not complete
          check-out until the room is physically vacated.
        </Note>
      </DeskDialog>
    );
  }

  const option = result.options.find((item) => item.time === time);
  const balance = amount(stay.money.balance);
  const busy = confirm.isPending;
  return (
    <DeskDialog
      title="Late check-out"
      subtitle="Arrange a later departure on the same booking date."
      onClose={onClose}
      size="md"
      busy={busy}
      footer={
        <>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className={cn(secondaryAction, "mr-auto min-w-[88px]")}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={
              time === "" ||
              (noteRequired && note.trim() === "") ||
              busy ||
              !can("frontdesk.write") ||
              !stay.can.lateCheckOut
            }
            aria-busy={busy || undefined}
            onClick={() => confirm.mutate()}
            className={cn(primaryAction, "min-w-[170px]")}
          >
            {busy ? <Spinner /> : "Confirm late check-out"}
          </button>
        </>
      }
    >
      {box}
      <FormAlert error={confirm.error} className="mt-3" />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="Current check-out" htmlFor="late-current">
          <Locked id="late-current" value={current} />
        </Field>
        <Field
          label="New check-out time"
          htmlFor="late-time"
          required
          error={fieldError(confirm.error, "expectedCheckOutTime")}
        >
          <select
            id="late-time"
            required
            value={time}
            onChange={(event) => {
              const next = result.options.find(
                (item) => item.time === event.target.value,
              );
              setTime(event.target.value);
              setCharge(next ? String(amount(next.fee)) : "");
            }}
            className={fieldClasses}
          >
            <option value="">Select a time</option>
            {result.options.map((item) => (
              <option key={item.time} value={item.time}>
                {clock(item.time)}
              </option>
            ))}
          </select>
        </Field>
      </div>
      {time === "" ? (
        <Note tone="info" title="Select a new time" className="mt-3">
          Times run hourly up to {clock(result.latestAllowed)}, leaving{" "}
          {result.preparationMinutes} minutes to prepare the room.
        </Note>
      ) : (
        <>
          <Note
            tone="success"
            icon={CircleCheck}
            title={`Available until ${clock(time)}`}
            className="mt-3"
          >
            The current room and preparation time support this request.
          </Note>
          <div className="mt-3">
            <Field
              label="Late check-out charge"
              htmlFor="late-charge"
              error={fieldError(confirm.error, "chargeAmount")}
            >
              <input
                id="late-charge"
                type="number"
                min={0}
                value={charge}
                onChange={(event) => setCharge(event.target.value)}
                placeholder="Enter the amount to charge"
                className={fieldClasses}
              />
            </Field>
          </div>
          <Facts
            className="mt-3"
            rows={[
              ["Listed fee", money(option?.fee ?? 0, currency)],
              ["Current balance", money(balance, currency)],
            ]}
          >
            <Highlight
              label="Updated outstanding balance"
              value={money(balance + (Number(charge) || 0), currency)}
            />
          </Facts>
          <div className="mt-3">
            <Field
              label="Reason"
              htmlFor="late-reason"
              error={fieldError(confirm.error, "reason")}
            >
              <OptionSelect
                group="frontDesk.lateCheckOutReasons"
                id="late-reason"
                value={reason}
                onChange={setReason}
                placeholder="Select reason"
                className={fieldClasses}
              />
            </Field>
          </div>
          {noteRequired ? (
            <div className="mt-3">
              <Field
                label="Note"
                htmlFor="late-note"
                required
                error={fieldError(confirm.error, "note")}
              >
                <textarea
                  id="late-note"
                  rows={2}
                  required
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Add details"
                  className={cn(fieldClasses, "h-auto py-2")}
                />
              </Field>
            </div>
          ) : null}
          <Note tone="info" className="mt-3">
            {Number(charge) > 0
              ? "The charge is added once to the reservation; it is not a payment. The room remains occupied and no automatic check-out occurs."
              : "Only the expected time changes. The room remains occupied and no automatic check-out occurs."}
          </Note>
        </>
      )}
    </DeskDialog>
  );
}

type Step =
  | { kind: "form" }
  | {
      kind: "room-unavailable";
      reason: string | null;
      alternatives: ExtensionAvailability["alternatives"];
    }
  | {
      kind: "room-options";
      alternatives: ExtensionAvailability["alternatives"];
    }
  | { kind: "no-rooms"; reason: string | null }
  | { kind: "review"; result: ExtensionAvailability }
  | { kind: "changed"; message: string }
  | { kind: "unconfirmed" }
  | { kind: "still" }
  | { kind: "not-completed"; message: string | null }
  | { kind: "done"; checkOut: string; nights: number }
  | { kind: "proposed"; proposal: Record<string, unknown> };

function quoteTotal(quote: unknown) {
  const value = record(quote);
  const candidate =
    value.total ?? value.totalAmount ?? value.grandTotal ?? value.amount;
  return candidate === undefined ? null : amount(candidate);
}

export function ExtendStayFlow({
  stayId,
  onClose,
  onBackToDepartures,
  onViewStay,
  onReviewRoomChange,
}: {
  stayId: string;
  onClose: () => void;
  onBackToDepartures: () => void;
  onViewStay: () => void;
  onReviewRoomChange?: (room: { spaceId: string; identifier: string }) => void;
}) {
  const { propertyId, property, can } = useWorkspace();
  const Word = useWord();
  const details = useStay(stayId);
  const refresh = useRefreshDesk();
  const op = useOperationReference("OP-FD");
  const statusCheck = useOperationCheck();
  const [step, setStep] = useState<Step>({ kind: "form" });
  const [checkOut, setCheckOut] = useState("");
  const [reason, setReason] = useState("");
  const [reasonNote, setReasonNote] = useState("");
  const [option, setOption] = useState("");
  const noteRequired = useOptionRequiresNote(
    "frontDesk.extensionReasons",
    reason,
  );

  const check = useMutation({
    mutationFn: () =>
      frontDeskApi.extensionAvailability(propertyId, stayId, checkOut),
    onSuccess: (result) => {
      if (result.outcome === "available") setStep({ kind: "review", result });
      else if (result.outcome === "room-change-required")
        setStep({
          kind: "room-unavailable",
          reason: result.currentRoom.reason,
          alternatives: result.alternatives,
        });
      else setStep({ kind: "no-rooms", reason: result.currentRoom.reason });
    },
  });

  const extend = useMutation({
    mutationFn: () =>
      frontDeskApi.extend(propertyId, {
        stayId,
        newCheckOutDate: checkOut,
        reason: reason.trim() || undefined,
        note: noteRequired ? reasonNote.trim() : undefined,
        operationReference: op.current(),
      }),
    onSuccess: async (result: ExtensionResult) => {
      op.settle();
      const added = details.data
        ? nightsBetween(details.data.dates.checkOutDate, checkOut)
        : 0;
      await refresh();
      if (result.extended) setStep({ kind: "done", checkOut, nights: added });
      else if ("proposal" in result)
        setStep({ kind: "proposed", proposal: record(result.proposal) });
      else
        setStep({
          kind: "room-unavailable",
          reason: result.reason,
          alternatives: result.alternatives,
        });
    },
    onError: (error) => {
      op.settle(error);
      if (isUncertain(error)) setStep({ kind: "unconfirmed" });
      else if (isApiError(error) && error.status === 409)
        setStep({ kind: "changed", message: error.message });
    },
  });

  const busy = check.isPending || extend.isPending || statusCheck.isPending;
  const close = () => {
    if (!busy) onClose();
  };

  if (details.error || !details.data) {
    return (
      <Loading title="Extend stay" error={details.error} onClose={close} />
    );
  }

  const stay = details.data;
  const currency = stay.money.currency;
  const guest = stay.reservation.leadGuestName;
  const reference = stay.reservation.reference;
  const time = stay.dates.expectedCheckOutTime ?? property.checkOutTime;
  const base = stay.dates.checkOutDate;
  const minDate = shiftKey(base, 1);
  const nights = checkOut ? Math.max(0, nightsBetween(base, checkOut)) : 0;
  const lengthNow = stay.dates.nights;
  const total = amount(stay.money.total);
  const balance = amount(stay.money.balance);
  const received = amount(stay.money.paid);
  const requestedLabel = checkOut ? departureLabel(checkOut, time) : "—";
  const existingLabel = departureLabel(base, time);
  const roomLabel = stay.room ? `${Word} ${stay.room.identifier}` : "—";
  const box = (
    <StayBox guest={guest} reference={reference} line={stayLine(stay, Word)} />
  );
  const backToStay = (
    <button
      type="button"
      disabled={busy}
      onClick={close}
      className={cn(secondaryAction, "mr-auto min-w-[88px]")}
    >
      Back to stay
    </button>
  );
  const action = (label: string, onClick: () => void, width = 150) => (
    <button
      type="button"
      disabled={busy}
      aria-busy={busy || undefined}
      onClick={onClick}
      className={primaryAction}
      style={{ minWidth: width }}
    >
      {busy ? <Spinner /> : label}
    </button>
  );

  const runStatus = () =>
    statusCheck.mutate(op.current(), {
      onSuccess: async (result: OperationStatus) => {
        if (result.status === "SUCCEEDED") {
          op.settle();
          const added = nights;
          await refresh();
          setStep({ kind: "done", checkOut, nights: added });
        } else if (result.status === "FAILED") {
          op.settle(new Error());
          setStep({
            kind: "not-completed",
            message: result.failure?.message ?? null,
          });
        } else setStep({ kind: "still" });
      },
    });

  if (step.kind === "done") {
    return (
      <DeskDialog
        title="Stay extended"
        subtitle={`${guest} · ${reference}`}
        icon={<SuccessIcon />}
        centered
        onClose={close}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={onBackToDepartures}
              className={cn(secondaryAction, "mr-auto")}
            >
              Back to departures
            </button>
            <button
              type="button"
              onClick={onViewStay}
              className={primaryAction}
            >
              View updated stay
            </button>
          </>
        }
      >
        <SuccessBox
          title={departureLabel(step.checkOut, time)}
          caption="New expected check-out"
        />
        <Facts
          className="mt-3"
          rows={[
            ["Additional nights", nightsText(step.nights)],
            [
              "Outstanding balance",
              <span key="b" className="text-[#d27b14]">
                {money(balance, currency)}
              </span>,
            ],
          ]}
        />
        <Note tone="info" className="mt-3">
          The existing reservation is updated. No additional money was recorded.
        </Note>
      </DeskDialog>
    );
  }

  if (step.kind === "proposed") {
    const proposal = step.proposal;
    return (
      <DeskDialog
        title="Extension proposal sent"
        subtitle={`${guest} · ${reference}`}
        icon={<SuccessIcon />}
        centered
        onClose={close}
        size="md"
        footer={
          <button type="button" onClick={onViewStay} className={primaryAction}>
            Back to stay
          </button>
        }
      >
        <SuccessBox title={requestedLabel} caption="Proposed check-out" />
        <Facts
          className="mt-3"
          rows={[
            [
              "Additional amount",
              money(proposal.additionalAmount ?? 0, currency),
            ],
            ["Status", humanize(text(proposal.status)) || "—"],
            ["Expires", stampFull(text(proposal.expiresAt) || null)],
          ]}
        />
        <Note tone="info" title="Guest acceptance required" className="mt-3">
          The original stay remains unchanged until the guest accepts and pays
          any amount due through StayCity.
        </Note>
      </DeskDialog>
    );
  }

  if (step.kind === "unconfirmed" || step.kind === "still") {
    const first = step.kind === "unconfirmed";
    return (
      <DeskDialog
        title={
          first
            ? "Unable to confirm stay update"
            : "Stay update still unconfirmed"
        }
        subtitle={`${guest} · ${reference}`}
        onClose={close}
        size="md"
        busy={busy}
        footer={
          <>
            {backToStay}
            {action(first ? "Check status" : "Check status again", runStatus)}
          </>
        }
      >
        <FormAlert error={statusCheck.error ?? extend.error} />
        <Note
          tone="warning"
          title={first ? "Status unconfirmed" : "Unable to confirm the result"}
          className="mt-3"
        >
          {first
            ? "StayCity could not confirm whether the requested extension was saved. Check status before trying again."
            : "The update status is still unknown. Do not submit another change or duplicate a charge."}
        </Note>
        <Facts
          className="mt-3"
          rows={[
            ["Requested departure", requestedLabel],
            ["Last confirmed departure", existingLabel],
            [
              "Update status",
              <span key="s" className="text-[#d27b14]">
                Unconfirmed
              </span>,
            ],
          ]}
        />
      </DeskDialog>
    );
  }

  if (step.kind === "not-completed") {
    return (
      <DeskDialog
        title="Stay update not completed"
        subtitle={`${guest} · ${reference}`}
        onClose={close}
        size="md"
        footer={
          <>
            {backToStay}
            {action("Review extension", () => setStep({ kind: "form" }))}
          </>
        }
      >
        <Note tone="info" title="No update was made">
          {step.message ??
            "StayCity confirmed that the attempted extension did not take effect."}
        </Note>
        <Facts
          className="mt-3"
          rows={[
            ["Last confirmed departure", existingLabel],
            ["Requested departure", requestedLabel],
            ["Operation status", "Not completed"],
          ]}
        />
      </DeskDialog>
    );
  }

  if (step.kind === "changed") {
    return (
      <DeskDialog
        title="Availability has changed"
        subtitle="The requested change can no longer be confirmed."
        onClose={close}
        size="md"
        busy={busy}
        footer={
          <>
            {backToStay}
            {action("Check availability again", () => check.mutate(), 190)}
          </>
        }
      >
        {box}
        <Note tone="warning" title="No change was made" className="mt-3">
          {step.message}
        </Note>
        <FormAlert error={check.error} className="mt-3" />
        <Facts
          className="mt-3"
          rows={[
            ["Requested departure", requestedLabel],
            ["Existing departure", existingLabel],
          ]}
        />
      </DeskDialog>
    );
  }

  if (step.kind === "no-rooms") {
    return (
      <DeskDialog
        title="No suitable rooms available"
        subtitle="The requested additional night cannot be accommodated."
        onClose={close}
        size="md"
        footer={
          <>
            {backToStay}
            {action("Choose different dates", () => setStep({ kind: "form" }))}
          </>
        }
      >
        {box}
        <Note tone="warning" title="No eligible rooms" className="mt-3">
          {step.reason ??
            "No compatible room has availability for the full requested extension."}
        </Note>
        <Facts
          className="mt-3"
          rows={[
            ["Requested departure", requestedLabel],
            ["Existing departure", existingLabel],
            ["Current room", roomLabel],
          ]}
        />
      </DeskDialog>
    );
  }

  if (step.kind === "room-unavailable") {
    return (
      <DeskDialog
        title="Current room unavailable"
        subtitle={`The requested extension cannot be confirmed in ${roomLabel}.`}
        onClose={close}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setStep({ kind: "form" })}
              className={cn(secondaryAction, "mr-auto")}
            >
              Change dates
            </button>
            <button
              type="button"
              disabled={step.alternatives.length === 0}
              onClick={() =>
                setStep({
                  kind: "room-options",
                  alternatives: step.alternatives,
                })
              }
              className={primaryAction}
            >
              Review room options
            </button>
          </>
        }
      >
        {box}
        <Facts
          className="mt-3"
          rows={[
            ["Requested departure", requestedLabel],
            ["Current departure", existingLabel],
          ]}
        />
        <Note tone="warning" title="Room cannot be retained" className="mt-3">
          {step.reason}
        </Note>
        <Note tone="info" title="No changes made" className="mt-3">
          A room move uses the existing Change room workflow. Do not move or
          extend the stay until the selected room and extended dates are
          validated.
        </Note>
      </DeskDialog>
    );
  }

  if (step.kind === "room-options") {
    const pick = option || step.alternatives[0]?.spaceId || "";
    const chosen = step.alternatives.find((item) => item.spaceId === pick);
    return (
      <DeskDialog
        title="Review room options"
        subtitle={`Current ${roomLabel} is unavailable for the additional night.`}
        onClose={close}
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setStep({ kind: "form" })}
              className={cn(secondaryAction, "mr-auto")}
            >
              Back to extension
            </button>
            <button
              type="button"
              disabled={!chosen || !onReviewRoomChange || !stay.can.changeRoom}
              onClick={() =>
                chosen &&
                onReviewRoomChange?.({
                  spaceId: chosen.spaceId,
                  identifier: chosen.identifier,
                })
              }
              className={primaryAction}
            >
              Review room change
            </button>
          </>
        }
      >
        {box}
        <Facts
          className="mt-3"
          rows={[
            ["Requested departure", requestedLabel],
            ["Current room", `${roomLabel} · ${stay.offer.name}`],
          ]}
        />
        <h3 className="mt-4 text-[15px] font-bold text-ink">
          Compatible alternative rooms
        </h3>
        <div
          role="radiogroup"
          aria-label="Compatible alternative rooms"
          className="mt-2 overflow-x-auto rounded-lg border border-line"
        >
          <table className="w-full min-w-[440px] border-collapse text-left text-xs">
            <thead>
              <tr className="bg-[#eef1f5] text-ink-muted">
                {["Compatible room", "Floor"].map((label) => (
                  <th key={label} scope="col" className="px-3 py-2 font-medium">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {step.alternatives.map((item) => (
                <tr
                  key={item.spaceId}
                  className={cn(
                    "border-t border-line",
                    pick === item.spaceId && "bg-brand-50/70",
                  )}
                >
                  <td className="px-3 py-2.5">
                    <label className="flex items-center gap-2.5">
                      <input
                        type="radio"
                        name="extension-room"
                        aria-label={`${Word} ${item.identifier}`}
                        checked={pick === item.spaceId}
                        onChange={() => setOption(item.spaceId)}
                        className="size-4 accent-brand-500"
                      />
                      <span>
                        <span className="block text-[13px] font-semibold text-ink">
                          {Word} {item.identifier}
                        </span>
                        <span className="text-[11px] text-ink-muted">
                          {stay.offer.name}
                        </span>
                      </span>
                    </label>
                  </td>
                  <td className="px-3 py-2.5 text-ink">{item.floor ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Note tone="info" title="Review only" className="mt-3">
          These options are not reserved. If the guest agrees to move now, use
          Change room and confirm the actual transfer. Return to Extend stay and
          recheck availability before committing the new dates.
        </Note>
      </DeskDialog>
    );
  }

  if (step.kind === "review") {
    const result = step.result;
    const marketplace = result.requiresGuestAcceptance;
    const extra = result.quoteAvailable ? quoteTotal(result.quote) : null;
    return (
      <DeskDialog
        title={
          marketplace ? "Review proposed extension" : "Review stay extension"
        }
        subtitle={
          marketplace
            ? "Step 2 of 2 · Review proposed dates and price"
            : "Step 2 of 2 · Review dates, price and payment terms."
        }
        onClose={close}
        size="lg"
        busy={busy}
        footer={
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => setStep({ kind: "form" })}
              className={cn(secondaryAction, "mr-auto min-w-[88px]")}
            >
              Back
            </button>
            {action(
              marketplace ? "Send proposal to guest" : "Confirm extension",
              () => extend.mutate(),
              170,
            )}
          </>
        }
      >
        {box}
        <FormAlert error={extend.error} className="mt-3" />
        <CompareTable
          head={["Detail", "Current", "Proposed"]}
          rows={[
            [
              "Check-out",
              fullDay(base),
              <Changed key="c">{fullDay(result.to)}</Changed>,
            ],
            ["Check-out time", clock(time), clock(time)],
            [
              "Length of stay",
              nightsText(lengthNow),
              <Changed key="l">
                {nightsText(lengthNow + result.extraNights)}
              </Changed>,
            ],
            ["Assigned room", roomLabel, roomLabel],
          ]}
        />
        <Note
          tone="success"
          icon={CircleCheck}
          title="Room available for extension"
          className="mt-3"
        >
          Current room and inventory are eligible for the additional night
          {result.extraNights === 1 ? "" : "s"}. Rechecked before confirmation.
        </Note>
        <h3 className="mt-4 text-[15px] font-bold text-ink">
          Updated price and balance
        </h3>
        <Facts
          className="mt-2"
          rows={[
            ["Current total", money(total, result.currency)],
            [
              `Additional night${result.extraNights === 1 ? "" : "s"}, incl. taxes & fees`,
              extra === null ? "—" : money(extra, result.currency),
            ],
            [
              "New total",
              extra === null ? "—" : money(total + extra, result.currency),
            ],
            ["Amount already received", money(received, result.currency)],
          ]}
        >
          {extra === null ? null : marketplace ? (
            <Highlight
              tone="blue"
              label="Guest pays through StayCity"
              value={money(extra, result.currency)}
            />
          ) : (
            <Highlight
              label="New outstanding balance"
              value={money(balance + extra, result.currency)}
            />
          )}
        </Facts>
        {marketplace ? (
          <Note tone="info" title="Guest acceptance required" className="mt-3">
            Original stay remains unchanged until the guest accepts and pays any
            amount due through StayCity.
          </Note>
        ) : (
          <Note tone="info" title="Existing payment terms" className="mt-3">
            The outstanding amount is due at the new final check-out under this
            reservation&apos;s existing payment terms. No payment is recorded.
          </Note>
        )}
      </DeskDialog>
    );
  }

  const valid =
    nights > 0 &&
    (!noteRequired || reasonNote.trim() !== "") &&
    can("frontdesk.write") &&
    stay.can.extend;
  return (
    <DeskDialog
      title="Extend stay"
      subtitle="Step 1 of 2 · Select the additional stay dates."
      onClose={close}
      size="lg"
      busy={busy}
      footer={
        <>
          <button
            type="button"
            disabled={busy}
            onClick={close}
            className={cn(secondaryAction, "mr-auto min-w-[88px]")}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!valid || busy}
            aria-busy={check.isPending || undefined}
            onClick={() => check.mutate()}
            className={cn(primaryAction, "min-w-[150px]")}
          >
            {check.isPending ? <Spinner /> : "Check availability"}
          </button>
        </>
      }
    >
      {box}
      <FormAlert error={check.error} className="mt-3" />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="Actual check-in" htmlFor="extend-check-in">
          <Locked
            id="extend-check-in"
            value={stampFull(stay.dates.actualCheckInAt)}
          />
        </Field>
        <Field label="Current check-out" htmlFor="extend-current">
          <Locked id="extend-current" value={existingLabel} />
        </Field>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field
          label="New check-out date"
          htmlFor="extend-date"
          required
          error={fieldError(check.error, "newCheckOutDate")}
        >
          <input
            id="extend-date"
            type="date"
            required
            value={checkOut}
            min={minDate}
            onChange={(event) => setCheckOut(event.target.value)}
            className={fieldClasses}
          />
        </Field>
        <Field label="Check-out time" htmlFor="extend-time">
          <Locked id="extend-time" value={clock(time)} />
        </Field>
      </div>
      <Facts
        className="mt-3"
        rows={[
          ["Additional nights", nights > 0 ? nightsText(nights) : "—"],
          ["Current room", `${roomLabel} · ${stay.offer.name}`],
          [
            "Booking source",
            sourceLabel(stay.reservation.source, stay.reservation.sourceLabel),
          ],
        ]}
      />
      <div className="mt-3">
        <Field
          label="Reason (optional)"
          htmlFor="extend-reason"
          error={fieldError(extend.error, "reason")}
        >
          <OptionSelect
            group="frontDesk.extensionReasons"
            id="extend-reason"
            value={reason}
            onChange={setReason}
            placeholder="Select a reason"
            className={fieldClasses}
          />
        </Field>
      </div>
      {noteRequired ? (
        <div className="mt-3">
          <Field
            label="Note"
            htmlFor="extend-note"
            required
            error={fieldError(extend.error, "note")}
          >
            <textarea
              id="extend-note"
              rows={2}
              required
              value={reasonNote}
              onChange={(event) => setReasonNote(event.target.value)}
              placeholder="Add details"
              className={cn(fieldClasses, "h-auto py-2")}
            />
          </Field>
        </div>
      ) : null}
      <Note tone="info" title="Check the current room" className="mt-3">
        StayCity checks the physical room and booking capacity for the
        additional night. The actual check-in and room assignment remain
        unchanged.
      </Note>
    </DeskDialog>
  );
}

export function ProposalModal({
  stay,
  proposal,
  onClose,
}: {
  stay: StayDetails;
  proposal: Record<string, unknown>;
  onClose: () => void;
}) {
  const { propertyId, can } = useWorkspace();
  const Word = useWord();
  const refresh = useRefreshDesk();
  const [reason, setReason] = useState("");
  const [action, setAction] = useState<"cancel" | "decline" | null>(null);
  const id = text(proposal.id);
  const answer = useMutation({
    mutationFn: (kind: "cancel" | "decline") =>
      kind === "cancel"
        ? reservationsApi.cancelProposal(propertyId, id, reason.trim())
        : reservationsApi.declineProposal(propertyId, id, reason.trim()),
    onSuccess: async (_, kind) => {
      await refresh();
      toast({
        title:
          kind === "cancel"
            ? "Extension proposal withdrawn."
            : "Guest decline recorded.",
      });
      onClose();
    },
  });
  const currency = stay.money.currency;
  const status = text(proposal.status);
  const busy = answer.isPending;
  const writable = can("reservations.write") && id !== "";
  return (
    <DeskDialog
      title="Extension proposal"
      subtitle={
        status ? humanize(status) : "Awaiting guest acceptance and payment."
      }
      onClose={onClose}
      size="md"
      busy={busy}
      footer={
        action ? (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => setAction(null)}
              className={cn(secondaryAction, "mr-auto")}
            >
              Back
            </button>
            <button
              type="button"
              disabled={busy || reason.trim() === ""}
              aria-busy={busy || undefined}
              onClick={() => answer.mutate(action)}
              className={cn(primaryAction, "min-w-[150px]")}
            >
              {busy ? (
                <Spinner />
              ) : action === "cancel" ? (
                "Withdraw proposal"
              ) : (
                "Record decline"
              )}
            </button>
          </>
        ) : (
          <>
            {writable ? (
              <>
                <button
                  type="button"
                  onClick={() => setAction("decline")}
                  className={cn(secondaryAction, "mr-auto")}
                >
                  Guest declined
                </button>
                <button
                  type="button"
                  onClick={() => setAction("cancel")}
                  className={secondaryAction}
                >
                  Withdraw proposal
                </button>
              </>
            ) : null}
            <button type="button" onClick={onClose} className={primaryAction}>
              Close
            </button>
          </>
        )
      }
    >
      <StayBox
        guest={stay.reservation.leadGuestName}
        reference={stay.reservation.reference}
        line={stayLine(stay, Word)}
      />
      <FormAlert error={answer.error} className="mt-3" />
      <Facts
        className="mt-3"
        rows={[
          [
            "Additional amount",
            money(proposal.additionalAmount ?? 0, currency),
          ],
          ["Refund amount", money(proposal.refundAmount ?? 0, currency)],
          [
            "Payment required",
            proposal.requiresPayment === undefined
              ? "—"
              : proposal.requiresPayment
                ? "Yes"
                : "No",
          ],
          ["Expires", stampFull(text(proposal.expiresAt) || null)],
          [
            "Current departure",
            departureLabel(
              stay.dates.checkOutDate,
              stay.dates.expectedCheckOutTime,
            ),
          ],
          ["Current balance", money(stay.money.balance, currency)],
        ]}
      />
      {action ? (
        <div className="mt-3">
          <Field
            label="Reason"
            htmlFor="proposal-reason"
            required
            error={fieldError(answer.error, "reason")}
          >
            <textarea
              id="proposal-reason"
              rows={2}
              required
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Add a reason"
              className={cn(fieldClasses, "h-auto py-2")}
            />
          </Field>
        </div>
      ) : (
        <Note tone="info" title="Awaiting guest" className="mt-3">
          The guest must accept and pay any additional amount through StayCity;
          the property cannot confirm it on their behalf.
        </Note>
      )}
    </DeskDialog>
  );
}
