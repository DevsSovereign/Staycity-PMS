"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Check } from "lucide-react";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalFieldClasses,
  modalLabelClasses,
} from "@/components/ui/modal";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { fieldError } from "@/lib/api/errors";
import { setupApi, setupKeys, type SetupRecords } from "@/lib/api/setup";
import { dateKey } from "@/lib/rooms/format";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { FormAlert } from "../ui/form-alert";
import { focusRing } from "../maintenance/maintenance-parts";
import { ModalIcon } from "./block-dates-modal";

type ConfirmCalendarModalProps = {
  bookings: number;
  blocks: number;
  openingCalendar: SetupRecords["openingCalendar"];
  onClose: () => void;
  onReviewReservations: () => void;
  onReviewBlocks: () => void;
  onBlockDates: () => void;
};

function FieldMessage({ message }: { message?: string }) {
  return message ? <p className="mt-1 text-xs text-danger">{message}</p> : null;
}

export function ConfirmCalendarModal({
  bookings,
  blocks,
  openingCalendar,
  onClose,
  onReviewReservations,
  onReviewBlocks,
  onBlockDates,
}: ConfirmCalendarModalProps) {
  const { propertyId, property } = useWorkspace();
  const queryClient = useQueryClient();
  const [checked, setChecked] = useState(false);
  const [openingDate, setOpeningDate] = useState(
    dateKey(openingCalendar?.openingDate) ?? "",
  );
  const [closingDate, setClosingDate] = useState(
    dateKey(openingCalendar?.closingDate) ?? "",
  );
  const [note, setNote] = useState(openingCalendar?.note ?? "");
  const empty = bookings === 0 && blocks === 0;

  const mutation = useMutation({
    mutationFn: () =>
      setupApi.confirmOpeningCalendar(propertyId, {
        openingDate,
        closingDate: closingDate || null,
        note: note.trim() || undefined,
        confirm: true,
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: setupKeys.records(propertyId),
        }),
        queryClient.invalidateQueries({
          queryKey: setupKeys.readiness(propertyId),
        }),
      ]);
      toast({
        title: "Opening calendar confirmed",
        description: "The calendar check for Marketplace setup is complete.",
      });
      onClose();
    },
  });
  const pending = mutation.isPending;

  const linkClasses = cn(
    "mt-2 w-fit rounded text-xs font-semibold text-brand-600 hover:text-brand-700",
    focusRing,
  );

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      size="lg"
      icon={<ModalIcon icon={CalendarDays} />}
      title="Confirm opening calendar"
      description={`Review any existing stays and unavailable dates for ${property.name}.`}
    >
      <FormAlert error={mutation.error} className="mb-4" />
      <p className="text-xs font-semibold text-ink">
        Current and upcoming records across all dates
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col rounded-lg border border-line bg-canvas/60 p-3.5">
          <p className="text-2xl leading-none font-bold text-ink">{bookings}</p>
          <p className="mt-2 text-[13px] font-semibold text-ink">
            Existing bookings
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            {bookings
              ? "Reservations already confirmed"
              : "No existing bookings recorded"}
          </p>
          {bookings ? (
            <button
              type="button"
              onClick={onReviewReservations}
              className={linkClasses}
            >
              Review reservations
            </button>
          ) : null}
        </div>
        <div className="flex flex-col rounded-lg border border-line bg-canvas/60 p-3.5">
          <p className="text-2xl leading-none font-bold text-ink">{blocks}</p>
          <p className="mt-2 text-[13px] font-semibold text-ink">
            Unavailable date blocks
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            {blocks
              ? "Includes maintenance and other closures"
              : "No date blocks recorded"}
          </p>
          <button
            type="button"
            onClick={blocks ? onReviewBlocks : onBlockDates}
            className={linkClasses}
          >
            {blocks ? "Review date blocks" : "Block dates"}
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="opening-date" className={modalLabelClasses}>
            Opening date <span className="text-danger">*</span>
          </label>
          <input
            id="opening-date"
            type="date"
            required
            value={openingDate}
            aria-invalid={Boolean(fieldError(mutation.error, "openingDate"))}
            onChange={(event) => setOpeningDate(event.target.value)}
            className={modalFieldClasses}
          />
          <FieldMessage message={fieldError(mutation.error, "openingDate")} />
        </div>
        <div>
          <label htmlFor="closing-date" className={modalLabelClasses}>
            Closing date
          </label>
          <input
            id="closing-date"
            type="date"
            value={closingDate}
            aria-invalid={Boolean(fieldError(mutation.error, "closingDate"))}
            onChange={(event) => setClosingDate(event.target.value)}
            className={modalFieldClasses}
          />
          <FieldMessage message={fieldError(mutation.error, "closingDate")} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="opening-note" className={modalLabelClasses}>
            Note
          </label>
          <input
            id="opening-note"
            value={note}
            aria-invalid={Boolean(fieldError(mutation.error, "note"))}
            onChange={(event) => setNote(event.target.value)}
            className={modalFieldClasses}
          />
          <FieldMessage message={fieldError(mutation.error, "note")} />
        </div>
      </div>

      <label
        className={cn(
          "relative mt-4 flex cursor-pointer items-start gap-3 rounded-lg border px-3.5 py-3 transition-colors",
          checked
            ? "border-brand-500/30 bg-brand-50"
            : "border-line bg-surface hover:border-line-strong",
        )}
      >
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => setChecked(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={cn(
            "mt-px flex size-[18px] shrink-0 items-center justify-center rounded border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500/30",
            checked
              ? "border-brand-500 bg-brand-500 text-white"
              : "border-line-strong bg-surface",
          )}
        >
          {checked ? <Check className="size-3" strokeWidth={3} /> : null}
        </span>
        <span className="text-[13px] font-semibold text-ink">
          {empty
            ? "I confirm there are no existing bookings or unavailable dates to record."
            : "I confirm all existing bookings and unavailable dates have been recorded."}
        </span>
      </label>
      <p className="mt-3 text-xs text-ink-muted">
        This completes the calendar check for Marketplace setup.
      </p>

      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton
          pending={pending}
          disabled={!checked || !openingDate}
          onClick={() => mutation.mutate()}
        >
          Confirm calendar
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}
