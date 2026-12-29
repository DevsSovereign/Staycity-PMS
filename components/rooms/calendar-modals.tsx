"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
import { reservationKeys, reservationsApi } from "@/lib/api/reservations";
import { setupApi, setupKeys, type SetupRecords } from "@/lib/api/setup";
import { dateKey, shiftDay } from "@/lib/rooms/format";
import { useAllBlocks, useSetupRecords, useToday } from "@/lib/rooms/inventory";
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
  onReviewReservations?: () => void;
  onReviewBlocks: () => void;
  onBlockDates?: () => void;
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
          {bookings && onReviewReservations ? (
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
          {blocks || onBlockDates ? (
            <button
              type="button"
              onClick={blocks ? onReviewBlocks : onBlockDates}
              className={linkClasses}
            >
              {blocks ? "Review date blocks" : "Block dates"}
            </button>
          ) : null}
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

const bookingWindow = 180;

export function OpeningCalendarNotice({
  onBlockDates,
}: {
  onBlockDates?: () => void;
}) {
  const { propertyId, routeKey, can } = useWorkspace();
  const router = useRouter();
  const today = useToday();
  const records = useSetupRecords();
  const [open, setOpen] = useState(false);
  const opening = records.data?.openingCalendar ?? null;
  const visible =
    can("setup.write") && records.isSuccess && !opening?.confirmedAt;
  const bookingsEnd = today ? shiftDay(today, bookingWindow) : "";
  const calendar = useQuery({
    queryKey: reservationKeys.calendar(propertyId, today ?? "", bookingsEnd),
    queryFn: () =>
      reservationsApi.calendar(propertyId, today ?? "", bookingsEnd),
    enabled: visible && Boolean(today),
  });
  const blocks = useAllBlocks();

  if (!visible) return null;

  const bookings = (calendar.data?.rows ?? [])
    .flatMap((row) => row.stays)
    .filter((stay) => !today || stay.until > today).length;
  const openBlocks = (blocks.data ?? []).filter(
    (block) => block.status === "ACTIVE" || block.status === "SCHEDULED",
  ).length;

  return (
    <>
      <section className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-brand-500/15 bg-brand-50 p-4 sm:p-5">
        <div className="flex items-center gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-brand-500/15 bg-surface text-brand-600">
            <CalendarDays className="size-5" strokeWidth={1.75} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-base font-bold text-ink">
                Opening calendar review
              </h2>
              <span className="inline-flex h-6 items-center rounded-full bg-[#fef3e6] px-2.5 text-[11px] font-semibold text-[#b25e09]">
                Needs confirmation
              </span>
            </div>
            <p className="mt-0.5 text-xs text-ink-muted">
              Confirm that existing bookings and unavailable dates are accounted
              for.
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={calendar.isPending || blocks.isPending}
          onClick={() => setOpen(true)}
          className={cn(
            "inline-flex h-10 min-w-[160px] items-center justify-center rounded-lg bg-brand-500 px-5 text-[13px] font-semibold text-white transition-colors hover:bg-brand-600 disabled:pointer-events-none disabled:bg-brand-500/40",
            focusRing,
          )}
        >
          Review &amp; confirm
        </button>
      </section>
      {open ? (
        <ConfirmCalendarModal
          bookings={bookings}
          blocks={openBlocks}
          openingCalendar={opening}
          onClose={() => setOpen(false)}
          onReviewReservations={
            can("reservations.read")
              ? () => router.push(`/properties/${routeKey}/reservations`)
              : undefined
          }
          onReviewBlocks={() =>
            router.push(`/properties/${routeKey}/rooms/blocks`)
          }
          onBlockDates={
            onBlockDates
              ? () => {
                  setOpen(false);
                  onBlockDates();
                }
              : undefined
          }
        />
      ) : null}
    </>
  );
}
