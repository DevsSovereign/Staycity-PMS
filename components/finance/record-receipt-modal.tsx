"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  formatMoney,
  useInvalidateFinance,
} from "@/components/finance/finance-data";
import {
  FinanceAlert,
  FinanceDetailRow,
  FinanceOptionSelect,
  FinancePill,
  financeFieldClasses,
  financeLabelClasses,
  useMethodRequiresReference,
} from "@/components/finance/finance-ui";
import { FieldError } from "@/components/ui/field-error";
import { FormAlert } from "@/components/ui/form-alert";
import { Modal, ModalButton } from "@/components/ui/modal";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { fieldError, isApiError } from "@/lib/api/errors";
import {
  financeApi,
  receiptMethods,
  type ReceiptMethod,
  type ReceiptResult,
} from "@/lib/api/finance";
import { humanize } from "@/lib/api/labels";
import type { OperationStatus } from "@/lib/api/types";
import { useOperationReference } from "@/lib/api/use-operation";

export type ReceiptTarget = {
  reservationId: string;
  reservationReference: string | null;
  guestName: string | null;
  source: string | null;
  currency: string;
  outstanding: number | null;
  totalCharges?: number | null;
  paymentsReceived?: number | null;
};

export function RecordReceiptModal({
  target,
  onClose,
  onViewReceipt,
}: {
  target: ReceiptTarget;
  onClose: () => void;
  onViewReceipt?: (paymentId: string) => void;
}) {
  const { propertyId } = useWorkspace();
  const invalidate = useInvalidateFinance();
  const op = useOperationReference("OP-RCPT");
  const [amount, setAmount] = useState(
    target.outstanding && target.outstanding > 0
      ? String(target.outstanding)
      : "",
  );
  const [method, setMethod] = useState<ReceiptMethod | "">("");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const requiresReference = useMethodRequiresReference(method);
  const [result, setResult] = useState<ReceiptResult | null>(null);
  const [status, setStatus] = useState<OperationStatus | null>(null);

  const record = useMutation({
    mutationFn: () =>
      financeApi.recordReceipt(propertyId, target.reservationId, {
        amount: Number(amount),
        currency: target.currency,
        method: method as ReceiptMethod,
        transactionReference: reference.trim() || undefined,
        note: note.trim() || undefined,
        operationReference: op.current(),
      }),
    onSuccess: (data) => {
      op.settle();
      setResult(data);
      void invalidate();
    },
    onError: (error) => op.settle(error),
  });

  const check = useMutation({
    mutationFn: () => financeApi.operation(propertyId, op.current()),
    onSuccess: (data) => {
      setStatus(data);
      if (data.status === "SUCCEEDED") void invalidate();
    },
  });

  const unverified =
    record.error !== null &&
    (!isApiError(record.error) || record.error.status >= 500);
  const parsed = Number(amount);
  const referenceRequired =
    requiresReference ?? Boolean(method && method !== "CASH");
  const ready =
    Number.isFinite(parsed) &&
    parsed > 0 &&
    Boolean(method) &&
    (!requiresReference || Boolean(reference.trim())) &&
    confirmed;
  const description = [
    target.guestName,
    target.reservationReference,
    target.source ? `${humanize(target.source)} reservation` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  if (result) {
    return (
      <Modal
        onClose={onClose}
        title="Payment recorded"
        description={description}
        size="md"
      >
        <div className="space-y-4">
          <FinanceAlert tone="success" title="Verified success">
            {result.replayed
              ? "The existing receipt was found. No duplicate was created."
              : "The receipt was recorded against this reservation."}
          </FinanceAlert>
          <div className="rounded-xl border border-line px-3 py-1">
            <FinanceDetailRow
              label="Operation reference"
              value={result.operationReference ?? op.current()}
            />
            <FinanceDetailRow
              label="Receipt reference"
              value={result.reference ?? "—"}
            />
            {result.outstanding !== null ? (
              <FinanceDetailRow
                label="Outstanding balance"
                value={formatMoney(result.outstanding, target.currency)}
              />
            ) : null}
          </div>
          <div className="flex justify-end gap-2">
            <ModalButton tone="secondary" onClick={onClose}>
              Done
            </ModalButton>
            {onViewReceipt && result.paymentId ? (
              <ModalButton
                onClick={() => onViewReceipt(result.paymentId as string)}
              >
                View receipt
              </ModalButton>
            ) : null}
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      onClose={onClose}
      title="Record payment"
      description={description}
      size="xl"
      busy={record.isPending}
    >
      <div className="space-y-3.5">
        {target.totalCharges !== undefined ||
        target.paymentsReceived !== undefined ||
        target.outstanding !== null ? (
          <div className="grid grid-cols-3 gap-3 rounded-xl bg-brand-50 px-4 py-3.5 text-[12px]">
            <div>
              <p className="text-brand-700/80">Total charges</p>
              <p className="mt-1 text-[14px] font-bold text-ink">
                {formatMoney(target.totalCharges, target.currency)}
              </p>
            </div>
            <div>
              <p className="text-brand-700/80">Amount received</p>
              <p className="mt-1 text-[14px] font-bold text-ink">
                {formatMoney(target.paymentsReceived, target.currency)}
              </p>
            </div>
            <div>
              <p className="text-brand-700/80">Outstanding balance</p>
              <p className="mt-1 text-[14px] font-bold text-ink">
                {formatMoney(target.outstanding, target.currency)}
              </p>
            </div>
          </div>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className={financeLabelClasses}>Amount received *</span>
            <input
              type="number"
              min={0}
              required
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="Enter amount received"
              className={financeFieldClasses}
            />
            <FieldError
              id="receipt-amount"
              message={fieldError(record.error, "amount")}
            />
          </label>
          <label className="block">
            <span className={financeLabelClasses}>Payment method *</span>
            <FinanceOptionSelect
              group="finance.receiptMethods"
              fallback={receiptMethods}
              value={method}
              required
              onChange={(next) => setMethod(next as ReceiptMethod | "")}
              placeholder="Select method"
              className={financeFieldClasses}
            />
            <FieldError
              id="receipt-method"
              message={fieldError(record.error, "method")}
            />
          </label>
        </div>

        <label className="block">
          <span className={financeLabelClasses}>
            Transaction reference{referenceRequired ? " *" : ""}
          </span>
          <input
            value={reference}
            onChange={(event) => setReference(event.target.value)}
            placeholder="Enter transaction reference"
            className={financeFieldClasses}
          />
          <FieldError
            id="receipt-reference"
            message={fieldError(record.error, "transactionReference")}
          />
        </label>

        <label className="block">
          <span className={financeLabelClasses}>Note (optional)</span>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={2}
            className="w-full rounded-lg border border-line px-3 py-2 text-[13px] outline-none focus:border-brand-500"
          />
        </label>

        <label className="flex items-center gap-2 text-[13px] font-semibold text-ink">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(event) => setConfirmed(event.target.checked)}
          />
          I confirm this payment has been received.
        </label>

        <FinanceAlert tone="info">
          Records a payment already received. This does not charge the guest or
          reopen the stay.
        </FinanceAlert>

        <FormAlert error={record.error} />

        {unverified ? (
          <div className="rounded-xl border border-line px-3 py-1">
            <FinanceDetailRow
              label="Operation reference"
              value={op.current()}
            />
            <FinanceDetailRow
              label="Status"
              value={
                status ? (
                  <FinancePill
                    tone={
                      status.status === "SUCCEEDED"
                        ? "success"
                        : status.status === "FAILED"
                          ? "danger"
                          : "warning"
                    }
                  >
                    {humanize(status.status)}
                  </FinancePill>
                ) : (
                  <FinancePill tone="warning">Not yet verified</FinancePill>
                )
              }
            />
            {status?.failure?.message ? (
              <p className="pb-2 text-[12px] text-danger">
                {status.failure.message}
              </p>
            ) : null}
          </div>
        ) : null}
        <FormAlert error={check.error} />

        <div className="flex justify-end gap-2 pt-1">
          <ModalButton tone="secondary" onClick={onClose}>
            {status?.status === "SUCCEEDED" ? "Done" : "Cancel"}
          </ModalButton>
          {unverified && status?.status !== "SUCCEEDED" ? (
            <ModalButton
              tone="secondary"
              pending={check.isPending}
              onClick={() => check.mutate()}
            >
              Check status
            </ModalButton>
          ) : null}
          {status?.status === "SUCCEEDED" ? null : (
            <ModalButton
              disabled={!ready}
              pending={record.isPending}
              onClick={() => record.mutate()}
            >
              Record payment
            </ModalButton>
          )}
        </div>
      </div>
    </Modal>
  );
}
