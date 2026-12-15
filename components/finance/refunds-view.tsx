"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  ChevronRight,
  FileText,
  RefreshCcw,
  Search,
  Wallet,
} from "lucide-react";
import { FinanceShell } from "@/components/finance/finance-shell";
import {
  FinanceAlert,
  FinanceDetailRow,
  FinanceDrawer,
  FinanceEmptyState,
  FinanceMoney,
  FinancePill,
  FinanceStatCard,
  financeFieldClasses,
  financeLabelClasses,
} from "@/components/finance/finance-ui";
import { Pagination } from "@/components/reservations/pagination";
import { buttonClasses } from "@/components/ui/button";
import { Modal, ModalButton } from "@/components/ui/modal";
import {
  formatFinanceDate,
  formatMoney,
  getRefunds,
  refundsSummary,
  type FinanceSource,
  type RefundRecord,
  type RefundStatus,
} from "@/lib/data/finance";

const PAGE_SIZE = 8;

function refundTone(status: RefundStatus) {
  if (status === "Completed") return "success" as const;
  if (status === "Failed") return "danger" as const;
  if (status === "Processing") return "brand" as const;
  if (status === "Pending approval") return "warning" as const;
  return "warning" as const;
}

export function RefundsView({ propertyId }: { propertyId: string }) {
  const [rows, setRows] = useState(() => getRefunds(propertyId));
  const [query, setQuery] = useState("");
  const [source, setSource] = useState<"all" | FinanceSource>("all");
  const [status, setStatus] = useState<"all" | RefundStatus>("all");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [recordId, setRecordId] = useState<string | null>(null);

  const summary = useMemo(() => refundsSummary(rows), [rows]);
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return rows.filter((row) => {
      const matchesSource = source === "all" || row.source === source;
      const matchesStatus = status === "all" || row.status === status;
      const matchesQuery =
        !term ||
        row.id.toLowerCase().includes(term) ||
        row.guest.toLowerCase().includes(term) ||
        row.reservation.toLowerCase().includes(term) ||
        (row.originalReceipt?.toLowerCase().includes(term) ?? false);
      return matchesSource && matchesStatus && matchesQuery;
    });
  }, [query, rows, source, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  const selected = rows.find((row) => row.id === selectedId) ?? null;
  const recording = rows.find((row) => row.id === recordId) ?? null;

  return (
    <FinanceShell
      propertyId={propertyId}
      title="Refunds"
      description="Track refunds owed, returned and processed by StayCity."
      showBack={false}
      actions={
        <button
          type="button"
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-[13px] font-medium text-ink shadow-sm"
        >
          <CalendarDays className="size-4 text-ink-muted" aria-hidden="true" />
          Last 30 days
          <ChevronDown className="size-4 text-ink-muted" aria-hidden="true" />
        </button>
      }
    >
      <section className="grid items-stretch gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <FinanceStatCard
          label="Refunds completed"
          value={formatMoney(summary.completed)}
          detail="Last 30 days · actual returns"
          icon={RefreshCcw}
          iconClassName="bg-success-50 text-success"
        />
        <FinanceStatCard
          label="Direct refunds"
          value={formatMoney(summary.direct)}
          detail="Completed · property return"
          icon={FileText}
          iconClassName="bg-brand-50 text-brand-600"
        />
        <FinanceStatCard
          label="Marketplace refunds"
          value={formatMoney(summary.marketplace)}
          detail="Completed · StayCity processed"
          icon={Wallet}
          iconClassName="bg-purple-50 text-purple-600"
        />
        <FinanceStatCard
          label="Awaiting completion"
          value={formatMoney(summary.awaiting)}
          detail="Due, processing or pending approval"
          icon={RefreshCcw}
          iconClassName="bg-amber-50 text-amber-600"
        />
      </section>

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
            onChange={(event) =>
              setSource(event.target.value as "all" | FinanceSource)
            }
            className="h-10 rounded-lg border border-line px-3 text-[13px]"
          >
            <option value="all">All sources</option>
            <option value="Direct">Direct</option>
            <option value="Marketplace">Marketplace</option>
          </select>
          <select
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as "all" | RefundStatus)
            }
            className="h-10 rounded-lg border border-line px-3 text-[13px]"
          >
            <option value="all">All statuses</option>
            <option value="Refund due">Refund due</option>
            <option value="Processing">Processing</option>
            <option value="Pending approval">Pending approval</option>
            <option value="Completed">Completed</option>
            <option value="Failed">Failed</option>
          </select>
        </div>

        {pageItems.length === 0 ? (
          <FinanceEmptyState
            title="No refunds match your search"
            description="Try another keyword or adjust your filters."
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
                  {pageItems.map((row) => (
                    <tr key={row.id} className="border-t border-line">
                      <td className="px-4 py-3 font-semibold">{row.id}</td>
                      <td className="px-4 py-3">{row.guest}</td>
                      <td className="px-4 py-3">{row.reservation}</td>
                      <td className="px-4 py-3">{row.source}</td>
                      <td className="px-4 py-3">
                        <FinanceMoney amount={row.amount} />
                      </td>
                      <td className="px-4 py-3">
                        <FinancePill tone={refundTone(row.status)}>
                          {row.status}
                        </FinancePill>
                      </td>
                      <td className="px-4 py-3">
                        {formatFinanceDate(row.updated)}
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
                Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                {Math.min(currentPage * PAGE_SIZE, filtered.length)} of{" "}
                {filtered.length}
              </p>
              <Pagination
                page={currentPage}
                pageCount={totalPages}
                onChange={setPage}
              />
            </div>
          </>
        )}
      </section>

      {selected ? (
        <RefundDetailsDrawer
          propertyId={propertyId}
          refund={selected}
          onClose={() => setSelectedId(null)}
          onRecord={() => {
            setRecordId(selected.id);
            setSelectedId(null);
          }}
        />
      ) : null}

      {recording ? (
        <RecordRefundModal
          refund={recording}
          onClose={() => setRecordId(null)}
          onConfirm={(returned, reference, note) => {
            setRows((current) =>
              current.map((row) =>
                row.id === recording.id
                  ? {
                      ...row,
                      status: "Completed",
                      amountReturned: returned,
                      updated: new Date().toISOString().slice(0, 10),
                      policyNote:
                        "The refund is complete and linked to the original receipt.",
                      activities: [
                        {
                          id: `rf-${Date.now()}`,
                          label: "Actual return recorded",
                          meta: `${reference}${note ? ` · ${note}` : ""}`,
                          tone: "success",
                        },
                        ...row.activities,
                      ],
                    }
                  : row,
              ),
            );
            setRecordId(null);
            setSelectedId(recording.id);
          }}
        />
      ) : null}
    </FinanceShell>
  );
}

function RefundDetailsDrawer({
  propertyId,
  refund,
  onClose,
  onRecord,
}: {
  propertyId: string;
  refund: RefundRecord;
  onClose: () => void;
  onRecord: () => void;
}) {
  const isPendingApproval = refund.status === "Pending approval";
  const isCompleted = refund.status === "Completed";
  const isDirectDue =
    refund.status === "Refund due" && refund.source === "Direct";

  return (
    <FinanceDrawer
      title="Refund details"
      subtitle={`${refund.id} · ${
        refund.source === "Direct" ? "Direct reservation" : refund.source
      }`}
      badge={
        <FinancePill tone={refundTone(refund.status)}>
          {refund.status}
        </FinancePill>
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
          {isDirectDue ? (
            <button
              type="button"
              onClick={onRecord}
              className={buttonClasses({
                size: "sm",
                className: "h-10 px-4 text-[13px]",
              })}
            >
              Record refund
            </button>
          ) : refund.issueReference ? (
            <a
              href={`/properties/${propertyId}/finance/issues?issue=${refund.issueReference}`}
              className={buttonClasses({
                size: "sm",
                className: "h-10 px-4 text-[13px]",
              })}
            >
              View financial issue
            </a>
          ) : (
            <a
              href={`/properties/${propertyId}/reservations/${refund.reservation}`}
              className={buttonClasses({
                size: "sm",
                className: "h-10 px-4 text-[13px]",
              })}
            >
              View reservation
            </a>
          )}
        </>
      }
    >
      <p className="text-[12px] text-ink-muted">
        {isPendingApproval
          ? "Refund amount under review"
          : isCompleted
            ? "Amount returned"
            : "Refund amount"}
      </p>
      <p className="mt-1 text-3xl font-bold text-ink">
        {formatMoney(refund.amountReturned ?? refund.amount)}
      </p>
      <p className="mt-1 text-[12px] text-ink-muted">
        {isPendingApproval
          ? "Not counted as completed refund"
          : refund.source === "Direct"
            ? "Property-collected payment · booked cancellation terms"
            : "Marketplace refund amount"}
      </p>

      <div className="mt-5 rounded-xl border border-line px-3 py-1">
        <p className="pt-2 text-[12px] font-semibold">
          {isCompleted ? "Linked reservation" : "Linked transaction"}
        </p>
        <FinanceDetailRow label="Reservation" value={refund.reservation} />
        <FinanceDetailRow label="Guest" value={refund.guest} />
        {refund.stayStatus ? (
          <FinanceDetailRow
            label="Stay status"
            value={
              <FinancePill tone="neutral">{refund.stayStatus}</FinancePill>
            }
          />
        ) : null}
        <FinanceDetailRow
          label={isCompleted ? "Original receipt" : "Original payment"}
          value={refund.originalReceipt ?? "—"}
        />
        {refund.issueReference ? (
          <FinanceDetailRow
            label="Issue reference"
            value={refund.issueReference}
          />
        ) : null}
      </div>

      {refund.originalAmount != null || refund.retainedCharge != null ? (
        <div className="mt-4 rounded-xl border border-line px-3 py-1">
          <p className="pt-2 text-[12px] font-semibold">Refund calculation</p>
          {refund.originalAmount != null ? (
            <FinanceDetailRow
              label="Original amount received"
              value={formatMoney(refund.originalAmount)}
            />
          ) : null}
          {refund.retainedCharge != null ? (
            <FinanceDetailRow
              label="Retained charge"
              value={formatMoney(refund.retainedCharge)}
            />
          ) : null}
          <FinanceDetailRow
            label="Refund amount"
            value={formatMoney(refund.amount)}
          />
          {isCompleted ? (
            <FinanceDetailRow
              label="Amount returned"
              value={formatMoney(refund.amountReturned ?? refund.amount)}
            />
          ) : null}
        </div>
      ) : refund.calculationNotes?.length ? (
        <div className="mt-4 rounded-xl border border-line px-3 py-3">
          <p className="text-[12px] font-semibold">Refund calculation</p>
          <ul className="mt-2 space-y-1.5 text-[13px] text-ink">
            {refund.calculationNotes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {refund.policyNote ? (
        <div className="mt-4">
          <FinanceAlert
            tone={isPendingApproval ? "warning" : isCompleted ? "success" : "info"}
            title={
              isPendingApproval
                ? "Central Finance review required"
                : isCompleted
                  ? "Actual return recorded"
                  : undefined
            }
          >
            {isPendingApproval
              ? "This refund exceeds the configured high-value threshold. An authorised StayCity Finance reviewer must confirm the outcome."
              : refund.policyNote}
          </FinanceAlert>
        </div>
      ) : null}

      {isCompleted ? (
        <button
          type="button"
          className="mt-4 inline-flex items-center gap-1 text-[13px] font-semibold text-brand-600 hover:text-brand-700"
        >
          Download refund record
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
      ) : null}

      {refund.activities.length > 0 ? (
        <div className="mt-5">
          <p className="mb-3 text-[12px] font-semibold">Review history</p>
          <ul className="relative space-y-4 pl-4">
            <span
              aria-hidden="true"
              className="absolute top-1.5 bottom-1.5 left-[5px] w-px bg-brand-100"
            />
            {refund.activities.map((item, index) => (
              <li key={item.id} className="relative">
                <span
                  className={`absolute top-1.5 -left-4 size-2.5 rounded-full ${
                    index === refund.activities.length - 1
                      ? "border-2 border-brand-600 bg-surface"
                      : "bg-brand-600"
                  }`}
                />
                <p className="text-[13px] font-semibold text-ink">{item.label}</p>
                <p className="mt-0.5 text-[12px] text-ink-muted">{item.meta}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </FinanceDrawer>
  );
}

function RecordRefundModal({
  refund,
  onClose,
  onConfirm,
}: {
  refund: RefundRecord;
  onClose: () => void;
  onConfirm: (returned: number, reference: string, note: string) => void;
}) {
  const originalAmount = refund.originalAmount ?? refund.amount;
  const alreadyReturned = refund.amountReturned ?? 0;
  const paymentLabel = `${refund.originalReceipt ?? "—"} · Bank transfer · ${formatMoney(originalAmount)}`;

  const [payment, setPayment] = useState(paymentLabel);
  const [amount, setAmount] = useState(String(refund.amount));
  const [method, setMethod] = useState("Transfer");
  const [reference, setReference] = useState(
    `TRF-${refund.reservation.replace(/\D/g, "").slice(-4)}-032`,
  );
  const [note, setNote] = useState("Refund under agreed cancellation terms.");
  const [confirmed, setConfirmed] = useState(true);

  const parsed = Number(amount.replace(/[₦,\s]/g, ""));
  const ready =
    Number.isFinite(parsed) &&
    parsed > 0 &&
    Boolean(payment) &&
    Boolean(method) &&
    Boolean(reference.trim()) &&
    Boolean(note.trim()) &&
    confirmed;

  return (
    <Modal
      onClose={onClose}
      title="Record refund"
      description={`${refund.guest} · ${refund.reservation} · ${refund.id}`}
      size="xl"
    >
      <div className="space-y-3.5">
        <div className="grid grid-cols-3 gap-3 rounded-xl bg-brand-50 px-4 py-3.5 text-[12px]">
          <div>
            <p className="text-brand-700/80">Original receipt</p>
            <p className="mt-1 text-[14px] font-bold text-ink">
              {formatMoney(originalAmount)}
            </p>
          </div>
          <div>
            <p className="text-brand-700/80">Refund due</p>
            <p className="mt-1 text-[14px] font-bold text-ink">
              {formatMoney(refund.amount)}
            </p>
          </div>
          <div>
            <p className="text-brand-700/80">Already returned</p>
            <p className="mt-1 text-[14px] font-bold text-ink">
              {formatMoney(alreadyReturned)}
            </p>
          </div>
        </div>

        <label className="block">
          <span className={financeLabelClasses}>Original payment *</span>
          <select
            value={payment}
            onChange={(event) => setPayment(event.target.value)}
            className={financeFieldClasses}
          >
            <option value={paymentLabel}>{paymentLabel}</option>
          </select>
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className={financeLabelClasses}>Amount returned *</span>
            <input
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              className={financeFieldClasses}
            />
          </label>
          <label className="block">
            <span className={financeLabelClasses}>Refund method *</span>
            <select
              value={method}
              onChange={(event) => setMethod(event.target.value)}
              className={financeFieldClasses}
            >
              <option value="">Select method</option>
              <option value="Cash">Cash</option>
              <option value="Transfer">Bank transfer</option>
              <option value="Card">Card</option>
              <option value="POS">POS</option>
            </select>
          </label>
        </div>

        <label className="block">
          <span className={financeLabelClasses}>Refund reference *</span>
          <input
            value={reference}
            onChange={(event) => setReference(event.target.value)}
            className={financeFieldClasses}
          />
        </label>

        <label className="block">
          <span className={financeLabelClasses}>Reason / supporting note *</span>
          <input
            value={note}
            onChange={(event) => setNote(event.target.value)}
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

        <FinanceAlert tone="info" title="No money is transferred by this action">
          This creates a linked record of the actual refund.
        </FinanceAlert>

        <div className="flex justify-end gap-2 pt-1">
          <ModalButton tone="secondary" onClick={onClose}>
            Cancel
          </ModalButton>
          <ModalButton
            disabled={!ready}
            onClick={() => onConfirm(parsed, reference.trim(), note.trim())}
          >
            Record refund
          </ModalButton>
        </div>
      </div>
    </Modal>
  );
}
