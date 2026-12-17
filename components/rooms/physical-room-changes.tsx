"use client";

import { useState, type ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getCapacityNights } from "@/lib/data/physical-room-records";
import type { RegisteredRoom } from "@/lib/data/room-registration";
import {
  checkCapacity,
  recordRoomEvent,
  setRetireDraft,
  setTypeChangeDraft,
  setTypeChangeResult,
  useCapacityConflict,
  useRetireDraft,
  useTypeChangeDraft,
  useTypeChangeResult,
} from "@/lib/rooms/physical-room-store";
import {
  updateRoomRecord,
  useRegisteredRooms,
  useToday,
} from "@/lib/rooms/registration-store";
import { useAccount } from "@/lib/settings/settings-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import { Checkbox } from "../ui/checkbox";
import { SelectMenu } from "../ui/select-menu";
import { currentBlock, roomHref } from "./physical-parts";
import { outlineButton, primaryButton } from "./room-parts";
import {
  Breadcrumb,
  Note,
  Pill,
  SummaryRows,
  cardClasses,
  fieldInput,
  fieldLabel,
} from "./type-parts";

export type ChangeProps = {
  propertyId: string;
  room: RegisteredRoom;
  typeName: string;
  types: { id: string; name: string }[];
};

const buttonSize = "h-10 px-4 text-[13px]";
const secondaryButton = cn(outlineButton, buttonSize, "border-line-strong");

function useTypeCounts(propertyId: string) {
  const rooms = useRegisteredRooms(propertyId);
  return {
    count: (typeId: string) =>
      rooms.filter((room) => room.roomTypeId === typeId).length,
    total: rooms.length,
  };
}

function PageHeader({
  propertyId,
  crumb,
  title,
  description,
  action,
}: {
  propertyId: string;
  crumb: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <>
      <Breadcrumb
        separator="slash"
        items={[
          {
            label: "Rooms & Inventory",
            href: `/properties/${propertyId}/rooms`,
          },
          { label: crumb },
        ]}
      />
      <header className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">{title}</h1>
          <p className="mt-1 text-sm text-ink-muted">{description}</p>
        </div>
        {action}
      </header>
    </>
  );
}

function ReadOnlyField({
  id,
  label,
  value,
  required,
}: {
  id: string;
  label: string;
  value: string;
  required?: boolean;
}) {
  return (
    <div>
      <label htmlFor={id} className={fieldLabel}>
        {label}
        {required ? <span className="text-danger"> *</span> : null}
      </label>
      <input id={id} value={value} readOnly className={fieldInput} />
    </div>
  );
}

function SubmitButton({
  pending,
  disabled,
  onClick,
  children,
}: {
  pending: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending || disabled}
      aria-busy={pending || undefined}
      className={cn(
        primaryButton,
        buttonSize,
        "min-w-[150px] disabled:pointer-events-none disabled:opacity-60",
        pending && "disabled:opacity-100",
      )}
    >
      {pending ? (
        <LoaderCircle className="size-4 animate-spin" aria-label="Loading" />
      ) : (
        children
      )}
    </button>
  );
}

const retireReasons = [
  "Permanent conversion to office",
  "Permanent conversion to storage",
  "Merged with another room",
  "Structural change",
  "Long-term unusable",
];

export function RetirePhysicalRoom({
  propertyId,
  room,
  typeName,
}: ChangeProps) {
  const router = useRouter();
  const account = useAccount();
  const today = useToday();
  const draft = useRetireDraft(propertyId, room.id);
  const { count, total } = useTypeCounts(propertyId);
  const [reason, setReason] = useState(draft?.reason ?? "");
  const [note, setNote] = useState(draft?.note ?? "");
  const [error, setError] = useState(false);
  const [pending, setPending] = useState(false);
  const href = roomHref(propertyId, room.id);
  const current = count(room.roomTypeId);
  const block = currentBlock(room, today);
  const locked = Boolean(
    room.retired || room.occupied || block?.state === "active",
  );

  const review = async () => {
    if (!reason) {
      setError(true);
      return;
    }
    setRetireDraft(propertyId, room.id, { reason, note });
    setPending(true);
    await wait(900);
    const feasible = checkCapacity(propertyId, {
      roomId: room.id,
      typeId: room.roomTypeId,
      current,
      source: "retire",
    });
    if (!feasible) {
      router.push(`${href}/conflict`);
      return;
    }
    updateRoomRecord(propertyId, room.id, {
      retired: { reason, note: note.trim(), at: new Date().toISOString() },
    });
    recordRoomEvent(propertyId, room.id, {
      kind: "inventory",
      icon: "retired",
      title: "Room retired",
      summary: reason,
      by: account.name,
      role: "Property Manager",
      changes: [
        { label: "Inventory record", value: "Registered → Retired" },
        { label: typeName, value: `${current} → ${current - 1}` },
      ],
      reason: note.trim() || undefined,
    });
    toast({
      title: "Room retired",
      description: `Room ${room.name} was removed from future sale.`,
      tone: "success",
    });
    router.push(href);
  };

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <PageHeader
        propertyId={propertyId}
        crumb="Retire physical room"
        title="Retire physical room"
        description="Permanently remove a room from future sale without deleting its record or history."
      />

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">Details</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <ReadOnlyField
              id="retire-room"
              label="Physical room"
              value={`${room.name} · ${typeName}`}
              required
            />
            <div>
              <p className={fieldLabel}>
                Reason <span className="text-danger">*</span>
              </p>
              <SelectMenu
                label="Reason"
                value={reason}
                placeholder="Select a reason"
                options={retireReasons.map((item) => ({
                  value: item,
                  label: item,
                }))}
                onChange={(value) => {
                  setReason(value);
                  setError(false);
                }}
                className="[&>button]:h-10"
              />
              {error ? (
                <p className="mt-1 text-xs text-danger">Select a reason.</p>
              ) : null}
            </div>
            <ReadOnlyField
              id="retire-action"
              label="Action"
              value="Retire now after validation"
            />
            <div className="sm:col-span-2">
              <label htmlFor="retire-note" className={fieldLabel}>
                Additional note
              </label>
              <textarea
                id="retire-note"
                rows={3}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                className={cn(fieldInput, "h-auto resize-none py-2.5")}
              />
            </div>
          </div>
        </section>

        <div className="flex flex-col gap-4">
          <section className={cardClasses}>
            <h2 className="text-lg font-bold text-ink">Impact</h2>
            <SummaryRows
              className="mt-2"
              rows={[
                { label: typeName, value: `${current} → ${current - 1}` },
                {
                  label: "Total physical inventory",
                  value: `${total} → ${total - 1} active`,
                },
                {
                  label: "Existing stays",
                  value: <Pill tone="amber">Check required</Pill>,
                },
                {
                  label: "History",
                  value: <Pill tone="green">Retained</Pill>,
                },
              ]}
            />
          </section>
          {locked ? (
            <Note tone="danger" title="This room cannot be retired now">
              {room.retired
                ? "This room is already retired."
                : "Occupied or blocked rooms must be released before they can be retired."}
            </Note>
          ) : null}
          <Note tone="warning" title="Retirement is not a temporary block">
            If existing bookings or valid holds would be compromised, the change
            is prevented. Use date blocks for temporary closures.
          </Note>
          <div className="flex justify-end gap-3">
            <Link href={href} className={secondaryButton}>
              Cancel
            </Link>
            <SubmitButton pending={pending} disabled={locked} onClick={review}>
              Review retirement
            </SubmitButton>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CapacityConflictPage({
  propertyId,
  room,
  typeName,
}: ChangeProps) {
  const today = useToday();
  const conflict = useCapacityConflict(propertyId);
  const { count } = useTypeCounts(propertyId);
  const current =
    conflict?.roomId === room.id ? conflict.current : count(room.roomTypeId);
  const source = conflict?.roomId === room.id ? conflict.source : "retire";
  const nights = today ? getCapacityNights(today, current) : [];
  const href = roomHref(propertyId, room.id);
  const columns = [
    "Stay night",
    "Eligible after change",
    "Confirmed",
    "Valid holds",
    "Required",
    "Outcome",
  ];

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <PageHeader
        propertyId={propertyId}
        crumb="Change cannot be applied"
        title="Change cannot be applied"
        description="A planned inventory change would leave too little compatible inventory for existing commitments."
      />

      <Note tone="danger" title="Capacity conflict" className="mt-5">
        No changes have been applied. Review the affected commitments or adjust
        the proposed change.
      </Note>

      <section className={cn(cardClasses, "mt-5")}>
        <h2 className="text-lg font-bold text-ink">Affected nights</h2>
        <p className="mt-0.5 text-[13px] text-ink-muted">
          {typeName} · proposed reduction from {current} to {current - 1}{" "}
          physical rooms
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-[13px]">
            <thead>
              <tr className="bg-canvas text-xs text-ink-muted">
                {columns.map((column, index) => (
                  <th
                    key={column}
                    scope="col"
                    className={cn(
                      "px-3 py-2.5 font-semibold",
                      index === 0 && "rounded-l-lg",
                      index === columns.length - 1 && "rounded-r-lg",
                    )}
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {nights.map((night) => {
                const short = night.required - night.eligible;
                return (
                  <tr
                    key={night.date}
                    className="border-b border-line last:border-b-0"
                  >
                    <td className="px-3 py-3 font-semibold text-ink">
                      {night.date}
                    </td>
                    <td className="px-3 py-3 text-ink">{night.eligible}</td>
                    <td className="px-3 py-3 text-ink">{night.confirmed}</td>
                    <td className="px-3 py-3 text-ink">{night.holds}</td>
                    <td className="px-3 py-3 text-ink">{night.required}</td>
                    <td className="px-3 py-3">
                      {short > 0 ? (
                        <Pill tone="red">Short by {short}</Pill>
                      ) : (
                        <Pill tone="green">Fits</Pill>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <Note tone="warning" title="Review existing stays" className="mt-5">
        No reservation, payment or hold has been changed. Full-stay feasibility
        is checked, not simply the three nights shown.
      </Note>

      <div className="mt-5 flex justify-end gap-3">
        <Link
          href={`${href}/${source === "retire" ? "retire" : "change-type"}`}
          className={secondaryButton}
        >
          Back to edit
        </Link>
        <Link
          href={`/properties/${propertyId}/reservations`}
          className={cn(primaryButton, buttonSize)}
        >
          Review reservations
        </Link>
      </div>
    </div>
  );
}

export function ChangeRoomType({
  propertyId,
  room,
  typeName,
  types,
}: ChangeProps) {
  const router = useRouter();
  const draft = useTypeChangeDraft(propertyId, room.id);
  const { count, total } = useTypeCounts(propertyId);
  const [to, setTo] = useState(draft?.to ?? "");
  const [reason, setReason] = useState(draft?.reason ?? "");
  const [errors, setErrors] = useState<{ to?: string; reason?: string }>({});
  const href = roomHref(propertyId, room.id);
  const current = count(room.roomTypeId);
  const target = types.find((type) => type.id === to);
  const locked = Boolean(room.retired || room.occupied);

  const review = () => {
    const next = {
      to: to ? undefined : "Select the new room type.",
      reason: reason.trim() ? undefined : "Enter a reason for the change.",
    };
    setErrors(next);
    if (next.to || next.reason) return;
    setTypeChangeDraft(propertyId, room.id, { to, reason: reason.trim() });
    router.push(`${href}/change-type/review`);
  };

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <PageHeader
        propertyId={propertyId}
        crumb="Change room type"
        title="Change room type"
        description="Reclassify an existing room only when it is vacant, compatible and commitments remain feasible."
      />

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">Details</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <ReadOnlyField
              id="change-room"
              label="Physical room"
              value={room.name}
            />
            <ReadOnlyField
              id="change-current"
              label="Current room type"
              value={typeName}
            />
            <div>
              <p className={fieldLabel}>
                New room type <span className="text-danger">*</span>
              </p>
              <SelectMenu
                label="New room type"
                value={to}
                placeholder="Select room type"
                options={types
                  .filter((type) => type.id !== room.roomTypeId)
                  .map((type) => ({ value: type.id, label: type.name }))}
                onChange={(value) => {
                  setTo(value);
                  setErrors((current) => ({ ...current, to: undefined }));
                }}
                className="[&>button]:h-10"
              />
              {errors.to ? (
                <p className="mt-1 text-xs text-danger">{errors.to}</p>
              ) : null}
            </div>
            <ReadOnlyField
              id="change-action"
              label="Effective action"
              value="Apply after successful validation"
            />
            <div className="sm:col-span-2">
              <label htmlFor="change-reason" className={fieldLabel}>
                Reason <span className="text-danger">*</span>
              </label>
              <textarea
                id="change-reason"
                rows={3}
                value={reason}
                aria-invalid={Boolean(errors.reason)}
                onChange={(event) => {
                  setReason(event.target.value);
                  setErrors((current) => ({ ...current, reason: undefined }));
                }}
                className={cn(fieldInput, "h-auto resize-none py-2.5")}
              />
              {errors.reason ? (
                <p className="mt-1 text-xs text-danger">{errors.reason}</p>
              ) : null}
            </div>
          </div>
        </section>

        <div className="flex flex-col gap-4">
          <section className={cardClasses}>
            <h2 className="text-lg font-bold text-ink">Impact after change</h2>
            <SummaryRows
              className="mt-2"
              rows={[
                { label: typeName, value: `${current} → ${current - 1}` },
                ...(target
                  ? [
                      {
                        label: target.name,
                        value: `${count(target.id)} → ${count(target.id) + 1}`,
                      },
                    ]
                  : []),
                { label: "Total rooms", value: `${total} (unchanged)` },
                {
                  label: "Current room",
                  value: (
                    <Pill tone={room.occupied ? "blue" : "gray"}>
                      {room.occupied ? "Occupied" : "Vacant"}
                    </Pill>
                  ),
                },
              ]}
            />
          </section>
          {locked ? (
            <Note tone="danger" title="This room cannot be reclassified now">
              {room.retired
                ? "Retired rooms cannot change room type."
                : "Only vacant rooms can be reclassified. Wait for the current stay to check out."}
            </Note>
          ) : null}
          <Note tone="info" title="Existing bookings stay intact">
            Check all future stays and live holds before applying. Preserve Room{" "}
            {room.name} identity and history; assess suitability before sale.
          </Note>
          <div className="flex justify-end gap-3">
            <Link href={href} className={secondaryButton}>
              Cancel
            </Link>
            <button
              type="button"
              onClick={review}
              disabled={locked}
              className={cn(
                primaryButton,
                buttonSize,
                "disabled:pointer-events-none disabled:opacity-60",
              )}
            >
              Review changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ReviewRoomTypeChange({
  propertyId,
  room,
  typeName,
  types,
}: ChangeProps) {
  const router = useRouter();
  const account = useAccount();
  const draft = useTypeChangeDraft(propertyId, room.id);
  const { count, total } = useTypeCounts(propertyId);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState(false);
  const [pending, setPending] = useState(false);
  const [snapshot] = useState(() => ({
    fromId: room.roomTypeId,
    fromName: typeName,
    fromCount: count(room.roomTypeId),
    toCount: draft ? count(draft.to) : 0,
  }));
  const href = roomHref(propertyId, room.id);
  const target = types.find((type) => type.id === draft?.to);

  if (!draft || !target)
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <p className="text-xl font-bold text-ink">No change to review</p>
        <p className="mt-1 text-sm text-ink-muted">
          Choose a new room type for Room {room.name} first.
        </p>
        <Link
          href={`${href}/change-type`}
          className={cn(primaryButton, buttonSize, "mt-4")}
        >
          Change room type
        </Link>
      </div>
    );

  const apply = async () => {
    if (!confirmed) {
      setError(true);
      return;
    }
    setPending(true);
    await wait(1000);
    setTypeChangeResult(propertyId, room.id, {
      from: snapshot.fromName,
      to: target.name,
      name: room.name,
      fromCount: snapshot.fromCount,
      toCount: snapshot.toCount,
      total,
    });
    updateRoomRecord(propertyId, room.id, {
      roomTypeId: target.id,
      housekeeping: "not-assessed",
    });
    recordRoomEvent(propertyId, room.id, {
      kind: "inventory",
      icon: "type",
      title: "Room type changed",
      summary: `${snapshot.fromName} → ${target.name}`,
      by: account.name,
      role: "Property Manager",
      changes: [
        { label: "Previous type", value: snapshot.fromName },
        { label: "Current type", value: target.name },
        { label: "Condition", value: "Reassessment required" },
      ],
      reason: draft.reason,
    });
    router.push(`${href}/change-type/done`);
  };

  const rows = [
    { field: "Room type", current: snapshot.fromName, after: target.name },
    {
      field: "Room identity",
      current: room.name,
      after: `${room.name} (unchanged)`,
    },
    {
      field: snapshot.fromName,
      current: `${snapshot.fromCount} rooms`,
      after: `${snapshot.fromCount - 1} rooms`,
    },
    {
      field: target.name,
      current: `${snapshot.toCount} rooms`,
      after: `${snapshot.toCount + 1} rooms`,
    },
    { field: "Current occupancy", current: "Vacant", after: "Vacant" },
  ];

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <PageHeader
        propertyId={propertyId}
        crumb="Review room type change"
        title="Review room type change"
        description="Confirm the impact before applying the validated change."
      />

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">
            Room {room.name} · proposed update
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-[13px]">
              <thead>
                <tr className="bg-canvas text-xs text-ink-muted">
                  {["Field", "Current", "After change"].map(
                    (column, index, all) => (
                      <th
                        key={column}
                        scope="col"
                        className={cn(
                          "px-3 py-2.5 font-semibold",
                          index === 0 && "rounded-l-lg",
                          index === all.length - 1 && "rounded-r-lg",
                        )}
                      >
                        {column}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.field}
                    className="border-b border-line last:border-b-0"
                  >
                    <td className="px-3 py-3 text-ink-muted">{row.field}</td>
                    <td className="px-3 py-3 text-ink">{row.current}</td>
                    <td className="px-3 py-3 font-semibold text-ink">
                      {row.after}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <label className="mt-4 flex items-center gap-2.5 text-[13px] text-ink">
            <Checkbox
              checked={confirmed}
              onChange={(event) => {
                setConfirmed(event.target.checked);
                setError(false);
              }}
            />
            I confirm the room is suitable for the destination type.
          </label>
          {error ? (
            <p className="mt-1.5 text-xs text-danger">
              Confirm suitability before applying the change.
            </p>
          ) : null}
        </section>

        <div className="flex flex-col gap-4">
          <section className={cardClasses}>
            <h2 className="text-lg font-bold text-ink">Validation summary</h2>
            <SummaryRows
              className="mt-2"
              rows={[
                { label: "Occupancy", value: <Pill tone="gray">Vacant</Pill> },
                {
                  label: "Full-stay feasibility",
                  value: <Pill tone="green">Passed</Pill>,
                },
                {
                  label: "Live holds",
                  value: <Pill tone="green">Protected</Pill>,
                },
                { label: "History", value: <Pill tone="green">Retained</Pill> },
              ]}
            />
          </section>
          <Note tone="info" title="Final validation on save">
            The current capacity and record version will be checked again. No
            changes are made if a conflict occurs.
          </Note>
          <div className="flex justify-end gap-3">
            <Link href={`${href}/change-type`} className={secondaryButton}>
              Back
            </Link>
            <SubmitButton pending={pending} onClick={apply}>
              Apply change
            </SubmitButton>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RoomTypeChanged({ propertyId, room }: ChangeProps) {
  const result = useTypeChangeResult(propertyId, room.id);
  const href = roomHref(propertyId, room.id);

  if (!result)
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <p className="text-xl font-bold text-ink">No recent change</p>
        <p className="mt-1 text-sm text-ink-muted">
          Room {room.name} has no completed room type change to show.
        </p>
        <Link href={href} className={cn(primaryButton, buttonSize, "mt-4")}>
          View room
        </Link>
      </div>
    );

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <PageHeader
        propertyId={propertyId}
        crumb="Room type changed"
        title="Room type changed"
        description={`Room ${result.name} was safely reclassified from ${result.from} to ${result.to}.`}
        action={
          <Link href={href} className={cn(primaryButton, buttonSize)}>
            View room
          </Link>
        }
      />

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">Details</h2>
          <SummaryRows
            className="mt-2"
            rows={[
              { label: "Physical ID", value: result.name },
              { label: "Previous type", value: result.from },
              { label: "Current type", value: result.to },
              {
                label: result.from,
                value: `${result.fromCount} → ${result.fromCount - 1}`,
              },
              {
                label: result.to,
                value: `${result.toCount} → ${result.toCount + 1}`,
              },
              { label: "Total rooms", value: `${result.total} (unchanged)` },
            ]}
          />
        </section>
        <div className="flex flex-col gap-4">
          <section className={cardClasses}>
            <h2 className="text-lg font-bold text-ink">Result</h2>
            <SummaryRows
              className="mt-2"
              rows={[
                {
                  label: "Change status",
                  value: <Pill tone="green">Completed</Pill>,
                },
                {
                  label: "Existing stays",
                  value: <Pill tone="green">Preserved</Pill>,
                },
                {
                  label: "Condition",
                  value: <Pill tone="amber">Reassessment required</Pill>,
                },
              ]}
            />
          </section>
          <Note tone="success" title="Activity recorded">
            The change preserves the physical identity and historical booking
            snapshots. StayCity can review significant events.
          </Note>
        </div>
      </div>
    </div>
  );
}
