"use client";

import { useId, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { TriangleAlert } from "lucide-react";
import { FieldError } from "@/components/ui/field-error";
import { FormAlert } from "@/components/ui/form-alert";
import {
  OptionSelect,
  useOptionRequiresNote,
} from "@/components/ui/option-select";
import {
  Modal,
  ModalButton,
  ModalFooter,
  ModalSummary,
  modalFieldClasses,
  modalLabelClasses,
} from "@/components/ui/modal";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { fieldError } from "@/lib/api/errors";
import { reservationsApi } from "@/lib/api/reservations";
import { cn } from "@/lib/utils/cn";
import { formatMoney } from "../format";

type CancelReservationModalProps = {
  onClose: () => void;
  reservationId: string;
  title: string;
  meta: string;
  source: string;
  received: number | null;
  currency: string;
  onCancelled: () => void;
};

export function CancelReservationModal({
  onClose,
  reservationId,
  title,
  meta,
  source,
  received,
  currency,
  onCancelled,
}: CancelReservationModalProps) {
  const id = useId();
  const { propertyId } = useWorkspace();
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const noteRequired = useOptionRequiresNote(
    "reservation.cancellationReasons",
    reason,
  );

  const cancel = useMutation({
    mutationFn: () =>
      reservationsApi.cancel(propertyId, reservationId, {
        reason: reason.trim(),
        note: note.trim() || undefined,
      }),
    onSuccess: onCancelled,
  });

  return (
    <Modal
      onClose={onClose}
      busy={cancel.isPending}
      size="lg"
      title="Cancel reservation"
      description="Review the booking and payment before cancelling this stay."
    >
      <ModalSummary title={title} meta={meta} aside={source} />

      <FormAlert error={cancel.error} className="mt-4" />

      <div className="mt-4">
        <label htmlFor={`${id}-reason`} className={modalLabelClasses}>
          Cancellation reason
        </label>
        <OptionSelect
          group="reservation.cancellationReasons"
          id={`${id}-reason`}
          required
          value={reason}
          onChange={setReason}
          placeholder="Select a reason"
          className={modalFieldClasses}
        />
        <FieldError
          id={`${id}-reason-error`}
          message={fieldError(cancel.error, "reason")}
        />
      </div>

      <div className="mt-4">
        <label htmlFor={`${id}-note`} className={modalLabelClasses}>
          {noteRequired ? "Internal note" : "Internal note (optional)"}
        </label>
        <textarea
          id={`${id}-note`}
          rows={3}
          required={noteRequired}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Add context for your team"
          className={cn(modalFieldClasses, "h-auto resize-none py-2.5")}
        />
        <FieldError
          id={`${id}-note-error`}
          message={fieldError(cancel.error, "note")}
        />
      </div>

      <div className="mt-4 rounded-lg border border-[#f7d9a4] bg-[#fffaf0] px-4 py-3.5">
        <p className="flex items-center gap-2 text-[13px] font-bold text-[#b45309]">
          <TriangleAlert className="size-4" strokeWidth={1.75} />
          Cancellation and deposit
        </p>
        <p className="mt-2 text-xs leading-5 text-ink-muted">
          Cancelling releases the booked inventory for these dates.
          <br />
          Review the property&apos;s cancellation terms and handle any refund
          separately.
        </p>
        <div className="mt-3 flex justify-between gap-4 border-t border-[#f7d9a4] pt-3 text-[13px]">
          <span className="font-semibold text-ink">
            Amount already received
          </span>
          <span className="font-bold text-ink">
            {formatMoney(received, currency)}
          </span>
        </div>
      </div>

      <ModalFooter>
        <ModalButton
          tone="secondary"
          onClick={onClose}
          disabled={cancel.isPending}
        >
          Keep reservation
        </ModalButton>
        <ModalButton
          tone="danger"
          pending={cancel.isPending}
          disabled={!reason.trim() || (noteRequired && !note.trim())}
          className="sm:min-w-[156px]"
          onClick={() => cancel.mutate()}
        >
          Cancel reservation
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}
