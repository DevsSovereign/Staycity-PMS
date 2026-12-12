"use client";

import { useId, useState, useTransition } from "react";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalFieldClasses,
  modalLabelClasses,
} from "@/components/ui/modal";
import { SelectMenu } from "@/components/ui/select-menu";
import { currentUser } from "@/lib/data/current-user";
import {
  formatNaira,
  formatNights,
  getVerifiedRate,
  minStayOptions,
} from "@/lib/data/room-rates";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import { confirmRate, submitProposal } from "@/lib/rooms/rates-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import { focusRing } from "../maintenance/maintenance-parts";
import { RoomTypePhoto } from "./room-parts";

const minStaySelect = minStayOptions.map((nights) => ({
  value: String(nights),
  label: formatNights(nights),
}));

function RoomTypeSummary({ roomType }: { roomType: ApprovedRoomType }) {
  return (
    <div className="flex items-center gap-3 border-b border-line pb-4">
      <RoomTypePhoto
        name={roomType.name}
        sizes="48px"
        className="h-9 w-12 shrink-0 rounded-md"
      />
      <div className="min-w-0">
        <p className="truncate text-[13px] font-semibold text-ink">
          {roomType.name}
        </p>
        <p className="text-[11px] text-ink-muted">
          {roomType.approved} approved rooms
        </p>
      </div>
    </div>
  );
}

function MinStayField({
  value,
  onChange,
  hint,
  fullWidth = false,
  className,
}: {
  value: number;
  onChange: (nights: number) => void;
  hint?: string;
  fullWidth?: boolean;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className={modalLabelClasses}>
        Minimum stay <span aria-hidden="true">*</span>
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <SelectMenu
          label="Minimum stay"
          value={String(value)}
          onChange={(next) => onChange(Number(next))}
          options={minStaySelect}
          floating
          className={cn("w-full [&>button]:h-10", !fullWidth && "sm:w-[150px]")}
        />
        {hint ? <p className="text-xs text-ink-muted">{hint}</p> : null}
      </div>
    </div>
  );
}

const footerLink = cn(
  "mr-auto rounded text-xs font-semibold text-brand-600 hover:text-brand-700",
  focusRing,
);

type ConfirmRateModalProps = {
  propertyId: string;
  roomType: ApprovedRoomType;
  confirmedMinStay?: number;
  onClose: () => void;
  onConfirmed?: () => void;
  onPropose: () => void;
};

export function ConfirmRateModal({
  propertyId,
  roomType,
  confirmedMinStay,
  onClose,
  onConfirmed,
  onPropose,
}: ConfirmRateModalProps) {
  const viewing = confirmedMinStay !== undefined;
  const [minStay, setMinStay] = useState(confirmedMinStay ?? 1);
  const [pending, startTransition] = useTransition();
  const verified = getVerifiedRate(roomType.id);

  const confirm = () =>
    startTransition(async () => {
      await wait(800);
      confirmRate(propertyId, roomType.id, minStay, currentUser.name);
      toast({
        title: "Rate confirmed",
        description: `${roomType.name} · ${formatNaira(verified)} per night, ${formatNights(minStay)} minimum stay.`,
      });
      onClose();
      onConfirmed?.();
    });

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      size="lg"
      title={viewing ? "Room type rate" : "Confirm room type rate"}
    >
      <RoomTypeSummary roomType={roomType} />
      <div className="mt-4 flex flex-wrap items-end justify-between gap-2 rounded-lg border border-brand-500/15 bg-brand-50 px-4 py-3.5">
        <div>
          <p className="text-xs font-semibold text-ink-muted">
            Verified base rate per night
          </p>
          <p className="mt-1.5 text-2xl leading-none font-bold text-ink">
            {formatNaira(verified)}
          </p>
        </div>
        <p className="text-xs text-ink-muted">From your approved listing</p>
      </div>
      {viewing ? (
        <div className="mt-4">
          <p className={modalLabelClasses}>Minimum stay</p>
          <p className="text-[13px] text-ink">
            {formatNights(confirmedMinStay)}
          </p>
        </div>
      ) : (
        <MinStayField
          value={minStay}
          onChange={setMinStay}
          hint="Applies to new bookings for this room type."
          className="mt-4"
        />
      )}
      <ModalFooter className="items-center">
        <button type="button" onClick={onPropose} className={footerLink}>
          Propose a different rate
        </button>
        {viewing ? (
          <ModalButton tone="secondary" onClick={onClose}>
            Close
          </ModalButton>
        ) : (
          <>
            <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
              Cancel
            </ModalButton>
            <ModalButton pending={pending} onClick={confirm}>
              Confirm rate
            </ModalButton>
          </>
        )}
      </ModalFooter>
    </Modal>
  );
}

type ProposeRateModalProps = {
  propertyId: string;
  roomType: ApprovedRoomType;
  initialAmount?: number;
  initialMinStay?: number;
  onClose: () => void;
  onSubmitted?: () => void;
};

export function ProposeRateModal({
  propertyId,
  roomType,
  initialAmount,
  initialMinStay,
  onClose,
  onSubmitted,
}: ProposeRateModalProps) {
  const id = useId();
  const [amount, setAmount] = useState(initialAmount ?? 0);
  const [minStay, setMinStay] = useState(initialMinStay ?? 1);
  const [pending, startTransition] = useTransition();
  const verified = getVerifiedRate(roomType.id);

  const submit = () =>
    startTransition(async () => {
      await wait(800);
      submitProposal(propertyId, roomType, amount, minStay, currentUser.name);
      toast({
        title: "Proposal submitted",
        description: `${roomType.name} · ${formatNaira(amount)} per night sent for review.`,
      });
      onClose();
      onSubmitted?.();
    });

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      size="lg"
      title="Propose a different rate"
    >
      <RoomTypeSummary roomType={roomType} />
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-verified`} className={modalLabelClasses}>
            Verified base rate per night
          </label>
          <input
            id={`${id}-verified`}
            type="text"
            value={formatNaira(verified)}
            readOnly
            disabled
            className={cn(modalFieldClasses, "bg-[#f2f4f7] text-ink")}
          />
        </div>
        <div>
          <label htmlFor={`${id}-proposed`} className={modalLabelClasses}>
            Proposed base rate per night
          </label>
          <input
            id={`${id}-proposed`}
            type="text"
            inputMode="numeric"
            value={amount ? formatNaira(amount) : ""}
            onChange={(e) =>
              setAmount(Number(e.target.value.replace(/[^0-9]/g, "")) || 0)
            }
            placeholder="₦0"
            className={modalFieldClasses}
          />
        </div>
      </div>
      <MinStayField
        value={minStay}
        onChange={setMinStay}
        fullWidth
        className="mt-4 sm:max-w-[calc(50%-8px)]"
      />
      <div className="mt-4 rounded-lg bg-brand-50 px-3.5 py-3">
        <p className="text-xs font-semibold text-brand-700">
          StayCity Administration reviews this proposal.
        </p>
        <p className="mt-0.5 text-xs text-ink-muted">
          Once approved, the new rate can be used when it becomes effective.
        </p>
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton pending={pending} disabled={amount <= 0} onClick={submit}>
          Submit for review
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}
