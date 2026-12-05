"use client";

import { useId, useState, useTransition } from "react";
import { Info } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Modal,
  ModalButton,
  ModalFooter,
  ModalSummary,
  modalFieldClasses,
  modalLabelClasses,
} from "@/components/ui/modal";
import { addDays, formatDayHeader, parseDateKey } from "@/lib/utils/dates";
import { wait } from "@/lib/utils/wait";

type NoShowModalProps = {
  onClose: () => void;
  title: string;
  meta: string;
  source: string;
  checkIn: string;
  onConfirm: (note: string) => void;
};

export function NoShowModal({
  onClose,
  title,
  meta,
  source,
  checkIn,
  onConfirm,
}: NoShowModalProps) {
  const id = useId();
  const [verified, setVerified] = useState(false);
  const [note, setNote] = useState("");
  const [now] = useState(() => new Date());
  const [pending, startTransition] = useTransition();

  const arrivalDay = parseDateKey(checkIn);
  const graceEnd = addDays(arrivalDay, 1);
  const graceEnded = now >= graceEnd;
  const weekdayDate = (date: Date) =>
    formatDayHeader(date).replace(/^(\w+)/, "$1,");

  const rows = [
    {
      label: "Check-in cut-off",
      value: `${weekdayDate(arrivalDay)} · 10:00 PM`,
    },
    {
      label: graceEnded
        ? "Two-hour grace period ended"
        : "Two-hour grace period ends",
      value: `${weekdayDate(graceEnd)} · 12:00 AM`,
    },
    { label: "Approved late arrival", value: "None recorded" },
  ];

  return (
    <Modal
      onClose={onClose}
      busy={pending}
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
          <span className="text-[11px] text-ink-muted">
            Property time · WAT
          </span>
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

      {graceEnded ? null : (
        <p className="mt-3 text-xs text-[#b45309]">
          The grace period has not ended yet. Only continue if you have
          confirmed the guest will not arrive.
        </p>
      )}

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
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Keep reservation
        </ModalButton>
        <ModalButton
          tone="danger"
          pending={pending}
          disabled={!verified}
          className="sm:min-w-[140px]"
          onClick={() =>
            startTransition(async () => {
              await wait(900);
              onConfirm(note.trim());
            })
          }
        >
          Mark as no-show
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}
