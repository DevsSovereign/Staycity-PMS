"use client";

import { useState, type ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { inventoryApi, type PreviewItem } from "@/lib/api/inventory";
import { fieldError } from "@/lib/api/errors";
import { useOperationReference } from "@/lib/api/use-operation";
import {
  spaceConditionLabel,
  spaceOccupancyLabel,
  isOccupiedSpace,
  isRetiredSpace,
  itemText,
  useInventoryRefresh,
} from "@/lib/rooms/inventory";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { Checkbox } from "../ui/checkbox";
import { FormAlert } from "../ui/form-alert";
import { OptionSelect } from "../ui/option-select";
import { LoadError } from "../ui/load-error";
import { SelectMenu } from "../ui/select-menu";
import { roomHref } from "./physical-parts";
import type { PhysicalRoomProps } from "./physical-room-detail";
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

const buttonSize = "h-10 px-4 text-[13px]";
const secondaryButton = cn(outlineButton, buttonSize, "border-line-strong");

type PreviewKind = "reclassification" | "retirement";

function useChangePreview(
  kind: PreviewKind,
  spaceId: string,
  offerId?: string | null,
) {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: [
      "inventory",
      propertyId,
      "space-preview",
      spaceId,
      kind,
      offerId ?? "",
    ],
    queryFn: () =>
      kind === "retirement"
        ? inventoryApi.previewRetirement(propertyId, spaceId)
        : inventoryApi.previewReclassification(
            propertyId,
            spaceId,
            offerId as string,
          ),
    enabled: kind === "retirement" || Boolean(offerId),
    retry: false,
    staleTime: 0,
  });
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

function Spinner() {
  return (
    <div className="flex justify-center py-8">
      <LoaderCircle
        className="size-5 animate-spin text-brand-500"
        aria-label="Loading"
      />
    </div>
  );
}

function ItemList({ items }: { items: PreviewItem[] }) {
  const lines = items.map(itemText).filter(Boolean);
  if (!lines.length) return null;
  return (
    <ul className="mt-1 space-y-1">
      {lines.map((line, index) => (
        <li key={`${line}-${index}`} className="flex gap-2">
          <span aria-hidden="true">•</span>
          {line}
        </li>
      ))}
    </ul>
  );
}

function PreviewSummary({
  preview,
}: {
  preview: ReturnType<typeof useChangePreview>;
}) {
  if (preview.error)
    return (
      <LoadError
        error={preview.error}
        onRetry={() => preview.refetch()}
        retrying={preview.isFetching}
        className="py-8"
      />
    );
  if (preview.isPending) return <Spinner />;
  const { commitments, blockers, canProceed } = preview.data;
  return (
    <SummaryRows
      className="mt-2"
      rows={[
        {
          label: "Validation",
          value: canProceed ? (
            <Pill tone="green">Passed</Pill>
          ) : (
            <Pill tone="red">Blocked</Pill>
          ),
        },
        { label: "Commitments", value: commitments.length },
        { label: "Blockers", value: blockers.length },
        { label: "History", value: <Pill tone="green">Retained</Pill> },
      ]}
    />
  );
}

function PreviewNotes({
  preview,
}: {
  preview: ReturnType<typeof useChangePreview>;
}) {
  if (!preview.data) return null;
  const { commitments, blockers } = preview.data;
  return (
    <>
      {blockers.length ? (
        <Note tone="danger" title="This change cannot be applied now">
          <ItemList items={blockers} />
        </Note>
      ) : null}
      {commitments.length ? (
        <Note tone="warning" title="Existing commitments">
          <ItemList items={commitments} />
        </Note>
      ) : null}
    </>
  );
}

export function RetirePhysicalRoom({
  propertyId,
  room,
  typeName,
}: PhysicalRoomProps) {
  const router = useRouter();
  const { propertyId: apiPropertyId, can } = useWorkspace();
  const refresh = useInventoryRefresh();
  const operation = useOperationReference("OP-SPACE");
  const preview = useChangePreview("retirement", room.id);
  const [reason, setReason] = useState("");
  const href = roomHref(propertyId, room.id);
  const retired = isRetiredSpace(room);

  const retire = useMutation({
    mutationFn: () =>
      inventoryApi.retireSpace(apiPropertyId, room.id, {
        reason: reason.trim(),
        operationReference: operation.current(),
      }),
    onSuccess: async () => {
      operation.settle();
      await refresh();
      toast({
        title: "Room retired",
        description: `Room ${room.identifier} was removed from future sale.`,
        tone: "success",
      });
      router.push(href);
    },
    onError: (error) => operation.settle(error),
  });

  const blocked =
    retired ||
    !can("inventory.write") ||
    !preview.data ||
    !preview.data.canProceed;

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
          <FormAlert error={retire.error} className="mt-4" />
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <ReadOnlyField
              id="retire-room"
              label="Physical room"
              value={`${room.identifier} · ${typeName}`}
              required
            />
            <ReadOnlyField
              id="retire-action"
              label="Action"
              value="Retire now after validation"
            />
            <div className="sm:col-span-2">
              <label htmlFor="retire-reason" className={fieldLabel}>
                Reason <span className="text-danger">*</span>
              </label>
              <OptionSelect
                group="inventory.spaceRetirementReasons"
                id="retire-reason"
                required
                value={reason}
                aria-invalid={Boolean(fieldError(retire.error, "reason"))}
                onChange={setReason}
                placeholder="Select a reason"
                className={fieldInput}
              />
              {fieldError(retire.error, "reason") ? (
                <p className="mt-1 text-xs text-danger">
                  {fieldError(retire.error, "reason")}
                </p>
              ) : null}
            </div>
          </div>
        </section>

        <div className="flex flex-col gap-4">
          <section className={cardClasses}>
            <h2 className="text-lg font-bold text-ink">Impact</h2>
            <PreviewSummary preview={preview} />
          </section>
          <PreviewNotes preview={preview} />
          <Note tone="warning" title="Retirement is not a temporary block">
            If existing bookings or valid holds would be compromised, the change
            is prevented. Use date blocks for temporary closures.
          </Note>
          <div className="flex justify-end gap-3">
            <Link href={href} className={secondaryButton}>
              Cancel
            </Link>
            <SubmitButton
              pending={retire.isPending}
              disabled={blocked || !reason.trim()}
              onClick={() => retire.mutate()}
            >
              Retire room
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
  types,
}: PhysicalRoomProps) {
  const { can } = useWorkspace();
  const searchParams = useSearchParams();
  const to = searchParams.get("to");
  const preview = useChangePreview(
    to ? "reclassification" : "retirement",
    room.id,
    to,
  );
  const href = roomHref(propertyId, room.id);
  const target = types.find((type) => type.id === to);

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <PageHeader
        propertyId={propertyId}
        crumb="Change cannot be applied"
        title="Change cannot be applied"
        description="A planned inventory change would leave too little compatible inventory for existing commitments."
      />

      <section className={cn(cardClasses, "mt-5")}>
        <h2 className="text-lg font-bold text-ink">
          Room {room.identifier} · {typeName}
          {target ? ` → ${target.name}` : ""}
        </h2>
        <PreviewSummary preview={preview} />
      </section>

      <div className="mt-5 flex flex-col gap-4">
        <PreviewNotes preview={preview} />
      </div>

      <div className="mt-5 flex justify-end gap-3">
        <Link
          href={
            to
              ? `${href}/change-type?to=${encodeURIComponent(to)}`
              : `${href}/retire`
          }
          className={secondaryButton}
        >
          Back to edit
        </Link>
        {can("reservations.read") ? (
          <Link
            href={`/properties/${propertyId}/reservations`}
            className={cn(primaryButton, buttonSize)}
          >
            Review reservations
          </Link>
        ) : null}
      </div>
    </div>
  );
}

export function ChangeRoomType({
  propertyId,
  room,
  typeName,
  types,
}: PhysicalRoomProps) {
  const router = useRouter();
  const { can } = useWorkspace();
  const searchParams = useSearchParams();
  const [to, setTo] = useState(searchParams.get("to") ?? "");
  const [reason, setReason] = useState(searchParams.get("reason") ?? "");
  const href = roomHref(propertyId, room.id);
  const target = types.find((type) => type.id === to);
  const retired = isRetiredSpace(room);
  const occupied = isOccupiedSpace(room);
  const locked = retired || !can("inventory.write");
  const options = types
    .filter((type) => type.id !== room.offerId && type.status !== "RETIRED")
    .map((type) => ({ value: type.id, label: type.name }));

  const review = () => {
    const params = new URLSearchParams({ to, reason: reason.trim() });
    router.push(`${href}/change-type/review?${params.toString()}`);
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
              value={room.identifier}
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
                options={options}
                onChange={setTo}
                className="[&>button]:h-10"
              />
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
                required
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                className={cn(fieldInput, "h-auto resize-none py-2.5")}
              />
            </div>
          </div>
        </section>

        <div className="flex flex-col gap-4">
          <section className={cardClasses}>
            <h2 className="text-lg font-bold text-ink">Impact after change</h2>
            <SummaryRows
              className="mt-2"
              rows={[
                { label: "Current type", value: typeName },
                { label: "New type", value: target?.name ?? "—" },
                {
                  label: "Room identity",
                  value: `${room.identifier} (unchanged)`,
                },
                {
                  label: "Current room",
                  value: (
                    <Pill tone={occupied ? "blue" : "gray"}>
                      {spaceOccupancyLabel(room)}
                    </Pill>
                  ),
                },
              ]}
            />
          </section>
          <Note tone="info" title="Existing bookings stay intact">
            Check all future stays and live holds before applying. Preserve Room{" "}
            {room.identifier} identity and history; assess suitability before
            sale.
          </Note>
          <div className="flex justify-end gap-3">
            <Link href={href} className={secondaryButton}>
              Cancel
            </Link>
            <button
              type="button"
              onClick={review}
              disabled={locked || !to || !reason.trim()}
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
}: PhysicalRoomProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { propertyId: apiPropertyId, can } = useWorkspace();
  const refresh = useInventoryRefresh();
  const operation = useOperationReference("OP-SPACE");
  const to = searchParams.get("to") ?? "";
  const reason = searchParams.get("reason") ?? "";
  const preview = useChangePreview("reclassification", room.id, to);
  const [confirmed, setConfirmed] = useState(false);
  const href = roomHref(propertyId, room.id);
  const target = types.find((type) => type.id === to);
  const targetName =
    target?.name ??
    (typeof preview.data?.target?.name === "string"
      ? preview.data.target.name
      : "");

  const apply = useMutation({
    mutationFn: () =>
      inventoryApi.reclassify(apiPropertyId, room.id, {
        offerId: to,
        reason,
        operationReference: operation.current(),
      }),
    onSuccess: async () => {
      operation.settle();
      await refresh();
      toast({
        title: "Room type changed",
        description: `Room ${room.identifier} was moved to its new room type.`,
      });
      const params = new URLSearchParams({ from: room.offerId, to });
      router.push(`${href}/change-type/done?${params.toString()}`);
    },
    onError: (error) => operation.settle(error),
  });

  if (!to || !reason)
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <p className="text-xl font-bold text-ink">No change to review</p>
        <p className="mt-1 text-sm text-ink-muted">
          Choose a new room type for Room {room.identifier} first.
        </p>
        <Link
          href={`${href}/change-type`}
          className={cn(primaryButton, buttonSize, "mt-4")}
        >
          Change room type
        </Link>
      </div>
    );

  const rows = [
    { field: "Room type", current: typeName, after: targetName || "—" },
    {
      field: "Room identity",
      current: room.identifier,
      after: `${room.identifier} (unchanged)`,
    },
    { field: "Reason", current: "—", after: reason },
  ];
  const canApply =
    can("inventory.write") && Boolean(preview.data?.canProceed) && confirmed;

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
            Room {room.identifier} · proposed update
          </h2>
          <FormAlert error={apply.error} className="mt-4" />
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
              onChange={(event) => setConfirmed(event.target.checked)}
            />
            I confirm the room is suitable for the destination type.
          </label>
        </section>

        <div className="flex flex-col gap-4">
          <section className={cardClasses}>
            <h2 className="text-lg font-bold text-ink">Validation summary</h2>
            <PreviewSummary preview={preview} />
          </section>
          <PreviewNotes preview={preview} />
          <Note tone="info" title="Final validation on save">
            The current capacity and record version will be checked again. No
            changes are made if a conflict occurs.
          </Note>
          <div className="flex justify-end gap-3">
            <Link
              href={`${href}/change-type?${new URLSearchParams({ to, reason }).toString()}`}
              className={secondaryButton}
            >
              Back
            </Link>
            <SubmitButton
              pending={apply.isPending}
              disabled={!canApply}
              onClick={() => apply.mutate()}
            >
              Apply change
            </SubmitButton>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RoomTypeChanged({
  propertyId,
  room,
  typeName,
  types,
}: PhysicalRoomProps) {
  const searchParams = useSearchParams();
  const from = searchParams.get("from");
  const href = roomHref(propertyId, room.id);
  const previous = types.find((type) => type.id === from);

  if (!from || from === room.offerId)
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <p className="text-xl font-bold text-ink">No recent change</p>
        <p className="mt-1 text-sm text-ink-muted">
          Room {room.identifier} has no completed room type change to show.
        </p>
        <Link href={href} className={cn(primaryButton, buttonSize, "mt-4")}>
          View room
        </Link>
      </div>
    );

  const previousName = previous?.name ?? "—";

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <PageHeader
        propertyId={propertyId}
        crumb="Room type changed"
        title="Room type changed"
        description={`Room ${room.identifier} was reclassified from ${previousName} to ${typeName}.`}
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
              { label: "Physical ID", value: room.identifier },
              { label: "Previous type", value: previousName },
              { label: "Current type", value: typeName },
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
                  label: "Condition",
                  value: (
                    <Pill tone={room.condition === "READY" ? "green" : "amber"}>
                      {spaceConditionLabel(room)}
                    </Pill>
                  ),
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
