"use client";

import { useId, useState, useTransition } from "react";
import { ChevronDown } from "lucide-react";
import {
  Modal,
  ModalButton,
  ModalFooter,
  ModalSummary,
  modalFieldClasses,
  modalLabelClasses,
} from "@/components/ui/modal";
import type { GuestInfo } from "@/lib/data/reservation-details";
import { wait } from "@/lib/utils/wait";

const countryCodes = ["+234", "+233", "+254", "+27", "+44", "+1"];

type EditGuestModalProps = {
  onClose: () => void;
  reference: string;
  source: string;
  guest: GuestInfo;
  onSave: (guest: GuestInfo) => void;
};

export function EditGuestModal({
  onClose,
  reference,
  source,
  guest,
  onSave,
}: EditGuestModalProps) {
  const [pending, startTransition] = useTransition();

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      title="Edit guest details"
      description="Update the lead guest's details for this reservation."
    >
      <EditGuestForm
        reference={reference}
        source={source}
        guest={guest}
        pending={pending}
        onCancel={onClose}
        onSave={(next) =>
          startTransition(async () => {
            await wait(800);
            onSave(next);
          })
        }
      />
    </Modal>
  );
}

type EditGuestFormProps = {
  reference: string;
  source: string;
  guest: GuestInfo;
  pending: boolean;
  onCancel: () => void;
  onSave: (guest: GuestInfo) => void;
};

function EditGuestForm({
  reference,
  source,
  guest,
  pending,
  onCancel,
  onSave,
}: EditGuestFormProps) {
  const id = useId();
  const [draft, setDraft] = useState(guest);
  const update = (patch: Partial<GuestInfo>) =>
    setDraft((current) => ({ ...current, ...patch }));

  const changed = (Object.keys(draft) as (keyof GuestInfo)[]).some(
    (key) => draft[key].trim() !== guest[key].trim(),
  );
  const ready = changed && draft.name.trim().length > 0;

  return (
    <>
      <ModalSummary title={reference} aside={source} />

      <div className="mt-4 flex flex-col gap-4">
        <div>
          <label htmlFor={`${id}-name`} className={modalLabelClasses}>
            Full name
          </label>
          <input
            id={`${id}-name`}
            type="text"
            autoComplete="name"
            value={draft.name}
            onChange={(e) => update({ name: e.target.value })}
            placeholder="Enter full name"
            className={modalFieldClasses}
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
            value={draft.email}
            onChange={(e) => update({ email: e.target.value })}
            placeholder="Enter email address"
            className={modalFieldClasses}
          />
        </div>
        <div>
          <label htmlFor={`${id}-phone`} className={modalLabelClasses}>
            Phone number
          </label>
          <div className="flex h-10 overflow-hidden rounded-lg border border-line bg-surface transition-colors focus-within:border-brand-500 hover:border-line-strong">
            <div className="relative shrink-0 border-r border-line">
              <select
                aria-label="Country code"
                value={draft.countryCode}
                onChange={(e) => update({ countryCode: e.target.value })}
                className="h-full cursor-pointer appearance-none bg-transparent pr-8 pl-3 text-[13px] font-semibold text-ink outline-none"
              >
                {countryCodes.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-ink-muted" />
            </div>
            <input
              id={`${id}-phone`}
              type="number"
              inputMode="tel"
              autoComplete="tel-national"
              value={draft.phone}
              onChange={(e) => update({ phone: e.target.value })}
              placeholder="Enter phone number"
              className="w-full min-w-0 [appearance:textfield] bg-transparent px-3 text-[13px] text-ink outline-none placeholder:text-ink-placeholder [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
          </div>
        </div>
      </div>

      <p className="mt-5 text-xs text-ink-muted">
        To email a confirmation, use Send confirmation on the reservation.
      </p>

      <ModalFooter>
        <ModalButton tone="secondary" onClick={onCancel} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton
          pending={pending}
          disabled={!ready}
          onClick={() =>
            onSave({
              ...draft,
              name: draft.name.trim(),
              email: draft.email.trim(),
            })
          }
        >
          Save changes
        </ModalButton>
      </ModalFooter>
    </>
  );
}
