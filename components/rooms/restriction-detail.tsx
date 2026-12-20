"use client";

import { useState, type ReactNode } from "react";
import { ArrowRight, Info, Lock, LockOpen } from "lucide-react";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import {
  inventoryApi,
  type Block,
  type Restriction,
} from "@/lib/api/inventory";
import { maintenanceApi, maintenanceKeys } from "@/lib/api/operations";
import { availabilityApi, availabilityKeys } from "@/lib/api/rates";
import type { Paginated } from "@/lib/api/types";
import {
  compareRoomNames,
  dayLabel,
  longDayLabel,
  longStamp,
  nightSpan,
  shortStamp,
} from "@/lib/rooms/format";
import {
  conditionLabel,
  isOccupiedSpace,
  useAllRestrictions,
  useAllSpaces,
  useInventoryRefresh,
  useToday,
} from "@/lib/rooms/inventory";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { parseDateKey, toDateKey } from "@/lib/utils/dates";
import { DateField } from "../reservations/new/date-field";
import { Checkbox } from "../ui/checkbox";
import { FormAlert } from "../ui/form-alert";
import { LoadError } from "../ui/load-error";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalFieldClasses,
  modalLabelClasses,
} from "../ui/modal";
import { PageSpinner } from "../ui/page-spinner";
import { focusRing } from "../maintenance/maintenance-parts";
import {
  blockStatus,
  channelNames,
  channelScopeLabels,
  restrictionStatus,
  sourceLabel,
  statusLabels,
  useTypeNames,
  type BlockStatusKey,
} from "./restriction-modals";
import { outlineButton, primaryButton } from "./room-parts";
import {
  Breadcrumb,
  Note,
  Pill,
  SummaryRows,
  cardClasses,
  linkClasses,
  type PillTone,
} from "./type-parts";

const buttonSize = "h-10 min-w-[150px] px-4 text-[13px]";
const secondary = cn(outlineButton, buttonSize, "border-brand-500/50");
const primary = cn(primaryButton, buttonSize);

export function RestrictionRoute({
  propertyId,
  reference,
}: {
  propertyId: string;
  reference: string;
}) {
  const workspace = useWorkspace();
  const today = useToday();
  const query = { reference, pageSize: 100 };
  const blocks = useQuery({
    queryKey: maintenanceKeys.blocks(workspace.propertyId, query),
    queryFn: () =>
      maintenanceApi.blocks(workspace.propertyId, query) as Promise<
        Paginated<Block>
      >,
  });
  const restrictions = useAllRestrictions();
  const { names } = useTypeNames();

  const group = blocks.data?.items ?? [];
  const restriction = restrictions.data?.find((item) => item.id === reference);

  if (!today || blocks.isPending || (!group.length && restrictions.isPending))
    return <PageSpinner />;

  if (group.length) {
    const first = group[0];
    const offerId = first.offerId ?? first.offer?.id ?? null;
    const typeName =
      first.offer?.name ??
      (offerId ? names.get(offerId) : undefined) ??
      "Room type";
    return (
      <BlockRestriction
        propertyId={propertyId}
        reference={reference}
        group={group}
        typeName={typeName}
        today={today}
      />
    );
  }

  if (restriction) {
    const typeName = restriction.offerId
      ? (restriction.offer?.name ??
        restriction.offerName ??
        names.get(restriction.offerId) ??
        "Room type")
      : "All room types";
    const props = { propertyId, restriction, typeName, today };
    return restriction.source === "PROPERTY" ? (
      <SaleRestriction {...props} />
    ) : (
      <AdminRestriction {...props} />
    );
  }

  const failed = blocks.error ?? restrictions.error;
  if (failed)
    return (
      <LoadError
        error={failed}
        onRetry={() => {
          blocks.refetch();
          restrictions.refetch();
        }}
        retrying={blocks.isFetching || restrictions.isFetching}
      />
    );

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <p className="text-xl font-bold text-ink">Restriction not found</p>
      <p className="mt-1 text-sm text-ink-muted">
        This restriction isn&apos;t recorded for this property.
      </p>
      <Link
        href={`/properties/${propertyId}/rooms/blocks`}
        className={cn(linkClasses, "mt-4")}
      >
        Back to Room status &amp; blocks
      </Link>
    </div>
  );
}

type DetailProps = {
  propertyId: string;
  restriction: Restriction;
  typeName: string;
  today: string;
};

export function PreviewPill({
  options,
}: {
  options: { label: string; active: boolean; onSelect: () => void }[];
}) {
  return (
    <div
      role="group"
      aria-label="Restriction preview"
      className="fixed right-5 bottom-5 z-30 flex items-center gap-1 rounded-full border border-line bg-surface p-1 shadow-lg shadow-ink/10"
    >
      <span className="px-2.5 text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
        Preview
      </span>
      {options.map((option) => (
        <button
          key={option.label}
          type="button"
          aria-pressed={option.active}
          onClick={option.onSelect}
          className={cn(
            "h-8 rounded-full px-3.5 text-xs font-semibold whitespace-nowrap transition-colors",
            option.active
              ? "bg-brand-500 text-white"
              : "text-ink-muted hover:bg-canvas hover:text-ink",
            focusRing,
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function PageFrame({
  propertyId,
  crumb,
  title,
  description,
  children,
}: {
  propertyId: string;
  crumb: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  const roomsHref = `/properties/${propertyId}/rooms`;
  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb
        separator="slash"
        items={[
          { label: "Rooms & Inventory", href: roomsHref },
          { label: "Room status & blocks", href: `${roomsHref}/blocks` },
          { label: crumb },
        ]}
      />
      <header className="mt-2">
        <h1 className="text-heading font-bold text-ink">{title}</h1>
        <p className="mt-1 text-sm text-ink-muted">{description}</p>
      </header>
      {children}
    </div>
  );
}

function SummaryCard({
  open,
  title,
  subtitle,
  status,
  inlineStatus,
  columns,
}: {
  open: boolean;
  title: string;
  subtitle: string;
  status: ReactNode;
  inlineStatus?: boolean;
  columns: { label: string; value: string }[];
}) {
  const Icon = open ? LockOpen : Lock;
  return (
    <section
      className={cn(
        cardClasses,
        "mt-5 grid items-center gap-4 sm:grid-cols-[minmax(0,1.2fr)_auto_minmax(0,1fr)_minmax(0,1fr)]",
      )}
    >
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <Icon className="size-5" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div>
          <p className="text-lg font-bold text-ink">{title}</p>
          <p className="mt-0.5 text-xs text-ink-muted">{subtitle}</p>
          {inlineStatus ? <div className="mt-2">{status}</div> : null}
        </div>
      </div>
      <div>{inlineStatus ? null : status}</div>
      {columns.map((column) => (
        <div key={column.label}>
          <p className="text-xs text-ink-muted">{column.label}</p>
          <p className="mt-1 text-[13px] font-bold text-ink">{column.value}</p>
        </div>
      ))}
    </section>
  );
}

function ActionsCard({
  title,
  text,
  historyHref,
  children,
}: {
  title: string;
  text: string;
  historyHref?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn(cardClasses, "mt-5")}>
      <h2 className="text-lg font-bold text-ink">{title}</h2>
      <p className="mt-1 text-[13px] text-ink-muted">{text}</p>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        {historyHref ? (
          <Link href={historyHref} className={linkClasses}>
            View activity history
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        ) : (
          <span />
        )}
        <div className="flex flex-wrap gap-3">{children}</div>
      </div>
    </section>
  );
}

function blockTone(maintenance: boolean, status: BlockStatusKey): PillTone {
  if (status === "scheduled") return "blue";
  if (status === "end-due") return "amber";
  if (status === "active") return maintenance ? "red" : "amber";
  return "gray";
}

type BlockModal = "cancel" | "confirm-end" | "end-closure" | "edit" | null;

function BlockRestriction({
  propertyId,
  reference,
  group,
  typeName,
  today,
}: {
  propertyId: string;
  reference: string;
  group: Block[];
  typeName: string;
  today: string;
}) {
  const workspace = useWorkspace();
  const refresh = useInventoryRefresh();
  const spaces = useAllSpaces({ includeRetired: true });
  const [modal, setModal] = useState<BlockModal>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const first = group[0];
  const status = blockStatus(first, today);
  const spaceMap = new Map(
    (spaces.data ?? []).map((space) => [space.id, space]),
  );
  const rooms = group
    .map((block) => ({
      block,
      space: spaceMap.get(block.spaceId),
      name:
        block.space?.identifier ??
        spaceMap.get(block.spaceId)?.identifier ??
        "",
    }))
    .sort((a, b) => compareRoomNames(a.name, b.name));
  const single = rooms.length === 1 ? rooms[0] : null;
  const roomTitle = single
    ? `Room ${single.name} · ${typeName}`
    : `${rooms.length} rooms · ${typeName}`;
  const propertyHref = `/properties/${propertyId}`;
  const roomHref = single
    ? `${propertyHref}/rooms/physical/${encodeURIComponent(single.block.spaceId)}`
    : `${propertyHref}/rooms/physical`;
  const maintenance = Boolean(first.issueId);
  const ownerUse = Boolean(first.isPrivateUse);
  const until = first.expectedEndDate?.slice(0, 10) ?? null;
  const label = first.reason;
  const writable = workspace.can("maintenance.write") && !maintenance;
  const open = status === "active" || status === "end-due";
  const releasable = (open || status === "scheduled") && writable;
  const targets =
    selected.length && selected.length < rooms.length
      ? selected
      : rooms.map((room) => room.block.spaceId);

  const release = useMutation({
    mutationFn: (note?: string) =>
      group.length === 1
        ? maintenanceApi.releaseBlock(workspace.propertyId, first.id, note)
        : maintenanceApi.releaseBlockedDates(workspace.propertyId, reference, {
            spaceIds: targets.length < rooms.length ? targets : undefined,
            reason: note,
          }),
    onSuccess: async () => {
      await refresh();
      setModal(null);
      setSelected([]);
      toast({
        title:
          status === "scheduled"
            ? "Block cancelled"
            : ownerUse
              ? "Private use ended"
              : "Closure ended",
        description: `${reference} no longer restricts ${targets.length === 1 ? "1 room" : `${targets.length} rooms`}.`,
        tone: "success",
      });
    },
  });

  const physical =
    status === "scheduled"
      ? "No physical block active"
      : open
        ? maintenance
          ? "Maintenance block active"
          : ownerUse
            ? "Owner use active"
            : "Ordinary block active"
        : "No active physical block";

  const banner = (() => {
    if (maintenance)
      return (
        <Note tone="info" title="Managed in Maintenance">
          This linked restriction cannot be released or edited here. Use the
          maintenance issue and its existing block workflow.
        </Note>
      );
    if (status === "scheduled")
      return (
        <Note tone="success" title="Block scheduled">
          The requested nights are restricted now. Physical status stays
          unchanged until the scheduled block activates.
        </Note>
      );
    if (status === "end-due")
      return (
        <Note tone="warning" title="Expected end reached — confirm actual end">
          {ownerUse
            ? "Private use is still unresolved. Keep the room unavailable until the responsible person confirms the room has been vacated."
            : "The planned end has passed. Release the block once the room no longer needs to be restricted."}
        </Note>
      );
    if (status === "active")
      return ownerUse ? (
        <Note tone="info" title="Private use in progress">
          The room is reserved for owner or private use. Confirm the actual end
          once the room has been vacated.
        </Note>
      ) : (
        <Note tone="info" title={`${label} in effect`}>
          No private use or maintenance work is recorded. End it early once the
          room no longer needs to be restricted.
        </Note>
      );
    if (status === "cancelled")
      return (
        <Note tone="info" title="Block cancelled">
          The scheduled restriction was removed before it started. Current room
          condition did not change.
        </Note>
      );
    return (
      <Note tone="success" title={`${label} ended`}>
        Availability is recalculated. The room is no longer restricted by this
        block.
      </Note>
    );
  })();

  const actions = (() => {
    if (maintenance)
      return {
        text: "Go to the linked issue to see progress, schedule, change dates or release according to permissions.",
        buttons: (
          <Link
            href={`${propertyHref}/maintenance/issues/${encodeURIComponent(first.issueId ?? "")}`}
            className={primary}
          >
            View in Maintenance
          </Link>
        ),
      };
    if (status === "scheduled" && writable)
      return {
        text: "Edit dates or cancel before the scheduled start. All changed dates must be checked for conflicting commitments.",
        buttons: (
          <>
            <button
              type="button"
              onClick={() => setModal("cancel")}
              className={secondary}
            >
              Cancel block
            </button>
            <button
              type="button"
              onClick={() => setModal("edit")}
              className={primary}
            >
              Edit block
            </button>
          </>
        ),
      };
    if (open && writable)
      return ownerUse
        ? {
            text: "Confirm private use has actually ended. Escalate any conflict with a booked arrival.",
            buttons: (
              <button
                type="button"
                onClick={() => setModal("confirm-end")}
                className={primary}
              >
                Confirm use ended
              </button>
            ),
          }
        : {
            text: "End the administrative closure early if the room is no longer restricted.",
            buttons: (
              <button
                type="button"
                onClick={() => setModal("end-closure")}
                className={primary}
              >
                End closure
              </button>
            ),
          };
    return {
      text: "Check the calendar for availability. Other blocks and booking rules still apply.",
      buttons: (
        <Link href={`${propertyHref}/rooms/calendar`} className={primary}>
          View availability
        </Link>
      ),
    };
  })();

  const scopeText =
    targets.length === rooms.length
      ? roomTitle
      : `${targets.length} of ${rooms.length} rooms · ${typeName}`;

  return (
    <PageFrame
      propertyId={propertyId}
      crumb={reference}
      title={`Restriction ${reference}`}
      description="View the restriction, its operational impact and permitted actions."
    >
      <SummaryCard
        open={status === "ended" || status === "cancelled"}
        title={roomTitle}
        subtitle={label}
        inlineStatus
        status={
          <Pill tone={blockTone(maintenance, status)}>
            {statusLabels[status]}
          </Pill>
        }
        columns={[
          {
            label: "Source",
            value: maintenance ? "Maintenance" : "Rooms & Inventory",
          },
          {
            label: "Created",
            value: first.createdAt ? shortStamp(first.createdAt) : "—",
          },
        ]}
      />
      <div className="mt-4">{banner}</div>
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">Restriction details</h2>
          <SummaryRows
            className="mt-2"
            rows={[
              { label: "Reference", value: reference },
              { label: "Reason", value: label },
              {
                label: "First blocked night",
                value: longDayLabel(first.startDate),
              },
              {
                label: "First night after planned block",
                value: until ? longDayLabel(until) : "Until released",
              },
              ...(ownerUse
                ? [{ label: "Owner or private use", value: "Yes" }]
                : []),
              {
                label: status === "cancelled" ? "Cancelled" : "Actual end",
                value: first.releasedAt
                  ? shortStamp(first.releasedAt)
                  : "Not recorded",
              },
              ...(first.releaseReason
                ? [{ label: "Release note", value: first.releaseReason }]
                : []),
            ]}
          />
        </section>
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">
            {single ? "Current room status" : "Rooms"}
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Independent of the restriction&apos;s lifecycle.
          </p>
          {spaces.error ? (
            <FormAlert error={spaces.error} className="mt-3" />
          ) : single ? (
            <SummaryRows
              className="mt-2"
              rows={[
                {
                  label: "Guest occupancy",
                  value: single.space
                    ? isOccupiedSpace(single.space)
                      ? "Occupied"
                      : "Vacant"
                    : "—",
                },
                {
                  label: "Housekeeping",
                  value: single.space
                    ? conditionLabel(single.space.condition)
                    : "—",
                },
                { label: "Physical restriction", value: physical },
              ]}
            />
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {rooms.map((room) => {
                const active =
                  room.block.status === "ACTIVE" ||
                  room.block.status === "SCHEDULED";
                return (
                  <li
                    key={room.block.id}
                    className="flex items-center justify-between gap-3 py-2.5 text-[13px]"
                  >
                    <label className="flex items-center gap-2.5 font-semibold text-ink">
                      {releasable && active ? (
                        <Checkbox
                          checked={selected.includes(room.block.spaceId)}
                          onChange={(event) =>
                            setSelected((current) =>
                              event.target.checked
                                ? [...current, room.block.spaceId]
                                : current.filter(
                                    (item) => item !== room.block.spaceId,
                                  ),
                            )
                          }
                        />
                      ) : null}
                      Room {room.name}
                    </label>
                    <span className="text-xs text-ink-muted">
                      {room.space
                        ? `${isOccupiedSpace(room.space) ? "Occupied" : "Vacant"} · ${conditionLabel(room.space.condition)}`
                        : null}
                    </span>
                    <Pill tone={active ? "amber" : "gray"}>
                      {statusLabels[blockStatus(room.block, today)]}
                    </Pill>
                  </li>
                );
              })}
            </ul>
          )}
          {single ? (
            <div className="mt-4 flex justify-end">
              <Link href={roomHref} className={linkClasses}>
                View physical room
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : null}
        </section>
      </div>
      <ActionsCard
        title="Available actions"
        text={actions.text}
        historyHref={single ? `${roomHref}/history` : undefined}
      >
        {actions.buttons}
      </ActionsCard>

      {modal === "cancel" ? (
        <ConfirmModal
          title="Cancel scheduled block?"
          description={`${reference} · ${scopeText}`}
          text={`This block has not started. Cancelling it removes the scheduled restriction for ${until ? nightSpan(first.startDate, until) : `the nights from ${dayLabel(first.startDate)}`}. Current room condition will not change.`}
          noteTitle="No cleaning handover"
          noteText="No physical use occurred. No housekeeping task will be created."
          cancelLabel="Go back"
          confirmLabel="Cancel block"
          pending={release.isPending}
          error={release.error}
          onClose={() => setModal(null)}
          onConfirm={() => release.mutate(undefined)}
        />
      ) : null}
      {modal === "end-closure" ? (
        <ConfirmModal
          title={`End ${label.toLowerCase()}?`}
          description={`${reference} · ${scopeText}`}
          text="End the administrative restriction early. No private use or maintenance work has taken place."
          noteTitle="Availability is recalculated"
          noteText="Other blocks, commitments and readiness checks still apply."
          cancelLabel="Cancel"
          confirmLabel="End closure"
          pending={release.isPending}
          error={release.error}
          onClose={() => setModal(null)}
          onConfirm={() => release.mutate(undefined)}
        />
      ) : null}
      {modal === "confirm-end" ? (
        <ConfirmUseEndedModal
          reference={reference}
          roomTitle={scopeText}
          pending={release.isPending}
          error={release.error}
          onClose={() => setModal(null)}
          onConfirm={(note) => release.mutate(note)}
        />
      ) : null}
      {modal === "edit" ? (
        <EditBlockModal
          group={group}
          title={`${reference} · ${roomTitle}`}
          onClose={() => setModal(null)}
        />
      ) : null}
    </PageFrame>
  );
}

function EditBlockModal({
  group,
  title,
  onClose,
}: {
  group: Block[];
  title: string;
  onClose: () => void;
}) {
  const workspace = useWorkspace();
  const refresh = useInventoryRefresh();
  const first = group[0];
  const [from, setFrom] = useState<Date | null>(
    parseDateKey(first.startDate.slice(0, 10)),
  );
  const [until, setUntil] = useState<Date | null>(
    first.expectedEndDate
      ? parseDateKey(first.expectedEndDate.slice(0, 10))
      : null,
  );
  const [reason, setReason] = useState(first.reason);
  const save = useMutation({
    mutationFn: async () => {
      for (const block of group)
        await maintenanceApi.updateBlock(workspace.propertyId, block.id, {
          startDate: from ? toDateKey(from) : undefined,
          expectedEndDate: until ? toDateKey(until) : undefined,
          reason: reason.trim() || undefined,
        });
    },
    onSuccess: async () => {
      await refresh();
      toast({
        title: "Block updated",
        description: "The scheduled block was updated.",
        tone: "success",
      });
      onClose();
    },
  });
  return (
    <Modal
      onClose={onClose}
      busy={save.isPending}
      size="lg"
      title="Edit block"
      description={title}
    >
      <div className="flex flex-col gap-4 border-t border-line pt-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <DateField
            label="First blocked night"
            required
            value={from}
            floating
            onChange={setFrom}
            className="sm:w-full"
          />
          <DateField
            label="First night after block"
            value={until}
            rangeStart={from}
            minDate={from}
            floating
            onChange={setUntil}
            className="sm:w-full"
          />
        </div>
        <div>
          <label htmlFor="edit-block-reason" className={modalLabelClasses}>
            Reason <span className="text-danger">*</span>
          </label>
          <input
            id="edit-block-reason"
            type="text"
            required
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            className={modalFieldClasses}
          />
        </div>
        <FormAlert error={save.error} />
      </div>
      <ModalFooter>
        <ModalButton
          tone="secondary"
          onClick={onClose}
          disabled={save.isPending}
        >
          Cancel
        </ModalButton>
        <ModalButton
          pending={save.isPending}
          disabled={!from || !reason.trim()}
          onClick={() => save.mutate()}
        >
          Save changes
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

function ConfirmModal({
  title,
  description,
  text,
  noteTitle,
  noteText,
  cancelLabel,
  confirmLabel,
  pending,
  error,
  onClose,
  onConfirm,
}: {
  title: string;
  description: string;
  text: string;
  noteTitle: string;
  noteText: string;
  cancelLabel: string;
  confirmLabel: string;
  pending: boolean;
  error: unknown;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal
      onClose={onClose}
      busy={pending}
      size="lg"
      title={title}
      description={description}
    >
      <div className="border-t border-line pt-4">
        <p className="text-[13px] text-ink">{text}</p>
        <InfoBox title={noteTitle} text={noteText} />
        <FormAlert error={error} className="mt-4" />
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          {cancelLabel}
        </ModalButton>
        <ModalButton pending={pending} onClick={onConfirm}>
          {confirmLabel}
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

function InfoBox({ title, text }: { title: string; text: string }) {
  return (
    <div className="mt-5 flex items-start gap-2.5 rounded-lg bg-brand-50 px-3.5 py-3">
      <Info
        className="mt-0.5 size-4 shrink-0 text-brand-600"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <div>
        <p className="text-[13px] font-semibold text-brand-700">{title}</p>
        <p className="mt-0.5 text-xs text-ink-muted">{text}</p>
      </div>
    </div>
  );
}

function ConfirmUseEndedModal({
  reference,
  roomTitle,
  pending,
  error,
  onClose,
  onConfirm,
}: {
  reference: string;
  roomTitle: string;
  pending: boolean;
  error: unknown;
  onClose: () => void;
  onConfirm: (note?: string) => void;
}) {
  const [confirmed, setConfirmed] = useState(false);
  const [note, setNote] = useState("");
  return (
    <Modal
      onClose={onClose}
      busy={pending}
      size="lg"
      title="Confirm private use ended"
      description={`${reference} · ${roomTitle}`}
    >
      <div className="border-t border-line pt-4">
        <p className="text-[13px] text-ink">
          Confirm the room is no longer being used and has actually been
          vacated. This is not a guest check-out.
        </p>
        <label className="mt-4 flex items-center gap-2.5 text-[13px] font-semibold text-ink">
          <Checkbox
            checked={confirmed}
            onChange={(event) => setConfirmed(event.target.checked)}
          />
          I confirm private use has ended and the room is vacant.
        </label>
        <label
          htmlFor="end-note"
          className="mt-4 mb-1.5 block text-[13px] font-semibold text-ink"
        >
          End note (optional)
        </label>
        <textarea
          id="end-note"
          rows={2}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className="w-full resize-none rounded-lg border border-line bg-surface px-3 py-2.5 text-[13px] text-ink outline-none transition-colors hover:border-line-strong focus:border-brand-500"
        />
        <InfoBox
          title="Housekeeping handover"
          text="Releasing the block routes the room to housekeeping. Other active blockers remain in effect."
        />
        <FormAlert error={error} className="mt-4" />
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton
          pending={pending}
          disabled={!confirmed}
          onClick={() => onConfirm(note.trim() || undefined)}
        >
          Confirm end
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

const saleTones: Record<BlockStatusKey, PillTone> = {
  active: "amber",
  scheduled: "blue",
  "end-due": "amber",
  ended: "gray",
  cancelled: "gray",
};

function useSharedCapacity(offerId: string | null, night: string) {
  const workspace = useWorkspace();
  return useQuery({
    queryKey: availabilityKeys.night(
      workspace.propertyId,
      offerId ?? "",
      night,
    ),
    queryFn: () =>
      availabilityApi.night(workspace.propertyId, offerId ?? "", night),
    enabled: Boolean(offerId),
  });
}

function SaleRestriction({
  propertyId,
  restriction,
  typeName,
  today,
}: DetailProps) {
  const workspace = useWorkspace();
  const refresh = useInventoryRefresh();
  const [reopening, setReopening] = useState(false);
  const status = restrictionStatus(restriction, today);
  const channel = channelNames[restriction.channel];
  const channelTitle = restriction.channel === "BOTH" ? "All-channel" : channel;
  const from = restriction.startDate.slice(0, 10);
  const until = restriction.endDate.slice(0, 10);
  const ended = status === "ended" || status === "cancelled";
  const span = nightSpan(from, until);
  const shared = useSharedCapacity(restriction.offerId, from);
  const propertyHref = `/properties/${propertyId}`;
  const other =
    restriction.channel === "MARKETPLACE"
      ? "Direct"
      : restriction.channel === "DIRECT"
        ? "Marketplace"
        : null;

  const reopen = useMutation({
    mutationFn: (note?: string) =>
      inventoryApi.reopenSelling(workspace.propertyId, restriction.id, note),
    onSuccess: async () => {
      await refresh();
      toast({
        title: "Selling reopened",
        description: `${typeName} can accept new ${channel} bookings again.`,
        tone: "success",
      });
      setReopening(false);
    },
  });

  return (
    <PageFrame
      propertyId={propertyId}
      crumb={typeName}
      title="Selling restriction"
      description="View the sales pause by channel and its effect on bookings."
    >
      <SummaryCard
        open={ended}
        title={typeName}
        subtitle="Temporary stop-selling restriction"
        status={<Pill tone={saleTones[status]}>{statusLabels[status]}</Pill>}
        columns={[
          {
            label: "Sales channel",
            value: channelScopeLabels[restriction.channel],
          },
          {
            label: "Created",
            value: restriction.createdAt
              ? longStamp(restriction.createdAt)
              : "—",
          },
        ]}
      />
      <div className="mt-4">
        {ended ? (
          <Note
            tone="success"
            title={`${channelTitle} selling restriction ended`}
          >
            {typeName} can accept new {channel} bookings when inventory and
            booking rules permit.
            {other
              ? ` ${other} bookings continue, subject to availability.`
              : ""}
          </Note>
        ) : status === "scheduled" ? (
          <Note tone="info" title={`New ${channel} sales will pause`}>
            {typeName} will be paused on {channel} for the nights of {span}.
            {other
              ? ` ${other} bookings can continue, subject to availability.`
              : ""}
          </Note>
        ) : (
          <Note tone="warning" title={`New ${channel} sales paused`}>
            {typeName} is paused on {channel} for the nights of {span}.
            {other
              ? ` ${other} bookings can continue, subject to availability.`
              : ""}
          </Note>
        )}
      </div>
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">
            Selling restriction details
          </h2>
          <SummaryRows
            className="mt-2"
            rows={[
              { label: "Room type", value: typeName },
              {
                label: "Sales channel",
                value: channelScopeLabels[restriction.channel],
              },
              { label: "First restricted night", value: longDayLabel(from) },
              {
                label: "First night after scheduled restriction",
                value: longDayLabel(until),
              },
              { label: "Reason", value: restriction.reason },
              ...(restriction.createdByName
                ? [{ label: "Created by", value: restriction.createdByName }]
                : []),
              ...(restriction.liftedAt
                ? [
                    {
                      label: "Reopened",
                      value: shortStamp(restriction.liftedAt),
                    },
                  ]
                : []),
              {
                label: "Physical room status",
                value: "No physical status change",
              },
            ]}
          />
        </section>
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">Effect on bookings</h2>
          <SummaryRows
            className="mt-2"
            rows={[
              ...(restriction.offerId
                ? [
                    {
                      label: `${dayLabel(from)} · shared capacity`,
                      value: shared.data
                        ? `${shared.data.summary.sellable} ${shared.data.summary.sellable === 1 ? "room" : "rooms"}`
                        : shared.error
                          ? "Unavailable"
                          : "—",
                    },
                  ]
                : []),
              {
                label: `New ${channel} bookings`,
                value: ended ? (
                  <Pill tone="green">Eligible again</Pill>
                ) : (
                  <Pill tone="amber">Paused · 0 allowed</Pill>
                ),
              },
              ...(other
                ? [
                    {
                      label: `New ${other} bookings`,
                      value: "Subject to availability",
                    },
                  ]
                : []),
            ]}
          />
          <SummaryRows
            className="border-t border-line"
            rows={[
              { label: "Existing confirmed bookings", value: "Protected" },
              { label: "Existing valid holds", value: "Retained" },
              { label: "Check-in / check-out", value: "Continue as eligible" },
              {
                label: "Housekeeping & Maintenance",
                value: "Normal operations",
              },
            ]}
          />
        </section>
      </div>
      <ActionsCard
        title="Actions"
        text={
          ended
            ? `Check the calendar for ${channel} availability. Physical blocks and other booking rules still apply.`
            : `End the ${channel} pause early to allow eligible new bookings.`
        }
        historyHref={
          restriction.offerId
            ? `${propertyHref}/rooms/types/${restriction.offerId}?tab=activity`
            : undefined
        }
      >
        {ended || !workspace.can("inventory.write") ? (
          <Link href={`${propertyHref}/rooms/calendar`} className={primary}>
            View availability
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => setReopening(true)}
            className={primary}
          >
            Reopen selling
          </button>
        )}
      </ActionsCard>
      {reopening ? (
        <ReopenModal
          title={`${typeName} · ${span}`}
          pending={reopen.isPending}
          error={reopen.error}
          onClose={() => setReopening(false)}
          onConfirm={(note) => reopen.mutate(note)}
        />
      ) : null}
    </PageFrame>
  );
}

function ReopenModal({
  title,
  pending,
  error,
  onClose,
  onConfirm,
}: {
  title: string;
  pending: boolean;
  error: unknown;
  onClose: () => void;
  onConfirm: (note?: string) => void;
}) {
  const [note, setNote] = useState("");
  return (
    <Modal
      onClose={onClose}
      busy={pending}
      size="lg"
      title="Reopen selling?"
      description={title}
    >
      <div className="border-t border-line pt-4">
        <p className="text-[13px] text-ink">
          Remove this selling restriction from the remaining affected dates.
          This does not force unavailable accommodation to become sellable.
        </p>
        <SummaryRows
          className="mt-4 rounded-lg bg-canvas px-3.5"
          rows={[
            { label: "Physical blocks", value: "Keep in place" },
            { label: "Other sales restrictions", value: "Keep in place" },
            { label: "Existing bookings and holds", value: "Keep in place" },
          ]}
        />
        <label
          htmlFor="reopen-note"
          className="mt-4 mb-1.5 block text-[13px] font-semibold text-ink"
        >
          Note (optional)
        </label>
        <textarea
          id="reopen-note"
          rows={2}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className="w-full resize-none rounded-lg border border-line bg-surface px-3 py-2.5 text-[13px] text-ink outline-none transition-colors hover:border-line-strong focus:border-brand-500"
        />
        <FormAlert error={error} className="mt-4" />
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton
          pending={pending}
          onClick={() => onConfirm(note.trim() || undefined)}
        >
          Reopen selling
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

function AdminRestriction({
  propertyId,
  restriction,
  typeName,
  today,
}: DetailProps) {
  const status = restrictionStatus(restriction, today);
  const lifted = status === "ended" || status === "cancelled";
  const propertyHref = `/properties/${propertyId}`;
  const manager = sourceLabel(restriction.source);
  const channel = channelNames[restriction.channel];
  const heading = lifted
    ? `${channel} restriction ended`
    : `${channel} sales restricted`;
  return (
    <PageFrame
      propertyId={propertyId}
      crumb={heading}
      title={heading}
      description={`${manager} manages this restriction.`}
    >
      <SummaryCard
        open={lifted}
        title={typeName}
        subtitle={`${manager} sales restriction`}
        status={
          <Pill tone={lifted ? "gray" : "amber"}>{statusLabels[status]}</Pill>
        }
        columns={[
          {
            label: "Sales channel",
            value: channelScopeLabels[restriction.channel],
          },
          { label: "Managed by", value: manager },
        ]}
      />
      <div className="mt-4">
        {lifted ? (
          <Note tone="success" title={`${manager} lifted the restriction`}>
            {typeName} can accept {channel} bookings when inventory and booking
            rules permit. Existing stays are protected.
          </Note>
        ) : (
          <Note tone="warning" title={`New ${channel} bookings restricted`}>
            This restriction was set by {manager} and cannot be reopened by the
            property. Existing stays are protected.
          </Note>
        )}
      </div>
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">
            Selling restriction details
          </h2>
          <SummaryRows
            className="mt-2"
            rows={[
              { label: "Room type", value: typeName },
              {
                label: "Sales channel",
                value: channelScopeLabels[restriction.channel],
              },
              { label: "Source", value: manager },
              {
                label: "Nights",
                value: nightSpan(
                  restriction.startDate.slice(0, 10),
                  restriction.endDate.slice(0, 10),
                ),
              },
              { label: "Restriction reason", value: restriction.reason },
            ]}
          />
        </section>
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">Effect on bookings</h2>
          <SummaryRows
            className="mt-2"
            rows={[
              {
                label: `New ${channel} bookings`,
                value: lifted ? (
                  <Pill tone="green">Eligible again</Pill>
                ) : (
                  <Pill tone="amber">Restricted</Pill>
                ),
              },
              { label: "Existing stays", value: "Protected" },
              { label: "Physical condition", value: "Unchanged" },
            ]}
          />
        </section>
      </div>
      <ActionsCard
        title="Actions"
        text={
          lifted
            ? "Check the calendar for availability before accepting a new booking."
            : "Contact StayCity about the steps to lift the restriction."
        }
      >
        {lifted ? (
          <Link href={`${propertyHref}/rooms/calendar`} className={primary}>
            View availability
          </Link>
        ) : (
          <Link href={`${propertyHref}/help/contact`} className={primary}>
            Contact support
          </Link>
        )}
      </ActionsCard>
    </PageFrame>
  );
}
