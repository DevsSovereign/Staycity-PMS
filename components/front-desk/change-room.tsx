"use client";

import { useState } from "react";
import Link from "next/link";
import { Checkbox } from "@/components/ui/checkbox";
import { fullDay } from "@/lib/data/front-desk";
import {
  departureRange,
  remainingRooms,
  replacementRooms,
  roomChangeReasons,
  roomCheckOut,
  stampFull,
  type Candidate,
  type Departure,
  type DepartureData,
} from "@/lib/data/front-desk-departures";
import {
  changeRoom,
  checkRoomChangeStatus,
  findDeparture,
  openRoomChangeGate,
  setRoomState,
} from "@/lib/front-desk/departures-store";
import { cn } from "@/lib/utils/cn";
import { Spinner } from "./arrival-readiness";
import {
  DeskDialog,
  fieldClasses,
  primaryAction,
  secondaryAction,
} from "./front-desk-parts";
import { Facts, Note, StayBox, TinyPill } from "./stay-parts";

export type ChangeRoomStep =
  | { kind: "pick" }
  | { kind: "choose"; roomId: string }
  | { kind: "confirm"; roomId: string; to: string }
  | { kind: "not-eligible"; roomId: string; to: string }
  | { kind: "interrupted"; from: string; to: string }
  | { kind: "unconfirmed"; from: string; to: string }
  | { kind: "not-completed"; roomId: string; from: string; to: string }
  | { kind: "checked-out" }
  | { kind: "no-rooms"; roomId: string }
  | { kind: "no-permission" };

export function startRoomChange(
  stay: Departure,
  roomId?: string,
): ChangeRoomStep {
  const gate = openRoomChangeGate();
  const first = roomId ?? remainingRooms(stay)[0]?.id ?? stay.rooms[0].id;
  if (gate === "no-permission") return { kind: "no-permission" };
  if (gate === "no-rooms") return { kind: "no-rooms", roomId: first };
  if (stay.rooms.length > 1 && !roomId) return { kind: "pick" };
  return { kind: "choose", roomId: first };
}

const availabilityLabel: Record<Candidate["availability"], string> = {
  available: "Available",
  occupied: "Occupied",
  maintenance: "Maintenance blocked",
  current: "Current room",
};

const housekeepingPill: Record<
  Candidate["housekeeping"],
  { tone: "green" | "amber" | "gray"; label: string }
> = {
  ready: { tone: "green", label: "Ready" },
  dirty: { tone: "amber", label: "Dirty" },
  clean: { tone: "gray", label: "Clean" },
  cleaning: { tone: "amber", label: "Cleaning" },
};

export function ChangeRoomFlow({
  date,
  today,
  data,
  reference,
  initial,
  inHouseHref,
  onClose,
}: {
  date: string;
  today: string;
  data: DepartureData;
  reference: string;
  initial: ChangeRoomStep;
  inHouseHref: string;
  onClose: () => void;
}) {
  const stay = findDeparture(data, reference);
  const [snapshot] = useState(stay);
  const current = stay ?? snapshot;
  const [step, setStep] = useState<ChangeRoomStep>(() => {
    if (initial.kind !== "choose" || !current) return initial;
    const room = current.rooms.find((item) => item.id === initial.roomId);
    if (!room) return initial;
    return replacementRooms(data, current, room).some((c) => c.eligible)
      ? initial
      : { kind: "no-rooms", roomId: initial.roomId };
  });
  const [pickedStay, setPickedStay] = useState(
    () => (current ? remainingRooms(current)[0]?.id : "") ?? "",
  );
  const [selected, setSelected] = useState("");
  const [search, setSearch] = useState("");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!current) return null;

  const multi = current.rooms.length > 1;
  const close = () => {
    if (!busy) onClose();
  };
  const roomOf = (roomId: string) =>
    current.rooms.find((item) => item.id === roomId) ?? current.rooms[0];
  const stayIndex = (roomId: string) =>
    current.rooms.findIndex((item) => item.id === roomId) + 1;
  const roomLine = (roomId: string) => {
    const room = roomOf(roomId);
    return `Room ${room.number} · ${room.typeName} · ${current.source}`;
  };

  const goChoose = (roomId: string) => {
    const room = roomOf(roomId);
    const options = replacementRooms(data, current, room);
    if (!options.some((option) => option.eligible)) {
      setStep({ kind: "no-rooms", roomId });
      return;
    }
    setSelected("");
    setSearch("");
    setStep({ kind: "choose", roomId });
  };

  const backToStay = (
    <button
      type="button"
      onClick={close}
      className={cn(secondaryAction, "mr-auto")}
    >
      Back to stay
    </button>
  );

  const runStatus = (from: string, to: string, roomId: string) => {
    setBusy(true);
    setTimeout(() => {
      const result = checkRoomChangeStatus(date, today, reference);
      setBusy(false);
      setStep(
        result === "not-completed"
          ? { kind: "not-completed", roomId, from, to }
          : { kind: "unconfirmed", from, to },
      );
    }, 900);
  };

  if (step.kind === "no-permission") {
    const room = current.rooms[0];
    return (
      <DeskDialog
        title="Permission required"
        subtitle="You do not have permission to change this room."
        onClose={close}
        size="md"
        footer={
          <button type="button" onClick={close} className={primaryAction}>
            Close
          </button>
        }
      >
        <StayBox stay={current} line={roomLine(room.id)} />
        <Note
          tone="warning"
          title="Contact an authorised staff member"
          className="mt-3"
        >
          Your current property role does not allow room changes. No room
          assignment or occupancy state has changed.
        </Note>
      </DeskDialog>
    );
  }

  if (step.kind === "no-rooms") {
    const room = roomOf(step.roomId);
    return (
      <DeskDialog
        title="No eligible rooms available"
        subtitle="A room change cannot be completed for the remaining stay."
        onClose={close}
        size="md"
        footer={
          <button type="button" onClick={close} className={primaryAction}>
            Back to stay
          </button>
        }
      >
        <StayBox stay={current} line={roomLine(room.id)} />
        <Note
          tone="warning"
          title="No eligible replacement room"
          className="mt-3"
        >
          There is no compatible Ready, vacant and unblocked room available for
          the remaining stay dates.
        </Note>
        <Facts
          className="mt-3"
          rows={[
            ["Current assignment", `Room ${room.number} · ${room.typeName}`],
            [
              "Remaining stay",
              departureRange(date, roomCheckOut(current, room)),
            ],
          ]}
        />
        <Note tone="info" title="No changes made" className="mt-3">
          Return to the stay or retry availability when another room becomes
          Ready. Do not override housekeeping or maintenance readiness.
        </Note>
      </DeskDialog>
    );
  }

  if (step.kind === "pick") {
    return (
      <DeskDialog
        title="Change room"
        subtitle="Select the checked-in room stay to move."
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
              disabled={!pickedStay}
              onClick={() => goChoose(pickedStay)}
              className={cn(primaryAction, "min-w-[110px]")}
            >
              Continue
            </button>
          </>
        }
      >
        <StayBox stay={current} />
        <div
          role="radiogroup"
          aria-label="Room stay to move"
          className="mt-3 overflow-x-auto rounded-lg border border-line"
        >
          <table className="w-full min-w-[460px] border-collapse text-left text-xs">
            <thead>
              <tr className="bg-[#eef1f5] text-ink-muted">
                <th scope="col" className="w-10 px-3 py-2">
                  <span className="sr-only">Select</span>
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Room stay / type
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Current room
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {current.rooms.map((room, index) => {
                const live = room.checkedIn && !room.checkedOut;
                const active = pickedStay === room.id;
                return (
                  <tr
                    key={room.id}
                    className={cn(
                      "border-t border-line",
                      active && live && "bg-brand-50/70",
                    )}
                  >
                    <td className="px-3 py-2.5">
                      <input
                        type="radio"
                        name="room-stay"
                        aria-label={`Room stay ${index + 1}`}
                        disabled={!live}
                        checked={active}
                        onChange={() => setPickedStay(room.id)}
                        className="size-4 accent-brand-500 disabled:opacity-40"
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <p
                        className={cn(
                          "text-[13px] font-semibold",
                          live ? "text-ink" : "text-ink-muted",
                        )}
                      >
                        Room stay {index + 1}
                      </p>
                      <p className="text-[11px] text-ink-subtle">
                        {room.typeName} · {room.adults} adults
                      </p>
                    </td>
                    <td
                      className={cn(
                        "px-3 py-2.5 text-[13px]",
                        room.checkedIn ? "text-ink" : "text-ink-muted",
                      )}
                    >
                      {room.checkedIn ? `Room ${room.number}` : "Not assigned"}
                    </td>
                    <td className="px-3 py-2.5">
                      {!room.checkedIn ? (
                        <TinyPill tone="amber">Pending</TinyPill>
                      ) : room.checkedOut ? (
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
        <Note tone="info" title="One room stay at a time" className="mt-3">
          Only the selected room&apos;s assignment will change. Other active,
          pending and completed room stays are unaffected.
        </Note>
      </DeskDialog>
    );
  }

  if (step.kind === "choose") {
    const room = roomOf(step.roomId);
    const options = replacementRooms(data, current, room);
    const firstEligible = options.find((option) => option.eligible)?.number;
    const choice = selected || firstEligible || "";
    const query = search.trim();
    const visible = options.filter((option) => option.number.includes(query));
    return (
      <DeskDialog
        title="Change room"
        subtitle={
          multi
            ? `Step 1 of 2 · Room stay ${stayIndex(room.id)} · Choose a replacement.`
            : "Step 1 of 2 · Choose an eligible replacement room."
        }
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
              disabled={!choice}
              onClick={() => {
                setReason(room.blocked ? "Maintenance issue" : "");
                setNote("");
                setConfirmed(false);
                setStep({ kind: "confirm", roomId: room.id, to: choice });
              }}
              className={cn(primaryAction, "min-w-[110px]")}
            >
              Continue
            </button>
          </>
        }
      >
        <StayBox stay={current} line={roomLine(room.id)} />
        <Facts
          className="mt-3"
          rows={[
            ["Current physical room", `Room ${room.number}`],
            [
              "Remaining stay",
              departureRange(date, roomCheckOut(current, room)),
            ],
            ["Booked room type", room.typeName],
          ]}
        />
        <h3 className="mt-4 text-[15px] font-bold text-ink">
          Choose a replacement room
        </h3>
        <label
          htmlFor="change-room-search"
          className="mt-2 block text-xs font-semibold text-ink"
        >
          Search room number
        </label>
        <input
          id="change-room-search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search rooms"
          className={cn(fieldClasses, "mt-1.5")}
        />
        <div
          role="radiogroup"
          aria-label="Replacement room"
          className="mt-3 overflow-x-auto rounded-lg border border-line"
        >
          <table className="w-full min-w-[460px] border-collapse text-left text-xs">
            <thead>
              <tr className="bg-[#eef1f5] text-ink-muted">
                <th scope="col" className="w-10 px-3 py-2">
                  <span className="sr-only">Select</span>
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Room
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Availability for remaining stay
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Housekeeping
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((option) => {
                const active = choice === option.number;
                const pill = housekeepingPill[option.housekeeping];
                return (
                  <tr
                    key={option.number}
                    className={cn(
                      "border-t border-line",
                      active && "bg-brand-50/70",
                    )}
                  >
                    <td className="px-3 py-2.5">
                      <input
                        type="radio"
                        name="replacement-room"
                        aria-label={`Room ${option.number}`}
                        disabled={!option.eligible}
                        checked={active}
                        onChange={() => setSelected(option.number)}
                        className="size-4 accent-brand-500 disabled:opacity-40"
                      />
                    </td>
                    <td
                      className={cn(
                        "px-3 py-2.5 text-[13px] font-semibold",
                        option.eligible ? "text-ink" : "text-ink-muted",
                      )}
                    >
                      Room {option.number}
                    </td>
                    <td className="px-3 py-2.5">
                      {option.availability === "available" ? (
                        <span className="text-[13px] font-semibold text-[#167a3e]">
                          Available
                        </span>
                      ) : (
                        <TinyPill tone="gray">
                          {availabilityLabel[option.availability]}
                        </TinyPill>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <TinyPill tone={pill.tone}>{pill.label}</TinyPill>
                    </td>
                  </tr>
                );
              })}
              {visible.length === 0 ? (
                <tr className="border-t border-line">
                  <td
                    colSpan={4}
                    className="px-3 py-4 text-center text-xs text-ink-muted"
                  >
                    No rooms match “{query}”.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <Note tone="info" title="Eligible room requirements" className="mt-3">
          Only compatible, vacant, Ready and unblocked rooms available for the
          remaining stay can be selected. The current room remains assigned
          until confirmation.
        </Note>
      </DeskDialog>
    );
  }

  if (step.kind === "confirm") {
    const room = roomOf(step.roomId);
    const departure = fullDay(roomCheckOut(current, room));
    const valid = reason !== "" && confirmed;
    const maintenance = reason === "Maintenance issue";
    return (
      <DeskDialog
        title="Confirm room change"
        subtitle={
          maintenance
            ? "Step 2 of 2 · Maintenance-related transfer."
            : multi
              ? `Step 2 of 2 · Room stay ${stayIndex(room.id)} · Review and confirm transfer.`
              : "Step 2 of 2 · Review physical room assignment and handover."
        }
        onClose={close}
        size="lg"
        busy={busy}
        footer={
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setSelected(step.to);
                setStep({ kind: "choose", roomId: room.id });
              }}
              className={cn(secondaryAction, "mr-auto min-w-[88px]")}
            >
              Back
            </button>
            <button
              type="button"
              disabled={!valid || busy}
              aria-busy={busy || undefined}
              onClick={() => {
                setBusy(true);
                setTimeout(() => {
                  const from = room.number;
                  const result = changeRoom(
                    date,
                    today,
                    reference,
                    room.id,
                    step.to,
                    reason,
                  );
                  setBusy(false);
                  if (result.kind === "complete") onClose();
                  else if (result.kind === "not-eligible") {
                    const spare = replacementRooms(data, current, room).find(
                      (option) =>
                        option.availability === "available" &&
                        option.housekeeping === "dirty",
                    );
                    if (spare) {
                      setRoomState(date, today, spare.number, {
                        housekeeping: "ready",
                      });
                    }
                    setStep({
                      kind: "not-eligible",
                      roomId: room.id,
                      to: step.to,
                    });
                  } else if (result.kind === "interrupted")
                    setStep({ kind: "interrupted", from, to: step.to });
                  else setStep({ kind: "checked-out" });
                }, 900);
              }}
              className={cn(primaryAction, "min-w-[170px]")}
            >
              {busy ? <Spinner /> : "Confirm room change"}
            </button>
          </>
        }
      >
        <StayBox stay={current} line={roomLine(room.id)} />
        <div className="mt-3 overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[440px] border-collapse text-left text-xs">
            <thead>
              <tr className="bg-[#eef1f5] text-ink-muted">
                {["Detail", "Current", "Proposed"].map((label) => (
                  <th key={label} scope="col" className="px-3 py-2 font-medium">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="text-[13px]">
              {[
                [
                  "Current room",
                  `Room ${room.number}`,
                  <span key="p" className="font-semibold text-brand-500">
                    Room {step.to}
                  </span>,
                ],
                ["Booked room type", room.typeName, room.typeName],
                ["Expected departure", departure, departure],
              ].map(([label, was, next]) => (
                <tr key={String(label)} className="border-t border-line">
                  <th
                    scope="row"
                    className="px-3 py-2.5 font-semibold text-ink"
                  >
                    {label}
                  </th>
                  <td className="px-3 py-2.5 text-ink-muted">{was}</td>
                  <td className="px-3 py-2.5 font-semibold text-ink">{next}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <label
          htmlFor="change-room-reason"
          className="mt-4 block text-xs font-semibold text-ink"
        >
          Reason *
        </label>
        <select
          id="change-room-reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          className={cn(
            fieldClasses,
            "mt-1.5",
            reason === "" && "text-ink-placeholder",
          )}
        >
          <option value="">Select a reason</option>
          {roomChangeReasons.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <label
          htmlFor="change-room-note"
          className="mt-3 block text-xs font-semibold text-ink"
        >
          Note (optional)
        </label>
        <textarea
          id="change-room-note"
          rows={2}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Add a note"
          className={cn(fieldClasses, "mt-1.5 h-auto py-2")}
        />
        <h3 className="mt-4 text-[15px] font-bold text-ink">Room handover</h3>
        <div className="mt-2 overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[440px] border-collapse text-left text-xs">
            <thead>
              <tr className="bg-[#eef1f5] text-ink-muted">
                {[
                  "Room",
                  "Occupancy after change",
                  "Housekeeping",
                  "Maintenance",
                ].map((label) => (
                  <th key={label} scope="col" className="px-3 py-2 font-medium">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-line">
                <td className="px-3 py-2.5 text-[13px] font-semibold text-ink">
                  Room {room.number}
                </td>
                <td className="px-3 py-2.5">
                  <TinyPill tone="gray">Vacant</TinyPill>
                </td>
                <td className="px-3 py-2.5">
                  <TinyPill tone="amber">Dirty</TinyPill>
                </td>
                <td className="px-3 py-2.5">
                  {room.blocked ? (
                    <TinyPill tone="red">Blocked</TinyPill>
                  ) : (
                    <TinyPill tone="gray">No blocker</TinyPill>
                  )}
                </td>
              </tr>
              <tr className="border-t border-line">
                <td className="px-3 py-2.5 text-[13px] font-semibold text-ink">
                  Room {step.to}
                </td>
                <td className="px-3 py-2.5">
                  <TinyPill tone="blue">Occupied</TinyPill>
                </td>
                <td className="px-3 py-2.5">
                  <TinyPill tone="green">Ready</TinyPill>
                </td>
                <td className="px-3 py-2.5">
                  <TinyPill tone="gray">No blocker</TinyPill>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <Note
          tone="info"
          title="No change to booking or payment"
          className="mt-3"
        >
          The old room enters the Cleaning Queue. Existing maintenance blockers
          remain active. The selected room assignment changes only after
          confirmation.
        </Note>
        <label className="mt-4 flex items-center gap-2.5 text-[13px] text-ink">
          <Checkbox
            checked={confirmed}
            onChange={(event) => setConfirmed(event.target.checked)}
          />
          I confirm the guest has transferred and the previous room has been
          vacated.
        </label>
      </DeskDialog>
    );
  }

  if (step.kind === "not-eligible") {
    const room = roomOf(step.roomId);
    return (
      <DeskDialog
        title="Selected room no longer eligible"
        subtitle={`Room ${step.to} cannot be assigned now.`}
        onClose={close}
        size="md"
        footer={
          <>
            {backToStay}
            <button
              type="button"
              onClick={() => goChoose(room.id)}
              className={primaryAction}
            >
              Choose another room
            </button>
          </>
        }
      >
        <StayBox stay={current} line={roomLine(room.id)} />
        <Facts
          className="mt-3"
          rows={[
            ["Current room", `Room ${room.number}`],
            ["Selected room", `Room ${step.to}`],
            [
              "Current readiness",
              <span key="r" className="text-[#d27b14]">
                Cleaning
              </span>,
            ],
          ]}
        />
        <Note tone="warning" title="Room condition changed" className="mt-3">
          The room is no longer Ready. No room change was applied. Choose
          another eligible room or return to the stay.
        </Note>
      </DeskDialog>
    );
  }

  if (step.kind === "interrupted" || step.kind === "unconfirmed") {
    const first = step.kind === "interrupted";
    const roomId =
      current.rooms.find((item) => item.number === step.from)?.id ??
      current.rooms[0].id;
    return (
      <DeskDialog
        title={
          first
            ? "Unable to confirm room change"
            : "Room change still unconfirmed"
        }
        subtitle={`${current.stayingGuest} · ${current.reference}`}
        onClose={close}
        size="md"
        busy={busy}
        footer={
          <>
            {backToStay}
            <button
              type="button"
              disabled={busy}
              aria-busy={busy || undefined}
              onClick={() => runStatus(step.from, step.to, roomId)}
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
        {first ? (
          <Note tone="warning" title="Room change status unconfirmed">
            We could not confirm whether the attempted transfer was saved. Check
            status before another room change.
          </Note>
        ) : (
          <Note tone="warning" title="Unable to verify result">
            Do not submit another change. The last confirmed assignment was Room{" "}
            {step.from}; this is not confirmation that the guest is still there.
          </Note>
        )}
        <Facts
          className="mt-3"
          rows={[
            ...(first
              ? ([["Last confirmed room", `Room ${step.from}`]] as [
                  string,
                  string,
                ][])
              : []),
            ["Requested room", `Room ${step.to}`],
            [
              "Operation status",
              <span key="s" className="text-[#d27b14]">
                Unconfirmed
              </span>,
            ],
          ]}
        />
        {first ? (
          <Note tone="info" title="No duplicate action" className="mt-3">
            Do not repeat the transfer or create another cleaning task until the
            result is known.
          </Note>
        ) : (
          <Note tone="info" title="Check status again" className="mt-3">
            If success is verified, show the existing updated stay. If not
            completed, return to room selection.
          </Note>
        )}
      </DeskDialog>
    );
  }

  if (step.kind === "not-completed") {
    return (
      <DeskDialog
        title="Room change not completed"
        subtitle={`${current.stayingGuest} · ${current.reference}`}
        onClose={close}
        size="md"
        footer={
          <>
            {backToStay}
            <button
              type="button"
              onClick={() => goChoose(step.roomId)}
              className={primaryAction}
            >
              Review room change
            </button>
          </>
        }
      >
        <Note tone="info" title="No change was committed">
          The system confirmed that Room {step.from} remains assigned and no new
          cleaning task was created.
        </Note>
        <Facts
          className="mt-3"
          rows={[
            ["Current room", `Room ${step.from}`],
            ["Requested room", `Room ${step.to}`],
            ["Operation status", "Not completed"],
          ]}
        />
        <Note tone="info" title="Safe to review again" className="mt-3">
          Recheck readiness and availability before starting a new attempt.
        </Note>
      </DeskDialog>
    );
  }

  return (
    <DeskDialog
      title="Guest already checked out"
      subtitle={`${current.stayingGuest} · ${current.reference}`}
      onClose={close}
      size="md"
      footer={
        <>
          <Link href={inHouseHref} className={cn(secondaryAction, "mr-auto")}>
            Back to in-house guests
          </Link>
          <button type="button" onClick={close} className={primaryAction}>
            View stay
          </button>
        </>
      }
    >
      <Note tone="info" title="The stay has ended">
        Another authorised user checked out the guest. Room change can no longer
        be completed.
      </Note>
      <Facts
        className="mt-3"
        rows={[
          ["Stay status", "Checked out"],
          [
            "Last assigned room",
            `Room ${current.rooms.map((room) => room.number).join(", ")}`,
          ],
          [
            "Actual check-out",
            current.checkedOutAt ? stampFull(current.checkedOutAt) : "—",
          ],
        ]}
      />
    </DeskDialog>
  );
}
