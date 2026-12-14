"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  FileText,
  Filter,
  Landmark,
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
  getOutstandingBalances,
  getPayments,
  paymentStatusTone,
  paymentsSummary,
  type FinanceSource,
  type OutstandingBalance,
  type PaymentMethod,
  type PaymentRecord,
  type PaymentStatus,
} from "@/lib/data/finance";
import { cn } from "@/lib/utils/cn";

const PAGE_SIZE = 8;

const PAYMENT_STATUSES: PaymentStatus[] = [
  "Received",
  "Succeeded",
  "Needs review",
  "Processing",
  "Failed",
  "Corrected",
];

export function PaymentsView({
  propertyId,
  initialCorrectId = null,
  initialPaymentId = null,
}: {
  propertyId: string;
  initialCorrectId?: string | null;
  initialPaymentId?: string | null;
}) {
  const [rows, setRows] = useState(() => getPayments(propertyId));
  const outstanding = useMemo(
    () => getOutstandingBalances(propertyId),
    [propertyId],
  );
  const [query, setQuery] = useState("");
  const [source, setSource] = useState<"all" | FinanceSource>("all");
  const [status, setStatus] = useState<"all" | PaymentStatus>("all");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialPaymentId,
  );
  const [correctId, setCorrectId] = useState<string | null>(initialCorrectId);
  const [reportId, setReportId] = useState<string | null>(null);
  const [recordOpen, setRecordOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [receiptId, setReceiptId] = useState<string | null>(null);

  const summary = useMemo(() => paymentsSummary(rows), [rows]);
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return rows.filter((row) => {
      const matchesSource = source === "all" || row.source === source;
      const matchesStatus = status === "all" || row.status === status;
      const matchesQuery =
        !term ||
        row.id.toLowerCase().includes(term) ||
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
  const selected = rows.find((row) => row.id === selectedId) ?? null;
  const correcting = rows.find((row) => row.id === correctId) ?? null;
  const reporting = rows.find((row) => row.id === reportId) ?? null;
  const receipt = rows.find((row) => row.id === receiptId) ?? null;

  return (
    <FinanceShell
      propertyId={propertyId}
      title="Payments"
      description="View direct receipts and Marketplace payment attempts."
      showBack={false}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-[13px] font-medium text-ink shadow-sm"
          >
            <CalendarDays className="size-4 text-ink-muted" aria-hidden="true" />
            Last 30 days
            <ChevronDown className="size-4 text-ink-muted" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setRecordOpen(true)}
            className={buttonClasses({
              size: "sm",
              className: "h-10 px-4 text-[13px]",
            })}
          >
            Record payment
          </button>
        </div>
      }
    >
      <section className="grid items-stretch gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <FinanceStatCard
          label="Payments received"
          value={formatMoney(summary.received)}
          detail="Verified provider + recorded direct"
          icon={Wallet}
          iconClassName="bg-brand-50 text-brand-600"
        />
        <FinanceStatCard
          label="Direct collections"
          value={formatMoney(summary.direct)}
          detail="Received by property"
          icon={FileText}
          iconClassName="bg-success-50 text-success"
        />
        <FinanceStatCard
          label="Marketplace collections"
          value={formatMoney(summary.marketplace)}
          detail="Provider-verified successful payments"
          icon={Landmark}
          iconClassName="bg-purple-50 text-purple-600"
        />
        <FinanceStatCard
          label="Needs reconciliation"
          value={summary.needsReconciliation}
          detail="Current unresolved payment issue"
          icon={AlertCircle}
          iconClassName="bg-amber-50 text-amber-600"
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
              placeholder="Search by guest, reservation or payment ID"
              className="h-10 w-full rounded-lg border border-line pr-3 pl-9 text-[13px] outline-none focus:border-brand-500"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={source}
              onChange={(event) => {
                setSource(event.target.value as "all" | FinanceSource);
                setPage(1);
              }}
              className="h-10 rounded-lg border border-line px-3 text-[13px]"
              aria-label="Source"
            >
              <option value="all">All sources</option>
              <option value="Direct">Direct</option>
              <option value="Marketplace">Marketplace</option>
            </select>
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as "all" | PaymentStatus);
                setPage(1);
              }}
              className="h-10 rounded-lg border border-line px-3 text-[13px]"
              aria-label="Status"
            >
              <option value="all">All statuses</option>
              {PAYMENT_STATUSES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setFiltersOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-[13px] font-semibold text-ink hover:bg-canvas"
            >
              <Filter className="size-4" aria-hidden="true" />
              Filters
            </button>
          </div>
        </div>

        {pageItems.length === 0 ? (
          <FinanceEmptyState
            title="No payments match your search"
            description="Try another keyword or clear filters."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-[13px]">
                <thead className="bg-canvas text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
                  <tr>
                    <th className="px-4 py-3">Payment ID</th>
                    <th className="px-4 py-3">Guest</th>
                    <th className="px-4 py-3">Reservation</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((row) => (
                    <tr key={row.id} className="border-t border-line">
                      <td className="px-4 py-3 font-semibold text-ink">
                        {row.id}
                      </td>
                      <td className="px-4 py-3">{row.guest}</td>
                      <td className="px-4 py-3">{row.reservation}</td>
                      <td className="px-4 py-3">{row.source}</td>
                      <td className="px-4 py-3">{row.method}</td>
                      <td className="px-4 py-3">
                        <FinanceMoney amount={row.amount} />
                      </td>
                      <td className="px-4 py-3">
                        <FinancePill tone={paymentStatusTone(row.status)}>
                          {row.status}
                        </FinancePill>
                      </td>
                      <td className="px-4 py-3">
                        {formatFinanceDate(row.date)}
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
        <PaymentDetailsDrawer
          propertyId={propertyId}
          payment={selected}
          onClose={() => setSelectedId(null)}
          onCorrect={() => {
            setCorrectId(selected.id);
            setSelectedId(null);
          }}
          onReport={() => {
            setReportId(selected.id);
            setSelectedId(null);
          }}
          onViewReceipt={() => {
            setReceiptId(selected.id);
            setSelectedId(null);
          }}
        />
      ) : null}

      {reporting ? (
        <ReportPaymentCorrectionModal
          payment={reporting}
          onClose={() => setReportId(null)}
          onReport={(discrepancy, reference) => {
            setRows((current) =>
              current.map((row) =>
                row.id === reporting.id
                  ? {
                      ...row,
                      issueReference: row.issueReference ?? "FIN-0030",
                      note: discrepancy,
                      reference: reference || row.reference,
                      alertTitle: "Discrepancy reported",
                      alertBody:
                        "Management action required. Only the property owner or Property Manager can correct a recorded receipt.",
                      activities: [
                        {
                          id: `r-${Date.now()}`,
                          label: "Discrepancy reported",
                          meta: `Front Desk · ${reference || "Just now"}`,
                          tone: "warning",
                        },
                        ...row.activities,
                      ],
                    }
                  : row,
              ),
            );
            setReportId(null);
            setSelectedId(reporting.id);
          }}
        />
      ) : null}

      {correcting ? (
        <CorrectPaymentModal
          payment={correcting}
          onClose={() => setCorrectId(null)}
          onConfirm={(actual, reason, note) => {
            const original = correcting.originalAmount ?? correcting.amount;
            const correctionRef = `COR-${String(Date.now()).slice(-4).padStart(4, "0")}`;
            setRows((current) =>
              current.map((row) =>
                row.id === correcting.id
                  ? {
                      ...row,
                      amount: actual,
                      status: "Corrected",
                      originalAmount: original,
                      correctionAmount: actual - original,
                      correctionReference: correctionRef,
                      note: reason,
                      outstandingBalance: Math.max(0, original - actual),
                      amountCaption: "Recorded amount corrected by management.",
                      alertTitle: "Correction saved",
                      alertBody:
                        "No refund was issued. The original receipt and linked correction remain in the financial history.",
                      activities: [
                        {
                          id: `c-${Date.now()}`,
                          label: "Receipt corrected",
                          meta: `Adeyemi John · Property Manager · Just now`,
                          tone: "success",
                        },
                        {
                          id: `c-orig-${Date.now()}`,
                          label: "Original receipt recorded",
                          meta: `Front Desk · ${formatMoney(original)} · ${formatFinanceDate(row.date)}`,
                          tone: "info",
                        },
                      ],
                    }
                  : row,
              ),
            );
            setCorrectId(null);
            setSelectedId(correcting.id);
          }}
        />
      ) : null}

      {recordOpen ? (
        <RecordPaymentModal
          options={outstanding.filter(
            (row) => row.source === "Direct" && row.outstanding > 0,
          )}
          onClose={() => setRecordOpen(false)}
          onContinue={(reservation) => {
            const id = `PAY-${String(Date.now()).slice(-5)}`;
            const created: PaymentRecord = {
              id,
              guest: reservation.guest,
              reservation: reservation.reservation,
              source: "Direct",
              method: "Transfer",
              amount: reservation.outstanding,
              date: new Date().toISOString().slice(0, 10),
              status: "Received",
              detailKind: "direct",
              reference: `TRF-${reservation.reservation.slice(-4)}-${String(Date.now()).slice(-3)}`,
              recordedBy: "Front Desk",
              receivedAt: new Date().toLocaleString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "numeric",
                minute: "2-digit",
              }),
              stayStatus: reservation.stayStatus,
              outstandingBalance: 0,
              amountCaption:
                "Recorded amount received · Received by the property · recorded manually",
              alertTitle: "Local payment record",
              alertBody:
                "This is a record of money received by the property. It is not a StayCity-processed transaction.",
              activities: [
                {
                  id: `p-${Date.now()}`,
                  label: "Receipt recorded",
                  meta: "Just now · Front desk",
                  tone: "success",
                },
              ],
            };
            setRows((current) => [created, ...current]);
            setRecordOpen(false);
            setReceiptId(id);
          }}
        />
      ) : null}

      {filtersOpen ? (
        <FilterPaymentsModal
          source={source}
          status={status}
          onClose={() => setFiltersOpen(false)}
          onApply={(next) => {
            setSource(next.source);
            setStatus(next.status);
            setPage(1);
            setFiltersOpen(false);
          }}
          onReset={() => {
            setSource("all");
            setStatus("all");
            setPage(1);
            setFiltersOpen(false);
          }}
        />
      ) : null}

      {receipt ? (
        <PaymentReceiptModal
          payment={receipt}
          onClose={() => setReceiptId(null)}
        />
      ) : null}
    </FinanceShell>
  );
}

function PaymentDetailsDrawer({
  propertyId,
  payment,
  onClose,
  onCorrect,
  onReport,
  onViewReceipt,
}: {
  propertyId: string;
  payment: PaymentRecord;
  onClose: () => void;
  onCorrect: () => void;
  onReport: () => void;
  onViewReceipt: () => void;
}) {
  const kind = payment.detailKind ?? (payment.source === "Direct" ? "direct" : "marketplace");
  const isCorrected = payment.status === "Corrected";
  const originalAmount = payment.originalAmount ?? payment.amount;
  const correctionAmount =
    payment.correctionAmount ?? payment.amount - originalAmount;
  const reservationHref =
    payment.reservation !== "Not created"
      ? `/properties/${propertyId}/reservations/${payment.reservation}`
      : null;

  return (
    <FinanceDrawer
      title="Payment details"
      subtitle={
        isCorrected
          ? `${payment.id} · Direct · original receipt retained`
          : `${payment.id} · ${
              kind === "direct"
                ? "Direct receipt"
                : kind === "processing"
                  ? "Marketplace attempt"
                  : "Marketplace"
            }`
      }
      badge={
        <FinancePill tone={paymentStatusTone(payment.status)}>
          {payment.status}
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
          {kind === "processing" ? (
            <button
              type="button"
              className={buttonClasses({
                size: "sm",
                className: "h-10 px-4 text-[13px]",
              })}
            >
              Refresh status
            </button>
          ) : kind === "review" && payment.issueReference ? (
            <a
              href={`/properties/${propertyId}/finance/issues?issue=${payment.issueReference}`}
              className={buttonClasses({
                size: "sm",
                className: "h-10 px-4 text-[13px]",
              })}
            >
              View financial issue
            </a>
          ) : reservationHref ? (
            <a
              href={reservationHref}
              className={buttonClasses({
                size: "sm",
                className: "h-10 px-4 text-[13px]",
              })}
            >
              View reservation
            </a>
          ) : null}
        </>
      }
    >
      {isCorrected ? (
        <>
          <p className="text-[12px] text-ink-muted">Actual amount received</p>
          <p className="mt-1 text-3xl font-bold text-ink">
            {formatMoney(payment.amount)}
          </p>
          <p className="mt-1 text-[12px] text-ink-muted">
            {payment.amountCaption ??
              "Recorded amount corrected by management."}
          </p>

          <div className="mt-5 rounded-xl border border-line px-3 py-1">
            <p className="pt-2 text-[12px] font-semibold">Correction breakdown</p>
            <FinanceDetailRow
              label="Original recorded amount"
              value={formatMoney(originalAmount)}
            />
            <FinanceDetailRow
              label="Linked correction"
              value={
                <span className="font-semibold text-brand-600">
                  {formatMoney(correctionAmount)}
                </span>
              }
            />
            <FinanceDetailRow
              label="Actual amount received"
              value={formatMoney(payment.amount)}
            />
            <FinanceDetailRow
              label="Correction reference"
              value={payment.correctionReference ?? "—"}
            />
          </div>

          <div className="mt-4">
            <FinanceAlert tone="success" title="Correction saved">
              {payment.alertBody ??
                "No refund was issued. The original receipt and linked correction remain in the financial history."}
            </FinanceAlert>
          </div>
        </>
      ) : (
        <>
          <p className="text-3xl font-bold text-ink">
            {formatMoney(payment.amount)}
          </p>
          <p className="mt-1 text-[12px] text-ink-muted">
            {payment.amountCaption ??
              (payment.source === "Direct"
                ? "Recorded amount received"
                : "Verified payment")}
          </p>

          <div className="mt-5 rounded-xl border border-line px-3 py-1">
            <p className="pt-2 text-[12px] font-semibold">Payment information</p>
            {kind === "direct" ? (
              <>
                <FinanceDetailRow label="Method" value={payment.method} />
                <FinanceDetailRow
                  label="Reference"
                  value={payment.reference ?? "—"}
                />
                <FinanceDetailRow
                  label="Received"
                  value={payment.receivedAt ?? formatFinanceDate(payment.date)}
                />
                <FinanceDetailRow
                  label="Recorded by"
                  value={payment.recordedBy ?? "—"}
                />
              </>
            ) : kind === "processing" ? (
              <>
                <FinanceDetailRow
                  label="Collector"
                  value={payment.collector ?? "StayCity"}
                />
                <FinanceDetailRow label="Method" value={payment.method} />
                <FinanceDetailRow
                  label="Provider reference"
                  value={payment.providerReference ?? "—"}
                />
                <FinanceDetailRow
                  label="Started"
                  value={payment.receivedAt ?? formatFinanceDate(payment.date)}
                />
                <FinanceDetailRow
                  label="Reservation"
                  value={payment.reservation}
                />
              </>
            ) : kind === "review" ? (
              <>
                <FinanceDetailRow
                  label="Provider"
                  value={payment.provider ?? "—"}
                />
                <FinanceDetailRow
                  label="Provider reference"
                  value={payment.providerReference ?? "—"}
                />
                <FinanceDetailRow
                  label="Provider result"
                  value={<FinancePill tone="success">Succeeded</FinancePill>}
                />
                <FinanceDetailRow
                  label="Reservation"
                  value={payment.reservation}
                />
                <FinanceDetailRow
                  label="Issue reference"
                  value={payment.issueReference ?? "—"}
                />
              </>
            ) : (
              <>
                <FinanceDetailRow
                  label="Collector"
                  value={payment.collector ?? "StayCity"}
                />
                <FinanceDetailRow
                  label="Provider"
                  value={payment.provider ?? "—"}
                />
                <FinanceDetailRow label="Method" value={payment.method} />
                <FinanceDetailRow
                  label="Provider reference"
                  value={payment.providerReference ?? "—"}
                />
                <FinanceDetailRow
                  label="Verified"
                  value={payment.receivedAt ?? formatFinanceDate(payment.date)}
                />
              </>
            )}
          </div>

          {kind === "direct" || kind === "marketplace" ? (
            <div className="mt-4 rounded-xl border border-line px-3 py-1">
              <p className="pt-2 text-[12px] font-semibold">Linked reservation</p>
              <FinanceDetailRow
                label="Reservation"
                value={payment.reservation}
              />
              <FinanceDetailRow label="Guest" value={payment.guest} />
              {kind === "direct" ? (
                <>
                  <FinanceDetailRow
                    label="Stay status"
                    value={
                      payment.stayStatus ? (
                        <FinancePill tone="brand">
                          {payment.stayStatus}
                        </FinancePill>
                      ) : (
                        "—"
                      )
                    }
                  />
                  <FinanceDetailRow
                    label="Outstanding balance"
                    value={formatMoney(payment.outstandingBalance ?? 0)}
                  />
                </>
              ) : (
                <>
                  <FinanceDetailRow
                    label="Reservation status"
                    value={
                      payment.reservationStatus ? (
                        <FinancePill tone="brand">
                          {payment.reservationStatus}
                        </FinancePill>
                      ) : (
                        "—"
                      )
                    }
                  />
                  <FinanceDetailRow
                    label="Payment status"
                    value={<FinancePill tone="success">Paid</FinancePill>}
                  />
                </>
              )}
            </div>
          ) : null}

          {kind === "review" ? (
            <div className="mt-4 rounded-xl border border-line px-3 py-3">
              <p className="text-[12px] font-semibold text-ink">
                Responsible team
              </p>
              <p className="mt-1 text-[13px] text-ink">StayCity Finance</p>
            </div>
          ) : null}

          {payment.alertTitle ? (
            <div className="mt-4">
              <FinanceAlert
                tone={
                  kind === "processing" || kind === "review"
                    ? "warning"
                    : payment.issueReference
                      ? "warning"
                      : "info"
                }
                title={payment.alertTitle}
              >
                {payment.alertBody}
              </FinanceAlert>
            </div>
          ) : null}

          {kind === "direct" ? (
            <div className="mt-4 flex flex-wrap gap-3 text-[13px] font-semibold">
              <button
                type="button"
                onClick={onViewReceipt}
                className="text-brand-600 hover:text-brand-700"
              >
                Download receipt
              </button>
              <button
                type="button"
                onClick={onReport}
                className="text-brand-600 hover:text-brand-700"
              >
                Report payment correction
              </button>
              <button
                type="button"
                onClick={onCorrect}
                className="text-brand-600 hover:text-brand-700"
              >
                Correct recorded payment
              </button>
            </div>
          ) : null}

          {kind === "marketplace" ? (
            <div className="mt-4 flex flex-wrap gap-3 text-[13px] font-semibold">
              <button
                type="button"
                onClick={onViewReceipt}
                className="text-brand-600 hover:text-brand-700"
              >
                Download payment receipt
              </button>
              <button
                type="button"
                className="text-brand-600 hover:text-brand-700"
              >
                View invoice
              </button>
            </div>
          ) : null}
        </>
      )}

      {payment.activities.length > 0 ? (
        <div className="mt-5">
          <p className="mb-3 text-[12px] font-semibold">
            {isCorrected ? "Activity" : "Latest activity"}
          </p>
          <ul className="relative space-y-4 pl-4">
            <span
              aria-hidden="true"
              className="absolute top-1.5 bottom-1.5 left-[5px] w-px bg-brand-100"
            />
            {payment.activities.map((item, index) => (
              <li key={item.id} className="relative">
                <span
                  className={`absolute top-1.5 -left-4 size-2.5 rounded-full ${
                    index === 0
                      ? "bg-brand-600"
                      : "border-2 border-brand-600 bg-surface"
                  }`}
                />
                <p className="text-[13px] font-semibold text-ink">
                  {item.label}
                </p>
                <p className="mt-0.5 text-[12px] text-ink-muted">{item.meta}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </FinanceDrawer>
  );
}

function RecordPaymentModal({
  options,
  onClose,
  onContinue,
}: {
  options: OutstandingBalance[];
  onClose: () => void;
  onContinue: (row: OutstandingBalance) => void;
}) {
  const [search, setSearch] = useState("Sophia Lee - RES-1056");
  const matches = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return options.slice(0, 4);
    return options.filter(
      (row) =>
        row.guest.toLowerCase().includes(term) ||
        row.reservation.toLowerCase().includes(term) ||
        `${row.guest} - ${row.reservation}`.toLowerCase().includes(term),
    );
  }, [options, search]);
  const [selectedId, setSelectedId] = useState<string | null>(
    matches[0]?.id ?? null,
  );
  const selected =
    matches.find((row) => row.id === selectedId) ?? matches[0] ?? null;

  return (
    <Modal
      onClose={onClose}
      title="Record payment"
      description="Select a reservation to record an amount already received."
      size="md"
    >
      <div className="space-y-4">
        <label className="block">
          <span className={financeLabelClasses}>Search reservation</span>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-placeholder" />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setSelectedId(null);
              }}
              className={cn(financeFieldClasses, "pl-9")}
              placeholder="Search by guest or reservation ID"
            />
          </div>
        </label>

        {matches.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-[13px] text-ink-muted">
            No direct reservations with an outstanding balance matched your
            search.
          </p>
        ) : (
          <ul className="space-y-2">
            {matches.slice(0, 4).map((row) => {
              const active = (selected?.id ?? null) === row.id;
              return (
                <li key={row.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(row.id)}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors",
                      active
                        ? "border-brand-300 bg-brand-50"
                        : "border-line bg-surface hover:bg-canvas",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-1 flex size-4 shrink-0 items-center justify-center rounded-full border",
                        active
                          ? "border-brand-600 bg-brand-600"
                          : "border-line-strong",
                      )}
                    >
                      {active ? (
                        <span className="size-1.5 rounded-full bg-white" />
                      ) : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-semibold text-ink">
                        {row.guest} · {row.reservation}
                      </span>
                      <span className="mt-0.5 block text-[12px] text-ink-muted">
                        {row.source} booking · {row.stayStatus}
                      </span>
                      <span className="mt-2 block text-[13px] font-bold text-ink">
                        {formatMoney(row.outstanding)}{" "}
                        <span className="font-medium text-ink-muted">
                          Outstanding balance
                        </span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <FinanceAlert tone="info">
          Use existing reservation payment flow. Only record actual property
          collections. Marketplace accommodation payments cannot be manually
          settled.
        </FinanceAlert>

        <div className="flex justify-end gap-2">
          <ModalButton tone="secondary" onClick={onClose}>
            Cancel
          </ModalButton>
          <ModalButton
            disabled={!selected}
            onClick={() => {
              if (selected) onContinue(selected);
            }}
          >
            Continue
          </ModalButton>
        </div>
      </div>
    </Modal>
  );
}

function FilterPaymentsModal({
  source,
  status,
  onClose,
  onApply,
  onReset,
}: {
  source: "all" | FinanceSource;
  status: "all" | PaymentStatus;
  onClose: () => void;
  onApply: (next: {
    source: "all" | FinanceSource;
    status: "all" | PaymentStatus;
  }) => void;
  onReset: () => void;
}) {
  const [draftSource, setDraftSource] = useState(source);
  const [draftStatus, setDraftStatus] = useState(status);
  const [method, setMethod] = useState<"all" | PaymentMethod>("all");
  const [fromDate, setFromDate] = useState("2024-11-12");
  const [toDate, setToDate] = useState("2024-12-11");

  return (
    <Modal
      onClose={onClose}
      title="Filter payments"
      description="Filter the payment list. Period totals remain property-scoped."
      size="md"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className={financeLabelClasses}>From date</span>
            <input
              type="date"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
              className={financeFieldClasses}
            />
          </label>
          <label className="block">
            <span className={financeLabelClasses}>To date</span>
            <input
              type="date"
              value={toDate}
              onChange={(event) => setToDate(event.target.value)}
              className={financeFieldClasses}
            />
          </label>
        </div>

        <label className="block">
          <span className={financeLabelClasses}>Payment method</span>
          <select
            value={method}
            onChange={(event) =>
              setMethod(event.target.value as "all" | PaymentMethod)
            }
            className={financeFieldClasses}
          >
            <option value="all">All methods</option>
            <option value="Cash">Cash</option>
            <option value="Transfer">Transfer</option>
            <option value="Card">Card</option>
            <option value="POS">POS</option>
          </select>
        </label>

        <label className="block">
          <span className={financeLabelClasses}>Booking source</span>
          <select
            value={draftSource}
            onChange={(event) =>
              setDraftSource(event.target.value as "all" | FinanceSource)
            }
            className={financeFieldClasses}
          >
            <option value="all">All sources</option>
            <option value="Direct">Direct</option>
            <option value="Marketplace">Marketplace</option>
          </select>
        </label>

        <label className="block">
          <span className={financeLabelClasses}>Payment status</span>
          <select
            value={draftStatus}
            onChange={(event) =>
              setDraftStatus(event.target.value as "all" | PaymentStatus)
            }
            className={financeFieldClasses}
          >
            <option value="all">All statuses</option>
            {PAYMENT_STATUSES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <div className="flex justify-end gap-2">
          <ModalButton tone="secondary" onClick={onReset}>
            Reset
          </ModalButton>
          <ModalButton
            onClick={() =>
              onApply({ source: draftSource, status: draftStatus })
            }
          >
            Apply filters
          </ModalButton>
        </div>
      </div>
    </Modal>
  );
}

function PaymentReceiptModal({
  payment,
  onClose,
}: {
  payment: PaymentRecord;
  onClose: () => void;
}) {
  return (
    <Modal
      onClose={onClose}
      title="Payment receipt"
      description={`Receipt ${payment.id} · ${
        payment.source === "Direct" ? "Direct collection" : "Marketplace"
      }`}
      size="md"
    >
      <div className="space-y-4">
        <div>
          <p className="text-[14px] font-semibold text-ink">
            Harbour House Hotel Lagos
          </p>
          <p className="mt-1 text-[12px] text-ink-muted">
            Property-recorded collection · NGN
          </p>
        </div>

        <div className="rounded-xl bg-brand-50 px-4 py-4">
          <p className="text-[12px] text-brand-700">Amount received</p>
          <p className="mt-1 text-[24px] font-bold text-ink">
            {formatMoney(payment.amount)}
          </p>
        </div>

        <div className="rounded-xl border border-line px-3 py-1">
          <FinanceDetailRow label="Reservation" value={payment.reservation} />
          <FinanceDetailRow label="Guest" value={payment.guest} />
          <FinanceDetailRow label="Method" value={payment.method} />
          <FinanceDetailRow
            label="Reference"
            value={payment.reference ?? payment.providerReference ?? "—"}
          />
          <FinanceDetailRow
            label="Recorded"
            value={payment.receivedAt ?? formatFinanceDate(payment.date)}
          />
          <FinanceDetailRow label="Payment record" value={payment.id} />
        </div>

        <div className="flex justify-end gap-2">
          <ModalButton tone="secondary" onClick={onClose}>
            Close
          </ModalButton>
          <ModalButton onClick={onClose}>Download receipt</ModalButton>
        </div>
      </div>
    </Modal>
  );
}

function ReportPaymentCorrectionModal({
  payment,
  onClose,
  onReport,
}: {
  payment: PaymentRecord;
  onClose: () => void;
  onReport: (discrepancy: string, reference: string) => void;
}) {
  const [discrepancy, setDiscrepancy] = useState(
    payment.note ??
      `Receipt entered as ${formatMoney(payment.amount)} instead of ₦5,000.`,
  );
  const [reference, setReference] = useState(
    payment.reference
      ? `Cash receipt ${payment.reference}`
      : "Cash receipt CR-1055-01",
  );

  return (
    <Modal
      onClose={onClose}
      title="Report payment correction"
      description={`${payment.id} · ${payment.guest} · Direct receipt`}
      size="xl"
    >
      <div className="space-y-4">
        <FinanceAlert tone="warning" title="Management action required">
          Only the property owner or Property Manager can correct a recorded
          receipt. Report the discrepancy with supporting information.
        </FinanceAlert>

        <label className="block">
          <span className={financeLabelClasses}>
            Reported discrepancy <span className="text-danger">*</span>
          </span>
          <textarea
            value={discrepancy}
            onChange={(event) => setDiscrepancy(event.target.value)}
            rows={3}
            className="w-full rounded-lg border border-line px-3 py-2 text-[13px] outline-none focus:border-brand-500"
          />
        </label>

        <label className="block">
          <span className={financeLabelClasses}>Supporting reference</span>
          <input
            value={reference}
            onChange={(event) => setReference(event.target.value)}
            className={financeFieldClasses}
          />
        </label>

        <div className="flex justify-end gap-2">
          <ModalButton tone="secondary" onClick={onClose}>
            Cancel
          </ModalButton>
          <ModalButton
            disabled={!discrepancy.trim()}
            onClick={() => onReport(discrepancy.trim(), reference.trim())}
          >
            Report discrepancy
          </ModalButton>
        </div>
      </div>
    </Modal>
  );
}

function CorrectPaymentModal({
  payment,
  onClose,
  onConfirm,
}: {
  payment: PaymentRecord;
  onClose: () => void;
  onConfirm: (actual: number, reason: string, note: string) => void;
}) {
  const original = payment.originalAmount ?? payment.amount;
  const [actual, setActual] = useState("5000");
  const [reason, setReason] = useState(
    payment.note ??
      "An extra zero was entered when recording the cash receipt.",
  );
  const [note, setNote] = useState(
    `Cash receipt ${payment.reference ?? "CR-1055-01"} confirms ₦5,000.`,
  );
  const [confirmed, setConfirmed] = useState(true);
  const parsed = Number(String(actual).replace(/[₦,\s]/g, ""));
  const correction = Number.isFinite(parsed) ? parsed - original : 0;
  const balanceDue = Number.isFinite(parsed)
    ? Math.max(0, original - parsed)
    : 0;

  return (
    <Modal
      onClose={onClose}
      title="Correct recorded payment"
      description={`${payment.guest} · ${payment.reservation} · ${payment.id}`}
      size="xl"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3 rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-center text-[12px]">
          <div>
            <p className="text-ink-muted">Recorded receipt</p>
            <p className="mt-1 text-[15px] font-semibold text-ink">
              {formatMoney(original)}
            </p>
          </div>
          <div>
            <p className="text-ink-muted">Correction</p>
            <p className="mt-1 text-[15px] font-semibold text-brand-600">
              {formatMoney(correction)}
            </p>
          </div>
          <div>
            <p className="text-ink-muted">Actual received</p>
            <p className="mt-1 text-[15px] font-semibold text-ink">
              {Number.isFinite(parsed) ? formatMoney(parsed) : "—"}
            </p>
          </div>
        </div>

        <label className="block">
          <span className={financeLabelClasses}>
            Actual amount received <span className="text-danger">*</span>
          </span>
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[13px] text-ink-muted">
              ₦
            </span>
            <input
              value={
                Number.isFinite(parsed)
                  ? parsed.toLocaleString("en-NG")
                  : actual
              }
              onChange={(event) =>
                setActual(event.target.value.replace(/[^\d]/g, ""))
              }
              className={cn(financeFieldClasses, "pl-7")}
            />
          </div>
        </label>

        <label className="block">
          <span className={financeLabelClasses}>
            Reason <span className="text-danger">*</span>
          </span>
          <input
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            className={financeFieldClasses}
          />
        </label>

        <label className="block">
          <span className={financeLabelClasses}>
            Supporting reference / note <span className="text-danger">*</span>
          </span>
          <input
            value={note}
            onChange={(event) => setNote(event.target.value)}
            className={financeFieldClasses}
          />
        </label>

        <div className="rounded-xl bg-canvas px-4 py-3 text-[13px] text-ink">
          Reservation balance after correction:{" "}
          <span className="font-semibold">
            {formatMoney(balanceDue)} due
          </span>
        </div>

        <label className="flex items-start gap-2.5 text-[13px] font-semibold text-ink">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(event) => setConfirmed(event.target.checked)}
            className="mt-0.5 size-4 rounded border-line text-brand-600 focus:ring-brand-500"
          />
          I confirm this corrects an inaccurate receipt record.
        </label>

        <FinanceAlert tone="warning">
          This is not a refund. Original receipt and correction history are
          retained. No money moves.
        </FinanceAlert>

        <div className="flex justify-end gap-2">
          <ModalButton tone="secondary" onClick={onClose}>
            Cancel
          </ModalButton>
          <ModalButton
            disabled={
              !confirmed ||
              !Number.isFinite(parsed) ||
              parsed < 0 ||
              !reason.trim() ||
              !note.trim()
            }
            onClick={() => onConfirm(parsed, reason.trim(), note.trim())}
          >
            Confirm correction
          </ModalButton>
        </div>
      </div>
    </Modal>
  );
}
