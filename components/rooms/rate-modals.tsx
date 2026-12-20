"use client";

import { useId, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalFieldClasses,
  modalLabelClasses,
} from "@/components/ui/modal";
import { SelectMenu } from "@/components/ui/select-menu";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { fieldError } from "@/lib/api/errors";
import { inventoryApi } from "@/lib/api/inventory";
import type { OpeningRate } from "@/lib/api/rates";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { FormAlert } from "../ui/form-alert";
import { focusRing } from "../maintenance/maintenance-parts";
import { formatMoney, nightsWord, useRefreshPricing } from "./pricing-parts";
import { openingName } from "./rates-restrictions";
import { RoomTypePhoto } from "./room-parts";

const minStayOptions = Array.from({ length: 14 }, (_, index) => index + 1);

const minStaySelect = minStayOptions.map((nights) => ({
  value: String(nights),
  label: nightsWord(nights),
}));

function RoomTypeSummary({
  rate,
  approved,
}: {
  rate: OpeningRate;
  approved: number | null;
}) {
  return (
    <div className="flex items-center gap-3 border-b border-line pb-4">
      <RoomTypePhoto
        name={openingName(rate)}
        sizes="48px"
        className="h-9 w-12 shrink-0 rounded-md"
      />
      <div className="min-w-0">
        <p className="truncate text-[13px] font-semibold text-ink">
          {openingName(rate)}
        </p>
        {approved !== null ? (
          <p className="text-[11px] text-ink-muted">
            {approved} approved rooms
          </p>
        ) : null}
      </div>
    </div>
  );
}

function ErrorText({ message }: { message?: string }) {
  return message ? (
    <p role="alert" className="mt-1 text-xs text-danger">
      {message}
    </p>
  ) : null;
}

function MinStayField({
  value,
  onChange,
  hint,
  error,
  className,
}: {
  value: number;
  onChange: (nights: number) => void;
  hint?: string;
  error?: string;
  className?: string;
}) {
  const options = minStayOptions.includes(value)
    ? minStaySelect
    : [...minStaySelect, { value: String(value), label: nightsWord(value) }];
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
          options={options}
          floating
          className="w-full sm:w-[150px] [&>button]:h-10"
        />
        {hint ? <p className="text-xs text-ink-muted">{hint}</p> : null}
      </div>
      <ErrorText message={error} />
    </div>
  );
}

const footerLink = cn(
  "mr-auto rounded text-xs font-semibold text-brand-600 hover:text-brand-700",
  focusRing,
);

type ConfirmRateModalProps = {
  rate: OpeningRate;
  approved: number | null;
  viewing: boolean;
  canWrite: boolean;
  onClose: () => void;
  onConfirmed?: () => void;
  onPropose: () => void;
};

export function ConfirmRateModal({
  rate,
  approved,
  viewing,
  canWrite,
  onClose,
  onConfirmed,
  onPropose,
}: ConfirmRateModalProps) {
  const { propertyId } = useWorkspace();
  const refresh = useRefreshPricing();
  const current = rate.bookingRules?.minStayNights ?? null;
  const [minStay, setMinStay] = useState(current ?? 1);

  const confirm = useMutation({
    mutationFn: async () => {
      await inventoryApi.confirmRate(propertyId, rate.offerId, {});
      if (minStay !== current)
        await inventoryApi.updateOfferBookingRules(propertyId, rate.offerId, {
          minStayNights: minStay,
        });
    },
    onSuccess: async () => {
      await refresh();
      toast({
        title: "Rate confirmed",
        description: `${openingName(rate)} · ${formatMoney(rate.nightlyRate, rate.currency)} per night, ${nightsWord(minStay)} minimum stay.`,
      });
      onClose();
      onConfirmed?.();
    },
  });

  return (
    <Modal
      onClose={onClose}
      busy={confirm.isPending}
      size="lg"
      title={viewing ? "Room type rate" : "Confirm room type rate"}
    >
      <RoomTypeSummary rate={rate} approved={approved} />
      <div className="mt-4 flex flex-wrap items-end justify-between gap-2 rounded-lg border border-brand-500/15 bg-brand-50 px-4 py-3.5">
        <div>
          <p className="text-xs font-semibold text-ink-muted">
            Verified base rate per night
          </p>
          <p className="mt-1.5 text-2xl leading-none font-bold text-ink">
            {formatMoney(rate.nightlyRate, rate.currency)}
          </p>
        </div>
        <p className="text-xs text-ink-muted">
          {rate.weekendRate !== null && rate.weekendRate !== undefined
            ? `Weekend ${formatMoney(rate.weekendRate, rate.currency)}`
            : "From your approved listing"}
        </p>
      </div>
      {viewing ? (
        <div className="mt-4">
          <p className={modalLabelClasses}>Minimum stay</p>
          <p className="text-[13px] text-ink">
            {current ? nightsWord(current) : "—"}
          </p>
        </div>
      ) : (
        <MinStayField
          value={minStay}
          onChange={setMinStay}
          hint="Applies to new bookings for this room type."
          error={fieldError(confirm.error, "minStayNights")}
          className="mt-4"
        />
      )}
      <FormAlert error={confirm.error} className="mt-4" />
      <ModalFooter className="items-center">
        {canWrite ? (
          <button type="button" onClick={onPropose} className={footerLink}>
            Propose a different rate
          </button>
        ) : null}
        {viewing ? (
          <ModalButton tone="secondary" onClick={onClose}>
            Close
          </ModalButton>
        ) : (
          <>
            <ModalButton
              tone="secondary"
              onClick={onClose}
              disabled={confirm.isPending}
            >
              Cancel
            </ModalButton>
            <ModalButton
              pending={confirm.isPending}
              disabled={!canWrite}
              onClick={() => confirm.mutate()}
            >
              Confirm rate
            </ModalButton>
          </>
        )}
      </ModalFooter>
    </Modal>
  );
}

function MoneyField({
  id,
  label,
  value,
  currency,
  error,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  currency: string;
  error?: string;
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className={modalLabelClasses}>
        {label}
      </label>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        value={value ? formatMoney(value, currency) : ""}
        aria-invalid={Boolean(error) || undefined}
        onChange={(e) =>
          onChange(Number(e.target.value.replace(/[^0-9]/g, "")) || 0)
        }
        placeholder={formatMoney(0, currency)}
        className={cn(modalFieldClasses, "aria-invalid:border-danger")}
      />
      <ErrorText message={error} />
    </div>
  );
}

function ReadOnlyMoney({
  id,
  label,
  value,
}: {
  id: string;
  label: string;
  value: string;
}) {
  return (
    <div>
      <label htmlFor={id} className={modalLabelClasses}>
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        readOnly
        disabled
        className={cn(modalFieldClasses, "bg-[#f2f4f7] text-ink")}
      />
    </div>
  );
}

type ProposeRateModalProps = {
  rate: OpeningRate;
  approved: number | null;
  onClose: () => void;
  onSubmitted?: () => void;
};

export function ProposeRateModal({
  rate,
  approved,
  onClose,
  onSubmitted,
}: ProposeRateModalProps) {
  const id = useId();
  const { propertyId } = useWorkspace();
  const refresh = useRefreshPricing();
  const previous = rate.pendingProposal;
  const [amount, setAmount] = useState(Number(previous?.nightlyRate ?? 0));
  const [weekend, setWeekend] = useState(Number(previous?.weekendRate ?? 0));
  const [reason, setReason] = useState("");

  const submit = useMutation({
    mutationFn: () =>
      inventoryApi.proposeRate(propertyId, rate.offerId, {
        nightlyRate: amount,
        weekendRate: weekend,
        reason: reason.trim() || undefined,
      }),
    onSuccess: async () => {
      await refresh();
      toast({
        title: "Proposal submitted",
        description: `${openingName(rate)} · ${formatMoney(amount, rate.currency)} per night sent for review.`,
      });
      onClose();
      onSubmitted?.();
    },
  });

  return (
    <Modal
      onClose={onClose}
      busy={submit.isPending}
      size="lg"
      title="Propose a different rate"
    >
      <RoomTypeSummary rate={rate} approved={approved} />
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <ReadOnlyMoney
          id={`${id}-verified`}
          label="Verified base rate per night"
          value={formatMoney(rate.nightlyRate, rate.currency)}
        />
        <MoneyField
          id={`${id}-proposed`}
          label="Proposed base rate per night"
          value={amount}
          currency={rate.currency}
          error={fieldError(submit.error, "nightlyRate")}
          onChange={setAmount}
        />
        <ReadOnlyMoney
          id={`${id}-verified-weekend`}
          label="Verified weekend rate per night"
          value={
            rate.weekendRate !== null && rate.weekendRate !== undefined
              ? formatMoney(rate.weekendRate, rate.currency)
              : "—"
          }
        />
        <MoneyField
          id={`${id}-weekend`}
          label="Proposed weekend rate per night"
          value={weekend}
          currency={rate.currency}
          error={fieldError(submit.error, "weekendRate")}
          onChange={setWeekend}
        />
        <div className="sm:col-span-2">
          <label htmlFor={`${id}-reason`} className={modalLabelClasses}>
            Reason (optional)
          </label>
          <input
            id={`${id}-reason`}
            type="text"
            value={reason}
            maxLength={200}
            onChange={(e) => setReason(e.target.value)}
            className={modalFieldClasses}
          />
          <ErrorText message={fieldError(submit.error, "reason")} />
        </div>
      </div>
      <div className="mt-4 rounded-lg bg-brand-50 px-3.5 py-3">
        <p className="text-xs font-semibold text-brand-700">
          StayCity Administration reviews this proposal.
        </p>
        <p className="mt-0.5 text-xs text-ink-muted">
          Once approved, the new rate can be used when it becomes effective.
        </p>
      </div>
      <FormAlert error={submit.error} className="mt-4" />
      <ModalFooter>
        <ModalButton
          tone="secondary"
          onClick={onClose}
          disabled={submit.isPending}
        >
          Cancel
        </ModalButton>
        <ModalButton
          pending={submit.isPending}
          disabled={amount <= 0 || weekend <= 0}
          onClick={() => submit.mutate()}
        >
          Submit for review
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}
