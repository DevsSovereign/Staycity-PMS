"use client";

import { useId, useState, type ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  BedDouble,
  Building2,
  BrushCleaning,
  Calendar,
  CalendarClock,
  CircleCheck,
  Info,
  ShieldAlert,
  TriangleAlert,
  Wrench,
} from "lucide-react";
import { DateField } from "@/components/reservations/new/date-field";
import { FormAlert } from "@/components/ui/form-alert";
import {
  OptionSelect,
  useOptionRequiresNote,
} from "@/components/ui/option-select";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalFieldClasses,
  modalLabelClasses,
} from "@/components/ui/modal";
import { SelectMenu } from "@/components/ui/select-menu";
import { isApiError } from "@/lib/api/errors";
import type { IssueRecord, RosterMember } from "@/lib/api/operations";
import { formatDay, statusLabels } from "@/lib/maintenance/model";
import { cn } from "@/lib/utils/cn";
import {
  addDays,
  formatDayDate,
  parseDateKey,
  toDateKey,
} from "@/lib/utils/dates";
import { ChoiceCard } from "../choice-card";
import { StatusPill } from "../maintenance-parts";
import { EvidenceField, type EvidenceFile } from "../report/evidence-field";
import {
  BlockPill,
  DirtyPill,
  InfoBox,
  Transition,
  pillBase,
} from "./details-parts";

const body = "border-t border-line pt-4";
const lead = "text-[13px] font-bold text-ink";
const textareaClasses = cn(modalFieldClasses, "h-auto resize-y py-2.5");
const iconTile =
  "flex size-9 items-center justify-center rounded-lg bg-surface/80";

function Required() {
  return <span className="text-danger">*</span>;
}

function NoteField({
  label,
  required,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={modalLabelClasses}>
        {label}{" "}
        {required ? (
          <Required />
        ) : (
          <span className="font-normal text-ink-muted">(optional)</span>
        )}
      </label>
      <textarea
        id={id}
        rows={3}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={textareaClasses}
      />
    </div>
  );
}

function useAction<T>(action: (value: T) => Promise<unknown>) {
  return useMutation({ mutationFn: action });
}

export function issueSubtitle(issue: IssueRecord) {
  return [issue.reference, issue.title, issue.location]
    .filter(Boolean)
    .join(" · ");
}

function conflictsOf(error: unknown) {
  if (!isApiError(error) || error.status !== 409) return null;
  const messages = error.details.map((detail) => detail.message);
  return messages.length ? messages : [error.message].filter(Boolean);
}

type BaseProps = {
  detail: IssueRecord;
  onClose: () => void;
};

export function StartWorkModal({
  detail,
  technicians,
  onClose,
  onConfirm,
}: BaseProps & {
  technicians: RosterMember[];
  onConfirm: (value: { technician: string; note: string }) => Promise<unknown>;
}) {
  const [technician, setTechnician] = useState(detail.technicianId ?? "");
  const [note, setNote] = useState("");
  const action = useAction(onConfirm);
  const pending = action.isPending;
  const block = detail.block?.status;
  const impact =
    detail.locationType !== "SPACE"
      ? "Room availability will not change."
      : block === "ACTIVE"
        ? `${detail.location} will remain blocked during maintenance.`
        : block === "SCHEDULED"
          ? `${detail.location} has a scheduled maintenance block.`
          : `${detail.location} will remain available during maintenance.`;

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      title="Start maintenance work"
      description={issueSubtitle(detail)}
    >
      <div className={cn(body, "flex flex-col gap-4")}>
        <p className={lead}>
          Confirm that maintenance work has started on this issue.
        </p>
        <InfoBox tone="info">
          <Transition
            from={<StatusPill value="REPORTED" />}
            to={<StatusPill value="IN_PROGRESS" />}
          />
          <p className="mt-2">{impact}</p>
        </InfoBox>
        <div className="grid items-center gap-2 sm:grid-cols-[150px_minmax(0,1fr)]">
          <p className="text-[13px] font-semibold text-ink">
            Assigned technician
          </p>
          <SelectMenu
            label="Assigned technician"
            value={technician}
            onChange={setTechnician}
            options={technicians.map((item) => ({
              value: item.staffIdentityId,
              label: item.fullName,
            }))}
            placeholder="Select technician"
            className="[&>button]:h-10"
          />
        </div>
        <NoteField
          label="Work note"
          value={note}
          onChange={setNote}
          placeholder="Add a note about the work being started..."
        />
        <FormAlert error={action.error} />
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton
          pending={pending}
          disabled={!technician}
          onClick={() => action.mutate({ technician, note: note.trim() })}
        >
          Start work
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

export function ProgressNoteModal({
  detail,
  onClose,
  onConfirm,
}: BaseProps & { onConfirm: (note: string) => Promise<unknown> }) {
  const [note, setNote] = useState("");
  const action = useAction(onConfirm);
  const pending = action.isPending;

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      title="Add progress note"
      description={issueSubtitle(detail)}
    >
      <div className={cn(body, "flex flex-col gap-4")}>
        <p className="text-[13px] text-ink">
          Record an update on the work being carried out.
        </p>
        <NoteField
          label="Progress note"
          required
          value={note}
          onChange={setNote}
          placeholder="Describe the progress made"
        />
        <InfoBox
          tone="info"
          icon={<Info className="size-4 text-brand-500" strokeWidth={1.75} />}
        >
          <span className="text-ink">
            The issue will remain{" "}
            {detail.statusLabel || statusLabels[detail.status]}.
          </span>
        </InfoBox>
        <FormAlert error={action.error} />
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton
          pending={pending}
          disabled={!note.trim()}
          onClick={() => action.mutate(note.trim())}
        >
          Save note
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

function HandoffBox({ location, final }: { location: string; final: string }) {
  return (
    <InfoBox
      tone="success"
      icon={
        <span className={iconTile}>
          <BrushCleaning className="size-5 text-success" strokeWidth={1.5} />
        </span>
      }
      title="Housekeeping handoff"
    >
      {final} {location} will be returned to Housekeeping as <DirtyPill />
    </InfoBox>
  );
}

function RemainBlockedBox({ location }: { location: string }) {
  return (
    <InfoBox
      tone="warning"
      icon={
        <TriangleAlert className="size-5 text-[#dd900d]" strokeWidth={1.75} />
      }
      title="Room will remain blocked"
    >
      Another active maintenance block remains on {location}. Only the block
      linked to this issue will be released.
    </InfoBox>
  );
}

export function ResolveModal({
  detail,
  otherBlocks,
  onClose,
  onConfirm,
}: BaseProps & {
  otherBlocks: number;
  onConfirm: (value: {
    note: string;
    evidence: EvidenceFile[];
  }) => Promise<unknown>;
}) {
  const [note, setNote] = useState("");
  const [files, setFiles] = useState<EvidenceFile[]>([]);
  const action = useAction(onConfirm);
  const pending = action.isPending;
  const block = detail.block?.status;
  const location = detail.location;

  let impact: ReactNode;
  if (detail.locationType !== "SPACE") {
    impact = (
      <InfoBox
        tone="info"
        icon={
          <span className={iconTile}>
            <Building2 className="size-5 text-brand-500" strokeWidth={1.5} />
          </span>
        }
        title="Facility issue"
      >
        Resolving this issue will not change any room availability or
        housekeeping condition.
      </InfoBox>
    );
  } else if (block === "ACTIVE" && otherBlocks > 0) {
    impact = (
      <>
        <RemainBlockedBox location={location} />
        <p className="text-xs text-ink-muted">
          Housekeeping handoff will occur after the final maintenance block is
          cleared.
        </p>
      </>
    );
  } else if (block === "ACTIVE") {
    impact = (
      <InfoBox
        tone="success"
        icon={
          <span className={iconTile}>
            <BrushCleaning className="size-5 text-success" strokeWidth={1.5} />
          </span>
        }
        title="Housekeeping handoff"
        aside={<DirtyPill />}
      >
        The maintenance block will be released and {location} will be returned
        to Housekeeping as Dirty.
      </InfoBox>
    );
  } else if (block === "SCHEDULED") {
    impact = (
      <InfoBox
        tone="info"
        icon={
          <span className={iconTile}>
            <CalendarClock
              className="size-5 text-brand-500"
              strokeWidth={1.5}
            />
          </span>
        }
        title="Scheduled block will be cancelled"
      >
        The scheduled maintenance block on {location} will be cancelled. Its
        housekeeping condition will remain unchanged.
      </InfoBox>
    );
  } else {
    impact = (
      <InfoBox
        tone="info"
        icon={
          <span className={iconTile}>
            <Wrench className="size-5 text-brand-500" strokeWidth={1.5} />
          </span>
        }
        title="No maintenance block"
      >
        {location} has no block linked to this issue. Its housekeeping condition
        will remain unchanged.
      </InfoBox>
    );
  }

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      size="lg"
      title="Resolve maintenance issue"
      description={issueSubtitle(detail)}
    >
      <div className={cn(body, "flex flex-col gap-4")}>
        <p className={lead}>
          Confirm that the maintenance issue has been fixed.
        </p>
        <InfoBox tone="info" className="justify-center">
          <Transition
            from={
              <StatusPill value={detail.status} label={detail.statusLabel} />
            }
            to={<StatusPill value="RESOLVED" />}
          />
        </InfoBox>
        <NoteField
          label="Resolution note"
          required
          value={note}
          onChange={setNote}
          placeholder="Describe how the issue was fixed"
        />
        <div>
          <p className={modalLabelClasses}>
            Resolution evidence{" "}
            <span className="font-normal text-ink-muted">(optional)</span>
          </p>
          <EvidenceField files={files} onChange={setFiles} compact />
        </div>
        {impact}
        <FormAlert error={action.error} />
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton
          pending={pending}
          disabled={!note.trim()}
          className="sm:min-w-[140px]"
          onClick={() => action.mutate({ note: note.trim(), evidence: files })}
        >
          <CircleCheck className="size-4" strokeWidth={2} />
          Resolve issue
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

export function ReleaseBlockModal({
  detail,
  otherBlocks,
  onClose,
  onConfirm,
}: BaseProps & {
  otherBlocks: number;
  onConfirm: (reason: string) => Promise<unknown>;
}) {
  const [reason, setReason] = useState("");
  const action = useAction(onConfirm);
  const pending = action.isPending;
  const scheduled = detail.block?.status === "SCHEDULED";
  const location = detail.location;

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      title={scheduled ? "Cancel scheduled block" : "Release maintenance block"}
      description={issueSubtitle(detail)}
    >
      <div className={cn(body, "flex flex-col gap-4")}>
        <p className={lead}>
          {scheduled
            ? `Confirm that ${location} no longer needs to be blocked on the scheduled dates.`
            : `Confirm that this issue no longer requires ${location} to be blocked.`}
        </p>
        <InfoBox tone={scheduled ? "info" : "danger"} title="Maintenance block">
          <Transition
            from={<BlockPill status={scheduled ? "SCHEDULED" : "ACTIVE"} />}
            to={
              scheduled ? (
                <span className={cn(pillBase, "bg-[#f2f4f7] text-ink-muted")}>
                  Cancelled
                </span>
              ) : (
                <BlockPill status="RELEASED" />
              )
            }
          />
          <p className="mt-2">
            The issue will remain{" "}
            {detail.statusLabel || statusLabels[detail.status]}.
          </p>
        </InfoBox>
        <NoteField
          label={scheduled ? "Reason for cancelling" : "Reason for release"}
          required
          value={reason}
          onChange={setReason}
          placeholder="Explain why the block is no longer needed"
        />
        {scheduled ? null : otherBlocks > 0 ? (
          <RemainBlockedBox location={location} />
        ) : (
          <HandoffBox
            location={location}
            final="The final active maintenance block will be released."
          />
        )}
        <FormAlert error={action.error} />
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          {scheduled ? "Keep block" : "Cancel"}
        </ModalButton>
        <ModalButton
          pending={pending}
          disabled={!reason.trim()}
          className="sm:min-w-[124px]"
          onClick={() => action.mutate(reason.trim())}
        >
          {scheduled ? "Cancel block" : "Release block"}
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

function ConflictContent({
  conflicts,
  onChangeDates,
}: {
  conflicts: string[];
  onChangeDates: () => void;
}) {
  return (
    <>
      <div className={cn(body, "flex flex-col gap-4")}>
        <InfoBox
          tone="warning"
          icon={
            <TriangleAlert
              className="size-4 text-[#dd900d]"
              strokeWidth={1.75}
            />
          }
        >
          <ul className="flex flex-col gap-1 text-[13px] text-ink">
            {conflicts.map((conflict) => (
              <li key={conflict}>{conflict}</li>
            ))}
          </ul>
        </InfoBox>
        <p className="text-[13px] text-ink-muted">
          Existing reservations will not be cancelled or changed.
        </p>
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onChangeDates}>
          Change dates
        </ModalButton>
      </ModalFooter>
    </>
  );
}

function conflictProps(detail: IssueRecord) {
  return {
    title: "Reservation conflict detected",
    description: [detail.location, detail.roomType].filter(Boolean).join(" · "),
  };
}

export function ExtendBlockModal({
  detail,
  onClose,
  onConfirm,
}: BaseProps & {
  onConfirm: (value: { end: string; reason: string }) => Promise<unknown>;
}) {
  const block = detail.block;
  const currentEnd = parseDateKey(
    block?.expectedEndDate ?? block?.startDate ?? toDateKey(new Date()),
  );
  const [end, setEnd] = useState(() => addDays(currentEnd, 3));
  const [reason, setReason] = useState("");
  const action = useAction(onConfirm);
  const pending = action.isPending;
  const conflict = conflictsOf(action.error);
  const scheduled = block?.status === "SCHEDULED";

  const header = conflict
    ? conflictProps(detail)
    : { title: "Extend maintenance block", description: issueSubtitle(detail) };

  return (
    <Modal onClose={onClose} busy={pending} {...header}>
      {conflict ? (
        <ConflictContent
          conflicts={conflict}
          onChangeDates={() => action.reset()}
        />
      ) : (
        <>
          <div className={cn(body, "flex flex-col gap-4")}>
            <InfoBox
              tone={scheduled ? "info" : "danger"}
              title={
                <>
                  {scheduled
                    ? "Scheduled maintenance block"
                    : "Active maintenance block"}
                  <span className="ml-auto">
                    <BlockPill status={block?.status ?? "ACTIVE"} />
                  </span>
                </>
              }
            >
              <div className="mt-2 grid grid-cols-2 divide-x divide-[#f6c9c7]">
                {[
                  ["Block starts", block?.startDate],
                  ["Current expected end", block?.expectedEndDate],
                ].map(([label, value], index) => (
                  <div
                    key={label}
                    className={cn("flex gap-2", index ? "pl-3" : "pr-3")}
                  >
                    <Calendar
                      className="mt-0.5 size-4 shrink-0"
                      strokeWidth={1.75}
                    />
                    <div>
                      <p>{label}</p>
                      <p className="mt-0.5 text-[13px] font-semibold text-ink">
                        {value ? formatDay(value) : "—"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </InfoBox>
            <DateField
              label="New expected end"
              required
              value={end}
              onChange={setEnd}
              minDate={addDays(currentEnd, 1)}
              floating
              className="sm:w-full"
            />
            <NoteField
              label="Reason for extension"
              required
              value={reason}
              onChange={setReason}
              placeholder="Explain why more time is needed"
            />
            <InfoBox
              tone="warning"
              icon={
                <TriangleAlert
                  className="size-4 text-[#dd900d]"
                  strokeWidth={1.75}
                />
              }
              title="Extended availability impact"
            >
              {detail.location} will remain excluded from eligible inventory.
              The additional dates will be checked against existing
              reservations.
            </InfoBox>
            <FormAlert error={action.error} />
          </div>
          <ModalFooter>
            <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
              Cancel
            </ModalButton>
            <ModalButton
              pending={pending}
              disabled={!reason.trim()}
              className="sm:min-w-[124px]"
              onClick={() =>
                action.mutate({ end: toDateKey(end), reason: reason.trim() })
              }
            >
              Extend block
            </ModalButton>
          </ModalFooter>
        </>
      )}
    </Modal>
  );
}

export type BlockDraft = {
  mode: "now" | "schedule";
  start: string;
  end: string;
  reason: string;
  note: string;
};

export function BlockRoomModal({
  detail,
  today,
  onClose,
  onConfirm,
}: BaseProps & {
  today: Date;
  onConfirm: (value: BlockDraft) => Promise<unknown>;
}) {
  const id = useId();
  const [mode, setMode] = useState<BlockDraft["mode"]>("now");
  const [nowEnd, setNowEnd] = useState(() => addDays(today, 2));
  const [scheduleStart, setScheduleStart] = useState(() => addDays(today, 2));
  const [scheduleEnd, setScheduleEnd] = useState(() => addDays(today, 4));
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const needsNote = useOptionRequiresNote("maintenance.blockReasons", reason);
  const action = useAction(onConfirm);
  const pending = action.isPending;
  const conflict = conflictsOf(action.error);
  const now = mode === "now";
  const start = now ? today : scheduleStart;
  const end = now ? nowEnd : scheduleEnd;
  const location = detail.location;

  const header = conflict
    ? conflictProps(detail)
    : {
        title: now ? "Block room" : "Schedule maintenance block",
        description: issueSubtitle(detail),
      };

  return (
    <Modal onClose={onClose} busy={pending} size="lg" {...header}>
      {conflict ? (
        <ConflictContent
          conflicts={conflict}
          onChangeDates={() => action.reset()}
        />
      ) : (
        <>
          <div className={cn(body, "flex flex-col gap-4")}>
            <p className="text-[13px] text-ink">
              {now
                ? `Choose when ${location} should be removed from eligible inventory.`
                : "Choose the dates during which this room should be unavailable."}
            </p>
            <div className="flex items-center gap-3 rounded-lg bg-[#f2f4f7]/70 px-3.5 py-3">
              <BedDouble
                className="size-5 shrink-0 text-ink-muted"
                strokeWidth={1.5}
              />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-bold text-ink">{location}</p>
                <p className="text-xs text-ink-muted">
                  {[
                    detail.roomType,
                    detail.floor ? `Floor ${detail.floor}` : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            </div>
            <div
              role="radiogroup"
              aria-label="Block timing"
              className="grid grid-cols-2 gap-3"
            >
              <ChoiceCard
                name={`${id}-mode`}
                checked={now}
                onChange={() => setMode("now")}
                title="Block now"
              />
              <ChoiceCard
                name={`${id}-mode`}
                checked={!now}
                onChange={() => setMode("schedule")}
                title="Schedule block"
              />
            </div>
            <div>
              <div className="grid gap-3 sm:grid-cols-2">
                {now ? (
                  <div>
                    <p className={modalLabelClasses}>
                      Block starts <Required />
                    </p>
                    <p
                      aria-label={`Block starts: ${formatDayDate(today)}`}
                      className="flex h-10 items-center gap-2 rounded-lg border border-line bg-[#f2f4f7]/60 px-3 text-[13px] font-semibold text-ink"
                    >
                      <Calendar
                        className="size-4 text-ink-muted"
                        strokeWidth={1.75}
                      />
                      {formatDay(toDateKey(today))}
                    </p>
                  </div>
                ) : (
                  <DateField
                    label="Block starts"
                    required
                    value={scheduleStart}
                    onChange={(date) => {
                      setScheduleStart(date);
                      if (scheduleEnd < date) setScheduleEnd(date);
                    }}
                    minDate={addDays(today, 1)}
                    floating
                    className="sm:w-full"
                  />
                )}
                <DateField
                  label="Expected block end"
                  required
                  value={end}
                  onChange={now ? setNowEnd : setScheduleEnd}
                  minDate={start}
                  floating
                  className="sm:w-full"
                />
              </div>
              <p className="mt-1.5 text-xs text-ink-muted">
                {now
                  ? "Expected end is for planning. An active block remains in place until released."
                  : "The block will activate on its start date."}
              </p>
            </div>
            <div>
              <label htmlFor={`${id}-reason`} className={modalLabelClasses}>
                Block reason <Required />
              </label>
              <OptionSelect
                group="maintenance.blockReasons"
                id={`${id}-reason`}
                value={reason}
                onChange={setReason}
                placeholder="Select a block reason"
                className={modalFieldClasses}
              />
            </div>
            {needsNote ? (
              <NoteField
                label="Block note"
                required
                value={note}
                onChange={setNote}
                placeholder="Add a note about this block"
              />
            ) : null}
            {now ? (
              <InfoBox
                tone="warning"
                icon={
                  <ShieldAlert
                    className="size-5 text-[#dd900d]"
                    strokeWidth={1.75}
                  />
                }
                title="Room availability will be affected"
              >
                {location} will be removed from eligible inventory from today.
                Existing reservations will be checked before confirmation.
              </InfoBox>
            ) : (
              <InfoBox
                tone="info"
                icon={
                  <CalendarClock
                    className="size-6 text-brand-500"
                    strokeWidth={1.5}
                  />
                }
                title="Scheduled availability change"
              >
                {location} will be excluded from eligible inventory for the
                scheduled dates. Existing reservation commitments will be
                checked before confirmation.
              </InfoBox>
            )}
            <FormAlert error={action.error} />
          </div>
          <ModalFooter>
            <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
              Cancel
            </ModalButton>
            <ModalButton
              pending={pending}
              disabled={!reason.trim() || (needsNote && !note.trim())}
              className="sm:min-w-[128px]"
              onClick={() =>
                action.mutate({
                  mode,
                  start: toDateKey(start),
                  end: toDateKey(end),
                  reason: reason.trim(),
                  note: needsNote ? note.trim() : "",
                })
              }
            >
              {now ? "Block room" : "Schedule block"}
            </ModalButton>
          </ModalFooter>
        </>
      )}
    </Modal>
  );
}
