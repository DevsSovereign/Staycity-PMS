"use client";

import { useState } from "react";
import {
  Archive,
  ArrowLeftRight,
  BedDouble,
  BrushCleaning,
  DoorOpen,
  Info,
  Lock,
  MoreHorizontal,
  Pencil,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import {
  inventoryApi,
  type Activity,
  type Space,
  type SpaceCondition,
  type SpaceUpdate,
} from "@/lib/api/inventory";
import { fieldError } from "@/lib/api/errors";
import { humanize } from "@/lib/api/labels";
import {
  conditionLabel,
  isOccupiedSpace,
  isRetiredSpace,
  useInventoryRefresh,
} from "@/lib/rooms/inventory";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { FormAlert } from "../ui/form-alert";
import { Menu, menuItemClasses } from "../ui/menu";
import { Modal, ModalButton, ModalFooter } from "../ui/modal";
import { focusRing } from "../maintenance/maintenance-parts";
import { Pill, fieldInput, fieldLabel, type PillTone } from "./type-parts";

export const conditionTones: Record<SpaceCondition, PillTone> = {
  READY: "green",
  CLEAN: "blue",
  DIRTY: "amber",
  NOT_ASSESSED: "gray",
};

export function roomHref(propertyId: string, roomId: string) {
  return `/properties/${propertyId}/rooms/physical/${encodeURIComponent(roomId)}`;
}

export function CountCard({
  label,
  value,
  hint,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number | null | undefined;
  hint?: string;
  icon: LucideIcon;
  tone: string;
}) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-xl border border-line bg-surface p-3.5 sm:flex-row sm:p-4">
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-full",
          tone,
        )}
      >
        <Icon className="size-5" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <dt className="text-[13px] font-semibold text-ink">{label}</dt>
        <dd className="mt-1 text-2xl leading-none font-bold text-ink">
          {value ?? "—"}
        </dd>
        {hint ? (
          <dd className="mt-1.5 text-xs text-ink-muted">{hint}</dd>
        ) : null}
      </div>
    </div>
  );
}

export function OccupancyPill({ space }: { space: Space }) {
  const occupied = isOccupiedSpace(space);
  return (
    <Pill tone={occupied ? "blue" : "gray"}>
      {occupied ? "Occupied" : "Vacant"}
    </Pill>
  );
}

export function ConditionPill({ space }: { space: Space }) {
  return (
    <Pill tone={conditionTones[space.condition] ?? "gray"}>
      {conditionLabel(space.condition)}
    </Pill>
  );
}

export function spaceBlock(space: Space) {
  const block = space.currentBlock;
  if (!block) return null;
  if (block.status === "RELEASED" || block.status === "CANCELLED") return null;
  return {
    block,
    state: block.status === "SCHEDULED" ? "scheduled" : "active",
  } as const;
}

export function BlockValue({
  space,
  pill = false,
}: {
  space: Space;
  pill?: boolean;
}) {
  const current = spaceBlock(space);
  if (!current)
    return pill ? (
      <Pill tone="gray">None</Pill>
    ) : (
      <span className="text-ink-muted">None</span>
    );
  return (
    <Pill tone={current.state === "active" ? "red" : "amber"}>
      {current.state === "active" ? current.block.reason : "Scheduled"}
    </Pill>
  );
}

export function InventoryPill({ space }: { space: Space }) {
  const retired = isRetiredSpace(space);
  return (
    <Pill tone={retired ? "red" : "gray"}>
      {retired ? "Retired" : "Registered"}
    </Pill>
  );
}

function MenuEntry({
  icon: Icon,
  title,
  description,
  danger,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  danger?: boolean;
}) {
  return (
    <>
      <Icon
        className={cn(
          "mt-0.5 size-4 shrink-0 self-start",
          danger ? "text-danger" : "text-ink-muted",
        )}
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <span className="min-w-0">
        <span
          className={cn(
            "block text-[13px] font-semibold",
            danger ? "text-danger" : "text-ink",
          )}
        >
          {title}
        </span>
        <span className="block text-xs text-ink-muted">{description}</span>
      </span>
    </>
  );
}

export function RoomActionsMenu({
  propertyId,
  space,
  onEdit,
  onBlock,
}: {
  propertyId: string;
  space: Space;
  onEdit: () => void;
  onBlock?: () => void;
}) {
  const href = roomHref(propertyId, space.id);
  return (
    <Menu
      floating
      align="end"
      triggerLabel={`More actions for room ${space.identifier}`}
      triggerClassName={(open) =>
        cn(
          "flex size-8 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-canvas hover:text-ink",
          open && "bg-brand-50 text-brand-600",
          focusRing,
        )
      }
      trigger={<MoreHorizontal className="size-4" aria-hidden="true" />}
      panelClassName="w-[240px] p-1.5"
    >
      {(close) => (
        <>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close();
              onEdit();
            }}
            className={cn(menuItemClasses, "items-start")}
          >
            <MenuEntry
              icon={Pencil}
              title="Edit internal details"
              description="Identifier, floor and notes"
            />
          </button>
          <Link
            role="menuitem"
            href={`${href}/change-type`}
            onClick={close}
            className={cn(menuItemClasses, "items-start")}
          >
            <MenuEntry
              icon={ArrowLeftRight}
              title="Change room type"
              description="Reclassify safely"
            />
          </Link>
          {onBlock ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                close();
                onBlock();
              }}
              className={cn(menuItemClasses, "items-start")}
            >
              <MenuEntry
                icon={Lock}
                title="Block dates"
                description="Temporary physical closure"
              />
            </button>
          ) : null}
          <Link
            role="menuitem"
            href={`${href}/retire`}
            onClick={close}
            className={cn(menuItemClasses, "items-start")}
          >
            <MenuEntry
              icon={Archive}
              title="Retire room"
              description="Permanent removal from sale"
              danger
            />
          </Link>
        </>
      )}
    </Menu>
  );
}

const editable = [
  "identifier",
  "floor",
  "building",
  "locationNote",
  "internalNotes",
] as const;

type EditKey = (typeof editable)[number];

export function EditRoomModal({
  space,
  typeName,
  onClose,
}: {
  space: Space;
  typeName: string;
  onClose: () => void;
}) {
  const { propertyId } = useWorkspace();
  const refresh = useInventoryRefresh();
  const initial = Object.fromEntries(
    editable.map((key) => [key, space[key] ?? ""]),
  ) as Record<EditKey, string>;
  const [values, setValues] = useState(initial);

  const save = useMutation({
    mutationFn: (body: SpaceUpdate) =>
      inventoryApi.updateSpace(propertyId, space.id, body),
    onSuccess: async (updated) => {
      await refresh();
      toast({
        title: "Room details saved",
        description: `Room ${updated?.identifier ?? values.identifier.trim()} was updated.`,
        tone: "success",
      });
      onClose();
    },
  });

  const submit = () => {
    const body: SpaceUpdate = {};
    for (const key of editable) {
      if (values[key].trim() !== initial[key].trim())
        body[key] = values[key].trim();
    }
    if (!Object.keys(body).length) {
      onClose();
      return;
    }
    save.mutate(body);
  };

  const field = (
    key: EditKey,
    label: string,
    required = false,
    multiline = false,
  ) => {
    const id = `room-${key}`;
    const message = fieldError(save.error, key);
    return (
      <div className="mt-3">
        <label htmlFor={id} className={fieldLabel}>
          {label}
          {required ? <span className="text-danger"> *</span> : null}
        </label>
        {multiline ? (
          <textarea
            id={id}
            rows={2}
            value={values[key]}
            aria-invalid={Boolean(message)}
            aria-describedby={message ? `${id}-error` : undefined}
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                [key]: event.target.value,
              }))
            }
            className={cn(fieldInput, "h-auto resize-none py-2.5")}
          />
        ) : (
          <input
            id={id}
            required={required}
            value={values[key]}
            aria-invalid={Boolean(message)}
            aria-describedby={message ? `${id}-error` : undefined}
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                [key]: event.target.value,
              }))
            }
            className={fieldInput}
          />
        )}
        {message ? (
          <p id={`${id}-error`} className="mt-1 text-xs text-danger">
            {message}
          </p>
        ) : null}
      </div>
    );
  };

  return (
    <Modal
      onClose={onClose}
      busy={save.isPending}
      title="Edit room details"
      description="Update internal operational details for this room."
      size="lg"
    >
      <div className="rounded-lg bg-brand-50 px-3.5 py-3">
        <p className="text-[13px] font-semibold text-ink">
          Room {space.identifier} · {typeName}
        </p>
        <p className="mt-0.5 text-xs text-ink-muted">
          Room type and guest-facing details are not editable here.
        </p>
      </div>
      <FormAlert error={save.error} className="mt-3" />
      {field("identifier", "Room number / identifier", true)}
      {field("floor", "Floor (optional)")}
      {field("building", "Building or wing (optional)")}
      {field("locationNote", "Location (optional)")}
      {field("internalNotes", "Internal note (optional)", false, true)}
      <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted">
        <Info className="size-3.5 text-brand-600" aria-hidden="true" />
        Room identity, reservations and previous history will be preserved.
      </p>
      <ModalFooter>
        <ModalButton
          tone="secondary"
          onClick={onClose}
          disabled={save.isPending}
        >
          Cancel
        </ModalButton>
        <ModalButton
          onClick={submit}
          pending={save.isPending}
          disabled={!values.identifier.trim()}
        >
          Save changes
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

const moduleIcons: Record<string, LucideIcon> = {
  FRONT_DESK: DoorOpen,
  HOUSEKEEPING: BrushCleaning,
  MAINTENANCE: Wrench,
  INVENTORY: BedDouble,
};

export function EventIcon({
  activity,
  className,
}: {
  activity: Activity;
  className?: string;
}) {
  const Icon = moduleIcons[activity.module] ?? Pencil;
  return (
    <span
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600",
        className,
      )}
    >
      <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
    </span>
  );
}

export function activityBy(activity: Activity) {
  return activity.actorName ?? humanize(activity.actorType);
}
