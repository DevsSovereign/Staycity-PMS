"use client";

import { useId, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { FieldError } from "@/components/ui/field-error";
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
import { fieldError } from "@/lib/api/errors";
import { reservationsApi } from "@/lib/api/reservations";

type StatusModalProps = {
  onClose: () => void;
  reservationId: string;
  title: string;
  meta: string;
  source: string;
  onDone: () => void;
};

export function LateArrivalModal({
  onClose,
  reservationId,
  title,
  meta,
  source,
  onDone,
}: StatusModalProps) {
  const id = useId();
  const { propertyId } = useWorkspace();
  const [until, setUntil] = useState("");
  const [note, setNote] = useState("");

  const record = useMutation({
    mutationFn: () =>
      reservationsApi.lateArrival(propertyId, reservationId, {
        until: new Date(until).toISOString(),
        note: note.trim() || undefined,
      }),
    onSuccess: onDone,
  });

  return (
    <Modal
      onClose={onClose}
      busy={record.isPending}
      title="Record late arrival"
      description="Hold the booking for a guest who has told you they will arrive late."
    >
      <ModalSummary title={title} meta={meta} aside={source} />

      <FormAlert error={record.error} className="mt-4" />

      <div className="mt-4">
        <label htmlFor={`${id}-until`} className={modalLabelClasses}>
          Expected arrival
        </label>
        <input
          id={`${id}-until`}
          type="datetime-local"
          required
          value={until}
          onChange={(e) => setUntil(e.target.value)}
          className={modalFieldClasses}
        />
        <FieldError
          id={`${id}-until-error`}
          message={fieldError(record.error, "until")}
        />
      </div>

      <div className="mt-4">
        <label htmlFor={`${id}-note`} className={modalLabelClasses}>
          Internal note (optional)
        </label>
        <input
          id={`${id}-note`}
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Flight delayed, guest called ahead."
          className={modalFieldClasses}
        />
      </div>

      <ModalFooter>
        <ModalButton
          tone="secondary"
          onClick={onClose}
          disabled={record.isPending}
        >
          Cancel
        </ModalButton>
        <ModalButton
          pending={record.isPending}
          disabled={!until}
          onClick={() => record.mutate()}
        >
          Record late arrival
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

export function ReinstateModal({
  onClose,
  reservationId,
  title,
  meta,
  source,
  onDone,
}: StatusModalProps) {
  const id = useId();
  const { propertyId } = useWorkspace();
  const [note, setNote] = useState("");

  const reinstate = useMutation({
    mutationFn: () =>
      reservationsApi.reinstate(
        propertyId,
        reservationId,
        note.trim() || undefined,
      ),
    onSuccess: onDone,
  });

  return (
    <Modal
      onClose={onClose}
      busy={reinstate.isPending}
      title="Reinstate reservation"
      description="Undo the no-show so the guest can still be checked in."
    >
      <ModalSummary title={title} meta={meta} aside={source} />

      <FormAlert error={reinstate.error} className="mt-4" />

      <div className="mt-4">
        <label htmlFor={`${id}-note`} className={modalLabelClasses}>
          Internal note (optional)
        </label>
        <input
          id={`${id}-note`}
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Guest arrived after the no-show was recorded."
          className={modalFieldClasses}
        />
      </div>

      <ModalFooter>
        <ModalButton
          tone="secondary"
          onClick={onClose}
          disabled={reinstate.isPending}
        >
          Keep no-show
        </ModalButton>
        <ModalButton
          pending={reinstate.isPending}
          onClick={() => reinstate.mutate()}
        >
          Reinstate reservation
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}
