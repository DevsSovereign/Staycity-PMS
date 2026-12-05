"use client";

import { useId, useState, useTransition } from "react";
import { ChevronDown, TriangleAlert } from "lucide-react";
import {
  Modal,
  ModalButton,
  ModalFooter,
  ModalSummary,
  modalFieldClasses,
  modalLabelClasses,
} from "@/components/ui/modal";
import { nairaFormat } from "@/lib/data/room-types";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";

const reasons = [
  "Guest requested cancellation",
  "Duplicate booking",
  "Payment not received",
  "Change of travel plans",
  "Property unable to host",
  "Other",
];

type CancelReservationModalProps = {
  onClose: () => void;
  title: string;
  meta: string;
  source: string;
  received: number;
  receivedLabel: string;
  onConfirm: (reason: string, note: string) => void;
};

export function CancelReservationModal({
  onClose,
  title,
  meta,
  source,
  received,
  receivedLabel,
  onConfirm,
}: CancelReservationModalProps) {
  const id = useId();
  const [reason, setReason] = useState(reasons[0]);
  const [note, setNote] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      size="lg"
      title="Cancel reservation"
      description="Review the booking and payment before cancelling this stay."
    >
      <ModalSummary title={title} meta={meta} aside={source} />

      <div className="mt-4">
        <label htmlFor={`${id}-reason`} className={modalLabelClasses}>
          Cancellation reason
        </label>
        <div className="relative">
          <select
            id={`${id}-reason`}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={cn(
              modalFieldClasses,
              "cursor-pointer appearance-none pr-9 font-semibold",
            )}
          >
            {reasons.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-muted" />
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor={`${id}-note`} className={modalLabelClasses}>
          Internal note (optional)
        </label>
        <textarea
          id={`${id}-note`}
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Add context for your team"
          className={cn(modalFieldClasses, "h-auto resize-none py-2.5")}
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
          <span className="font-semibold text-ink">{receivedLabel}</span>
          <span className="font-bold text-ink">
            {nairaFormat.format(received)}
          </span>
        </div>
      </div>

      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Keep reservation
        </ModalButton>
        <ModalButton
          tone="danger"
          pending={pending}
          className="sm:min-w-[156px]"
          onClick={() =>
            startTransition(async () => {
              await wait(900);
              onConfirm(reason, note.trim());
            })
          }
        >
          Cancel reservation
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}
