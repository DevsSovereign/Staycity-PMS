"use client";

import { useDeferredValue, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ChevronRight,
  FileText,
  Filter,
  Landmark,
  Search,
  Wallet,
} from "lucide-react";
import {
  formatFinanceDate,
  formatFinanceDateTime,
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
import {
  RecordReceiptModal,
  type ReceiptTarget,
} from "@/components/finance/record-receipt-modal";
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
  type FilterOption,
  type FinanceSource,
  type PaymentRecord,
  type PaymentStatus,
} from "@/lib/api/finance";
import { humanize } from "@/lib/api/labels";
import { useOperationReference } from "@/lib/api/use-operation";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";

const PAGE_SIZE = 8;

function paymentStatusTone(status: PaymentStatus | null) {
  if (status === "RECEIVED" || status === "SUCCEEDED")
    return "success" as const;
  if (status === "FAILED") return "danger" as const;
  if (status === "NEEDS_REVIEW") return "warning" as const;
  if (status === "PROCESSING") return "purple" as const;
  if (status === "CORRECTED") return "brand" as const;
  return "neutral" as const;
}

type PaymentKind = "direct" | "marketplace" | "processing" | "review";

function paymentKind(payment: PaymentRecord): PaymentKind {
  if (payment.status === "PROCESSING") return "processing";
  if (payment.status === "NEEDS_REVIEW") return "review";
  return payment.source === "DIRECT" ? "direct" : "marketplace";
}

type Filters = { source: string; status: string; method: string };
const noFilters: Filters = { source: "", status: "", method: "" };

export function PaymentsView() {
  const { propertyId } = useWorkspace();
  const { period, params } = useFinancePeriod();
  const { overview, can } = useFinanceAccess();
  const [query, setQuery] = useState("");
  const search = useDeferredValue(query.trim());
  const [filters, setFilters] = useState<Filters>(noFilters);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(
    params.get("payment"),
  );
  const [correctId, setCorrectId] = useState<string | null>(
    params.get("correct"),
  );
  const [reportId, setReportId] = useState<string | null>(null);
  const [recordOpen, setRecordOpen] = useState(false);
  const [receiptTarget, setReceiptTarget] = useState<ReceiptTarget | null>(
    null,
  );
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [receiptId, setReceiptId] = useState<string | null>(null);

  const listQuery = {
    ...period,
    search: search || undefined,
    source: (filters.source || undefined) as FinanceSource | undefined,
    status: filters.status || undefined,
    method: filters.method || undefined,
    page,
    pageSize: PAGE_SIZE,
  };
  const payments = useQuery({
    queryKey: financeKeys.list(propertyId, "payments", listQuery),
    queryFn: () => financeApi.payments(propertyId, listQuery),
  });
  const filterOptions = useQuery({
    queryKey: financeKeys.filters(propertyId),
    queryFn: () => financeApi.paymentFilters(propertyId),
  });

  const sources: FilterOption[] = filterOptions.data?.sources.length
    ? filterOptions.data.sources
    : financeSources.map((value) => ({ value, label: null, appliesTo: null }));
  const statusLabels = new Map(
    (filterOptions.data?.statuses ?? []).map((item) => [
      item.value,
      item.label ?? humanize(item.value),
    ]),
  );
  const statusesFor = (source: string) =>
    (filterOptions.data?.statuses ?? []).filter(
      (item) => !source || !item.appliesTo || item.appliesTo === source,
    );
  const filtered =
    Boolean(search) || Object.values(filters).some((value) => value !== "");
  const currency = overview.data?.property.currency ?? "NGN";
  const received = overview.data?.paymentsReceived;
  const attempts = overview.data?.attempts;
  const clear = () => {
    setQuery("");
    setFilters(noFilters);
    setPage(1);
  };

  return (
    <FinanceShell
      title="Payments"
      description="View direct receipts and Marketplace payment attempts."
      showBack={false}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <FinancePeriodPicker />
          {can("finance.receipt.record") ? (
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
          ) : null}
        </div>
      }
    >
      {overview.error ? (
        <FormAlert error={overview.error} />
      ) : received && attempts ? (
        <section className="grid items-stretch gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <FinanceStatCard
            label="Payments received"
            value={formatMoney(received.total, currency)}
            detail={received.note ?? "Selected period · money collected"}
            icon={Wallet}
            iconClassName="bg-brand-50 text-brand-600"
          />
          <FinanceStatCard
            label="Direct collections"
            value={formatMoney(received.direct, currency)}
            detail="Received by property"
            icon={FileText}
            iconClassName="bg-success-50 text-success"
          />
          <FinanceStatCard
            label="Marketplace collections"
            value={formatMoney(received.marketplace, currency)}
            detail="Provider-verified successful payments"
            icon={Landmark}
            iconClassName="bg-purple-50 text-purple-600"
          />
          <FinanceStatCard
            label="Pending or failed attempts"
            value={formatMoney(attempts.amount, currency)}
            detail={
              attempts.note ??
              `${attempts.count} attempt${attempts.count === 1 ? "" : "s"} · not received`
            }
            icon={AlertCircle}
            iconClassName="bg-amber-50 text-amber-600"
          />
        </section>
      ) : null}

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
              value={filters.source}
              onChange={(event) => {
                setFilters((current) => ({
                  ...current,
                  source: event.target.value,
                }));
                setPage(1);
              }}
              className={financeSelectClasses}
              aria-label="Source"
            >
              <option value="">All sources</option>
              {sources.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label ?? humanize(item.value)}
                </option>
              ))}
            </select>
            <select
              value={filters.status}
              onChange={(event) => {
                setFilters((current) => ({
                  ...current,
                  status: event.target.value,
                }));
                setPage(1);
              }}
              className={financeSelectClasses}
              aria-label="Status"
            >
              <option value="">All statuses</option>
              {statusesFor(filters.source).map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label ?? humanize(item.value)}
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

        {!payments.data ? (
          <FinanceQueryState query={payments} />
        ) : payments.data.items.length === 0 ? (
          <FinanceListEmpty
            filtered={filtered}
            title="No payments match your search"
            emptyTitle="No payments recorded in this period"
            onClear={clear}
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
                  {payments.data.items.map((row) => (
                    <tr key={row.id} className="border-t border-line">
                      <td className="px-4 py-3 font-semibold text-ink">
                        {row.reference}
                      </td>
                      <td className="px-4 py-3">{row.guestName ?? "—"}</td>
                      <td className="px-4 py-3">
                        {row.reservationReference ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        {row.source ? humanize(row.source) : "—"}
                      </td>
                      <td className="px-4 py-3">
                        {row.method ? humanize(row.method) : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <FinanceMoney
                          amount={row.amount}
                          currency={row.currency}
                        />
                      </td>
                      <td className="px-4 py-3">
                        {row.status ? (
                          <FinancePill tone={paymentStatusTone(row.status)}>
                            {statusLabels.get(row.status) ??
                              humanize(row.status)}
                          </FinancePill>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {formatFinanceDate(row.receivedAt)}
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
                {pageLabel(
                  payments.data.pagination,
                  payments.data.items.length,
                )}
              </p>
              <Pagination
                page={payments.data.pagination.page}
                pageCount={Math.max(1, payments.data.pagination.totalPages)}
                onChange={setPage}
              />
            </div>
          </>
        )}
      </section>

      {selectedId ? (
        <PaymentDetailsDrawer
          paymentId={selectedId}
          canCorrect={can("finance.receipt.correct")}
          canReport={can("finance.issue.report")}
          onClose={() => setSelectedId(null)}
          onCorrect={() => {
            setCorrectId(selectedId);
            setSelectedId(null);
          }}
          onReport={() => {
            setReportId(selectedId);
            setSelectedId(null);
          }}
          onViewReceipt={() => {
            setReceiptId(selectedId);
            setSelectedId(null);
          }}
        />
      ) : null}

      {reportId ? (
        <ReportDiscrepancyModal
          paymentId={reportId}
          onClose={() => setReportId(null)}
          onReported={() => {
            setSelectedId(reportId);
            setReportId(null);
          }}
        />
      ) : null}

      {correctId && can("finance.receipt.correct") ? (
        <CorrectPaymentModal
          paymentId={correctId}
          onClose={() => setCorrectId(null)}
          onCorrected={() => {
            setSelectedId(correctId);
            setCorrectId(null);
          }}
        />
      ) : null}

      {recordOpen ? (
        <SelectReservationModal
          onClose={() => setRecordOpen(false)}
          onContinue={(target) => {
            setRecordOpen(false);
            setReceiptTarget(target);
          }}
        />
      ) : null}

      {receiptTarget ? (
        <RecordReceiptModal
          target={receiptTarget}
          onClose={() => setReceiptTarget(null)}
          onViewReceipt={(paymentId) => {
            setReceiptTarget(null);
            setReceiptId(paymentId);
          }}
        />
      ) : null}

      {filtersOpen ? (
        <FilterPaymentsModal
          filters={filters}
          methods={filterOptions.data?.methods ?? []}
          sources={sources}
          statusesFor={statusesFor}
          onClose={() => setFiltersOpen(false)}
          onApply={(next) => {
            setFilters(next);
            setPage(1);
            setFiltersOpen(false);
          }}
          onReset={() => {
            setFilters(noFilters);
            setPage(1);
            setFiltersOpen(false);
          }}
        />
      ) : null}

      {receiptId ? (
        <PaymentReceiptModal
          paymentId={receiptId}
          onClose={() => setReceiptId(null)}
        />
      ) : null}
    </FinanceShell>
  );
}

function usePayment(paymentId: string) {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: financeKeys.detail(propertyId, "payments", paymentId),
    queryFn: () => financeApi.payment(propertyId, paymentId),
  });
}

function PaymentDetailsDrawer({
  paymentId,
  canCorrect,
  canReport,
  onClose,
  onCorrect,
  onReport,
  onViewReceipt,
}: {
  paymentId: string;
  canCorrect: boolean;
  canReport: boolean;
  onClose: () => void;
  onCorrect: () => void;
  onReport: () => void;
  onViewReceipt: () => void;
}) {
  const { propertyId, routeKey, can } = useWorkspace();
  const detail = usePayment(paymentId);
  const activity = useQuery({
    queryKey: [
      ...financeKeys.detail(propertyId, "payments", paymentId),
      "activity",
    ],
    queryFn: () => financeApi.paymentActivity(propertyId, paymentId),
  });
  const payment = detail.data;
  const kind = payment ? paymentKind(payment) : "direct";
  const isCorrected = payment?.status === "CORRECTED";
  const currency = payment?.currency ?? "NGN";
  const reservationHref =
    payment?.reservationId && can("reservations.read")
      ? `/properties/${routeKey}/reservations/${payment.reservationId}`
      : null;
  const issueHref = payment?.issue?.id
    ? `/properties/${routeKey}/finance/issues?issue=${payment.issue.id}`
    : null;
  const refresh = () => {
    void detail.refetch();
    void activity.refetch();
  };

  return (
    <FinanceDrawer
      title="Payment details"
      subtitle={
        payment
          ? isCorrected
            ? `${payment.reference} · ${humanize(payment.source)} · original receipt retained`
            : `${payment.reference} · ${
                kind === "direct"
                  ? "Direct receipt"
                  : kind === "processing"
                    ? "Marketplace attempt"
                    : "Marketplace"
              }`
          : undefined
      }
      badge={
        payment?.status ? (
          <FinancePill tone={paymentStatusTone(payment.status)}>
            {humanize(payment.status)}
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
          {kind === "processing" ? (
            <button
              type="button"
              onClick={refresh}
              disabled={detail.isFetching || activity.isFetching}
              className={buttonClasses({
                size: "sm",
                className: "h-10 px-4 text-[13px]",
              })}
            >
              Refresh status
            </button>
          ) : issueHref ? (
            <Link
              href={issueHref}
              className={buttonClasses({
                size: "sm",
                className: "h-10 px-4 text-[13px]",
              })}
            >
              View financial issue
            </Link>
          ) : reservationHref ? (
            <Link
              href={reservationHref}
              className={buttonClasses({
                size: "sm",
                className: "h-10 px-4 text-[13px]",
              })}
            >
              View reservation
            </Link>
          ) : null}
        </>
      }
    >
      {!payment ? (
        <FinanceQueryState query={detail} />
      ) : (
        <>
          {isCorrected ? (
            <>
              <p className="text-[12px] text-ink-muted">
                Actual amount received
              </p>
              <p className="mt-1 text-3xl font-bold text-ink">
                {formatMoney(
                  payment.correctedAmount ?? payment.amount,
                  currency,
                )}
              </p>
              <p className="mt-1 text-[12px] text-ink-muted">
                Recorded amount corrected by management.
              </p>

              <div className="mt-5 rounded-xl border border-line px-3 py-1">
                <p className="pt-2 text-[12px] font-semibold">
                  Correction breakdown
                </p>
                <FinanceDetailRow
                  label="Original recorded amount"
                  value={formatMoney(payment.originalAmount, currency)}
                />
                <FinanceDetailRow
                  label="Linked correction"
                  value={
                    <span className="font-semibold text-brand-600">
                      {formatMoney(payment.correctionAmount, currency)}
                    </span>
                  }
                />
                <FinanceDetailRow
                  label="Actual amount received"
                  value={formatMoney(
                    payment.correctedAmount ?? payment.amount,
                    currency,
                  )}
                />
                <FinanceDetailRow
                  label="Correction reference"
                  value={payment.correctionReference ?? "—"}
                />
                {payment.correctionReason ? (
                  <FinanceDetailRow
                    label="Reason"
                    value={payment.correctionReason}
                  />
                ) : null}
              </div>
            </>
          ) : (
            <>
              <p className="text-3xl font-bold text-ink">
                {formatMoney(payment.amount, currency)}
              </p>
              <p className="mt-1 text-[12px] text-ink-muted">
                {payment.source === "DIRECT"
                  ? "Recorded amount received"
                  : "Verified payment"}
              </p>

              <div className="mt-5 rounded-xl border border-line px-3 py-1">
                <p className="pt-2 text-[12px] font-semibold">
                  Payment information
                </p>
                {payment.collector ? (
                  <FinanceDetailRow
                    label="Collector"
                    value={humanize(payment.collector)}
                  />
                ) : null}
                {payment.provider ? (
                  <FinanceDetailRow label="Provider" value={payment.provider} />
                ) : null}
                <FinanceDetailRow
                  label="Method"
                  value={payment.method ? humanize(payment.method) : "—"}
                />
                {kind === "direct" ? (
                  <FinanceDetailRow
                    label="Reference"
                    value={payment.transactionReference ?? "—"}
                  />
                ) : (
                  <FinanceDetailRow
                    label="Provider reference"
                    value={payment.providerReference ?? "—"}
                  />
                )}
                <FinanceDetailRow
                  label={
                    kind === "direct"
                      ? "Received"
                      : kind === "processing"
                        ? "Started"
                        : "Verified"
                  }
                  value={formatFinanceDateTime(payment.receivedAt)}
                />
                {kind === "direct" ? (
                  <FinanceDetailRow
                    label="Recorded by"
                    value={payment.recordedBy ?? "—"}
                  />
                ) : null}
                {payment.issue?.reference ? (
                  <FinanceDetailRow
                    label="Issue reference"
                    value={payment.issue.reference}
                  />
                ) : null}
              </div>
            </>
          )}

          <div className="mt-4 rounded-xl border border-line px-3 py-1">
            <p className="pt-2 text-[12px] font-semibold">Linked reservation</p>
            <FinanceDetailRow
              label="Reservation"
              value={payment.reservationReference ?? "—"}
            />
            <FinanceDetailRow label="Guest" value={payment.guestName ?? "—"} />
            {payment.stayStatus ? (
              <FinanceDetailRow
                label="Stay status"
                value={
                  <FinancePill tone="brand">
                    {humanize(payment.stayStatus)}
                  </FinancePill>
                }
              />
            ) : null}
            {payment.reservationStatus ? (
              <FinanceDetailRow
                label="Reservation status"
                value={
                  <FinancePill tone="brand">
                    {humanize(payment.reservationStatus)}
                  </FinancePill>
                }
              />
            ) : null}
            {payment.outstandingBalance !== null ? (
              <FinanceDetailRow
                label="Outstanding balance"
                value={formatMoney(payment.outstandingBalance, currency)}
              />
            ) : null}
          </div>

          {payment.safeReason || payment.nextAction || payment.note ? (
            <div className="mt-4">
              <FinanceAlert
                tone={
                  kind === "processing" || kind === "review" || payment.issue
                    ? "warning"
                    : "info"
                }
              >
                {[payment.safeReason, payment.nextAction, payment.note]
                  .filter(Boolean)
                  .join(" ")}
              </FinanceAlert>
            </div>
          ) : null}

          <div className="mt-4 flex flex-wrap gap-3 text-[13px] font-semibold">
            <button
              type="button"
              onClick={onViewReceipt}
              className="text-brand-600 hover:text-brand-700"
            >
              View receipt
            </button>
            {canReport &&
            payment.source !== "MARKETPLACE" &&
            kind === "direct" &&
            !isCorrected ? (
              <button
                type="button"
                onClick={onReport}
                className="text-brand-600 hover:text-brand-700"
              >
                Report payment discrepancy
              </button>
            ) : null}
            {kind === "direct" && canCorrect ? (
              <button
                type="button"
                onClick={onCorrect}
                className="text-brand-600 hover:text-brand-700"
              >
                Correct recorded payment
              </button>
            ) : null}
          </div>

          {activity.error ? (
            <FormAlert error={activity.error} className="mt-5" />
          ) : (
            <FinanceActivityList
              title={isCorrected ? "Activity" : "Latest activity"}
              items={activity.data ?? []}
            />
          )}
        </>
      )}
    </FinanceDrawer>
  );
}

function SelectReservationModal({
  onClose,
  onContinue,
}: {
  onClose: () => void;
  onContinue: (target: ReceiptTarget) => void;
}) {
  const { propertyId } = useWorkspace();
  const [search, setSearch] = useState("");
  const term = useDeferredValue(search.trim());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const results = useQuery({
    queryKey: financeKeys.payables(propertyId, term),
    queryFn: () => financeApi.payableReservations(propertyId, term),
  });
  const matches = results.data ?? [];
  const selected =
    matches.find((row) => row.reservationId === selectedId) ?? null;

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

        {!results.data ? (
          <FinanceQueryState query={results} />
        ) : matches.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-[13px] text-ink-muted">
            {term
              ? "No reservations matched your search."
              : "No reservations are awaiting payment."}
          </p>
        ) : (
          <ul className="max-h-[320px] space-y-2 overflow-y-auto">
            {matches.map((row) => {
              const active = selected?.reservationId === row.reservationId;
              return (
                <li key={row.reservationId}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(row.reservationId)}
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
                        {[row.guestName, row.reservationReference]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                      <span className="mt-0.5 block text-[12px] text-ink-muted">
                        {[
                          row.source ? `${humanize(row.source)} booking` : null,
                          row.stayStatus ? humanize(row.stayStatus) : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                      {row.outstanding !== null ? (
                        <span className="mt-2 block text-[13px] font-bold text-ink">
                          {formatMoney(row.outstanding, row.currency)}{" "}
                          <span className="font-medium text-ink-muted">
                            Outstanding balance
                          </span>
                        </span>
                      ) : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <FinanceAlert tone="info">
          Only record actual property collections. Marketplace accommodation
          payments cannot be manually settled.
        </FinanceAlert>

        <div className="flex justify-end gap-2">
          <ModalButton tone="secondary" onClick={onClose}>
            Cancel
          </ModalButton>
          <ModalButton
            disabled={!selected?.reservationId}
            onClick={() => {
              if (!selected?.reservationId) return;
              onContinue({
                reservationId: selected.reservationId,
                reservationReference: selected.reservationReference,
                guestName: selected.guestName,
                source: selected.source,
                currency: selected.currency,
                outstanding: selected.outstanding,
              });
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
  filters,
  methods,
  sources,
  statusesFor,
  onClose,
  onApply,
  onReset,
}: {
  filters: Filters;
  methods: FilterOption[];
  sources: FilterOption[];
  statusesFor: (source: string) => FilterOption[];
  onClose: () => void;
  onApply: (next: Filters) => void;
  onReset: () => void;
}) {
  const { period, setPeriod } = useFinancePeriod();
  const [draft, setDraft] = useState(filters);
  const [fromDate, setFromDate] = useState(period.from ?? "");
  const [toDate, setToDate] = useState(period.to ?? "");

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
              max={toDate || undefined}
              onChange={(event) => setFromDate(event.target.value)}
              className={financeFieldClasses}
            />
          </label>
          <label className="block">
            <span className={financeLabelClasses}>To date</span>
            <input
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(event) => setToDate(event.target.value)}
              className={financeFieldClasses}
            />
          </label>
        </div>

        <label className="block">
          <span className={financeLabelClasses}>Payment method</span>
          <select
            value={draft.method}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                method: event.target.value,
              }))
            }
            className={financeFieldClasses}
          >
            <option value="">All methods</option>
            {methods.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label ?? humanize(item.value)}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className={financeLabelClasses}>Booking source</span>
          <select
            value={draft.source}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                source: event.target.value,
              }))
            }
            className={financeFieldClasses}
          >
            <option value="">All sources</option>
            {sources.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label ?? humanize(item.value)}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className={financeLabelClasses}>Payment status</span>
          <select
            value={draft.status}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                status: event.target.value,
              }))
            }
            className={financeFieldClasses}
          >
            <option value="">All statuses</option>
            {statusesFor(draft.source).map((item) => (
              <option key={item.value} value={item.value}>
                {item.label ?? humanize(item.value)}
              </option>
            ))}
          </select>
        </label>

        <div className="flex justify-end gap-2">
          <ModalButton
            tone="secondary"
            onClick={() => {
              setPeriod({});
              onReset();
            }}
          >
            Reset
          </ModalButton>
          <ModalButton
            onClick={() => {
              if (fromDate && toDate) setPeriod({ from: fromDate, to: toDate });
              onApply(draft);
            }}
          >
            Apply filters
          </ModalButton>
        </div>
      </div>
    </Modal>
  );
}

function PaymentReceiptModal({
  paymentId,
  onClose,
}: {
  paymentId: string;
  onClose: () => void;
}) {
  const { propertyId } = useWorkspace();
  const receipt = useQuery({
    queryKey: [
      ...financeKeys.detail(propertyId, "payments", paymentId),
      "receipt",
    ],
    queryFn: () => financeApi.receipt(propertyId, paymentId),
  });
  const data = receipt.data;

  return (
    <Modal
      onClose={onClose}
      title="Payment receipt"
      description={
        data
          ? `Receipt ${data.reference}${data.source ? ` · ${humanize(data.source)}` : ""}`
          : undefined
      }
      size="md"
    >
      {!data ? (
        <FinanceQueryState query={receipt} />
      ) : (
        <div className="space-y-4">
          <div>
            <p className="text-[14px] font-semibold text-ink">
              {data.propertyName ?? "—"}
            </p>
            <p className="mt-1 text-[12px] text-ink-muted">
              {[
                data.collector
                  ? `Collected by ${humanize(data.collector)}`
                  : null,
                data.currency,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>

          <div className="rounded-xl bg-brand-50 px-4 py-4">
            <p className="text-[12px] text-brand-700">Amount received</p>
            <p className="mt-1 text-[24px] font-bold text-ink">
              {formatMoney(data.amount, data.currency)}
            </p>
          </div>

          <div className="rounded-xl border border-line px-3 py-1">
            <FinanceDetailRow
              label="Reservation"
              value={data.reservationReference ?? "—"}
            />
            <FinanceDetailRow label="Guest" value={data.guestName ?? "—"} />
            <FinanceDetailRow
              label="Method"
              value={data.method ? humanize(data.method) : "—"}
            />
            <FinanceDetailRow
              label="Reference"
              value={data.transactionReference ?? "—"}
            />
            <FinanceDetailRow
              label="Recorded"
              value={formatFinanceDateTime(data.receivedAt)}
            />
            {data.recordedBy ? (
              <FinanceDetailRow label="Recorded by" value={data.recordedBy} />
            ) : null}
            <FinanceDetailRow label="Payment record" value={data.reference} />
          </div>

          <div className="flex justify-end gap-2">
            <ModalButton tone="secondary" onClick={onClose}>
              Close
            </ModalButton>
            <ModalButton onClick={() => window.print()}>
              Print receipt
            </ModalButton>
          </div>
        </div>
      )}
    </Modal>
  );
}

function ReportDiscrepancyModal({
  paymentId,
  onClose,
  onReported,
}: {
  paymentId: string;
  onClose: () => void;
  onReported: () => void;
}) {
  const { propertyId } = useWorkspace();
  const invalidate = useInvalidateFinance();
  const payment = usePayment(paymentId);
  const [reportedAmount, setReportedAmount] = useState("");
  const [note, setNote] = useState("");
  const [evidence, setEvidence] = useState("");
  const parsed = Number(reportedAmount);
  const report = useMutation({
    mutationFn: () =>
      financeApi.reportDiscrepancy(propertyId, paymentId, {
        reportedAmount: parsed,
        note: note.trim(),
        evidenceReference: evidence.trim() || undefined,
      }),
    onSuccess: () => {
      void invalidate();
      toast({
        title: "Discrepancy reported",
        description: "A financial issue was opened for review.",
      });
      onReported();
    },
  });
  const data = payment.data;
  const ready =
    reportedAmount.trim() !== "" &&
    Number.isFinite(parsed) &&
    parsed >= 0 &&
    Boolean(note.trim());

  return (
    <Modal
      onClose={onClose}
      title="Report payment discrepancy"
      description={
        data
          ? [data.reference, data.guestName, "Direct receipt"]
              .filter(Boolean)
              .join(" · ")
          : undefined
      }
      size="xl"
      busy={report.isPending}
    >
      <div className="space-y-4">
        <FinanceAlert tone="warning" title="Management review">
          This opens a financial issue for the property owner or Property
          Manager. The recorded amount is not changed.
        </FinanceAlert>

        {data ? (
          <div className="rounded-xl border border-line px-3 py-1">
            <FinanceDetailRow
              label="Recorded amount"
              value={formatMoney(data.amount, data.currency)}
            />
          </div>
        ) : null}

        <label className="block">
          <span className={financeLabelClasses}>
            Amount actually received <span className="text-danger">*</span>
          </span>
          <input
            type="number"
            min={0}
            required
            value={reportedAmount}
            onChange={(event) => setReportedAmount(event.target.value)}
            className={financeFieldClasses}
          />
          <FieldError
            id="discrepancy-amount"
            message={fieldError(report.error, "reportedAmount")}
          />
        </label>

        <label className="block">
          <span className={financeLabelClasses}>
            Note <span className="text-danger">*</span>
          </span>
          <textarea
            value={note}
            required
            onChange={(event) => setNote(event.target.value)}
            rows={3}
            className="w-full rounded-lg border border-line px-3 py-2 text-[13px] outline-none focus:border-brand-500"
          />
          <FieldError
            id="discrepancy-note"
            message={fieldError(report.error, "note")}
          />
        </label>

        <label className="block">
          <span className={financeLabelClasses}>Evidence reference</span>
          <input
            value={evidence}
            onChange={(event) => setEvidence(event.target.value)}
            className={financeFieldClasses}
          />
          <FieldError
            id="discrepancy-evidence"
            message={fieldError(report.error, "evidenceReference")}
          />
        </label>

        <FormAlert error={report.error} />

        <div className="flex justify-end gap-2">
          <ModalButton tone="secondary" onClick={onClose}>
            Cancel
          </ModalButton>
          <ModalButton
            disabled={!ready}
            pending={report.isPending}
            onClick={() => report.mutate()}
          >
            Report discrepancy
          </ModalButton>
        </div>
      </div>
    </Modal>
  );
}

function CorrectPaymentModal({
  paymentId,
  onClose,
  onCorrected,
}: {
  paymentId: string;
  onClose: () => void;
  onCorrected: () => void;
}) {
  const { propertyId } = useWorkspace();
  const invalidate = useInvalidateFinance();
  const op = useOperationReference("OP-COR");
  const payment = usePayment(paymentId);
  const [actual, setActual] = useState("");
  const [reason, setReason] = useState("");
  const [evidence, setEvidence] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const parsed = Number(actual);
  const valid = actual !== "" && Number.isFinite(parsed) && parsed >= 0;

  const preview = useMutation({
    mutationFn: (value: number) =>
      financeApi.previewCorrection(propertyId, paymentId, value),
  });
  const previewed = preview.data && preview.variables === parsed;

  const apply = useMutation({
    mutationFn: () =>
      financeApi.correctPayment(propertyId, paymentId, {
        actualAmount: parsed,
        reason: reason.trim(),
        evidenceReference: evidence.trim() || undefined,
        operationReference: op.current(),
      }),
    onSuccess: () => {
      op.settle();
      void invalidate();
      toast({ title: "Payment corrected" });
      onCorrected();
    },
    onError: (error) => op.settle(error),
  });

  const data = payment.data;
  const currency = data?.currency ?? "NGN";
  const figures = preview.data;

  return (
    <Modal
      onClose={onClose}
      title="Correct recorded payment"
      description={
        data
          ? [data.guestName, data.reservationReference, data.reference]
              .filter(Boolean)
              .join(" · ")
          : undefined
      }
      size="xl"
      busy={apply.isPending}
    >
      {!data ? (
        <FinanceQueryState query={payment} />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3 rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-center text-[12px]">
            <div>
              <p className="text-ink-muted">Recorded receipt</p>
              <p className="mt-1 text-[15px] font-semibold text-ink">
                {formatMoney(
                  figures?.originalAmount ?? data.originalAmount ?? data.amount,
                  currency,
                )}
              </p>
            </div>
            <div>
              <p className="text-ink-muted">Correction</p>
              <p className="mt-1 text-[15px] font-semibold text-brand-600">
                {previewed ? formatMoney(figures?.difference, currency) : "—"}
              </p>
            </div>
            <div>
              <p className="text-ink-muted">Actual received</p>
              <p className="mt-1 text-[15px] font-semibold text-ink">
                {previewed
                  ? formatMoney(figures?.actualAmount ?? parsed, currency)
                  : "—"}
              </p>
            </div>
          </div>

          <div className="flex items-end gap-2">
            <label className="block flex-1">
              <span className={financeLabelClasses}>
                Actual amount received <span className="text-danger">*</span>
              </span>
              <input
                type="number"
                min={0}
                required
                value={actual}
                onChange={(event) => setActual(event.target.value)}
                className={financeFieldClasses}
              />
            </label>
            <ModalButton
              tone="secondary"
              disabled={!valid}
              pending={preview.isPending}
              onClick={() => preview.mutate(parsed)}
            >
              Preview
            </ModalButton>
          </div>
          <FieldError
            id="actual-amount"
            message={
              fieldError(preview.error, "actualAmount") ??
              fieldError(apply.error, "actualAmount")
            }
          />
          <FormAlert error={preview.error} />

          {previewed && figures ? (
            <>
              <div className="rounded-xl bg-canvas px-4 py-3 text-[13px] text-ink">
                Reservation balance after correction:{" "}
                <span className="font-semibold">
                  {formatMoney(figures.balanceAfter, currency)}
                </span>
                {figures.balanceBefore !== null ? (
                  <span className="text-ink-muted">
                    {" "}
                    (currently {formatMoney(figures.balanceBefore, currency)})
                  </span>
                ) : null}
              </div>
              {figures.requiresReview ? (
                <FinanceAlert tone="warning" title="Review required">
                  {figures.message ??
                    "This correction will be sent for review before it applies."}
                </FinanceAlert>
              ) : figures.message ? (
                <FinanceAlert tone="info">{figures.message}</FinanceAlert>
              ) : null}

              <label className="block">
                <span className={financeLabelClasses}>
                  Reason <span className="text-danger">*</span>
                </span>
                <input
                  value={reason}
                  required
                  onChange={(event) => setReason(event.target.value)}
                  className={financeFieldClasses}
                />
                <FieldError
                  id="correction-reason"
                  message={fieldError(apply.error, "reason")}
                />
              </label>

              <label className="block">
                <span className={financeLabelClasses}>
                  Supporting reference / evidence
                </span>
                <input
                  value={evidence}
                  onChange={(event) => setEvidence(event.target.value)}
                  className={financeFieldClasses}
                />
              </label>

              <label className="flex items-start gap-2.5 text-[13px] font-semibold text-ink">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(event) => setConfirmed(event.target.checked)}
                  className="mt-0.5 size-4 rounded border-line text-brand-600 focus:ring-brand-500"
                />
                I confirm this corrects an inaccurate receipt record.
              </label>
            </>
          ) : null}

          <FinanceAlert tone="warning">
            This is not a refund. Original receipt and correction history are
            retained. No money moves.
          </FinanceAlert>

          <FormAlert error={apply.error} />

          <div className="flex justify-end gap-2">
            <ModalButton tone="secondary" onClick={onClose}>
              Cancel
            </ModalButton>
            <ModalButton
              disabled={!previewed || !confirmed || !reason.trim()}
              pending={apply.isPending}
              onClick={() => apply.mutate()}
            >
              Confirm correction
            </ModalButton>
          </div>
        </div>
      )}
    </Modal>
  );
}
