"use client";

import { useState, type ReactNode } from "react";
import { ArrowRight, Info, Lock, LockOpen } from "lucide-react";
import Link from "next/link";
import {
  channelNames,
  channelScopeLabels,
  dayLabel,
  longDayLabel,
  longStamp,
  matchesRoom,
  nightSpan,
  restrictionStatus,
  shiftDay,
  shortStamp,
  statusLabels,
  type Restriction,
  type RestrictionStatus,
} from "@/lib/data/restriction-records";
import {
  housekeepingLabels,
  type ApprovedRoomType,
} from "@/lib/data/room-registration";
import { recordRoomEvent } from "@/lib/rooms/physical-room-store";
import {
  setRoomBlocks,
  updateRoomRecord,
  useAllRooms,
  useToday,
} from "@/lib/rooms/registration-store";
import {
  setPreviewDate,
  updateRestriction,
  usePreviewDate,
  useRestrictions,
} from "@/lib/rooms/restriction-store";
import { useRoomTypeList } from "@/lib/rooms/room-type-store";
import { useAccount } from "@/lib/settings/settings-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import { Checkbox } from "../ui/checkbox";
import { Modal, ModalButton, ModalFooter } from "../ui/modal";
import { PageSpinner } from "../ui/page-spinner";
import { focusRing } from "../maintenance/maintenance-parts";
import { useNightCells } from "./nightly-availability";
import { RestrictionBlockModal } from "./restriction-modals";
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

type Props = { propertyId: string; roomTypes: ApprovedRoomType[] };

export function RestrictionRoute({
  propertyId,
  roomTypes,
  reference,
}: Props & { reference: string }) {
  const today = useToday();
  const restrictions = useRestrictions(propertyId);
  const typeList = useRoomTypeList(propertyId, roomTypes);
  if (!today) return <PageSpinner />;
  const restriction = restrictions.find(
    (item) => item.reference.toLowerCase() === reference.toLowerCase(),
  );
  if (!restriction)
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
  const typeName =
    typeList.find((type) => type.id === restriction.roomTypeId)?.name ??
    "Room type";
  const props = { propertyId, restriction, typeName, today, typeList };
  if (restriction.kind === "block") return <BlockRestriction {...props} />;
  if (restriction.kind === "sale") return <SaleRestriction {...props} />;
  return <AdminRestriction {...props} />;
}

type DetailProps = {
  propertyId: string;
  restriction: Restriction;
  typeName: string;
  today: string;
  typeList: { id: string; name: string }[];
};

function closureStamp(asOf: string, today: string) {
  const now = new Date();
  if (asOf === today) return now.toISOString();
  const [year, month, day] = asOf.split("-").map(Number);
  return new Date(
    year,
    month - 1,
    day,
    now.getHours(),
    now.getMinutes(),
  ).toISOString();
}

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

const detailReason = (restriction: Restriction) =>
  restriction.blockReason === "maintenance"
    ? "Maintenance / repair"
    : restriction.reason;

function blockTone(
  restriction: Restriction,
  status: RestrictionStatus,
): PillTone {
  if (status === "scheduled") return "blue";
  if (status === "end-due") return "amber";
  if (status === "active")
    return restriction.source === "maintenance" ? "red" : "amber";
  return "gray";
}

type BlockModal = "cancel" | "confirm-end" | "end-closure" | "edit" | null;

function BlockRestriction({
  propertyId,
  restriction,
  typeName,
  today,
  typeList,
}: DetailProps) {
  const account = useAccount();
  const rooms = useAllRooms(propertyId);
  const preview = usePreviewDate(propertyId, restriction.reference);
  const [modal, setModal] = useState<BlockModal>(null);
  const asOf = preview ?? today;
  const status = restrictionStatus(restriction, asOf);
  const room = rooms.find((item) => matchesRoom(item, restriction.roomKey));
  const roomName = room?.name ?? restriction.roomKey?.split("-").at(-1) ?? "";
  const roomTitle = `Room ${roomName} · ${typeName}`;
  const propertyHref = `/properties/${propertyId}`;
  const roomHref = room
    ? `${propertyHref}/rooms/physical/${encodeURIComponent(room.id)}`
    : `${propertyHref}/rooms/physical`;
  const maintenance = restriction.source === "maintenance";
  const ownerUse = restriction.blockReason === "owner-use";
  const until = restriction.until ?? restriction.from;
  const label = detailReason(restriction);
  const asOfLabel = restriction.closed
    ? shortStamp(restriction.closed.at)
    : preview
      ? `${dayLabel(preview)} · 10:15 am`
      : shortStamp(new Date().toISOString());

  const physical =
    status === "scheduled"
      ? "No physical block active"
      : status === "active" || status === "end-due"
        ? maintenance
          ? "Maintenance block active"
          : ownerUse
            ? "Owner use active"
            : "Ordinary block active"
        : "No active physical block";
  const readyForAssignment =
    status === "scheduled"
      ? "Subject to current eligibility"
      : status === "active" || status === "end-due"
        ? "No"
        : room && !room.occupied && room.housekeeping === "ready"
          ? "Subject to current eligibility"
          : "No";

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
          Private use is still unresolved. Keep the room unavailable until the
          responsible person confirms the room has been vacated.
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
    if (restriction.closed && ownerUse)
      return (
        <Note tone="success" title="Private use ended">
          The room is Dirty and a housekeeping turnover task has been created.
          It is not ready for assignment.
        </Note>
      );
    if (restriction.closed)
      return (
        <Note tone="success" title={`${label} ended`}>
          Availability is recalculated. The last recorded housekeeping condition
          was preserved.
        </Note>
      );
    return (
      <Note tone="info" title="Block ended">
        The planned nights have passed and the room is no longer restricted.
      </Note>
    );
  })();

  const actions = (() => {
    if (maintenance)
      return {
        text: "Go to the linked issue to see progress, schedule, change dates or release according to permissions.",
        buttons: (
          <Link href={`${propertyHref}/maintenance`} className={primary}>
            View in Maintenance
          </Link>
        ),
      };
    if (status === "scheduled")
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
    if (status === "active" || status === "end-due")
      return ownerUse
        ? {
            text: "Confirm private use has actually ended, or extend the expected end after checking commitments. Escalate any conflict with a booked arrival.",
            buttons: (
              <>
                <button
                  type="button"
                  onClick={() => setModal("edit")}
                  className={secondary}
                >
                  Extend block
                </button>
                <button
                  type="button"
                  onClick={() => setModal("confirm-end")}
                  className={primary}
                >
                  Confirm use ended
                </button>
              </>
            ),
          }
        : {
            text: "End the administrative closure early if the room is no longer restricted, or extend after checking commitments.",
            buttons: (
              <>
                <button
                  type="button"
                  onClick={() => setModal("edit")}
                  className={secondary}
                >
                  Extend block
                </button>
                <button
                  type="button"
                  onClick={() => setModal("end-closure")}
                  className={primary}
                >
                  End closure
                </button>
              </>
            ),
          };
    if (restriction.closed?.status === "ended" && ownerUse)
      return {
        text: "Housekeeping will manage cleaning and inspection. A new Ready condition does not override remaining restrictions or commitments.",
        buttons: (
          <Link href={`${propertyHref}/housekeeping`} className={primary}>
            View housekeeping task
          </Link>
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

  const close = (
    closedStatus: "ended" | "cancelled",
    event: { title: string; summary: string },
    note?: string,
  ) => {
    const at = closureStamp(asOf, today);
    updateRestriction(propertyId, restriction.reference, {
      closed: { status: closedStatus, at, note },
    });
    if (room && room.block?.from === restriction.from)
      setRoomBlocks(propertyId, [room.id], null);
    if (room)
      recordRoomEvent(propertyId, room.id, {
        kind: "inventory",
        icon: "block",
        title: event.title,
        summary: event.summary,
        by: account.name,
        role: "Property Manager",
        changes: [{ label: "Reference", value: restriction.reference }],
        reason: note,
      });
    setModal(null);
  };

  const previewOptions =
    maintenance || restriction.closed
      ? null
      : [
          {
            label: "Before start",
            active: status === "scheduled",
            onSelect: () =>
              setPreviewDate(
                propertyId,
                restriction.reference,
                today < restriction.from
                  ? null
                  : shiftDay(restriction.from, -2),
              ),
          },
          {
            label: "During block",
            active: status === "active",
            onSelect: () =>
              setPreviewDate(
                propertyId,
                restriction.reference,
                today >= restriction.from && today < until
                  ? null
                  : restriction.from,
              ),
          },
          {
            label: "After expected end",
            active: status === "end-due" || status === "ended",
            onSelect: () =>
              setPreviewDate(
                propertyId,
                restriction.reference,
                today >= until ? null : until,
              ),
          },
        ];

  return (
    <PageFrame
      propertyId={propertyId}
      crumb={restriction.reference}
      title={`Restriction ${restriction.reference}`}
      description="View the restriction, its operational impact and permitted actions."
    >
      <SummaryCard
        open={status === "ended" || status === "cancelled"}
        title={roomTitle}
        subtitle={label}
        inlineStatus
        status={
          <Pill tone={blockTone(restriction, status)}>
            {statusLabels[status]}
          </Pill>
        }
        columns={[
          {
            label: "Source",
            value: maintenance
              ? `Maintenance · ${restriction.issue}`
              : "Rooms & Inventory",
          },
          { label: "As of", value: asOfLabel },
        ]}
      />
      <div className="mt-4">{banner}</div>
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">Restriction details</h2>
          <SummaryRows
            className="mt-2"
            rows={[
              { label: "Reference", value: restriction.reference },
              { label: "Reason", value: label },
              {
                label: "First blocked night",
                value: longDayLabel(restriction.from),
              },
              {
                label: "First night after planned block",
                value: longDayLabel(until),
              },
              { label: "Created by", value: restriction.createdBy },
              {
                label:
                  restriction.closed?.status === "cancelled"
                    ? "Cancelled"
                    : "Actual end",
                value: restriction.closed
                  ? shortStamp(restriction.closed.at)
                  : "Not recorded",
              },
            ]}
          />
        </section>
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">Current room status</h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Independent of the restriction&apos;s lifecycle.
          </p>
          <SummaryRows
            className="mt-2"
            rows={[
              {
                label: "Guest occupancy",
                value:
                  status === "end-due"
                    ? "Vacant of booked guests"
                    : room?.occupied
                      ? "Occupied"
                      : "Vacant",
              },
              {
                label: "Housekeeping",
                value: room
                  ? `${housekeepingLabels[room.housekeeping]}${status === "end-due" ? " (last recorded)" : ""}`
                  : "—",
              },
              { label: "Physical restriction", value: physical },
              { label: "Ready for assignment", value: readyForAssignment },
            ]}
          />
          <div className="mt-4 flex justify-end">
            <Link href={roomHref} className={linkClasses}>
              View physical room
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
      <ActionsCard
        title="Available actions"
        text={actions.text}
        historyHref={room ? `${roomHref}/history` : undefined}
      >
        {actions.buttons}
      </ActionsCard>

      {modal === "cancel" ? (
        <ConfirmModal
          title="Cancel scheduled block?"
          description={`${restriction.reference} · ${roomTitle}`}
          text={`This block has not started. Cancelling it removes the scheduled restriction for ${nightSpan(restriction.from, until)}. Current room condition will not change.`}
          noteTitle="No cleaning handover"
          noteText="No physical use occurred. No housekeeping task will be created."
          cancelLabel="Go back"
          confirmLabel="Cancel block"
          onClose={() => setModal(null)}
          onConfirm={() => {
            close("cancelled", {
              title: "Block cancelled",
              summary: `${restriction.reference} · ${label}`,
            });
            toast({
              title: "Block cancelled",
              description: `${restriction.reference} was cancelled before it started.`,
              tone: "success",
            });
          }}
        />
      ) : null}
      {modal === "end-closure" ? (
        <ConfirmModal
          title={`End ${label.toLowerCase()}?`}
          description={`${restriction.reference} · ${roomTitle}`}
          text="End the administrative restriction early. No private use or maintenance work has taken place. The last recorded housekeeping condition will be preserved."
          noteTitle="Availability is recalculated"
          noteText="Other blocks, commitments and readiness checks still apply. No cleaning task is created merely for ending an unused closure."
          cancelLabel="Cancel"
          confirmLabel="End closure"
          onClose={() => setModal(null)}
          onConfirm={() => {
            close("ended", {
              title: "Closure ended",
              summary: `${restriction.reference} · ${label}`,
            });
            toast({
              title: "Closure ended",
              description: `Room ${roomName} is no longer restricted by ${restriction.reference}.`,
              tone: "success",
            });
          }}
        />
      ) : null}
      {modal === "confirm-end" ? (
        <ConfirmUseEndedModal
          reference={restriction.reference}
          roomTitle={roomTitle}
          roomName={roomName}
          onClose={() => setModal(null)}
          onConfirm={(note) => {
            close(
              "ended",
              {
                title: "Private use ended",
                summary: `${restriction.reference} · Room routed to cleaning`,
              },
              note,
            );
            if (room) {
              updateRoomRecord(propertyId, room.id, { housekeeping: "dirty" });
              recordRoomEvent(propertyId, room.id, {
                kind: "housekeeping",
                icon: "dirty",
                title: "Room marked Dirty",
                summary: "Turnover after private use",
                by: "System",
                role: "Automated",
                changes: [],
              });
            }
            toast({
              title: "Private use ended",
              description: `Room ${roomName} was routed to housekeeping.`,
              tone: "success",
            });
          }}
        />
      ) : null}
      {modal === "edit" ? (
        <RestrictionBlockModal
          propertyId={propertyId}
          types={typeList}
          rooms={rooms.filter((item) => !item.retired)}
          title={status === "scheduled" ? "Edit block" : "Extend block"}
          initialDraft={{
            roomTypeId: restriction.roomTypeId,
            roomIds: room ? [room.id] : [],
            from: restriction.from,
            until: status === "scheduled" ? until : shiftDay(until, 1),
            reason: restriction.blockReason ?? "temporary",
            note: restriction.note ?? "",
            editing: restriction.reference,
          }}
          onClose={() => setModal(null)}
        />
      ) : null}
      {previewOptions ? <PreviewPill options={previewOptions} /> : null}
    </PageFrame>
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
  onClose: () => void;
  onConfirm: () => void;
}) {
  const [pending, setPending] = useState(false);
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
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          {cancelLabel}
        </ModalButton>
        <ModalButton
          pending={pending}
          onClick={async () => {
            setPending(true);
            await wait(800);
            onConfirm();
          }}
        >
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
  roomName,
  onClose,
  onConfirm,
}: {
  reference: string;
  roomTitle: string;
  roomName: string;
  onClose: () => void;
  onConfirm: (note?: string) => void;
}) {
  const [confirmed, setConfirmed] = useState(false);
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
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
          text={`The final relevant block release routes Room ${roomName} to cleaning. Other active blockers remain in effect.`}
        />
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton
          pending={pending}
          disabled={!confirmed}
          onClick={async () => {
            setPending(true);
            await wait(900);
            onConfirm(note.trim() || undefined);
          }}
        >
          Confirm end
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

const saleTones: Record<RestrictionStatus, PillTone> = {
  active: "amber",
  scheduled: "blue",
  "end-due": "amber",
  ended: "gray",
  cancelled: "gray",
};

function SaleRestriction({
  propertyId,
  restriction,
  typeName,
  today,
}: DetailProps) {
  const [reopening, setReopening] = useState(false);
  const cellOf = useNightCells(propertyId, today);
  const status = restrictionStatus(restriction, today);
  const channel = channelNames[restriction.channel];
  const channelTitle = restriction.channel === "all" ? "All-channel" : channel;
  const until = restriction.until ?? restriction.from;
  const ended = status === "ended" || status === "cancelled";
  const span = nightSpan(restriction.from, until);
  const shared = cellOf(restriction.roomTypeId, restriction.from, "direct");
  const propertyHref = `/properties/${propertyId}`;
  const other =
    restriction.channel === "marketplace"
      ? "Direct"
      : restriction.channel === "direct"
        ? "Marketplace"
        : null;

  return (
    <PageFrame
      propertyId={propertyId}
      crumb={restriction.reference}
      title={`Selling restriction ${restriction.reference}`}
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
            label: "As of",
            value: longStamp(
              restriction.closed?.at ?? new Date().toISOString(),
            ),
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
              {
                label: "First restricted night",
                value: longDayLabel(restriction.from),
              },
              {
                label: "First night after scheduled restriction",
                value: longDayLabel(until),
              },
              { label: "Reason", value: restriction.reason },
              { label: "Created by", value: restriction.createdBy },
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
              {
                label: `${dayLabel(restriction.from)} · shared capacity before the pause`,
                value: `${shared.available} ${shared.available === 1 ? "room" : "rooms"}`,
              },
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
        historyHref={`${propertyHref}/rooms/types/${restriction.roomTypeId}?tab=activity`}
      >
        {ended ? (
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
          title={`${typeName} · ${restriction.reference} · ${span}`}
          onClose={() => setReopening(false)}
          onConfirm={() => {
            updateRestriction(propertyId, restriction.reference, {
              closed: { status: "ended", at: new Date().toISOString() },
            });
            toast({
              title: "Selling reopened",
              description: `${typeName} can accept new ${channel} bookings again.`,
              tone: "success",
            });
            setReopening(false);
          }}
        />
      ) : null}
    </PageFrame>
  );
}

function ReopenModal({
  title,
  onClose,
  onConfirm,
}: {
  title: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const [pending, setPending] = useState(false);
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
        <p className="mt-4 text-xs text-ink-muted">
          Availability, effective terms and readiness will be checked using the
          shared service.
        </p>
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton
          pending={pending}
          onClick={async () => {
            setPending(true);
            await wait(900);
            onConfirm();
          }}
        >
          Reopen selling
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

function AdminRestriction({ propertyId, restriction, typeName }: DetailProps) {
  const lifted = Boolean(restriction.closed);
  const propertyHref = `/properties/${propertyId}`;
  const heading = lifted
    ? "Marketplace restriction ended"
    : "Marketplace sales restricted";
  return (
    <PageFrame
      propertyId={propertyId}
      crumb={heading}
      title={heading}
      description="StayCity Administration manages this restriction."
    >
      <SummaryCard
        open={lifted}
        title={typeName}
        subtitle="StayCity sales restriction"
        status={
          <Pill tone={lifted ? "gray" : "amber"}>
            {lifted ? "Ended" : "Active"}
          </Pill>
        }
        columns={[
          {
            label: "Sales channel",
            value: channelScopeLabels[restriction.channel],
          },
          { label: "Managed by", value: "StayCity Administration" },
        ]}
      />
      <div className="mt-4">
        {lifted ? (
          <Note
            tone="success"
            title="StayCity lifted the Marketplace restriction"
          >
            {typeName} can accept Marketplace bookings when inventory and
            booking rules permit. Existing stays are protected.
          </Note>
        ) : (
          <Note tone="warning" title="New Marketplace bookings restricted">
            Direct bookings can continue, subject to availability and booking
            rules. Existing stays are protected.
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
              { label: "Source", value: "StayCity Administration" },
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
                label: "New Marketplace bookings",
                value: lifted ? (
                  <Pill tone="green">Eligible again</Pill>
                ) : (
                  <Pill tone="amber">Restricted</Pill>
                ),
              },
              {
                label: "New Direct bookings",
                value: "Open · subject to availability",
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
            ? "Check the calendar for Marketplace availability before accepting a new booking."
            : "Contact StayCity about the listing reassessment and the steps to lift the restriction."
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
      <PreviewPill
        options={[
          {
            label: "Restricted",
            active: !lifted,
            onSelect: () =>
              updateRestriction(propertyId, restriction.reference, {
                closed: undefined,
              }),
          },
          {
            label: "Lifted",
            active: lifted,
            onSelect: () =>
              updateRestriction(propertyId, restriction.reference, {
                closed: { status: "ended", at: new Date().toISOString() },
              }),
          },
        ]}
      />
    </PageFrame>
  );
}
