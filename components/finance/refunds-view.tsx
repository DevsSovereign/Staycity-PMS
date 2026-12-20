"use client";

import { useDeferredValue, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ChevronRight, RefreshCcw, Search } from "lucide-react";
import {
  formatFinanceDate,
  formatMoney,
  pageLabel,
  useFinanceAccess,
  useFinancePeriod,
  useInvalidateFinance,
} from "@/components/finance/finance-data";
import { FinanceShell } from "@/components/finance/finance-shell";
import {
  FinanceActivityList,
  FinanceAlert,
  FinanceDetailRow,
  FinanceDrawer,
  FinanceListEmpty,
  FinanceMoney,
  FinancePeriodPicker,
  FinancePill,
  FinanceQueryState,
  FinanceStatCard,
  financeFieldClasses,
  financeLabelClasses,
  financeSelectClasses,
} from "@/components/finance/finance-ui";
import { Pagination } from "@/components/reservations/pagination";
import { buttonClasses } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { FormAlert } from "@/components/ui/form-alert";
import { Modal, ModalButton } from "@/components/ui/modal";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { fieldError } from "@/lib/api/errors";
import {
  financeApi,
  financeKeys,
  financeSources,
  receiptMethods,
  refundBases,
  refundStatuses,
  type FinanceSource,
  type ReceiptMethod,
  type RefundBasis,
  type RefundRecord,
  type RefundStatus,
} from "@/lib/api/finance";
import { humanize } from "@/lib/api/labels";
import { readReservation, reservationsApi } from "@/lib/api/reservations";
import { useOperationReference } from "@/lib/api/use-operation";
import { cn } from "@/lib/utils/cn";

const PAGE_SIZE = 8;

function refundTone(status: RefundStatus | null) {
  if (status === "COMPLETED") return "success" as const;
  if (status === "FAILED") return "danger" as const;
  if (status === "PROCESSING") return "brand" as const;
  if (status === "REVERSED") return "purple" as const;
  return "warning" as const;
}

export function RefundsView() {
  const { propertyId } = useWorkspace();
  const { period, params } = useFinancePeriod();
  const { overview, can } = useFinanceAccess();
  const [query, setQuery] = useState("");
  const search = useDeferredValue(query.trim());
  const [source, setSource] = useState<FinanceSource | "">("");
  const [status, setStatus] = useState<RefundStatus | "">("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(
    params.get("refund"),
  );
  const [recordId, setRecordId] = useState<string | null>(null);
  const [escalateId, setEscalateId] = useState<string | null>(null);
  const [entitlementOpen, setEntitlementOpen] = useState(false);

  const listQuery = {
    ...period,
    search: search || undefined,
    source: source || undefined,
    status: status || undefined,
    page,
    pageSize: PAGE_SIZE,
  };
  const refunds = useQuery({
    queryKey: financeKeys.list(propertyId, "refunds", listQuery),
    queryFn: () => financeApi.refunds(propertyId, listQuery),
  });

  const currency = overview.data?.property.currency ?? "NGN";
  const filtered = Boolean(search) || Boolean(source) || Boolean(status);
  const clear = () => {
    setQuery("");
    setSource("");
    setStatus("");
    setPage(1);
  };

  return (
    <FinanceShell
      title="Refunds"
      description="Track refunds owed, returned and processed by StayCity."
      showBack={false}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <FinancePeriodPicker />
          {can("finance.refund.record") ? (
            <button
              type="button"
              onClick={() => setEntitlementOpen(true)}
              className={buttonClasses({
                size: "sm",
                className: "h-10 px-4 text-[13px]",
              })}
            >
              Record refund due
            </button>
          ) : null}
        </div>
      }
    >
      {overview.error ? (
        <FormAlert error={overview.error} />
      ) : overview.data ? (
        <section className="grid items-stretch gap-3 sm:grid-cols-2">
          <FinanceStatCard
            label="Refunds completed"
            value={formatMoney(overview.data.refundsCompleted.total, currency)}
            detail={`Selected period · ${overview.data.refundsCompleted.count} actual returns`}
            icon={RefreshCcw}
            iconClassName="bg-success-50 text-success"
          />
          <FinanceStatCard
            label="Awaiting completion"
            value={formatMoney(
              overview.data.refundsAwaitingCompletion.total,
              currency,
            )}
            detail={`Current · ${overview.data.refundsAwaitingCompletion.count} owed but not yet returned`}
            icon={RefreshCcw}
            iconClassName="bg-amber-50 text-amber-600"
          />
        </section>
      ) : null}

      <section className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="flex flex-col gap-3 border-b border-line px-4 py-3 lg:flex-row">
          <label className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-placeholder" />
            <input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder="Search refund, payment or reservation ID"
              className="h-10 w-full rounded-lg border border-line pr-3 pl-9 text-[13px] outline-none focus:border-brand-500"
            />
          </label>
          <select
            value={source}
            onChange={(event) => {
              setSource(event.target.value as FinanceSource | "");
              setPage(1);
            }}
            className={financeSelectClasses}
            aria-label="Source"
          >
            <option value="">All sources</option>
            {financeSources.map((item) => (
              <option key={item} value={item}>
                {humanize(item)}
              </option>
            ))}
          </select>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as RefundStatus | "");
              setPage(1);
            }}
            className={financeSelectClasses}
            aria-label="Status"
          >
            <option value="">All statuses</option>
            {refundStatuses.map((item) => (
              <option key={item} value={item}>
                {humanize(item)}
              </option>
            ))}
          </select>
        </div>

        {!refunds.data ? (
          <FinanceQueryState query={refunds} />
        ) : refunds.data.items.length === 0 ? (
          <FinanceListEmpty
            filtered={filtered}
            title="No refunds match your search"
            emptyTitle="No refunds in this period"
            onClear={clear}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-[13px]">
                <thead className="bg-canvas text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
                  <tr>
                    <th className="px-4 py-3">Refund reference</th>
                    <th className="px-4 py-3">Guest</th>
                    <th className="px-4 py-3">Reservation</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Updated</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {refunds.data.items.map((row) => (
                    <tr key={row.id} className="border-t border-line">
                      <td className="px-4 py-3 font-semibold">
                        {row.reference || "—"}
                      </td>
                      <td className="px-4 py-3">{row.guestName ?? "—"}</td>
                      <td className="px-4 py-3">
                        {row.reservationReference ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        {row.source ? humanize(row.source) : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <FinanceMoney
                          amount={row.amountDue}
                          currency={row.currency}
                        />
                      </td>
                      <td className="px-4 py-3">
                        {row.status ? (
                          <FinancePill tone={refundTone(row.status)}>
                            {humanize(row.status)}
                          </FinancePill>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {formatFinanceDate(row.updatedAt)}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setSelectedId(row.id)}
                          className="inline-flex items-center gap-1 font-semibold text-brand-600"
                        >
                          View <ChevronRight className="size-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-between border-t border-line px-4 py-3">
              <p className="text-[12px] text-ink-muted">
                {pageLabel(refunds.data.pagination, refunds.data.items.length)}
              </p>
              <Pagination
                page={refunds.data.pagination.page}
                pageCount={Math.max(1, refunds.data.pagination.totalPages)}
                onChange={setPage}
              />
            </div>
          </>
        )}
      </section>

      {selectedId ? (
        <RefundDetailsDrawer
          refundId={selectedId}
          canRecord={can("finance.refund.record")}
          canEscalate={can("finance.issue.report")}
          onClose={() => setSelectedId(null)}
          onRecord={() => {
            setRecordId(selectedId);
            setSelectedId(null);
          }}
          onEscalate={() => {
            setEscalateId(selectedId);
            setSelectedId(null);
          }}
        />
      ) : null}

      {recordId ? (
        <RecordRefundModal
          refundId={recordId}
          onClose={() => setRecordId(null)}
          onRecorded={() => {
            setSelectedId(recordId);
            setRecordId(null);
          }}
        />
      ) : null}

      {escalateId ? (
        <EscalateRefundModal
          refundId={escalateId}
          onClose={() => setEscalateId(null)}
          onEscalated={() => {
            setSelectedId(escalateId);
            setEscalateId(null);
          }}
        />
      ) : null}

      {entitlementOpen ? (
        <RecordEntitlementModal
          canConcede={can("finance.refund.concede")}
          onClose={() => setEntitlementOpen(false)}
          onRecorded={(refund) => {
            setEntitlementOpen(false);
            if (refund.id) setSelectedId(refund.id);
          }}
        />
      ) : null}
    </FinanceShell>
  );
}

function useRefund(refundId: string) {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: financeKeys.detail(propertyId, "refunds", refundId),
    queryFn: () => financeApi.refund(propertyId, refundId),
  });
}

function RefundDetailsDrawer({
  refundId,
  canRecord,
  canEscalate,
  onClose,
  onRecord,
  onEscalate,
}: {
  refundId: string;
  canRecord: boolean;
  canEscalate: boolean;
  onClose: () => void;
  onRecord: () => void;
  onEscalate: () => void;
}) {
  const { routeKey } = useWorkspace();
  const detail = useRefund(refundId);
  const refund = detail.data;
  const currency = refund?.currency ?? "NGN";
  const isPendingApproval = refund?.status === "PENDING_APPROVAL";
  const isCompleted = refund?.status === "COMPLETED";
  const recordable =
    canRecord && refund?.source === "DIRECT" && refund.status === "DUE";
  const escalatable =
    canEscalate &&
    refund !== undefined &&
    refund.status !== "COMPLETED" &&
    refund.status !== "REVERSED";
  const issueHref = refund?.issue?.id
    ? `/properties/${routeKey}/finance/issues?issue=${refund.issue.id}`
    : null;
  const reservationHref = refund?.reservationId
    ? `/properties/${routeKey}/reservations/${refund.reservationId}`
    : null;
  const primary = "h-10 px-4 text-[13px]";

  return (
    <FinanceDrawer
      title="Refund details"
      subtitle={
        refund
          ? [refund.reference, refund.source ? humanize(refund.source) : null]
              .filter(Boolean)
              .join(" · ")
          : undefined
      }
      badge={
        refund?.status ? (
          <FinancePill tone={refundTone(refund.status)}>
            {humanize(refund.status)}
          </FinancePill>
        ) : undefined
      }
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 items-center rounded-lg border border-line px-4 text-[13px] font-semibold"
          >
            Close
          </button>
          {escalatable && !recordable ? (
            <button
              type="button"
              onClick={onEscalate}
              className="inline-flex h-10 items-center rounded-lg border border-line px-4 text-[13px] font-semibold text-brand-600"
            >
              Escalate
            </button>
          ) : null}
          {recordable ? (
            <button
              type="button"
              onClick={onRecord}
              className={buttonClasses({ size: "sm", className: primary })}
            >
              Record refund
            </button>
          ) : issueHref ? (
            <Link
              href={issueHref}
              className={buttonClasses({ size: "sm", className: primary })}
            >
              View financial issue
            </Link>
          ) : reservationHref ? (
            <Link
              href={reservationHref}
              className={buttonClasses({ size: "sm", className: primary })}
            >
              View reservation
            </Link>
          ) : null}
        </>
      }
    >
      {!refund ? (
        <FinanceQueryState query={detail} />
      ) : (
        <>
          <p className="text-[12px] text-ink-muted">
            {isPendingApproval
              ? "Refund amount under review"
              : isCompleted
                ? "Amount returned"
                : "Refund amount"}
          </p>
          <p className="mt-1 text-3xl font-bold text-ink">
            {formatMoney(
              isCompleted
                ? (refund.amountReturned ?? refund.amountDue)
                : refund.amountDue,
              currency,
            )}
          </p>
          <p className="mt-1 text-[12px] text-ink-muted">
            {isPendingApproval
              ? "Not counted as completed refund"
              : refund.basis
                ? humanize(refund.basis)
                : ""}
          </p>

          <div className="mt-5 rounded-xl border border-line px-3 py-1">
            <p className="pt-2 text-[12px] font-semibold">Linked transaction</p>
            <FinanceDetailRow
              label="Reservation"
              value={refund.reservationReference ?? "—"}
            />
            <FinanceDetailRow label="Guest" value={refund.guestName ?? "—"} />
            {refund.stayStatus ? (
              <FinanceDetailRow
                label="Stay status"
                value={
                  <FinancePill tone="neutral">
                    {humanize(refund.stayStatus)}
                  </FinancePill>
                }
              />
            ) : null}
            {refund.payments.map((payment) => (
              <FinanceDetailRow
                key={payment.paymentId}
                label="Original payment"
                value={[
                  payment.reference,
                  payment.method ? humanize(payment.method) : null,
                  payment.amount !== null
                    ? formatMoney(payment.amount, currency)
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              />
            ))}
            {refund.issue?.reference ? (
              <FinanceDetailRow
                label="Issue reference"
                value={refund.issue.reference}
              />
            ) : null}
          </div>

          <div className="mt-4 rounded-xl border border-line px-3 py-1">
            <p className="pt-2 text-[12px] font-semibold">Refund calculation</p>
            {refund.originalAmount !== null ? (
              <FinanceDetailRow
                label="Original amount received"
                value={formatMoney(refund.originalAmount, currency)}
              />
            ) : null}
            {refund.retainedAmount !== null ? (
              <FinanceDetailRow
                label="Retained charge"
                value={formatMoney(refund.retainedAmount, currency)}
              />
            ) : null}
            <FinanceDetailRow
              label="Refund amount"
              value={formatMoney(refund.amountDue, currency)}
            />
            {refund.amountReturned !== null ? (
              <FinanceDetailRow
                label="Amount returned"
                value={formatMoney(refund.amountReturned, currency)}
              />
            ) : null}
            {refund.remaining !== null ? (
              <FinanceDetailRow
                label="Still to return"
                value={formatMoney(refund.remaining, currency)}
              />
            ) : null}
            {refund.reason ? (
              <FinanceDetailRow label="Reason" value={refund.reason} />
            ) : null}
          </div>

          {refund.requiresCentralReview ||
          refund.safeReason ||
          refund.nextAction ? (
            <div className="mt-4">
              <FinanceAlert
                tone={
                  isPendingApproval || refund.requiresCentralReview
                    ? "warning"
                    : isCompleted
                      ? "success"
                      : "info"
                }
                title={
                  refund.requiresCentralReview
                    ? "Central Finance review required"
                    : undefined
                }
              >
                {[refund.safeReason, refund.nextAction]
                  .filter(Boolean)
                  .join(" ")}
              </FinanceAlert>
            </div>
          ) : null}

          {refund.documentUrl ? (
            <a
              href={refund.documentUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-1 text-[13px] font-semibold text-brand-600 hover:text-brand-700"
            >
              Download refund record
              <ChevronRight className="size-4" aria-hidden="true" />
            </a>
          ) : null}

          {escalatable && recordable ? (
            <button
              type="button"
              onClick={onEscalate}
              className="mt-4 block text-[13px] font-semibold text-brand-600 hover:text-brand-700"
            >
              Escalate to StayCity Finance
            </button>
          ) : null}

          <FinanceActivityList title="Review history" items={refund.history} />
        </>
      )}
    </FinanceDrawer>
  );
}

function RecordRefundModal({
  refundId,
  onClose,
  onRecorded,
}: {
  refundId: string;
  onClose: () => void;
  onRecorded: () => void;
}) {
  const { propertyId } = useWorkspace();
  const invalidate = useInvalidateFinance();
  const op = useOperationReference("OP-RET");
  const detail = useRefund(refundId);
  const refund = detail.data;
  const [paymentId, setPaymentId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<ReceiptMethod | "">("");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [evidence, setEvidence] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const parsed = Number(amount);

  const record = useMutation({
    mutationFn: () =>
      financeApi.recordReturn(propertyId, refundId, {
        amount: parsed,
        method: method as ReceiptMethod,
        reference: reference.trim(),
        note: note.trim() || undefined,
        evidenceReference: evidence.trim() || undefined,
        allocations: paymentId ? [{ paymentId, amount: parsed }] : undefined,
        confirmedReturned: true,
        operationReference: op.current(),
      }),
    onSuccess: () => {
      op.settle();
      void invalidate();
      onRecorded();
    },
    onError: (error) => op.settle(error),
  });

  const ready =
    Number.isFinite(parsed) &&
    parsed > 0 &&
    Boolean(method) &&
    Boolean(reference.trim()) &&
    confirmed;

  return (
    <Modal
      onClose={onClose}
      title="Record refund"
      description={
        refund
          ? [refund.guestName, refund.reservationReference, refund.reference]
              .filter(Boolean)
              .join(" · ")
          : undefined
      }
      size="xl"
      busy={record.isPending}
    >
      {!refund ? (
        <FinanceQueryState query={detail} />
      ) : (
        <div className="space-y-3.5">
          <div className="grid grid-cols-3 gap-3 rounded-xl bg-brand-50 px-4 py-3.5 text-[12px]">
            <div>
              <p className="text-brand-700/80">Original receipt</p>
              <p className="mt-1 text-[14px] font-bold text-ink">
                {formatMoney(refund.originalAmount, refund.currency)}
              </p>
            </div>
            <div>
              <p className="text-brand-700/80">Refund due</p>
              <p className="mt-1 text-[14px] font-bold text-ink">
                {formatMoney(refund.amountDue, refund.currency)}
              </p>
            </div>
            <div>
              <p className="text-brand-700/80">Already returned</p>
              <p className="mt-1 text-[14px] font-bold text-ink">
                {formatMoney(refund.amountReturned, refund.currency)}
              </p>
            </div>
          </div>

          {refund.payments.length > 0 ? (
            <label className="block">
              <span className={financeLabelClasses}>Original payment</span>
              <select
                value={paymentId}
                onChange={(event) => setPaymentId(event.target.value)}
                className={financeFieldClasses}
              >
                <option value="">Select payment</option>
                {refund.payments.map((payment) => (
                  <option key={payment.paymentId} value={payment.paymentId}>
                    {[
                      payment.reference,
                      payment.method ? humanize(payment.method) : null,
                      payment.amount !== null
                        ? formatMoney(payment.amount, refund.currency)
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className={financeLabelClasses}>Amount returned *</span>
              <input
                type="number"
                min={0}
                required
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className={financeFieldClasses}
              />
              <FieldError
                id="return-amount"
                message={fieldError(record.error, "amount")}
              />
            </label>
            <label className="block">
              <span className={financeLabelClasses}>Refund method *</span>
              <select
                value={method}
                required
                onChange={(event) =>
                  setMethod(event.target.value as ReceiptMethod | "")
                }
                className={financeFieldClasses}
              >
                <option value="">Select method</option>
                {receiptMethods.map((item) => (
                  <option key={item} value={item}>
                    {humanize(item)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className={financeLabelClasses}>Refund reference *</span>
            <input
              value={reference}
              required
              onChange={(event) => setReference(event.target.value)}
              className={financeFieldClasses}
            />
            <FieldError
              id="return-reference"
              message={fieldError(record.error, "reference")}
            />
          </label>

          <label className="block">
            <span className={financeLabelClasses}>
              Reason / supporting note
            </span>
            <input
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className={financeFieldClasses}
            />
          </label>

          <label className="block">
            <span className={financeLabelClasses}>Evidence reference</span>
            <input
              value={evidence}
              onChange={(event) => setEvidence(event.target.value)}
              className={financeFieldClasses}
            />
          </label>

          <label className="flex items-center gap-2 text-[13px] font-semibold text-ink">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(event) => setConfirmed(event.target.checked)}
            />
            I confirm this amount has already been returned to the guest.
          </label>

          <FinanceAlert
            tone="info"
            title="No money is transferred by this action"
          >
            This creates a linked record of the actual refund.
          </FinanceAlert>

          <FormAlert error={record.error} />

          <div className="flex justify-end gap-2 pt-1">
            <ModalButton tone="secondary" onClick={onClose}>
              Cancel
            </ModalButton>
            <ModalButton
              disabled={!ready}
              pending={record.isPending}
              onClick={() => record.mutate()}
            >
              Record refund
            </ModalButton>
          </div>
        </div>
      )}
    </Modal>
  );
}

function EscalateRefundModal({
  refundId,
  onClose,
  onEscalated,
}: {
  refundId: string;
  onClose: () => void;
  onEscalated: () => void;
}) {
  const { propertyId } = useWorkspace();
  const invalidate = useInvalidateFinance();
  const detail = useRefund(refundId);
  const [note, setNote] = useState("");
  const escalate = useMutation({
    mutationFn: () =>
      financeApi.escalateRefund(propertyId, refundId, note.trim()),
    onSuccess: () => {
      void invalidate();
      onEscalated();
    },
  });

  return (
    <Modal
      onClose={onClose}
      title="Escalate refund"
      description={
        detail.data
          ? [detail.data.reference, detail.data.reservationReference]
              .filter(Boolean)
              .join(" · ")
          : undefined
      }
      size="md"
      busy={escalate.isPending}
    >
      <div className="space-y-3.5">
        <FinanceAlert tone="info">
          Escalating attaches to the financial issue already tracking this
          refund. StayCity Finance decides and returns Marketplace refunds.
        </FinanceAlert>
        <label className="block">
          <span className={financeLabelClasses}>Note *</span>
          <textarea
            value={note}
            required
            onChange={(event) => setNote(event.target.value)}
            rows={3}
            className="w-full rounded-lg border border-line px-3 py-2 text-[13px] outline-none focus:border-brand-500"
          />
          <FieldError
            id="escalate-note"
            message={fieldError(escalate.error, "note")}
          />
        </label>
        <FormAlert error={escalate.error} />
        <div className="flex justify-end gap-2 pt-1">
          <ModalButton tone="secondary" onClick={onClose}>
            Cancel
          </ModalButton>
          <ModalButton
            disabled={!note.trim()}
            pending={escalate.isPending}
            onClick={() => escalate.mutate()}
          >
            Escalate
          </ModalButton>
        </div>
      </div>
    </Modal>
  );
}

function RecordEntitlementModal({
  canConcede,
  onClose,
  onRecorded,
}: {
  canConcede: boolean;
  onClose: () => void;
  onRecorded: (refund: RefundRecord) => void;
}) {
  const { propertyId } = useWorkspace();
  const invalidate = useInvalidateFinance();
  const op = useOperationReference("OP-REF");
  const [search, setSearch] = useState("");
  const term = useDeferredValue(search.trim());
  const [reservation, setReservation] = useState<{
    id: string;
    label: string;
  } | null>(null);
  const [cancelledAt, setCancelledAt] = useState("");
  const [basis, setBasis] = useState<RefundBasis | "">("");
  const [amountDue, setAmountDue] = useState("");
  const [retained, setRetained] = useState("");
  const [reason, setReason] = useState("");
  const [evidence, setEvidence] = useState("");

  const results = useQuery({
    queryKey: ["finance", propertyId, "refund-reservations", term],
    queryFn: async () => {
      const page = await reservationsApi.list(propertyId, {
        search: term,
        pageSize: 5,
      });
      return page.items.map(readReservation);
    },
    enabled: term.length > 0 && !reservation,
  });

  const cancelledIso = cancelledAt ? new Date(cancelledAt).toISOString() : "";
  const preview = useQuery({
    queryKey: financeKeys.policyPreview(
      propertyId,
      reservation?.id ?? "",
      cancelledIso,
    ),
    queryFn: () =>
      financeApi.refundPolicyPreview(
        propertyId,
        reservation?.id ?? "",
        cancelledIso || undefined,
      ),
    enabled: Boolean(reservation),
  });

  const record = useMutation({
    mutationFn: () =>
      financeApi.recordEntitlement(propertyId, {
        reservationId: reservation?.id ?? "",
        basis: basis as RefundBasis,
        amountDue: Number(amountDue),
        retainedAmount: retained === "" ? undefined : Number(retained),
        reason: reason.trim(),
        evidenceReference: evidence.trim() || undefined,
        operationReference: op.current(),
      }),
    onSuccess: (data) => {
      op.settle();
      void invalidate();
      onRecorded(data);
    },
    onError: (error) => op.settle(error),
  });

  const figures = preview.data;
  const ready =
    Boolean(reservation) &&
    Boolean(basis) &&
    Number(amountDue) > 0 &&
    Boolean(reason.trim());
  const bases = refundBases.filter(
    (item) => item !== "AUTHORISED_DECISION" || canConcede,
  );

  return (
    <Modal
      onClose={onClose}
      title="Record refund due"
      description="Record what the guest is entitled to under the booked terms."
      size="xl"
      busy={record.isPending}
    >
      <div className="space-y-3.5">
        {reservation ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-brand-300 bg-brand-50 px-3.5 py-3">
            <p className="text-[13px] font-semibold text-ink">
              {reservation.label}
            </p>
            <button
              type="button"
              onClick={() => setReservation(null)}
              className="text-[12px] font-semibold text-brand-600"
            >
              Change
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <label className="block">
              <span className={financeLabelClasses}>Reservation *</span>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-placeholder" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className={cn(financeFieldClasses, "pl-9")}
                  placeholder="Search by guest or reservation ID"
                />
              </div>
            </label>
            {term ? (
              !results.data ? (
                <FinanceQueryState query={results} />
              ) : results.data.length === 0 ? (
                <p className="rounded-xl border border-dashed border-line px-4 py-4 text-center text-[13px] text-ink-muted">
                  No reservations matched your search.
                </p>
              ) : (
                <ul className="space-y-2">
                  {results.data.map((row) => (
                    <li key={row.id}>
                      <button
                        type="button"
                        onClick={() =>
                          setReservation({
                            id: row.id,
                            label: [row.leadGuestName, row.reference]
                              .filter(Boolean)
                              .join(" · "),
                          })
                        }
                        className="flex w-full flex-col rounded-xl border border-line px-3.5 py-2.5 text-left hover:bg-canvas"
                      >
                        <span className="text-[13px] font-semibold text-ink">
                          {[row.leadGuestName, row.reference]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                        <span className="text-[12px] text-ink-muted">
                          {[
                            humanize(row.status),
                            row.source ? humanize(row.source) : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )
            ) : null}
          </div>
        )}

        {reservation ? (
          <>
            <label className="block">
              <span className={financeLabelClasses}>
                Cancelled at (optional)
              </span>
              <input
                type="datetime-local"
                value={cancelledAt}
                onChange={(event) => setCancelledAt(event.target.value)}
                className={financeFieldClasses}
              />
            </label>

            {!figures ? (
              <FinanceQueryState query={preview} />
            ) : (
              <div className="rounded-xl border border-line px-3 py-1">
                <p className="pt-2 text-[12px] font-semibold">
                  {figures.policyName ?? "Booked terms"}
                </p>
                {figures.amountPaid !== null ? (
                  <FinanceDetailRow
                    label="Amount paid"
                    value={formatMoney(figures.amountPaid, figures.currency)}
                  />
                ) : null}
                <FinanceDetailRow
                  label="Entitled refund"
                  value={formatMoney(figures.entitled, figures.currency)}
                />
                {figures.retained !== null ? (
                  <FinanceDetailRow
                    label="Retained charge"
                    value={formatMoney(figures.retained, figures.currency)}
                  />
                ) : null}
                {figures.alreadyRefunded !== null ? (
                  <FinanceDetailRow
                    label="Already refunded"
                    value={formatMoney(
                      figures.alreadyRefunded,
                      figures.currency,
                    )}
                  />
                ) : null}
                {figures.remaining !== null ? (
                  <FinanceDetailRow
                    label="Still refundable"
                    value={formatMoney(figures.remaining, figures.currency)}
                  />
                ) : null}
                {figures.explanation ? (
                  <p className="pb-2 text-[12px] text-ink-muted">
                    {figures.explanation}
                  </p>
                ) : null}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className={financeLabelClasses}>Basis *</span>
                <select
                  value={basis}
                  required
                  onChange={(event) =>
                    setBasis(event.target.value as RefundBasis | "")
                  }
                  className={financeFieldClasses}
                >
                  <option value="">Select basis</option>
                  {bases.map((item) => (
                    <option key={item} value={item}>
                      {humanize(item)}
                    </option>
                  ))}
                </select>
                <FieldError
                  id="entitlement-basis"
                  message={fieldError(record.error, "basis")}
                />
              </label>
              <label className="block">
                <span className={financeLabelClasses}>Refund amount *</span>
                <input
                  type="number"
                  min={0}
                  required
                  value={amountDue}
                  onChange={(event) => setAmountDue(event.target.value)}
                  className={financeFieldClasses}
                />
                <FieldError
                  id="entitlement-amount"
                  message={fieldError(record.error, "amountDue")}
                />
              </label>
            </div>

            <label className="block">
              <span className={financeLabelClasses}>
                Retained amount (optional)
              </span>
              <input
                type="number"
                min={0}
                value={retained}
                onChange={(event) => setRetained(event.target.value)}
                className={financeFieldClasses}
              />
            </label>

            <label className="block">
              <span className={financeLabelClasses}>Reason *</span>
              <input
                value={reason}
                required
                onChange={(event) => setReason(event.target.value)}
                className={financeFieldClasses}
              />
              <FieldError
                id="entitlement-reason"
                message={fieldError(record.error, "reason")}
              />
            </label>

            <label className="block">
              <span className={financeLabelClasses}>Evidence reference</span>
              <input
                value={evidence}
                onChange={(event) => setEvidence(event.target.value)}
                className={financeFieldClasses}
              />
            </label>
          </>
        ) : null}

        <FormAlert error={record.error} />

        <div className="flex justify-end gap-2 pt-1">
          <ModalButton tone="secondary" onClick={onClose}>
            Cancel
          </ModalButton>
          <ModalButton
            disabled={!ready}
            pending={record.isPending}
            onClick={() => record.mutate()}
          >
            Record refund due
          </ModalButton>
        </div>
      </div>
    </Modal>
  );
}
