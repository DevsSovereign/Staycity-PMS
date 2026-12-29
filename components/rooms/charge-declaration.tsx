"use client";

import { useId, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalFieldClasses,
  modalLabelClasses,
} from "@/components/ui/modal";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { fieldError } from "@/lib/api/errors";
import { humanize } from "@/lib/api/labels";
import {
  setupApi,
  setupKeys,
  type ChargeAppliesTo,
  type ChargeBasis,
  type ChargeCollection,
  type PropertyCharge,
} from "@/lib/api/setup";
import { formatMoney } from "@/lib/rooms/inventory";
import { longStamp } from "@/lib/rooms/format";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { FormAlert } from "../ui/form-alert";
import { LoadError } from "../ui/load-error";
import { PageSpinner } from "../ui/page-spinner";
import { outlineButton, primaryButton } from "./room-parts";

const basisOptions: { value: ChargeBasis; label: string }[] = [
  { value: "FIXED", label: "Fixed amount" },
  { value: "PERCENTAGE", label: "Percentage" },
];

const appliesOptions: { value: ChargeAppliesTo; label: string }[] = [
  { value: "PER_STAY", label: "Per stay" },
  { value: "PER_NIGHT", label: "Per night" },
  { value: "PER_GUEST", label: "Per guest" },
  { value: "PER_GUEST_PER_NIGHT", label: "Per guest per night" },
];

const collectionOptions: { value: ChargeCollection; label: string }[] = [
  { value: "PAY_NOW", label: "Paid when booking" },
  { value: "PAY_AT_PROPERTY", label: "Paid at the property" },
];

function labelOf<T extends string>(
  options: { value: T; label: string }[],
  value: string,
) {
  return (
    options.find((option) => option.value === value)?.label ??
    (value ? humanize(value) : "—")
  );
}

function chargeAmount(charge: PropertyCharge, currency: string | null) {
  if (charge.amount === null) return "—";
  return charge.basis === "PERCENTAGE"
    ? `${charge.amount}%`
    : (formatMoney(charge.amount, currency ?? "NGN") ?? "—");
}

function useRefreshCharges() {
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

function AddChargeModal({
  currency,
  onClose,
}: {
  currency: string | null;
  onClose: () => void;
}) {
  const id = useId();
  const { propertyId } = useWorkspace();
  const refresh = useRefreshCharges();
  const [name, setName] = useState("");
  const [basis, setBasis] = useState<ChargeBasis>("FIXED");
  const [amount, setAmount] = useState("");
  const [appliesTo, setAppliesTo] = useState<ChargeAppliesTo>("PER_STAY");
  const [collection, setCollection] =
    useState<ChargeCollection>("PAY_AT_PROPERTY");

  const save = useMutation({
    mutationFn: () =>
      setupApi.addCharge(propertyId, {
        name: name.trim(),
        basis,
        amount: Number(amount),
        appliesTo,
        collection,
      }),
    onSuccess: async () => {
      await refresh();
      toast({ title: "Charge added", tone: "success" });
      onClose();
    },
  });

  const select = <T extends string>(
    field: string,
    label: string,
    value: T,
    options: { value: T; label: string }[],
    onChange: (value: T) => void,
  ) => (
    <div>
      <label htmlFor={`${id}-${field}`} className={modalLabelClasses}>
        {label}
      </label>
      <select
        id={`${id}-${field}`}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className={modalFieldClasses}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ErrorText message={fieldError(save.error, field)} />
    </div>
  );

  return (
    <Modal
      onClose={onClose}
      busy={save.isPending}
      title="Add property charge"
      description="A charge guests pay on top of the room rate."
    >
      <FormAlert error={save.error} className="mb-4" />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor={`${id}-name`} className={modalLabelClasses}>
            Name <span className="text-danger">*</span>
          </label>
          <input
            id={`${id}-name`}
            value={name}
            placeholder="Resort fee"
            aria-invalid={Boolean(fieldError(save.error, "name")) || undefined}
            onChange={(event) => setName(event.target.value)}
            className={modalFieldClasses}
          />
          <ErrorText message={fieldError(save.error, "name")} />
        </div>
        {select("basis", "Charged as", basis, basisOptions, setBasis)}
        <div>
          <label htmlFor={`${id}-amount`} className={modalLabelClasses}>
            {basis === "PERCENTAGE"
              ? "Percentage"
              : `Amount${currency ? ` (${currency})` : ""}`}{" "}
            <span className="text-danger">*</span>
          </label>
          <input
            id={`${id}-amount`}
            type="number"
            min={0}
            step="any"
            value={amount}
            aria-invalid={
              Boolean(fieldError(save.error, "amount")) || undefined
            }
            onChange={(event) => setAmount(event.target.value)}
            className={modalFieldClasses}
          />
          <ErrorText message={fieldError(save.error, "amount")} />
        </div>
        {select(
          "appliesTo",
          "Applies",
          appliesTo,
          appliesOptions,
          setAppliesTo,
        )}
        {select(
          "collection",
          "Collected",
          collection,
          collectionOptions,
          setCollection,
        )}
      </div>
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
          disabled={!name.trim() || !(Number(amount) > 0)}
          onClick={() => save.mutate()}
        >
          Add charge
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

export function ChargeDeclaration({ currency }: { currency: string | null }) {
  const { propertyId, can } = useWorkspace();
  const refresh = useRefreshCharges();
  const [adding, setAdding] = useState(false);
  const charges = useQuery({
    queryKey: setupKeys.charges(propertyId),
    queryFn: () => setupApi.charges(propertyId),
  });
  const declare = useMutation({
    mutationFn: () => setupApi.declareNoCharges(propertyId),
    onSuccess: async () => {
      await refresh();
      toast({ title: "No additional charges declared", tone: "success" });
    },
  });
  const confirm = useMutation({
    mutationFn: () => setupApi.confirmCharges(propertyId),
    onSuccess: async () => {
      await refresh();
      toast({ title: "Property charges confirmed", tone: "success" });
    },
  });

  if (charges.isPending)
    return (
      <section className="mt-5 rounded-xl border border-line bg-surface p-4 sm:p-5">
        <PageSpinner />
      </section>
    );
  if (charges.error)
    return (
      <LoadError
        error={charges.error}
        onRetry={() => charges.refetch()}
        retrying={charges.isFetching}
        className="mt-5"
      />
    );

  const data = charges.data;
  const items = [...data.effective, ...data.pendingReview];
  const canWrite = can("setup.write");
  const declaredNone =
    data.declarationValid && data.declaration === "NO_CHARGES";
  const busy = declare.isPending || confirm.isPending;

  return (
    <section className="mt-5 rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg font-bold text-ink">
              Charges on top of the room rate
            </h2>
            <span
              className={cn(
                "inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-semibold",
                data.declarationValid
                  ? "bg-success-50 text-success"
                  : "bg-[#fef3e6] text-[#b25e09]",
              )}
            >
              {data.declarationValid
                ? declaredNone
                  ? "No additional charges"
                  : "Confirmed"
                : "Needs confirmation"}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-ink-muted">
            {data.declarationValid && data.declaredAt
              ? `Declared ${longStamp(data.declaredAt)}${data.declaredByName ? ` · ${data.declaredByName}` : ""}`
              : "Add the charges guests pay, or declare that there are none."}
          </p>
        </div>
        {canWrite ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => setAdding(true)}
              className={cn(outlineButton, "h-9 px-4 text-xs")}
            >
              <Plus className="size-3.5" aria-hidden="true" />
              Add charge
            </button>
            {!data.declarationValid && items.length ? (
              <ModalButton
                pending={confirm.isPending}
                disabled={declare.isPending}
                onClick={() => confirm.mutate()}
                className="h-9 px-4 text-xs"
              >
                Confirm charges
              </ModalButton>
            ) : null}
            {!data.declarationValid && !items.length ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => declare.mutate()}
                className={cn(primaryButton, "h-9 px-4 text-xs")}
              >
                {declare.isPending
                  ? "Declaring…"
                  : "Declare no additional charges"}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
      <FormAlert error={declare.error ?? confirm.error} className="mt-3" />

      {items.length ? (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-[13px]">
            <thead>
              <tr className="bg-canvas text-xs text-ink-muted">
                {["Charge", "Amount", "Applies", "Collected", "Status"].map(
                  (column, index, all) => (
                    <th
                      key={column}
                      scope="col"
                      className={cn(
                        "px-3 py-2.5 font-semibold",
                        index === 0 && "rounded-l-lg",
                        index === all.length - 1 && "rounded-r-lg",
                      )}
                    >
                      {column}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {items.map((charge, index) => (
                <tr
                  key={charge.id || `${charge.name}-${index}`}
                  className="border-b border-line last:border-b-0"
                >
                  <td className="px-3 py-3 font-semibold text-ink">
                    {charge.name}
                  </td>
                  <td className="px-3 py-3 text-ink">
                    {chargeAmount(charge, currency)}
                  </td>
                  <td className="px-3 py-3 text-ink-muted">
                    {labelOf(appliesOptions, charge.appliesTo)}
                  </td>
                  <td className="px-3 py-3 text-ink-muted">
                    {labelOf(collectionOptions, charge.collection)}
                  </td>
                  <td className="px-3 py-3 text-ink-muted">
                    {charge.status ? humanize(charge.status) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {adding ? (
        <AddChargeModal currency={currency} onClose={() => setAdding(false)} />
      ) : null}
    </section>
  );
}
