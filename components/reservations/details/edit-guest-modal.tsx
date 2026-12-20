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
import { reservationsApi, type ContactUpdate } from "@/lib/api/reservations";
import { joinPhone, splitPhone } from "../format";

export type GuestInfo = {
  name: string;
  email: string;
  phone: string;
};

type EditGuestModalProps = {
  onClose: () => void;
  reservationId: string;
  reference: string;
  source: string;
  guest: GuestInfo;
  onSaved: (guest: GuestInfo) => void;
};

export function EditGuestModal({
  onClose,
  reservationId,
  reference,
  source,
  guest,
  onSaved,
}: EditGuestModalProps) {
  const id = useId();
  const { propertyId } = useWorkspace();
  const initialPhone = splitPhone(guest.phone);
  const [name, setName] = useState(guest.name);
  const [email, setEmail] = useState(guest.email);
  const [countryCode, setCountryCode] = useState(initialPhone.countryCode);
  const [phone, setPhone] = useState(initialPhone.phone);

  const nextPhone = joinPhone(countryCode, phone);
  const changes: ContactUpdate = {
    ...(name.trim() !== guest.name.trim()
      ? { leadGuestName: name.trim() }
      : {}),
    ...(email.trim() !== guest.email.trim()
      ? { leadGuestEmail: email.trim() }
      : {}),
    ...(nextPhone !== guest.phone ? { leadGuestPhone: nextPhone } : {}),
  };
  const ready = Object.keys(changes).length > 0 && name.trim().length > 0;

  const save = useMutation({
    mutationFn: () =>
      reservationsApi.updateContact(propertyId, reservationId, changes),
    onSuccess: () =>
      onSaved({ name: name.trim(), email: email.trim(), phone: nextPhone }),
  });

  return (
    <Modal
      onClose={onClose}
      busy={save.isPending}
      title="Edit guest details"
      description="Update the lead guest's details for this reservation."
    >
      <ModalSummary title={reference} aside={source} />

      <FormAlert error={save.error} className="mt-4" />

      <div className="mt-4 flex flex-col gap-4">
        <div>
          <label htmlFor={`${id}-name`} className={modalLabelClasses}>
            Full name
          </label>
          <input
            id={`${id}-name`}
            type="text"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter full name"
            className={modalFieldClasses}
          />
          <FieldError
            id={`${id}-name-error`}
            message={fieldError(save.error, "leadGuestName")}
          />
        </div>
        <div>
          <label htmlFor={`${id}-email`} className={modalLabelClasses}>
            Email address
          </label>
          <input
            id={`${id}-email`}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter email address"
            className={modalFieldClasses}
          />
          <FieldError
            id={`${id}-email-error`}
            message={fieldError(save.error, "leadGuestEmail")}
          />
        </div>
        <div>
          <label htmlFor={`${id}-phone`} className={modalLabelClasses}>
            Phone number
          </label>
          <div className="flex h-10 overflow-hidden rounded-lg border border-line bg-surface transition-colors focus-within:border-brand-500 hover:border-line-strong">
            <input
              aria-label="Country code"
              type="text"
              autoComplete="tel-country-code"
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              placeholder="+234"
              className="w-16 shrink-0 border-r border-line bg-transparent px-3 text-[13px] font-semibold text-ink outline-none placeholder:text-ink-placeholder"
            />
            <input
              id={`${id}-phone`}
              type="number"
              inputMode="tel"
              autoComplete="tel-national"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Enter phone number"
              className="w-full min-w-0 [appearance:textfield] bg-transparent px-3 text-[13px] text-ink outline-none placeholder:text-ink-placeholder [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
          </div>
          <FieldError
            id={`${id}-phone-error`}
            message={fieldError(save.error, "leadGuestPhone")}
          />
        </div>
      </div>

      <p className="mt-5 text-xs text-ink-muted">
        To email a confirmation, use Resend confirmation on the reservation.
      </p>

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
          disabled={!ready}
          onClick={() => save.mutate()}
        >
          Save changes
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}
