"use client";

import { useState, type ReactNode } from "react";
import { CircleCheck, Lock } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { dayMonth, fullDay, naira, shiftKey } from "@/lib/data/front-desk";
import {
  balanceOf,
  followUpMethods,
  followUpOutcomes,
  laterTimes,
  lateReasons,
  nightRate,
  nightsBetween,
  remainingRooms,
  replacementRooms,
  roomCheckOut,
  stampFull,
  timeMinutes,
  totalOf,
  type Departure,
  type DepartureData,
} from "@/lib/data/front-desk-departures";
import {
  checkExtensionAvailability,
  checkExtensionStatus,
  confirmLateCheckOut,
  extendStay,
  recordFollowUp,
  sendExtensionProposal,
  useDeparturePreview,
} from "@/lib/front-desk/departures-store";
import { cn } from "@/lib/utils/cn";
import { Spinner } from "./arrival-readiness";
import {
  DeskDialog,
  IconCircle,
  fieldClasses,
  primaryAction,
  secondaryAction,
} from "./front-desk-parts";
import { Facts, Highlight, Note, StayBox, TinyPill } from "./stay-parts";

const lateFee = 15000;
const latestEligible = "1:00 pm";

function Field({
  label,
  htmlFor,
  required = false,
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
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

function nightsText(count: number) {
  return `${count} night${count === 1 ? "" : "s"}`;
}

function listRooms(numbers: string[]) {
  if (numbers.length === 1) return `Room ${numbers[0]}`;
  return `Rooms ${numbers.slice(0, -1).join(", ")} and ${numbers[numbers.length - 1]}`;
}

function guestLine(stay: Departure) {
  return `${stay.stayingGuest} · ${stay.reference}`;
}

export function FollowUpModal({
  date,
  today,
  stay,
  onClose,
}: {
  date: string;
  today: string;
  stay: Departure;
  onClose: () => void;
}) {
  const [method, setMethod] = useState("");
  const [outcome, setOutcome] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const valid = method !== "" && outcome !== "" && note.trim() !== "";
  return (
    <DeskDialog
      title="Record departure follow-up"
      subtitle="Log a contact attempt without changing the guest's stay."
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
            disabled={!valid || busy}
            aria-busy={busy || undefined}
            onClick={() => {
              setBusy(true);
              setTimeout(() => {
                recordFollowUp(date, today, stay.reference, {
                  method,
                  outcome,
                  note: note.trim(),
                });
                setBusy(false);
                onClose();
              }, 700);
            }}
            className={cn(primaryAction, "min-w-[120px]")}
          >
            {busy ? <Spinner /> : "Save follow-up"}
          </button>
        </>
      }
    >
      <StayBox stay={stay} />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="Contact method" htmlFor="follow-up-method" required>
          <select
            id="follow-up-method"
            value={method}
            onChange={(event) => setMethod(event.target.value)}
            className={fieldClasses}
          >
            <option value="">Select method</option>
            {followUpMethods.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </Field>
        <Field label="Outcome" htmlFor="follow-up-outcome" required>
          <select
            id="follow-up-outcome"
            value={outcome}
            onChange={(event) => setOutcome(event.target.value)}
            className={fieldClasses}
          >
            <option value="">Select outcome</option>
            {followUpOutcomes.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </Field>
      </div>
      <div className="mt-3">
        <Field label="Note" htmlFor="follow-up-note" required>
          <textarea
            id="follow-up-note"
            rows={2}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Add a note"
            className={cn(fieldClasses, "h-auto py-2")}
          />
        </Field>
      </div>
      <Note tone="info" title="No status change" className="mt-4">
        The guest will remain checked in and overdue until the stay is actually
        resolved.
      </Note>
    </DeskDialog>
  );
}

export function LateCheckOutFlow({
  date,
  today,
  stay,
  onClose,
  onBackToDepartures,
  onViewStay,
}: {
  date: string;
  today: string;
  stay: Departure;
  onClose: () => void;
  onBackToDepartures: () => void;
  onViewStay: () => void;
}) {
  const preview = useDeparturePreview();
  const [time, setTime] = useState("");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{
    time: string;
    from: string;
    fee: number;
    balance: number;
    received: number;
  } | null>(null);
  const [outcome] = useState(preview.late);
  const fee = outcome === "fee" ? lateFee : 0;
  const balance = balanceOf(stay);
  const current = `${fullDay(stay.checkOut)} · ${stay.time}`;

  if (done) {
    return (
      <DeskDialog
        title="Late check-out confirmed"
        subtitle={guestLine(stay)}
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
          title={`${fullDay(stay.checkOut)} · ${done.time}`}
          caption="New expected check-out"
        />
        <Facts
          className="mt-3"
          rows={
            done.fee > 0
              ? [
                  ["Late check-out charge", naira(done.fee)],
                  ["Amount received", naira(done.received)],
                  [
                    "Outstanding balance",
                    <span key="b" className="text-[#d27b14]">
                      {naira(done.balance)}
                    </span>,
                  ],
                ]
              : [
                  ["Previous check-out", done.from],
                  ["Late check-out fee", naira(0)],
                  ["Occupancy", "Occupied"],
                ]
          }
        />
        <Note tone="info" className="mt-3">
          {done.fee > 0
            ? "Charge added to the reservation. Record payment only when money is actually received."
            : "The room remains occupied. Complete check-out only once the guest has vacated."}
        </Note>
      </DeskDialog>
    );
  }

  if (outcome === "none") {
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
        <StayBox stay={stay} />
        <Note tone="warning" title="No eligible later time" className="mt-3">
          The current room must be prepared for another booking or is affected
          by a block. No later time meets the required availability and policy
          checks.
        </Note>
        <Facts
          className="mt-3"
          rows={[
            ["Current expected check-out", current],
            ["Recorded occupancy", "Occupied"],
          ]}
        />
        <Note tone="info" title="Existing departure unchanged" className="mt-3">
          Return to the stay and follow up with the guest. Do not complete
          check-out until the room is physically vacated.
        </Note>
      </DeskDialog>
    );
  }

  const conflict =
    outcome === "unavailable" &&
    time !== "" &&
    timeMinutes(time) > timeMinutes(latestEligible);
  const valid = time !== "" && !conflict && reason !== "";

  return (
    <DeskDialog
      title="Late check-out"
      subtitle={
        conflict
          ? "Review availability before changing the departure time."
          : "Arrange a later departure on the same booking date."
      }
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
          {conflict ? (
            <button
              type="button"
              onClick={() => setTime(latestEligible)}
              className={primaryAction}
            >
              Use {latestEligible}
            </button>
          ) : (
            <button
              type="button"
              disabled={!valid || busy}
              aria-busy={busy || undefined}
              onClick={() => {
                setBusy(true);
                setTimeout(() => {
                  confirmLateCheckOut(date, today, stay.reference, {
                    time,
                    fee,
                    reason,
                    note: note.trim(),
                  });
                  setBusy(false);
                  setDone({
                    time,
                    from: stay.time,
                    fee,
                    balance: balance + fee,
                    received: stay.received,
                  });
                }, 900);
              }}
              className={cn(primaryAction, "min-w-[170px]")}
            >
              {busy ? <Spinner /> : "Confirm late check-out"}
            </button>
          )}
        </>
      }
    >
      <StayBox stay={stay} />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="Current check-out" htmlFor="late-current">
          <Locked id="late-current" value={current} />
        </Field>
        <Field label="New check-out time" htmlFor="late-time" required>
          <select
            id="late-time"
            value={time}
            onChange={(event) => setTime(event.target.value)}
            className={fieldClasses}
          >
            <option value="">Select a time</option>
            {laterTimes(stay.time).map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </Field>
      </div>
      {time === "" ? (
        <Note tone="info" title="Select a new time" className="mt-3">
          Availability and applicable property fees will be shown here after a
          time is selected.
        </Note>
      ) : conflict ? (
        <>
          <Note
            tone="warning"
            title="Requested time is unavailable"
            className="mt-3"
          >
            Next arrival and the required preparation time conflict with {time}.
            Latest eligible check-out is {latestEligible}.
          </Note>
          <Facts
            className="mt-3"
            rows={[
              ["Requested time", time],
              [
                "Latest eligible time",
                <span key="l" className="text-brand-500">
                  {latestEligible}
                </span>,
              ],
              ["Room occupancy", "Occupied"],
            ]}
          />
          <Note tone="info" title="No changes made" className="mt-3">
            Choose the earlier eligible time or return to the stay. The current
            departure time remains in effect.
          </Note>
        </>
      ) : (
        <>
          <Note
            tone="success"
            icon={CircleCheck}
            title={`Available until ${time}`}
            className="mt-3"
          >
            Current room, booking capacity and room preparation time support
            this request.
          </Note>
          <Facts
            className="mt-3"
            rows={[
              ["Late check-out fee", naira(fee)],
              ["Policy", fee > 0 ? "Fee applies" : "No fee for this time"],
            ]}
          >
            <Highlight
              label="Updated outstanding balance"
              value={naira(balance + fee)}
            />
          </Facts>
          <div className="mt-3">
            <Field label="Reason" htmlFor="late-reason" required>
              <select
                id="late-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                className={fieldClasses}
              >
                <option value="">Select reason</option>
                {lateReasons.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </Field>
          </div>
          <div className="mt-3">
            <Field label="Note (optional)" htmlFor="late-note">
              <textarea
                id="late-note"
                rows={2}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Add a note"
                className={cn(fieldClasses, "h-auto py-2")}
              />
            </Field>
          </div>
          <Note tone="info" className="mt-3">
            {fee > 0
              ? "The fee will be added once to the reservation charges; it is not a payment. Only the expected time changes. The room remains occupied and no automatic check-out occurs."
              : "Only the expected time changes. The room remains occupied and no automatic check-out occurs."}
          </Note>
        </>
      )}
    </DeskDialog>
  );
}

export type ExtendStep =
  | { kind: "form" }
  | { kind: "still"; requested: string }
  | { kind: "not-completed"; requested: string };

type Step =
  | { kind: "form" }
  | { kind: "room-unavailable" }
  | { kind: "room-options" }
  | { kind: "no-rooms" }
  | { kind: "review" }
  | { kind: "changed" }
  | { kind: "unconfirmed"; requested: string }
  | { kind: "still"; requested: string }
  | { kind: "not-completed"; requested: string }
  | {
      kind: "done";
      checkOut: string;
      numbers: string[];
      others: string[];
      base: string;
      amount: number;
      nights: number;
      balance: number;
      all: boolean;
    };

export function ExtendStayFlow({
  date,
  today,
  data,
  stay,
  initial = { kind: "form" },
  onClose,
  onBackToDepartures,
  onViewStay,
  onReviewRoomChange,
}: {
  date: string;
  today: string;
  data: DepartureData;
  stay: Departure;
  initial?: ExtendStep;
  onClose: () => void;
  onBackToDepartures: () => void;
  onViewStay: () => void;
  onReviewRoomChange?: (roomId: string, to: string) => void;
}) {
  const multi = stay.rooms.length > 1;
  const live = remainingRooms(stay);
  const [step, setStep] = useState<Step>(initial);
  const [selected, setSelected] = useState<string[]>(
    live[0] ? [live[0].id] : [],
  );
  const chosen = live.filter((room) => selected.includes(room.id));
  const base = multi
    ? roomCheckOut(stay, chosen[0] ?? live[0] ?? stay.rooms[0])
    : stay.checkOut;
  const [checkOut, setCheckOut] = useState(shiftKey(base, 1));
  const [reason, setReason] = useState("Guest requested one additional night.");
  const [busy, setBusy] = useState(false);
  const [option, setOption] = useState("");
  const nights = Math.max(0, nightsBetween(base, checkOut));
  const roomNights = nights * (multi ? chosen.length : 1);
  const amount = nightRate(stay) * roomNights;
  const balance = balanceOf(stay);
  const total = totalOf(stay);
  const marketplace = !multi && stay.source === "StayCity Marketplace";
  const room = stay.rooms[0];
  const lengthNow = nightsBetween(stay.checkIn, stay.checkOut);
  const requestedLabel = `${fullDay(checkOut)} · ${stay.time}`;
  const existingLabel = `${fullDay(stay.checkOut)} · ${stay.time}`;
  const chosenNumbers = chosen.map((item) => item.number);
  const otherNumbers = live
    .filter((item) => !selected.includes(item.id))
    .map((item) => item.number);

  const run = (action: () => void, delay = 900) => {
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      action();
    }, delay);
  };

  const checkAvailability = () =>
    run(() => {
      const result = checkExtensionAvailability();
      if (result === "room-unavailable") setStep({ kind: "room-unavailable" });
      else if (result === "no-rooms") setStep({ kind: "no-rooms" });
      else setStep({ kind: "review" });
    });

  const checkStatus = () =>
    run(() => {
      if (step.kind !== "unconfirmed" && step.kind !== "still") return;
      const requested = step.requested;
      const result = checkExtensionStatus(date, today, stay.reference);
      setStep(
        result === "not-completed"
          ? { kind: "not-completed", requested }
          : { kind: "still", requested },
      );
    });

  const backToStay = (
    <button
      type="button"
      disabled={busy}
      onClick={onClose}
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

  if (step.kind === "done") {
    const partial = multi && !step.all;
    return (
      <DeskDialog
        title={partial ? "Selected stay extended" : "Stay extended"}
        subtitle={guestLine(stay)}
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
              {partial ? "View stay" : "View updated stay"}
            </button>
          </>
        }
      >
        <SuccessBox
          title={
            partial
              ? `${listRooms(step.numbers)} · ${fullDay(step.checkOut)}`
              : `${fullDay(step.checkOut)} · ${stay.time}`
          }
          caption={
            partial
              ? `New expected check-out · ${stay.time}`
              : "New expected check-out"
          }
        />
        <Facts
          className="mt-3"
          rows={
            partial
              ? [
                  [
                    listRooms(step.others),
                    `${dayMonth(step.base)} · ${stay.time}`,
                  ],
                  ["Additional charge", naira(step.amount)],
                  [
                    "Reservation balance",
                    <span key="b" className="text-[#d27b14]">
                      {naira(step.balance)}
                    </span>,
                  ],
                ]
              : [
                  ["Additional nights", nightsText(step.nights)],
                  ["Additional charge", naira(step.amount)],
                  [
                    "New outstanding balance",
                    <span key="b" className="text-[#d27b14]">
                      {naira(step.balance)}
                    </span>,
                  ],
                ]
          }
        />
        <Note tone="info" className="mt-3">
          {partial
            ? `Only the selected room${step.numbers.length === 1 ? "'s date" : "s' dates"} changed. ${listRooms(step.others)} remain${step.others.length === 1 ? "s" : ""} due on ${dayMonth(step.base)}; ${listRooms(step.numbers)} ${step.numbers.length === 1 ? "is" : "are"} due on ${dayMonth(step.checkOut)}.`
            : "The existing reservation and room assignment are retained. No additional money was recorded."}
        </Note>
      </DeskDialog>
    );
  }

  if (step.kind === "unconfirmed" || step.kind === "still") {
    const first = step.kind === "unconfirmed";
    const requested = `${fullDay(step.requested)} · ${stay.time}`;
    return (
      <DeskDialog
        title={
          first
            ? "Unable to confirm stay update"
            : "Stay update still unconfirmed"
        }
        subtitle={guestLine(stay)}
        onClose={onClose}
        size="md"
        busy={busy}
        footer={
          <>
            {backToStay}
            {action(first ? "Check status" : "Check status again", checkStatus)}
          </>
        }
      >
        {first ? (
          <Note tone="warning" title="Status unconfirmed">
            StayCity could not confirm whether the requested extension was
            saved. Check status before trying again.
          </Note>
        ) : (
          <Note tone="warning" title="Unable to confirm the result">
            The update status is still unknown. Do not submit another change or
            duplicate a charge.
          </Note>
        )}
        <Facts
          className="mt-3"
          rows={
            first
              ? [
                  ["Requested departure", requested],
                  ["Last confirmed departure", existingLabel],
                  [
                    "Update status",
                    <span key="s" className="text-[#d27b14]">
                      Unconfirmed
                    </span>,
                  ],
                ]
              : [
                  ["Last confirmed departure", existingLabel],
                  ["Requested departure", requested],
                  [
                    "Operation status",
                    <span key="s" className="text-[#d27b14]">
                      Unconfirmed
                    </span>,
                  ],
                ]
          }
        />
        {first ? (
          <Note tone="info" title="Do not submit again" className="mt-3">
            Status check may return the existing confirmation, a confirmed
            failure or an unconfirmed result. No duplicate charge or update is
            allowed.
          </Note>
        ) : (
          <Note tone="info" title="Check status again" className="mt-3">
            You may return to the stay and check the pending operation again.
            Confirmed success displays the original success result.
          </Note>
        )}
      </DeskDialog>
    );
  }

  if (step.kind === "not-completed") {
    return (
      <DeskDialog
        title="Stay update not completed"
        subtitle={guestLine(stay)}
        onClose={onClose}
        size="md"
        footer={
          <>
            {backToStay}
            {action("Review extension", () => setStep({ kind: "form" }))}
          </>
        }
      >
        <Note tone="info" title="No update was made">
          StayCity confirmed that the attempted extension did not take effect.
          No additional charge was posted.
        </Note>
        <Facts
          className="mt-3"
          rows={[
            ["Last confirmed departure", existingLabel],
            [
              "Requested departure",
              `${fullDay(step.requested)} · ${stay.time}`,
            ],
            ["Operation status", "Not completed"],
          ]}
        />
        <Note tone="info" title="Safe to review again" className="mt-3">
          Recheck availability and payment terms before submitting a new
          attempt.
        </Note>
      </DeskDialog>
    );
  }

  if (step.kind === "changed") {
    return (
      <DeskDialog
        title="Availability has changed"
        subtitle="The requested change can no longer be confirmed."
        onClose={onClose}
        size="md"
        busy={busy}
        footer={
          <>
            {backToStay}
            {action("Check availability again", checkAvailability, 190)}
          </>
        }
      >
        <StayBox stay={stay} />
        <Note tone="warning" title="Room no longer eligible" className="mt-3">
          Availability changed since the review. The original booking and
          current room assignment remain unchanged.
        </Note>
        <Facts
          className="mt-3"
          rows={[
            ["Requested departure", requestedLabel],
            ["Existing departure", existingLabel],
          ]}
        />
        <Note tone="info" title="Review again" className="mt-3">
          Refresh availability before submitting another change.
        </Note>
      </DeskDialog>
    );
  }

  if (step.kind === "no-rooms") {
    return (
      <DeskDialog
        title="No suitable rooms available"
        subtitle="The requested additional night cannot be accommodated."
        onClose={onClose}
        size="md"
        footer={
          <>
            {backToStay}
            {action("Choose different dates", () => setStep({ kind: "form" }))}
          </>
        }
      >
        <StayBox stay={stay} />
        <Note tone="warning" title="No eligible rooms" className="mt-3">
          No compatible room has availability for the full requested extension.
        </Note>
        <Facts
          className="mt-3"
          rows={[
            ["Requested departure", requestedLabel],
            ["Existing departure", existingLabel],
            ["Current room", `Room ${room.number}`],
          ]}
        />
        <Note tone="info" title="Existing stay unchanged" className="mt-3">
          Do not promise a new date or accept an extension payment. Choose
          different dates or return to the stay.
        </Note>
      </DeskDialog>
    );
  }

  if (step.kind === "room-unavailable") {
    return (
      <DeskDialog
        title="Current room unavailable"
        subtitle={`The requested extension cannot be confirmed in Room ${room.number}.`}
        onClose={onClose}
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
              onClick={() => setStep({ kind: "room-options" })}
              className={primaryAction}
            >
              Review room options
            </button>
          </>
        }
      >
        <StayBox stay={stay} />
        <Facts
          className="mt-3"
          rows={[
            ["Requested departure", requestedLabel],
            [
              "Conflicting date",
              `${parseInt(stay.checkOut.slice(8), 10)}–${fullDay(checkOut)}`,
            ],
            ["Current departure", existingLabel],
          ]}
        />
        <Note tone="warning" title="Room cannot be retained" className="mt-3">
          A confirmed booking or active blocker conflicts with the additional
          night. Review eligible alternative rooms or choose different dates.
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
    const options = replacementRooms(data, stay, room).filter(
      (item) => item.availability === "available",
    );
    const pick = option || options.find((item) => item.eligible)?.number || "";
    return (
      <DeskDialog
        title="Review room options"
        subtitle={`Current room ${room.number} is unavailable for the additional night.`}
        onClose={onClose}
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
              disabled={!pick || !onReviewRoomChange}
              onClick={() => onReviewRoomChange?.(room.id, pick)}
              className={primaryAction}
            >
              Review room change
            </button>
          </>
        }
      >
        <StayBox stay={stay} />
        <Facts
          className="mt-3"
          rows={[
            ["Requested departure", requestedLabel],
            ["Current room", `Room ${room.number} · ${room.typeName}`],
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
                {["Compatible room", "Availability", "Housekeeping"].map(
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
              {options.map((item) => (
                <tr
                  key={item.number}
                  className={cn(
                    "border-t border-line",
                    pick === item.number && "bg-brand-50/70",
                  )}
                >
                  <td className="px-3 py-2.5">
                    <label className="flex items-center gap-2.5">
                      <input
                        type="radio"
                        name="extension-room"
                        aria-label={`Room ${item.number}`}
                        disabled={!item.eligible}
                        checked={pick === item.number}
                        onChange={() => setOption(item.number)}
                        className="size-4 accent-brand-500 disabled:opacity-40"
                      />
                      <span>
                        <span
                          className={cn(
                            "block text-[13px] font-semibold",
                            item.eligible ? "text-ink" : "text-ink-muted",
                          )}
                        >
                          Room {item.number}
                        </span>
                        <span className="text-[11px] text-ink-muted">
                          {room.typeName}
                        </span>
                      </span>
                    </label>
                  </td>
                  <td className="px-3 py-2.5">
                    <TinyPill tone="green">
                      Through {dayMonth(checkOut)}
                    </TinyPill>
                  </td>
                  <td className="px-3 py-2.5">
                    {item.housekeeping === "ready" ? (
                      <TinyPill tone="green">Ready</TinyPill>
                    ) : (
                      <TinyPill tone="amber">Dirty</TinyPill>
                    )}
                  </td>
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
    const confirm = () =>
      run(() => {
        if (marketplace) {
          sendExtensionProposal(date, today, stay.reference, {
            checkOut,
            amount,
            nights,
          });
          onClose();
          return;
        }
        const result = extendStay(date, today, stay.reference, {
          checkOut,
          roomIds: multi ? selected : null,
          amount,
        });
        if (result === "availability-changed") setStep({ kind: "changed" });
        else if (result === "interrupted")
          setStep({ kind: "unconfirmed", requested: checkOut });
        else
          setStep({
            kind: "done",
            checkOut,
            numbers: chosenNumbers,
            others: otherNumbers,
            base,
            amount,
            nights,
            balance: balance + amount,
            all: !multi || otherNumbers.length === 0,
          });
      });
    return (
      <DeskDialog
        title={
          marketplace ? "Review proposed extension" : "Review stay extension"
        }
        subtitle={
          marketplace
            ? "Step 2 of 2 · Review proposed dates and price"
            : multi
              ? "Step 2 of 2 · Review selected rooms, price and payment terms."
              : "Step 2 of 2 · Review dates, price and payment terms."
        }
        onClose={onClose}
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
              confirm,
              170,
            )}
          </>
        }
      >
        <StayBox stay={stay} />
        {multi ? (
          <CompareTable
            head={["Room stay", "Current departure", "New departure"]}
            rows={live.map((item) => {
              const was = dayMonth(roomCheckOut(stay, item));
              return [
                `Room ${item.number}`,
                was,
                selected.includes(item.id) ? (
                  <Changed key="n">{dayMonth(checkOut)}</Changed>
                ) : (
                  was
                ),
              ];
            })}
          />
        ) : (
          <CompareTable
            head={["Detail", "Current", "Proposed"]}
            rows={[
              [
                "Check-out",
                fullDay(stay.checkOut),
                <Changed key="c">{fullDay(checkOut)}</Changed>,
              ],
              ["Check-out time", stay.time, stay.time],
              [
                "Length of stay",
                nightsText(lengthNow),
                <Changed key="l">{nightsText(lengthNow + nights)}</Changed>,
              ],
              ["Assigned room", `Room ${room.number}`, `Room ${room.number}`],
            ]}
          />
        )}
        <Note
          tone="success"
          icon={CircleCheck}
          title={
            multi
              ? `${listRooms(chosenNumbers)} available`
              : "Room available for extension"
          }
          className="mt-3"
        >
          {multi
            ? `Selected room${chosen.length === 1 ? "" : "s"} and inventory support the additional night${nights === 1 ? "" : "s"}. Other room stays are unchanged.`
            : `Current room and inventory are eligible for the additional night${nights === 1 ? "" : "s"}. Rechecked before confirmation.`}
        </Note>
        <h3 className="mt-4 text-[15px] font-bold text-ink">
          {multi ? "Updated reservation price" : "Updated price and balance"}
        </h3>
        <Facts
          className="mt-2"
          rows={[
            ["Current total", naira(total)],
            [
              multi
                ? `${roomNights} additional room-night${roomNights === 1 ? "" : "s"} incl. fees`
                : `Additional night${nights === 1 ? "" : "s"}, incl. taxes & fees`,
              naira(amount),
            ],
            ["New total", naira(total + amount)],
            [
              multi ? "Amount received" : "Amount already received",
              naira(stay.received),
            ],
          ]}
        >
          {marketplace ? (
            <Highlight
              tone="blue"
              label="Guest pays through StayCity"
              value={naira(amount)}
            />
          ) : (
            <Highlight
              label="New outstanding balance"
              value={naira(balance + amount)}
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
            {multi
              ? "The outstanding balance remains on the shared reservation and is due at final room check-out under this reservation's agreed terms."
              : "The outstanding amount is due at the new final check-out under this reservation's existing payment terms. No payment is recorded."}
          </Note>
        )}
      </DeskDialog>
    );
  }

  const valid = nights > 0 && (!multi || chosen.length > 0);
  return (
    <DeskDialog
      title="Extend stay"
      subtitle={
        multi
          ? "Step 1 of 2 · Select room stays and new departure."
          : "Step 1 of 2 · Select the additional stay dates."
      }
      onClose={onClose}
      size="lg"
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
            disabled={!valid || busy}
            aria-busy={busy || undefined}
            onClick={checkAvailability}
            className={cn(primaryAction, "min-w-[150px]")}
          >
            {busy ? <Spinner /> : "Check availability"}
          </button>
        </>
      }
    >
      <StayBox stay={stay} />
      {multi ? (
        <>
          <h3 className="mt-4 text-[15px] font-bold text-ink">
            Select rooms to extend
          </h3>
          <div className="mt-2 overflow-x-auto rounded-lg border border-line">
            <table className="w-full min-w-[460px] border-collapse text-left text-xs">
              <thead>
                <tr className="bg-[#eef1f5] text-ink-muted">
                  {["Select", "Room / type", "Current check-out", "Status"].map(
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
                {stay.rooms.map((item) => {
                  const active = selected.includes(item.id);
                  const open = item.checkedIn && !item.checkedOut;
                  return (
                    <tr
                      key={item.id}
                      className={cn(
                        "border-t border-line",
                        active && "bg-brand-50/70",
                      )}
                    >
                      <td className="px-3 py-2.5">
                        <Checkbox
                          aria-label={`Room ${item.number}`}
                          disabled={!open}
                          checked={active}
                          onChange={(event) =>
                            setSelected((list) =>
                              event.target.checked
                                ? [...list, item.id]
                                : list.filter((id) => id !== item.id),
                            )
                          }
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <p className="text-[13px] font-semibold text-ink">
                          Room {item.number}
                        </p>
                        <p className="text-[11px] text-ink-muted">
                          {item.typeName} · {item.adults} adults
                        </p>
                      </td>
                      <td className="px-3 py-2.5 text-ink-muted">
                        {dayMonth(roomCheckOut(stay, item))} · {stay.time}
                      </td>
                      <td className="px-3 py-2.5">
                        {!item.checkedIn ? (
                          <TinyPill tone="amber">Awaiting check-in</TinyPill>
                        ) : item.checkedOut ? (
                          <TinyPill tone="gray">Checked out</TinyPill>
                        ) : (
                          <TinyPill tone="green">Checked in</TinyPill>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Actual check-in" htmlFor="extend-check-in">
            <Locked id="extend-check-in" value={stampFull(stay.checkedInAt)} />
          </Field>
          <Field label="Current check-out" htmlFor="extend-current">
            <Locked id="extend-current" value={existingLabel} />
          </Field>
        </div>
      )}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label="New check-out date" htmlFor="extend-date" required>
          <input
            id="extend-date"
            type="date"
            value={checkOut}
            min={shiftKey(base, 1)}
            onChange={(event) => setCheckOut(event.target.value)}
            className={fieldClasses}
          />
        </Field>
        <Field label="Check-out time" htmlFor="extend-time">
          <Locked id="extend-time" value={stay.time} />
        </Field>
      </div>
      {multi ? (
        <Note
          tone="info"
          title={`${chosen.length} of ${stay.rooms.length} room stays selected`}
          className="mt-3"
        >
          {chosen.length === 0
            ? "Select at least one checked-in room stay to extend."
            : otherNumbers.length === 0 && live.length === stay.rooms.length
              ? "All room stays will be extended. Availability will be checked for each selected stay."
              : `Only ${listRooms(chosenNumbers)} will be extended. ${listRooms(
                  stay.rooms
                    .filter((item) => !selected.includes(item.id))
                    .map((item) => item.number),
                )} retain${
                  stay.rooms.length - chosen.length === 1 ? "s its" : " their"
                } ${dayMonth(base)} departure date. Availability will be checked for the selected stay${chosen.length === 1 ? "" : "s"}.`}
        </Note>
      ) : (
        <>
          <Facts
            className="mt-3"
            rows={[
              ["Additional nights", nights > 0 ? nightsText(nights) : "—"],
              ["Current room", `Room ${room.number} · ${room.typeName}`],
              ["Booking source", stay.source],
            ]}
          />
          <div className="mt-3">
            <Field label="Reason (optional)" htmlFor="extend-reason">
              <textarea
                id="extend-reason"
                rows={2}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Add a reason"
                className={cn(fieldClasses, "h-auto py-2")}
              />
            </Field>
          </div>
          <Note tone="info" title="Check the current room" className="mt-3">
            StayCity checks the physical room and booking capacity for the
            additional night. The actual check-in and room assignment remain
            unchanged.
          </Note>
        </>
      )}
    </DeskDialog>
  );
}

export function ProposalModal({
  stay,
  onClose,
}: {
  stay: Departure;
  onClose: () => void;
}) {
  const notice = stay.notice;
  if (notice?.kind !== "proposal") return null;
  const proposed = `${fullDay(notice.checkOut)} · ${stay.time}`;
  if (notice.status === "declined") {
    return (
      <DeskDialog
        title="Extension proposal not accepted"
        subtitle={guestLine(stay)}
        onClose={onClose}
        size="md"
        footer={
          <button type="button" onClick={onClose} className={primaryAction}>
            Back to stay
          </button>
        }
      >
        <StayBox stay={stay} />
        <Facts
          className="mt-3"
          rows={[
            ["Proposed departure", proposed],
            ["Additional amount proposed", naira(notice.amount)],
            [
              "Outcome",
              <span key="o" className="text-[#d27b14]">
                Declined by guest
              </span>,
            ],
          ]}
        />
        <Note
          tone="warning"
          title="No change to existing reservation"
          className="mt-3"
        >
          The original departure remains {dayMonth(notice.original)} at{" "}
          {stay.time}. No additional amount has been collected; if the guest is
          still present, continue overdue follow-up.
        </Note>
      </DeskDialog>
    );
  }
  const length = nightsBetween(stay.checkIn, notice.original);
  return (
    <DeskDialog
      title="Extension proposal"
      subtitle="Awaiting guest acceptance and payment."
      onClose={onClose}
      size="md"
      footer={
        <button type="button" onClick={onClose} className={primaryAction}>
          Close
        </button>
      }
    >
      <StayBox stay={stay} />
      <CompareTable
        head={["Detail", "Current", "Proposed"]}
        rows={[
          [
            "Check-out",
            fullDay(notice.original),
            <Changed key="c">{fullDay(notice.checkOut)}</Changed>,
          ],
          [
            "Length of stay",
            nightsText(length),
            <Changed key="l">{nightsText(length + notice.nights)}</Changed>,
          ],
        ]}
      />
      <Facts
        className="mt-3"
        rows={[
          ["Current total already paid", naira(notice.paidBefore)],
          ["Proposed total", naira(notice.paidBefore + notice.amount)],
        ]}
      >
        <Highlight
          tone="blue"
          label="Guest pays through StayCity"
          value={naira(notice.amount)}
        />
      </Facts>
      <Note tone="info" title="Awaiting guest" className="mt-3">
        The proposal has been sent. The guest must accept and pay the additional
        amount through StayCity; the property cannot confirm it on their behalf.
      </Note>
      <Facts
        className="mt-3"
        rows={[
          ["Proposal sent", stampFull(notice.sentAt)],
          ["Original departure", `${fullDay(notice.original)} · ${stay.time}`],
          ["Current balance", naira(balanceOf(stay))],
        ]}
      />
    </DeskDialog>
  );
}

export function ProposalAcceptedModal({
  stay,
  onClose,
  onBackToDepartures,
}: {
  stay: Departure;
  onClose: () => void;
  onBackToDepartures: () => void;
}) {
  const notice = stay.notice;
  if (notice?.kind !== "proposal") return null;
  return (
    <DeskDialog
      title="Stay extension confirmed"
      subtitle={guestLine(stay)}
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
          <button type="button" onClick={onClose} className={primaryAction}>
            View updated stay
          </button>
        </>
      }
    >
      <SuccessBox
        title={`${fullDay(notice.checkOut)} · ${stay.time}`}
        caption="New expected check-out"
      />
      <Facts
        className="mt-3"
        rows={[
          ["Guest decision", "Accepted"],
          ["Additional payment", naira(notice.amount)],
          ["Outstanding balance", naira(balanceOf(stay))],
        ]}
      />
      <Note tone="info" className="mt-3">
        The guest accepted and paid through StayCity. Reservation and room
        assignment remain the same.
      </Note>
    </DeskDialog>
  );
}
