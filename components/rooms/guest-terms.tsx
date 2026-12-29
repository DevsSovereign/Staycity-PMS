"use client";

import { useId, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleCheck, FileText, Plus, Trash2 } from "lucide-react";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalFieldClasses,
  modalLabelClasses,
} from "@/components/ui/modal";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { fieldError } from "@/lib/api/errors";
import { setupApi, type SetupRecords, type TermsCharge } from "@/lib/api/setup";
import { longStamp } from "@/lib/rooms/format";
import { useSetupRecords } from "@/lib/rooms/inventory";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { FormAlert } from "../ui/form-alert";
import { focusRing } from "../maintenance/maintenance-parts";
import { outlineButton } from "./room-parts";

type Terms = NonNullable<SetupRecords["terms"]>;

type ChargeDraft = {
  key: number;
  name: string;
  basis: TermsCharge["basis"];
  value: string;
  appliesTo: TermsCharge["appliesTo"];
};

const basisOptions: { value: TermsCharge["basis"]; label: string }[] = [
  { value: "PERCENTAGE", label: "Percentage" },
  { value: "FIXED", label: "Fixed amount" },
];

const appliesOptions: { value: TermsCharge["appliesTo"]; label: string }[] = [
  { value: "PER_STAY", label: "Per stay" },
  { value: "PER_NIGHT", label: "Per night" },
  { value: "PER_GUEST", label: "Per guest" },
];

let draftKey = 0;

function toDraft(charge?: TermsCharge): ChargeDraft {
  draftKey += 1;
  return {
    key: draftKey,
    name: charge?.name ?? "",
    basis: charge?.basis ?? "PERCENTAGE",
    value: charge ? String(charge.value) : "",
    appliesTo: charge?.appliesTo ?? "PER_STAY",
  };
}

function toCharge(draft: ChargeDraft): TermsCharge {
  return {
    name: draft.name.trim(),
    basis: draft.basis,
    value: Number(draft.value),
    appliesTo: draft.appliesTo,
  };
}

function useRefreshSetup() {
  const queryClient = useQueryClient();
  const { propertyId } = useWorkspace();
  return () =>
    queryClient.invalidateQueries({ queryKey: ["setup", propertyId] });
}

function ErrorText({ message }: { message?: string }) {
  return message ? (
    <p role="alert" className="mt-1 text-xs text-danger">
      {message}
    </p>
  ) : null;
}

function ChargeList({
  title,
  field,
  drafts,
  error,
  onChange,
}: {
  title: string;
  field: "fees" | "taxes";
  drafts: ChargeDraft[];
  error: unknown;
  onChange: (drafts: ChargeDraft[]) => void;
}) {
  const id = useId();
  const update = (key: number, patch: Partial<ChargeDraft>) =>
    onChange(
      drafts.map((draft) =>
        draft.key === key ? { ...draft, ...patch } : draft,
      ),
    );

  return (
    <fieldset className="mt-5">
      <div className="flex items-center justify-between gap-3">
        <legend className="text-[13px] font-bold text-ink">{title}</legend>
        <button
          type="button"
          onClick={() => onChange([...drafts, toDraft()])}
          className={cn(
            "inline-flex items-center gap-1 rounded text-xs font-semibold text-brand-600 hover:text-brand-700",
            focusRing,
          )}
        >
          <Plus className="size-3.5" aria-hidden="true" />
          Add {field === "fees" ? "fee" : "tax"}
        </button>
      </div>
      {drafts.length ? (
        <div className="mt-2 flex flex-col gap-3">
          {drafts.map((draft, index) => {
            const path = `${field}.${index}`;
            return (
              <div
                key={draft.key}
                className="grid gap-2 rounded-lg border border-line p-3 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1.25fr)_minmax(0,0.7fr)_minmax(0,1fr)_auto] sm:items-start"
              >
                <div>
                  <label
                    htmlFor={`${id}-${draft.key}-name`}
                    className="sr-only"
                  >
                    Name
                  </label>
                  <input
                    id={`${id}-${draft.key}-name`}
                    value={draft.name}
                    placeholder={field === "fees" ? "Service charge" : "VAT"}
                    aria-invalid={
                      Boolean(fieldError(error, `${path}.name`)) || undefined
                    }
                    onChange={(event) =>
                      update(draft.key, { name: event.target.value })
                    }
                    className={modalFieldClasses}
                  />
                  <ErrorText message={fieldError(error, `${path}.name`)} />
                </div>
                <div>
                  <label
                    htmlFor={`${id}-${draft.key}-basis`}
                    className="sr-only"
                  >
                    Charged as
                  </label>
                  <select
                    id={`${id}-${draft.key}-basis`}
                    value={draft.basis}
                    onChange={(event) =>
                      update(draft.key, {
                        basis: event.target.value as TermsCharge["basis"],
                      })
                    }
                    className={modalFieldClasses}
                  >
                    {basisOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <ErrorText message={fieldError(error, `${path}.basis`)} />
                </div>
                <div>
                  <label
                    htmlFor={`${id}-${draft.key}-value`}
                    className="sr-only"
                  >
                    {draft.basis === "PERCENTAGE" ? "Percentage" : "Amount"}
                  </label>
                  <input
                    id={`${id}-${draft.key}-value`}
                    type="number"
                    min={0}
                    step="any"
                    value={draft.value}
                    placeholder={draft.basis === "PERCENTAGE" ? "%" : "0"}
                    aria-invalid={
                      Boolean(fieldError(error, `${path}.value`)) || undefined
                    }
                    onChange={(event) =>
                      update(draft.key, { value: event.target.value })
                    }
                    className={modalFieldClasses}
                  />
                  <ErrorText message={fieldError(error, `${path}.value`)} />
                </div>
                <div>
                  <label
                    htmlFor={`${id}-${draft.key}-applies`}
                    className="sr-only"
                  >
                    Applies to
                  </label>
                  <select
                    id={`${id}-${draft.key}-applies`}
                    value={draft.appliesTo}
                    onChange={(event) =>
                      update(draft.key, {
                        appliesTo: event.target
                          .value as TermsCharge["appliesTo"],
                      })
                    }
                    className={modalFieldClasses}
                  >
                    {appliesOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <ErrorText message={fieldError(error, `${path}.appliesTo`)} />
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${draft.name || (field === "fees" ? "fee" : "tax")}`}
                  onClick={() =>
                    onChange(drafts.filter((item) => item.key !== draft.key))
                  }
                  className={cn(
                    "flex size-10 items-center justify-center rounded-lg text-ink-muted hover:bg-canvas hover:text-danger",
                    focusRing,
                  )}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="mt-2 text-xs text-ink-muted">
          No {field === "fees" ? "fees" : "taxes"} added.
        </p>
      )}
    </fieldset>
  );
}

export function GuestTermsModal({
  terms,
  currency,
  onClose,
}: {
  terms: Terms | null;
  currency: string | null;
  onClose: () => void;
}) {
  const id = useId();
  const { propertyId } = useWorkspace();
  const refresh = useRefreshSetup();
  const [fees, setFees] = useState(() => (terms?.fees ?? []).map(toDraft));
  const [taxes, setTaxes] = useState(() => (terms?.taxes ?? []).map(toDraft));
  const [depositRequired, setDepositRequired] = useState(
    terms?.depositRequired ?? false,
  );
  const [depositPolicy, setDepositPolicy] = useState(
    terms?.depositPolicy ?? "",
  );
  const [cancellationPolicy, setCancellationPolicy] = useState(
    terms?.cancellationPolicy ?? "",
  );
  const [checkInTime, setCheckInTime] = useState(terms?.checkInTime ?? "");
  const [checkOutTime, setCheckOutTime] = useState(terms?.checkOutTime ?? "");
  const [confirmed, setConfirmed] = useState(false);
  const termsCurrency = terms?.currency ?? currency;

  const save = useMutation({
    mutationFn: () =>
      setupApi.saveTerms(propertyId, {
        ...(termsCurrency ? { currency: termsCurrency } : {}),
        fees: fees.map(toCharge),
        taxes: taxes.map(toCharge),
        depositRequired,
        ...(depositRequired && depositPolicy.trim()
          ? { depositPolicy: depositPolicy.trim() }
          : {}),
        cancellationPolicy: cancellationPolicy.trim(),
        checkInTime,
        checkOutTime,
        confirm: true,
      }),
    onSuccess: async () => {
      await refresh();
      toast({ title: "Guest terms confirmed", tone: "success" });
      onClose();
    },
  });

  const ready =
    confirmed &&
    cancellationPolicy.trim() !== "" &&
    checkInTime !== "" &&
    checkOutTime !== "";

  return (
    <Modal
      onClose={onClose}
      busy={save.isPending}
      size="lg"
      title="Guest terms"
      description="The fees, taxes, deposit, cancellation and check-in/out terms that apply to every booking."
    >
      <FormAlert error={save.error} className="mb-4" />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-check-in`} className={modalLabelClasses}>
            Check-in time <span className="text-danger">*</span>
          </label>
          <input
            id={`${id}-check-in`}
            type="time"
            required
            value={checkInTime}
            aria-invalid={
              Boolean(fieldError(save.error, "checkInTime")) || undefined
            }
            onChange={(event) => setCheckInTime(event.target.value)}
            className={modalFieldClasses}
          />
          <ErrorText message={fieldError(save.error, "checkInTime")} />
        </div>
        <div>
          <label htmlFor={`${id}-check-out`} className={modalLabelClasses}>
            Check-out time <span className="text-danger">*</span>
          </label>
          <input
            id={`${id}-check-out`}
            type="time"
            required
            value={checkOutTime}
            aria-invalid={
              Boolean(fieldError(save.error, "checkOutTime")) || undefined
            }
            onChange={(event) => setCheckOutTime(event.target.value)}
            className={modalFieldClasses}
          />
          <ErrorText message={fieldError(save.error, "checkOutTime")} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`${id}-cancellation`} className={modalLabelClasses}>
            Cancellation policy <span className="text-danger">*</span>
          </label>
          <textarea
            id={`${id}-cancellation`}
            required
            rows={3}
            value={cancellationPolicy}
            placeholder="Free cancellation up to 48 hours before check-in."
            aria-invalid={
              Boolean(fieldError(save.error, "cancellationPolicy")) || undefined
            }
            onChange={(event) => setCancellationPolicy(event.target.value)}
            className={cn(modalFieldClasses, "h-auto py-2")}
          />
          <ErrorText message={fieldError(save.error, "cancellationPolicy")} />
        </div>
      </div>

      <div className="mt-5">
        <label className="flex items-center gap-2 text-[13px] font-semibold text-ink">
          <input
            type="checkbox"
            checked={depositRequired}
            onChange={(event) => setDepositRequired(event.target.checked)}
            className="size-4 accent-[var(--color-brand-500)]"
          />
          Guests pay a deposit when they book
        </label>
        <ErrorText message={fieldError(save.error, "depositRequired")} />
        {depositRequired ? (
          <div className="mt-3">
            <label htmlFor={`${id}-deposit`} className={modalLabelClasses}>
              Deposit policy
            </label>
            <textarea
              id={`${id}-deposit`}
              rows={2}
              value={depositPolicy}
              placeholder="30% of the stay is due on booking."
              aria-invalid={
                Boolean(fieldError(save.error, "depositPolicy")) || undefined
              }
              onChange={(event) => setDepositPolicy(event.target.value)}
              className={cn(modalFieldClasses, "h-auto py-2")}
            />
            <ErrorText message={fieldError(save.error, "depositPolicy")} />
          </div>
        ) : null}
      </div>

      <ChargeList
        title="Fees"
        field="fees"
        drafts={fees}
        error={save.error}
        onChange={setFees}
      />
      <ChargeList
        title="Taxes"
        field="taxes"
        drafts={taxes}
        error={save.error}
        onChange={setTaxes}
      />
      {termsCurrency ? (
        <p className="mt-3 text-xs text-ink-muted">
          Fixed amounts are in {termsCurrency}.
        </p>
      ) : null}

      <label
        className={cn(
          "mt-5 flex cursor-pointer items-start gap-3 rounded-lg border px-3.5 py-3 transition-colors",
          confirmed
            ? "border-brand-500/30 bg-brand-50"
            : "border-line bg-surface hover:border-line-strong",
        )}
      >
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(event) => setConfirmed(event.target.checked)}
          className="mt-0.5 size-4 accent-[var(--color-brand-500)]"
        />
        <span className="text-[13px] font-semibold text-ink">
          I confirm these terms apply to every booking at this property.
        </span>
      </label>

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
          Confirm terms
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

export function GuestTermsCard({ currency }: { currency: string | null }) {
  const { can } = useWorkspace();
  const records = useSetupRecords();
  const [open, setOpen] = useState(false);
  if (!records.isSuccess) return null;
  const terms = records.data.terms;
  const confirmedAt = terms?.confirmedAt ?? null;
  const canWrite = can("setup.write");

  return (
    <>
      <section
        className={cn(
          "mt-4 flex flex-wrap items-center gap-4 rounded-xl border p-4 sm:px-5",
          confirmedAt
            ? "border-success/20 bg-success-50"
            : "border-brand-500/15 bg-brand-50",
        )}
      >
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-lg border bg-surface",
            confirmedAt
              ? "border-success/20 text-success"
              : "border-line text-brand-600",
          )}
        >
          {confirmedAt ? (
            <CircleCheck className="size-[18px]" strokeWidth={1.75} />
          ) : (
            <FileText className="size-[18px]" strokeWidth={1.75} />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-[15px] font-bold text-ink">Guest terms</h2>
            {confirmedAt ? null : (
              <span className="inline-flex h-6 items-center rounded-full bg-[#fef3e6] px-2.5 text-[11px] font-semibold text-[#b25e09]">
                Needs confirmation
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-ink-muted">
            {confirmedAt
              ? `Confirmed ${longStamp(confirmedAt)}`
              : "Confirm the fees, taxes, deposit, cancellation and check-in/out terms that apply to every booking."}
          </p>
        </div>
        {canWrite ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className={cn(outlineButton, "h-9 px-4 text-xs")}
          >
            {confirmedAt ? "Edit terms" : "Review & confirm"}
          </button>
        ) : null}
      </section>
      {open ? (
        <GuestTermsModal
          terms={terms}
          currency={currency}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}
