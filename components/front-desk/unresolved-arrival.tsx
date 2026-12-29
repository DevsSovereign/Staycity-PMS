"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import {
  BedDouble,
  CalendarDays,
  Clock,
  ExternalLink,
  TriangleAlert,
} from "lucide-react";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { Checkbox } from "@/components/ui/checkbox";
import { FormAlert } from "@/components/ui/form-alert";
import { fieldError } from "@/lib/api/errors";
import type { DeskStayRow } from "@/lib/api/front-desk";
import { reservationsApi } from "@/lib/api/reservations";
import { fullDay, stayRange } from "@/lib/front-desk/format";
import { useRefreshDesk } from "@/lib/front-desk/queries";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import {
  Callout,
  DeskDialog,
  FormRow,
  Pill,
  Spinner,
  deskHrefs,
  fieldClasses,
  primaryAction,
  secondaryAction,
  textLink,
  warningAction,
} from "./front-desk-parts";

export function UnresolvedArrivalModal({
  rows,
  onClose,
  onCheckIn,
  onLate,
  onNoShow,
}: {
  rows: DeskStayRow[];
  onClose: () => void;
  onCheckIn: (row: DeskStayRow) => void;
  onLate: (row: DeskStayRow) => void;
  onNoShow: (row: DeskStayRow) => void;
}) {
  const { routeKey, property, can } = useWorkspace();
  const hrefs = deskHrefs(routeKey);
  const canView = can("reservations.read");
  const canReserve = can("reservations.write");
  const canDesk = can("frontdesk.write");
  return (
    <DeskDialog
      title="Review unresolved arrivals"
      subtitle={`${rows.length} arrival${rows.length === 1 ? "" : "s"} from a previous day need${rows.length === 1 ? "s" : ""} an update.`}
      onClose={onClose}
      size="lg"
      footer={
        <button type="button" onClick={onClose} className={secondaryAction}>
          Close
        </button>
      }
    >
      <div className="flex flex-col gap-4">
        {rows.map((row) => (
          <div key={row.stayId}>
            <p className="flex items-center gap-2 rounded-lg bg-[#eef3f9] px-3.5 py-2.5 text-[13px] font-semibold text-ink">
              <CalendarDays
                className="size-4 text-brand-500"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              Expected arrival · {fullDay(row.checkInDate)}
            </p>
            <section className="mt-3 rounded-xl border border-line px-4 py-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="text-lg font-bold text-ink">
                  {row.guestName} · {row.reservationReference}
                </h3>
                <Pill tone="amber" icon={Clock}>
                  Arrival overdue
                </Pill>
              </div>
              <p className="mt-1.5 flex items-center gap-2 text-[13px] text-ink-muted">
                <BedDouble
                  className="size-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                {row.offerName}
              </p>
              <p className="mt-1 flex items-center gap-2 text-[13px] text-ink-muted">
                <CalendarDays
                  className="size-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                Stay {stayRange(row.checkInDate, row.checkOutDate)}
              </p>
              <div className="mt-3 grid grid-cols-2 border-t border-line pt-3">
                {[
                  ["Scheduled arrival", fullDay(row.checkInDate)],
                  ["Standard check-in", property.checkInTime],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="min-w-0 px-1 not-first:border-l not-first:border-line not-first:pl-4"
                  >
                    <p className="text-xs text-ink-muted">{label}</p>
                    <p className="mt-1 text-[15px] font-bold text-ink">
                      {value}
                    </p>
                  </div>
                ))}
              </div>
              <Callout tone="info" className="mt-3">
                <span className="text-xs text-ink">
                  The reservation is still confirmed. Verify whether the guest
                  has arrived before taking action.
                </span>
              </Callout>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {canView ? (
                  <Link
                    href={hrefs.reservation(row.reservationId)}
                    className={cn(textLink, "mr-auto underline")}
                  >
                    View reservation
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </Link>
                ) : (
                  <span className="mr-auto" />
                )}
                {canReserve ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onLate(row)}
                      className={secondaryAction}
                    >
                      Record late arrival
                    </button>
                    <button
                      type="button"
                      onClick={() => onNoShow(row)}
                      className={warningAction}
                    >
                      <TriangleAlert
                        className="size-4"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      Mark as no-show
                    </button>
                  </>
                ) : null}
                {canDesk ? (
                  <button
                    type="button"
                    onClick={() => onCheckIn(row)}
                    className={primaryAction}
                  >
                    Check in
                  </button>
                ) : null}
              </div>
            </section>
          </div>
        ))}
      </div>
    </DeskDialog>
  );
}

export function LateArrivalModal({
  row,
  onClose,
}: {
  row: DeskStayRow;
  onClose: () => void;
}) {
  const { propertyId } = useWorkspace();
  const refresh = useRefreshDesk();
  const [until, setUntil] = useState("");
  const [note, setNote] = useState("");
  const mutation = useMutation({
    mutationFn: () =>
      reservationsApi.lateArrival(propertyId, row.reservationId, {
        until: new Date(until).toISOString(),
        note: note.trim() || undefined,
      }),
    onSuccess: async () => {
      await refresh();
      toast({ title: "Late arrival recorded." });
      onClose();
    },
  });
  const busy = mutation.isPending;
  return (
    <DeskDialog
      title="Record late arrival"
      subtitle={`${row.guestName} · ${row.reservationReference}`}
      onClose={onClose}
      size="md"
      busy={busy}
      footer={
        <>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className={cn(secondaryAction, "mr-auto")}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={until === "" || busy}
            aria-busy={busy || undefined}
            onClick={() => mutation.mutate()}
            className={cn(primaryAction, "min-w-[150px]")}
          >
            {busy ? <Spinner /> : "Record late arrival"}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <FormAlert error={mutation.error} />
        <FormRow
          label="Expected arrival by"
          required
          htmlFor="late-until"
          compact
          error={fieldError(mutation.error, "until")}
        >
          <input
            id="late-until"
            type="datetime-local"
            required
            value={until}
            onChange={(event) => setUntil(event.target.value)}
            className={fieldClasses}
          />
        </FormRow>
        <FormRow
          label="Note (optional)"
          htmlFor="late-arrival-note"
          compact
          error={fieldError(mutation.error, "note")}
        >
          <textarea
            id="late-arrival-note"
            rows={2}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Add a note"
            className={cn(fieldClasses, "h-auto py-2")}
          />
        </FormRow>
        <Callout tone="info">
          The reservation stays confirmed and the room is held for the guest.
        </Callout>
      </div>
    </DeskDialog>
  );
}

export function NoShowModal({
  row,
  onClose,
}: {
  row: DeskStayRow;
  onClose: () => void;
}) {
  const { propertyId } = useWorkspace();
  const refresh = useRefreshDesk();
  const [note, setNote] = useState("");
  const [outsideGrace, setOutsideGrace] = useState(false);
  const mutation = useMutation({
    mutationFn: () =>
      reservationsApi.noShow(propertyId, row.reservationId, {
        note: note.trim() || undefined,
        confirmOutsideGrace: outsideGrace,
      }),
    onSuccess: async () => {
      await refresh();
      toast({ title: "Arrival marked as no-show." });
      onClose();
    },
  });
  const busy = mutation.isPending;
  return (
    <DeskDialog
      title="Mark as no-show"
      subtitle={`${row.guestName} · ${row.reservationReference}`}
      onClose={onClose}
      size="md"
      busy={busy}
      footer={
        <>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className={cn(secondaryAction, "mr-auto")}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            aria-busy={busy || undefined}
            onClick={() => mutation.mutate()}
            className={cn(warningAction, "min-w-[150px]")}
          >
            {busy ? <Spinner /> : "Mark as no-show"}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <FormAlert error={mutation.error} />
        <FormRow
          label="Note (optional)"
          htmlFor="no-show-note"
          compact
          error={fieldError(mutation.error, "note")}
        >
          <textarea
            id="no-show-note"
            rows={2}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Add a note"
            className={cn(fieldClasses, "h-auto py-2")}
          />
        </FormRow>
        <label className="flex items-center gap-2.5 text-[13px] text-ink">
          <Checkbox
            checked={outsideGrace}
            onChange={(event) => setOutsideGrace(event.target.checked)}
          />
          Confirm the no-show even if the arrival grace period has not ended.
        </label>
        <Callout tone="warning">
          The reservation is recorded as a no-show. Anyone with reservation
          access can reinstate it later.
        </Callout>
      </div>
    </DeskDialog>
  );
}
