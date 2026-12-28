"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { Checkbox } from "@/components/ui/checkbox";
import { FormAlert } from "@/components/ui/form-alert";
import {
  OptionSelect,
  useOptionRequiresNote,
} from "@/components/ui/option-select";
import { PageSpinner } from "@/components/ui/page-spinner";
import { fieldError, isApiError } from "@/lib/api/errors";
import { frontDeskApi, frontDeskKeys } from "@/lib/api/front-desk";
import type { OperationStatus } from "@/lib/api/types";
import { useOperationReference } from "@/lib/api/use-operation";
import { fullDay, isUncertain, stayRange } from "@/lib/front-desk/format";
import {
  useOperationCheck,
  useRefreshDesk,
  useStay,
} from "@/lib/front-desk/queries";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import {
  DeskDialog,
  HousekeepingTag,
  Spinner,
  fieldClasses,
  primaryAction,
  secondaryAction,
} from "./front-desk-parts";
import { Facts, Note, StayBox, TinyPill } from "./stay-parts";

type Step =
  | { kind: "choose" }
  | { kind: "confirm"; spaceId: string; identifier: string }
  | { kind: "not-eligible"; identifier: string; message: string }
  | { kind: "blocked"; message: string }
  | { kind: "interrupted"; identifier: string }
  | { kind: "unconfirmed"; identifier: string }
  | { kind: "not-completed"; identifier: string; message: string | null };

export function ChangeRoomFlow({
  stayId,
  preselect,
  onClose,
}: {
  stayId: string;
  preselect?: { spaceId: string; identifier: string };
  onClose: () => void;
}) {
  const { propertyId, property, can } = useWorkspace();
  const details = useStay(stayId);
  const refresh = useRefreshDesk();
  const op = useOperationReference("OP-FD");
  const statusCheck = useOperationCheck();
  const candidates = useQuery({
    queryKey: frontDeskKeys.candidates(propertyId, stayId),
    queryFn: () => frontDeskApi.candidateRooms(propertyId, stayId),
  });
  const [step, setStep] = useState<Step>(() =>
    preselect ? { kind: "confirm", ...preselect } : { kind: "choose" },
  );
  const [selected, setSelected] = useState(preselect?.spaceId ?? "");
  const [search, setSearch] = useState("");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const noteRequired = useOptionRequiresNote(
    "frontDesk.roomChangeReasons",
    reason,
  );
  const [confirmed, setConfirmed] = useState(false);

  const shortlet = property.propertyKind === "SHORTLET";
  const Word = shortlet ? "Unit" : "Room";

  const change = useMutation({
    mutationFn: (spaceId: string) =>
      frontDeskApi.changeRoom(propertyId, {
        stayId,
        newSpaceId: spaceId,
        reason: reason.trim(),
        note: noteRequired ? note.trim() : undefined,
        confirmTransferred: true,
        operationReference: op.current(),
      }),
  });

  const busy = change.isPending || statusCheck.isPending;
  const close = () => {
    if (!busy) onClose();
  };

  if (details.error || !details.data) {
    return (
      <DeskDialog title="Change room" onClose={close} size="md">
        {details.error ? <FormAlert error={details.error} /> : <PageSpinner />}
      </DeskDialog>
    );
  }

  const stay = details.data;
  const guest = stay.reservation.leadGuestName;
  const reference = stay.reservation.reference;
  const current = stay.room;
  const line = `${current ? `${Word} ${current.identifier} · ` : ""}${stay.offer.name}`;
  const remaining = stayRange(stay.dates.checkInDate, stay.dates.checkOutDate);
  const backToStay = (
    <button
      type="button"
      onClick={close}
      className={cn(secondaryAction, "mr-auto")}
    >
      Back to stay
    </button>
  );

  const finish = async (identifier: string) => {
    op.settle();
    await refresh();
    toast({ title: `Guest moved to ${Word} ${identifier}.` });
    onClose();
  };

  const submit = (spaceId: string, identifier: string) =>
    change.mutate(spaceId, {
      onSuccess: () => finish(identifier),
      onError: async (error) => {
        op.settle(error);
        if (isUncertain(error)) {
          setStep({ kind: "interrupted", identifier });
          return;
        }
        if (!isApiError(error)) return;
        if (error.code === "HMS_FD_005") {
          await candidates.refetch();
          setStep({ kind: "not-eligible", identifier, message: error.message });
          return;
        }
        if (error.status === 409 || error.code === "HMS_FD_008") {
          await refresh();
          setStep({ kind: "blocked", message: error.message });
        }
      },
    });

  const runStatus = (identifier: string) =>
    statusCheck.mutate(op.current(), {
      onSuccess: async (result: OperationStatus) => {
        if (result.status === "SUCCEEDED") await finish(identifier);
        else if (result.status === "FAILED") {
          op.settle(new Error());
          setStep({
            kind: "not-completed",
            identifier,
            message: result.failure?.message ?? null,
          });
        } else setStep({ kind: "unconfirmed", identifier });
      },
    });

  if (step.kind === "choose") {
    if (candidates.error || !candidates.data) {
      return (
        <DeskDialog
          title="Change room"
          subtitle="Step 1 of 2 · Choose an eligible replacement room."
          onClose={close}
          size="lg"
        >
          {candidates.error ? (
            <FormAlert error={candidates.error} />
          ) : (
            <PageSpinner />
          )}
        </DeskDialog>
      );
    }
    const options = candidates.data.rooms.filter(
      (room) => room.spaceId !== candidates.data.currentSpaceId,
    );
    const eligible = options.filter((room) => room.eligible);
    if (eligible.length === 0) {
      return (
        <DeskDialog
          title={`No eligible ${shortlet ? "units" : "rooms"} available`}
          subtitle="A room change cannot be completed for the remaining stay."
          onClose={close}
          size="md"
          footer={
            <button type="button" onClick={close} className={primaryAction}>
              Back to stay
            </button>
          }
        >
          <StayBox guest={guest} reference={reference} line={line} />
          <Facts
            className="mt-3"
            rows={[
              [
                "Current assignment",
                current
                  ? `${Word} ${current.identifier} · ${stay.offer.name}`
                  : stay.offer.name,
              ],
              ["Remaining stay", remaining],
            ]}
          />
          {options.length > 0 ? (
            <Facts
              className="mt-3"
              rows={options.map((room) => [
                `${Word} ${room.identifier}`,
                room.reason ?? "—",
              ])}
            />
          ) : null}
          <Note tone="info" title="No changes made" className="mt-3">
            Return to the stay or retry when another{" "}
            {shortlet ? "unit" : "room"} becomes Ready.
          </Note>
        </DeskDialog>
      );
    }
    const choice = selected || eligible[0]?.spaceId || "";
    const query = search.trim().toLowerCase();
    const visible = options.filter((room) =>
      room.identifier.toLowerCase().includes(query),
    );
    return (
      <DeskDialog
        title="Change room"
        subtitle="Step 1 of 2 · Choose an eligible replacement room."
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
                const room = options.find((item) => item.spaceId === choice);
                if (!room) return;
                setConfirmed(false);
                change.reset();
                setStep({
                  kind: "confirm",
                  spaceId: room.spaceId,
                  identifier: room.identifier,
                });
              }}
              className={cn(primaryAction, "min-w-[110px]")}
            >
              Continue
            </button>
          </>
        }
      >
        <StayBox guest={guest} reference={reference} line={line} />
        <Facts
          className="mt-3"
          rows={[
            [
              `Current physical ${Word.toLowerCase()}`,
              current ? `${Word} ${current.identifier}` : "—",
            ],
            ["Stay", remaining],
            [`Booked ${Word.toLowerCase()} type`, stay.offer.name],
          ]}
        />
        <h3 className="mt-4 text-[15px] font-bold text-ink">
          Choose a replacement {Word.toLowerCase()}
        </h3>
        <label
          htmlFor="change-room-search"
          className="mt-2 block text-xs font-semibold text-ink"
        >
          Search {Word.toLowerCase()} number
        </label>
        <input
          id="change-room-search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={`Search ${shortlet ? "units" : "rooms"}`}
          className={cn(fieldClasses, "mt-1.5")}
        />
        <div
          role="radiogroup"
          aria-label={`Replacement ${Word.toLowerCase()}`}
          className="mt-3 overflow-x-auto rounded-lg border border-line"
        >
          <table className="w-full min-w-[460px] border-collapse text-left text-xs">
            <thead>
              <tr className="bg-[#eef1f5] text-ink-muted">
                <th scope="col" className="w-10 px-3 py-2">
                  <span className="sr-only">Select</span>
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  {Word}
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
              {visible.map((room) => {
                const active = choice === room.spaceId;
                return (
                  <tr
                    key={room.spaceId}
                    className={cn(
                      "border-t border-line",
                      active && "bg-brand-50/70",
                    )}
                  >
                    <td className="px-3 py-2.5">
                      <input
                        type="radio"
                        name="replacement-room"
                        aria-label={`${Word} ${room.identifier}`}
                        disabled={!room.eligible}
                        checked={active}
                        onChange={() => setSelected(room.spaceId)}
                        className="size-4 accent-brand-500 disabled:opacity-40"
                      />
                    </td>
                    <td
                      className={cn(
                        "px-3 py-2.5 text-[13px] font-semibold",
                        room.eligible ? "text-ink" : "text-ink-muted",
                      )}
                    >
                      {Word} {room.identifier}
                    </td>
                    <td className="px-3 py-2.5">
                      {room.eligible ? (
                        <span className="text-[13px] font-semibold text-[#167a3e]">
                          Available
                        </span>
                      ) : (
                        <span className="text-xs text-ink-muted">
                          {room.reason ?? "Not eligible"}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <HousekeepingTag
                        state={room.condition}
                        label={room.conditionLabel}
                      />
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
                    No {shortlet ? "units" : "rooms"} match “{search.trim()}”.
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
    const departure = fullDay(stay.dates.checkOutDate);
    const valid =
      reason.trim() !== "" &&
      (!noteRequired || note.trim() !== "") &&
      confirmed &&
      can("frontdesk.write");
    return (
      <DeskDialog
        title="Confirm room change"
        subtitle="Step 2 of 2 · Review physical room assignment and handover."
        onClose={close}
        size="lg"
        busy={busy}
        footer={
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setSelected(step.spaceId);
                setStep({ kind: "choose" });
              }}
              className={cn(secondaryAction, "mr-auto min-w-[88px]")}
            >
              Back
            </button>
            <button
              type="button"
              disabled={!valid || busy}
              aria-busy={change.isPending || undefined}
              onClick={() => submit(step.spaceId, step.identifier)}
              className={cn(primaryAction, "min-w-[170px]")}
            >
              {change.isPending ? <Spinner /> : "Confirm room change"}
            </button>
          </>
        }
      >
        <StayBox guest={guest} reference={reference} line={line} />
        <FormAlert error={change.error} className="mt-3" />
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
                  `Current ${Word.toLowerCase()}`,
                  current ? `${Word} ${current.identifier}` : "—",
                  <span key="p" className="font-semibold text-brand-500">
                    {Word} {step.identifier}
                  </span>,
                ],
                [
                  `Booked ${Word.toLowerCase()} type`,
                  stay.offer.name,
                  stay.offer.name,
                ],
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
        <OptionSelect
          group="frontDesk.roomChangeReasons"
          id="change-room-reason"
          required
          value={reason}
          onChange={setReason}
          placeholder="Select a reason"
          className={cn(fieldClasses, "mt-1.5")}
        />
        {fieldError(change.error, "reason") ? (
          <p role="alert" className="mt-1 text-xs text-danger">
            {fieldError(change.error, "reason")}
          </p>
        ) : null}
        {noteRequired ? (
          <>
            <label
              htmlFor="change-room-note"
              className="mt-3 block text-xs font-semibold text-ink"
            >
              Note *
            </label>
            <textarea
              id="change-room-note"
              required
              rows={2}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Add details"
              className={cn(fieldClasses, "mt-1.5 h-auto py-2")}
            />
            {fieldError(change.error, "note") ? (
              <p role="alert" className="mt-1 text-xs text-danger">
                {fieldError(change.error, "note")}
              </p>
            ) : null}
          </>
        ) : null}
        <h3 className="mt-4 text-[15px] font-bold text-ink">{Word} handover</h3>
        <div className="mt-2 overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[440px] border-collapse text-left text-xs">
            <thead>
              <tr className="bg-[#eef1f5] text-ink-muted">
                {[Word, "Occupancy after change", "Housekeeping"].map(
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
              {current ? (
                <tr className="border-t border-line">
                  <td className="px-3 py-2.5 text-[13px] font-semibold text-ink">
                    {Word} {current.identifier}
                  </td>
                  <td className="px-3 py-2.5">
                    <TinyPill tone="gray">Vacant</TinyPill>
                  </td>
                  <td className="px-3 py-2.5">
                    <TinyPill tone="amber">Dirty</TinyPill>
                  </td>
                </tr>
              ) : null}
              <tr className="border-t border-line">
                <td className="px-3 py-2.5 text-[13px] font-semibold text-ink">
                  {Word} {step.identifier}
                </td>
                <td className="px-3 py-2.5">
                  <TinyPill tone="blue">Occupied</TinyPill>
                </td>
                <td className="px-3 py-2.5">
                  <TinyPill tone="green">Ready</TinyPill>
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
          The old room enters the Cleaning Queue and Housekeeping is notified.
          The room assignment changes only after confirmation.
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
    return (
      <DeskDialog
        title={`Selected ${Word.toLowerCase()} no longer eligible`}
        subtitle={`${Word} ${step.identifier} cannot be assigned now.`}
        onClose={close}
        size="md"
        footer={
          <>
            {backToStay}
            <button
              type="button"
              onClick={() => {
                setSelected("");
                setStep({ kind: "choose" });
              }}
              className={primaryAction}
            >
              Choose another {Word.toLowerCase()}
            </button>
          </>
        }
      >
        <StayBox guest={guest} reference={reference} line={line} />
        <Note
          tone="warning"
          title="No room change was applied"
          className="mt-3"
        >
          {step.message}
        </Note>
      </DeskDialog>
    );
  }

  if (step.kind === "blocked") {
    return (
      <DeskDialog
        title="Room change cannot continue"
        subtitle={`${guest} · ${reference}`}
        onClose={close}
        size="md"
        footer={
          <button type="button" onClick={close} className={primaryAction}>
            Back to stay
          </button>
        }
      >
        <Note tone="warning">{step.message}</Note>
      </DeskDialog>
    );
  }

  if (step.kind === "interrupted" || step.kind === "unconfirmed") {
    const first = step.kind === "interrupted";
    return (
      <DeskDialog
        title={
          first
            ? "Unable to confirm room change"
            : "Room change still unconfirmed"
        }
        subtitle={`${guest} · ${reference}`}
        onClose={close}
        size="md"
        busy={busy}
        footer={
          <>
            {backToStay}
            <button
              type="button"
              disabled={busy}
              aria-busy={statusCheck.isPending || undefined}
              onClick={() => runStatus(step.identifier)}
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
        <FormAlert error={statusCheck.error ?? change.error} />
        <Note
          tone="warning"
          title={
            first ? "Room change status unconfirmed" : "Unable to verify result"
          }
          className="mt-3"
        >
          {first
            ? "We could not confirm whether the attempted transfer was saved. Check status before another room change."
            : "Do not submit another change until the result is known."}
        </Note>
        <Facts
          className="mt-3"
          rows={[
            [
              "Last confirmed room",
              current ? `${Word} ${current.identifier}` : "—",
            ],
            ["Requested room", `${Word} ${step.identifier}`],
            [
              "Operation status",
              <span key="s" className="text-[#d27b14]">
                Unconfirmed
              </span>,
            ],
          ]}
        />
      </DeskDialog>
    );
  }

  return (
    <DeskDialog
      title="Room change not completed"
      subtitle={`${guest} · ${reference}`}
      onClose={close}
      size="md"
      footer={
        <>
          {backToStay}
          <button
            type="button"
            onClick={() => setStep({ kind: "choose" })}
            className={primaryAction}
          >
            Review room change
          </button>
        </>
      }
    >
      <Note tone="info" title="No change was committed">
        {step.message ??
          `${current ? `${Word} ${current.identifier}` : "The current room"} remains assigned.`}
      </Note>
      <Facts
        className="mt-3"
        rows={[
          ["Requested room", `${Word} ${step.identifier}`],
          ["Operation status", "Not completed"],
        ]}
      />
    </DeskDialog>
  );
}
