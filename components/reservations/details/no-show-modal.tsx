"use client";

import { useId, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Info } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { FormAlert } from "@/components/ui/form-alert";
import {
  Modal,
  ModalButton,
  ModalFooter,
  ModalSummary,
  modalFieldClasses,
  modalLabelClasses,
} from "@/components/ui/modal";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { isApiError } from "@/lib/api/errors";
import { reservationsApi } from "@/lib/api/reservations";
import { formatDayHeader, parseDateKey } from "@/lib/utils/dates";
import { formatStamp } from "../format";

type NoShowModalProps = {
  onClose: () => void;
  reservationId: string;
  title: string;
  meta: string;
  source: string;
  checkIn: string | null;
  lateArrivalUntil: string | null;
  onRecorded: () => void;
};

export function NoShowModal({
  onClose,
  reservationId,
  title,
  meta,
  source,
  checkIn,
  lateArrivalUntil,
  onRecorded,
}: NoShowModalProps) {
  const id = useId();
  const { propertyId, property } = useWorkspace();
  const [verified, setVerified] = useState(false);
  const [note, setNote] = useState("");
  const [confirmOutsideGrace, setConfirmOutsideGrace] = useState(false);

  const record = useMutation({
    mutationFn: () =>
      reservationsApi.noShow(propertyId, reservationId, {
        note: note.trim() || undefined,
        ...(confirmOutsideGrace ? { confirmOutsideGrace: true } : {}),
      }),
    onSuccess: onRecorded,
    onError: (error) => {
      if (isApiError(error) && (error.status === 409 || error.status === 422)) {
        setConfirmOutsideGrace(true);
      }
    },
  });

  const weekdayDate = (key: string) =>
    formatDayHeader(parseDateKey(key)).replace(/^(\w+)/, "$1,");
  const late = formatStamp(lateArrivalUntil);

  const rows = [
    {
      label: "Scheduled check-in",
      value: checkIn
        ? `${weekdayDate(checkIn)} · ${property.checkInTime}`
        : property.checkInTime,
    },
    {
      label: "Approved late arrival",
      value: lateArrivalUntil ? `${late.date} · ${late.time}` : "None recorded",
    },
  ];

  return (
    <Modal
      onClose={onClose}
      busy={record.isPending}
      title="Mark as no-show"
      description="Use this when the arrival deadline has passed and the guest has not arrived."
    >
      <ModalSummary title={title} meta={meta} aside={source} />

      <section
        aria-label="Arrival window"
        className="mt-4 rounded-xl border border-line px-4 py-3.5"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line pb-2.5">
          <h3 className="text-[15px] font-bold text-ink">Arrival window</h3>
        </div>
        <dl className="mt-2.5 flex flex-col gap-2 text-xs">
          {rows.map((row) => (
            <div key={row.label} className="flex justify-between gap-4">
              <dt className="text-ink-muted">{row.label}</dt>
              <dd className="font-semibold text-ink">{row.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <FormAlert error={record.error} className="mt-3" />

      <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-[13px] font-semibold text-ink">
        <Checkbox
          checked={verified}
          onChange={(e) => setVerified(e.target.checked)}
        />
        I&apos;ve verified the guest has not arrived.
      </label>

      <div className="mt-4">
        <label htmlFor={`${id}-note`} className={modalLabelClasses}>
          Internal note (optional)
        </label>
        <input
          id={`${id}-note`}
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. No arrival recorded at Front Desk."
          className={modalFieldClasses}
        />
      </div>

      <p className="mt-4 flex items-center gap-2 rounded-lg bg-[#fef6e7] px-3.5 py-2.5 text-xs text-[#92400e]">
        <Info className="size-4 shrink-0" strokeWidth={1.75} />
        Review any fee or refund under the booking terms.
      </p>

      <ModalFooter>
        <ModalButton
          tone="secondary"
          onClick={onClose}
          disabled={record.isPending}
        >
          Keep reservation
        </ModalButton>
        <ModalButton
          tone="danger"
          pending={record.isPending}
          disabled={!verified}
          className="sm:min-w-[140px]"
          onClick={() => record.mutate()}
        >
          Mark as no-show
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}
