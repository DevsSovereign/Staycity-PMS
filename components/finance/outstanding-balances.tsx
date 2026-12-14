"use client";

import { useMemo, useState } from "react";
import { ChevronRight, Filter, Search } from "lucide-react";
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
  formatFinanceDateTime,
  formatMoney,
  getOutstandingBalances,
  outstandingSummary,
  type DueStatus,
  type FinanceSource,
  type OutstandingBalance,
} from "@/lib/data/finance";
import { cn } from "@/lib/utils/cn";

const PAGE_SIZE = 8;

function stayTone(status: OutstandingBalance["stayStatus"]) {
  if (status === "Checked out") return "brand" as const;
  if (status === "In-house") return "brand" as const;
  return "neutral" as const;
}

function dueTone(status: DueStatus) {
  if (status === "Overdue") return "danger" as const;
  if (status === "Due now") return "warning" as const;
  return "neutral" as const;
}

export function OutstandingBalances({ propertyId }: { propertyId: string }) {
  const [rows, setRows] = useState(() => getOutstandingBalances(propertyId));
  const [query, setQuery] = useState("");
  const [source, setSource] = useState<"all" | FinanceSource>("all");
  const [status, setStatus] = useState<"all" | DueStatus | "open">("open");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [recordId, setRecordId] = useState<string | null>(null);
  const [result, setResult] = useState<
    null | "success" | "failed" | "unverified"
  >(null);

  const summary = useMemo(() => outstandingSummary(rows), [rows]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return rows.filter((row) => {
      const matchesSource = source === "all" || row.source === source;
      const matchesStatus =
        status === "all" ||
        (status === "open"
          ? row.outstanding > 0
          : row.dueStatus === status);
      const matchesQuery =
        !term ||
        row.guest.toLowerCase().includes(term) ||
        row.reservation.toLowerCase().includes(term);
      return matchesSource && matchesStatus && matchesQuery;
    });
  }, [query, rows, source, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const selected =
    rows.find((row) => row.id === selectedId) ??
    filtered.find((row) => row.id === selectedId) ??
    null;
  const recording = rows.find((row) => row.id === recordId) ?? null;

  return (
    <FinanceShell
      propertyId={propertyId}
      title="Outstanding balances"
      description="Follow up on unpaid reservation balances, including guests who have checked out."
    >
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <FinanceStatCard
          label="Outstanding balances"
          value={<FinanceMoney amount={summary.outstanding} />}
          detail="Current open reservation balances"
        />
        <FinanceStatCard
          label="Due / overdue"
          value={<FinanceMoney amount={summary.dueOverdue} />}
          detail={`${summary.dueCount} reservations`}
          tone="bg-danger"
        />
        <FinanceStatCard
          label="Not yet due"
          value={<FinanceMoney amount={summary.notYetDue} />}
          detail={`${summary.notYetDueCount} reservations`}
        />
        <FinanceStatCard
          label="Checked out owing"
          value={<FinanceMoney amount={summary.checkedOutOwing} />}
          detail="Subset of outstanding balances"
          tone="bg-amber-500"
        />
      </section>

      <section className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="flex flex-col gap-3 border-b border-line px-4 py-3 lg:flex-row lg:items-center">
          <label className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-placeholder" />
            <input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder="Search by guest or reference"
              className="h-10 w-full rounded-lg border border-line bg-surface pr-3 pl-9 text-[13px] outline-none focus:border-brand-500"
            />
          </label>
          <select
            value={source}
            onChange={(event) => {
              setSource(event.target.value as "all" | FinanceSource);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-line bg-surface px-3 text-[13px]"
          >
            <option value="all">All sources</option>
            <option value="Direct">Direct</option>
            <option value="Marketplace">Marketplace</option>
          </select>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as typeof status);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-line bg-surface px-3 text-[13px]"
          >
            <option value="open">All open balances</option>
            <option value="Overdue">Overdue</option>
            <option value="Due now">Due now</option>
            <option value="Not yet due">Not yet due</option>
            <option value="all">All statuses</option>
          </select>
          <button
            type="button"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-line px-3 text-[13px] font-semibold"
          >
            <Filter className="size-4" />
            Filters
          </button>
        </div>

        {pageItems.length === 0 ? (
          <FinanceEmptyState
            title="No outstanding balances match"
            description="Try another keyword or clear filters to see open balances."
          >
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSource("all");
                setStatus("open");
              }}
              className={buttonClasses({
                size: "sm",
                className: "h-10 px-4 text-[13px]",
              })}
            >
              Clear search
            </button>
          </FinanceEmptyState>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-[13px]">
                <thead className="bg-canvas text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
                  <tr>
                    <th className="px-4 py-3">Reservation</th>
                    <th className="px-4 py-3">Guest</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-4 py-3">Stay status</th>
                    <th className="px-4 py-3">Outstanding</th>
                    <th className="px-4 py-3">Due now</th>
                    <th className="px-4 py-3">Due date</th>
                    <th className="px-4 py-3">Due status</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((row) => (
                    <tr key={row.id} className="border-t border-line">
                      <td className="px-4 py-3 font-semibold text-ink">
                        {row.reservation}
                      </td>
                      <td className="px-4 py-3 text-ink">{row.guest}</td>
                      <td className="px-4 py-3 text-ink">{row.source}</td>
                      <td className="px-4 py-3">
                        <FinancePill tone={stayTone(row.stayStatus)}>
                          {row.stayStatus}
                        </FinancePill>
                      </td>
                      <td className="px-4 py-3">
                        <FinanceMoney amount={row.outstanding} />
                      </td>
                      <td className="px-4 py-3">
                        <FinanceMoney amount={row.dueNow} />
                      </td>
                      <td className="px-4 py-3 text-ink">
                        {formatFinanceDate(row.dueDate)}
                      </td>
                      <td className="px-4 py-3">
                        <FinancePill tone={dueTone(row.dueStatus)}>
                          {row.dueStatus}
                        </FinancePill>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setSelectedId(row.id)}
                          className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:text-brand-700"
                        >
                          View
                          <ChevronRight className="size-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-col gap-3 border-t border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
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
        <FinanceDrawer
          title="Outstanding balance"
          subtitle={`${selected.guest} · ${selected.reservation}`}
          badge={
            <FinancePill tone={dueTone(selected.dueStatus)}>
              {selected.dueStatus}
            </FinancePill>
          }
          onClose={() => setSelectedId(null)}
          footer={
            <>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="inline-flex h-10 items-center rounded-lg border border-line px-4 text-[13px] font-semibold"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setRecordId(selected.id);
                  setSelectedId(null);
                }}
                className={buttonClasses({
                  size: "sm",
                  className: "h-10 px-4 text-[13px]",
                })}
              >
                Record payment
              </button>
            </>
          }
        >
          <p
            className={cn(
              "text-3xl font-bold",
              selected.dueStatus === "Overdue" ? "text-danger" : "text-ink",
            )}
          >
            {formatMoney(selected.outstanding)}
          </p>
          <p className="mt-1 text-[12px] text-ink-muted">Outstanding balance</p>

          <div className="mt-5 rounded-xl border border-line px-3 py-1">
            <p className="pt-2 text-[12px] font-semibold text-ink">
              Payment summary
            </p>
            <FinanceDetailRow
              label="Total charges"
              value={formatMoney(selected.totalCharges)}
            />
            <FinanceDetailRow
              label="Payments received"
              value={formatMoney(selected.paymentsReceived)}
            />
            <FinanceDetailRow
              label="Outstanding balance"
              value={formatMoney(selected.outstanding)}
            />
            <FinanceDetailRow
              label="Amount due now"
              value={formatMoney(selected.dueNow)}
            />
            <FinanceDetailRow
              label="Payment due date"
              value={formatFinanceDate(selected.dueDate)}
            />
          </div>

          <div className="mt-4 rounded-xl border border-line px-3 py-1">
            <p className="pt-2 text-[12px] font-semibold text-ink">
              Stay information
            </p>
            <FinanceDetailRow label="Stay status" value={selected.stayStatus} />
            <FinanceDetailRow
              label="Room"
              value={selected.room ?? "Not allocated"}
            />
            <FinanceDetailRow
              label="Actual check-out"
              value={
                selected.checkOutAt
                  ? formatFinanceDateTime(selected.checkOutAt)
                  : "—"
              }
            />
          </div>

          {selected.deferredUntil ? (
            <div className="mt-4">
              <FinanceAlert tone="info">
                Payment deferred until check-out. New due date:{" "}
                {formatFinanceDate(selected.deferredUntil)}.
              </FinanceAlert>
            </div>
          ) : null}

          {selected.stayStatus === "Checked out" ? (
            <div className="mt-4">
              <FinanceAlert tone="warning" title="Departure complete">
                The guest checked out with an unpaid balance. This does not
                affect room availability or housekeeping handover.
              </FinanceAlert>
            </div>
          ) : null}

          {selected.activities.length > 0 ? (
            <div className="mt-5">
              <p className="mb-2 text-[12px] font-semibold text-ink">Activity</p>
              <ul className="space-y-3">
                {selected.activities.map((item) => (
                  <li key={item.id} className="text-[13px]">
                    <p className="font-semibold text-ink">{item.label}</p>
                    <p className="text-[12px] text-ink-muted">{item.meta}</p>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </FinanceDrawer>
      ) : null}

      {recording ? (
        <RecordPaymentModal
          row={recording}
          onClose={() => setRecordId(null)}
          onRecord={(amount) => {
            setRows((current) =>
              current.map((row) =>
                row.id === recording.id
                  ? {
                      ...row,
                      paymentsReceived: row.paymentsReceived + amount,
                      outstanding: Math.max(row.outstanding - amount, 0),
                      dueNow: Math.max(row.dueNow - amount, 0),
                      dueStatus:
                        row.outstanding - amount <= 0
                          ? "Not yet due"
                          : row.dueStatus,
                      activities: [
                        {
                          id: `pay-${Date.now()}`,
                          label: `Payment recorded · ${formatMoney(amount)}`,
                          meta: "Just now · Adeyemi John",
                          tone: "success",
                        },
                        ...row.activities,
                      ],
                    }
                  : row,
              ),
            );
            setRecordId(null);
            setResult("success");
          }}
          onFail={() => {
            setRecordId(null);
            setResult("failed");
          }}
          onUnverified={() => {
            setRecordId(null);
            setResult("unverified");
          }}
        />
      ) : null}

      {result === "success" ? (
        <Modal
          onClose={() => setResult(null)}
          title="Payment recorded"
          description="Sophia Lee · RES-1056 · direct receipt"
          size="md"
        >
          <div className="space-y-4">
            <FinanceAlert tone="success" title="Verified success">
              The existing receipt was found. No duplicate was created; the guest
              balance has been updated.
            </FinanceAlert>
            <div className="rounded-xl border border-line px-3 py-1">
              <FinanceDetailRow label="Operation reference" value="OP-01042" />
              <FinanceDetailRow label="Receipt reference" value="PAY-01183" />
              <FinanceDetailRow label="Outstanding balance" value="Nil" />
            </div>
            <div className="flex justify-end gap-2">
              <ModalButton tone="secondary" onClick={() => setResult(null)}>
                Done
              </ModalButton>
              <ModalButton onClick={() => setResult(null)}>
                View receipt
              </ModalButton>
            </div>
          </div>
        </Modal>
      ) : null}

      {result === "failed" ? (
        <Modal
          onClose={() => setResult(null)}
          title="Payment was not recorded"
          description="Sophia Lee · RES-1056 · ₦40,000 direct receipt"
          size="md"
        >
          <div className="space-y-4">
            <FinanceAlert tone="info" title="Verified not completed">
              No payment record was created. Review the raised form and retry
              only after the reservation and financial state are reflected.
            </FinanceAlert>
            <div className="rounded-xl border border-line px-3 py-1">
              <FinanceDetailRow label="Operation reference" value="OP-01042" />
              <FinanceDetailRow label="Receipt created" value="No" />
              <FinanceDetailRow
                label="Outstanding balance"
                value={formatMoney(40000)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <ModalButton tone="secondary" onClick={() => setResult(null)}>
                Close
              </ModalButton>
              <ModalButton onClick={() => setResult(null)}>
                Review and retry
              </ModalButton>
            </div>
          </div>
        </Modal>
      ) : null}

      {result === "unverified" ? (
        <Modal
          onClose={() => setResult(null)}
          title="We couldn’t confirm the payment record"
          description="Sophia Lee · RES-1036 · ₦40,000 direct receipt"
          size="md"
        >
          <div className="space-y-4">
            <FinanceAlert tone="warning" title="Result not yet verified">
              Your entered information is preserved. Check status to retrieve the
              original result before attempting another action.
            </FinanceAlert>
            <div className="rounded-xl border border-line px-3 py-1">
              <FinanceDetailRow label="Operation reference" value="OP-01042" />
              <FinanceDetailRow
                label="Status"
                value={
                  <FinancePill tone="warning">Verification pending</FinancePill>
                }
              />
            </div>
            <div className="flex justify-end gap-2">
              <ModalButton tone="secondary" onClick={() => setResult(null)}>
                Close
              </ModalButton>
              <ModalButton onClick={() => setResult("success")}>
                Check status
              </ModalButton>
            </div>
          </div>
        </Modal>
      ) : null}
    </FinanceShell>
  );
}

function RecordPaymentModal({
  row,
  onClose,
  onRecord,
  onFail,
}: {
  row: OutstandingBalance;
  onClose: () => void;
  onRecord: (amount: number) => void;
  onFail: () => void;
  onUnverified: () => void;
}) {
  const [amount, setAmount] = useState(String(row.outstanding));
  const [method, setMethod] = useState("Transfer");
  const [reference, setReference] = useState(
    `TRF-${row.reservation.replace(/\D/g, "").slice(-4)}-120`,
  );
  const [note, setNote] = useState("Balance received after departure.");
  const [confirmed, setConfirmed] = useState(true);

  const parsed = Number(amount.replace(/,/g, ""));
  const ready =
    Number.isFinite(parsed) &&
    parsed > 0 &&
    Boolean(method) &&
    Boolean(reference.trim()) &&
    confirmed;

  return (
    <Modal
      onClose={onClose}
      title="Record payment"
      description={`${row.guest} · ${row.reservation} · ${row.source} reservation`}
      size="xl"
    >
      <div className="space-y-3.5">
        <div className="grid grid-cols-3 gap-3 rounded-xl bg-brand-50 px-4 py-3.5 text-[12px]">
          <div>
            <p className="text-brand-700/80">Total charges</p>
            <p className="mt-1 text-[14px] font-bold text-ink">
              {formatMoney(row.totalCharges)}
            </p>
          </div>
          <div>
            <p className="text-brand-700/80">Amount received</p>
            <p className="mt-1 text-[14px] font-bold text-ink">
              {formatMoney(row.paymentsReceived)}
            </p>
          </div>
          <div>
            <p className="text-brand-700/80">Outstanding balance</p>
            <p className="mt-1 text-[14px] font-bold text-ink">
              {formatMoney(row.outstanding)}
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className={financeLabelClasses}>Amount received *</span>
            <input
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="Enter amount received"
              className={financeFieldClasses}
            />
          </label>
          <label className="block">
            <span className={financeLabelClasses}>Payment method *</span>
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
          <span className={financeLabelClasses}>Transaction reference *</span>
          <input
            value={reference}
            onChange={(event) => setReference(event.target.value)}
            placeholder="Enter transaction reference"
            className={financeFieldClasses}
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

        <div className="flex justify-end gap-2 pt-1">
          <ModalButton tone="secondary" onClick={onClose}>
            Cancel
          </ModalButton>
          <ModalButton
            disabled={!ready}
            onClick={() => {
              if (parsed === 1) {
                onFail();
                return;
              }
              onRecord(parsed);
            }}
          >
            Record payment
          </ModalButton>
        </div>
      </div>
    </Modal>
  );
}
