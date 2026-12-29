"use client";

import { useDeferredValue, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ChevronRight, Search } from "lucide-react";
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
  FinancePill,
  FinanceQueryState,
  FinanceScope,
  FinanceStatCard,
  financeFieldClasses,
  financeLabelClasses,
  financeSelectClasses,
} from "@/components/finance/finance-ui";
import { RecordReceiptModal } from "@/components/finance/record-receipt-modal";
import { Pagination } from "@/components/reservations/pagination";
import { buttonClasses } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { FormAlert } from "@/components/ui/form-alert";
import { Modal, ModalButton } from "@/components/ui/modal";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { fieldError } from "@/lib/api/errors";
import {
  balanceViews,
  dueStatuses,
  financeApi,
  financeKeys,
  financeSources,
  type BalanceRecord,
  type BalanceView,
  type DueStatus,
  type FinanceSource,
} from "@/lib/api/finance";
import { humanize } from "@/lib/api/labels";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";

const PAGE_SIZE = 8;

const viewLabels: Record<BalanceView, string> = {
  OPEN: "All open balances",
  CHECKED_OUT_OWING: "Checked out owing",
  DEFERRED: "Deferred",
  CREDIT: "In credit",
  ALL: "All balances",
};

function dueTone(status: DueStatus | null) {
  if (status === "OVERDUE") return "danger" as const;
  if (status === "DUE") return "warning" as const;
  return "neutral" as const;
}

function asView(value: string | null): BalanceView {
  return balanceViews.includes(value as BalanceView)
    ? (value as BalanceView)
    : "OPEN";
}

function asDue(value: string | null): DueStatus | "" {
  return dueStatuses.includes(value as DueStatus) ? (value as DueStatus) : "";
}

export function OutstandingBalances() {
  const { propertyId } = useWorkspace();
  const { params } = useFinancePeriod();
  const { overview, can } = useFinanceAccess();
  const [query, setQuery] = useState("");
  const search = useDeferredValue(query.trim());
  const [view, setView] = useState<BalanceView>(asView(params.get("view")));
  const [source, setSource] = useState<FinanceSource | "">("");
  const [dueStatus, setDueStatus] = useState<DueStatus | "">(
    asDue(params.get("dueStatus")),
  );
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(
    params.get("reservation"),
  );
  const [recordId, setRecordId] = useState<string | null>(null);
  const [deferId, setDeferId] = useState<string | null>(null);

  const listQuery = {
    view,
    search: search || undefined,
    source: source || undefined,
    dueStatus: dueStatus || undefined,
    page,
    pageSize: PAGE_SIZE,
  };
  const balances = useQuery({
    queryKey: financeKeys.list(propertyId, "balances", listQuery),
    queryFn: () => financeApi.balances(propertyId, listQuery),
  });

  const summary = overview.data?.outstandingBalances;
  const currency = overview.data?.property.currency ?? "NGN";
  const filtered =
    Boolean(search) || Boolean(source) || Boolean(dueStatus) || view !== "OPEN";
  const clear = () => {
    setQuery("");
    setSource("");
    setDueStatus("");
    setView("OPEN");
    setPage(1);
  };

  return (
    <FinanceShell
      title="Outstanding balances"
      description="Follow up on unpaid reservation balances, including guests who have checked out."
    >
      {overview.error ? (
        <FormAlert error={overview.error} />
      ) : summary ? (
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <FinanceStatCard
            label="Outstanding balances"
            value={<FinanceMoney amount={summary.total} currency={currency} />}
            detail={
              <span className="inline-flex items-center gap-1.5">
                <FinanceScope scope="CURRENT" />
                {summary.reservations} reservations
              </span>
            }
          />
          <FinanceStatCard
            label="Due / overdue"
            value={
              <FinanceMoney amount={summary.dueOrOverdue} currency={currency} />
            }
            detail="Current · all bookings"
            tone="bg-danger"
          />
          <FinanceStatCard
            label="Not yet due"
            value={
              <FinanceMoney amount={summary.notYetDue} currency={currency} />
            }
            detail="Current · all bookings"
          />
          <FinanceStatCard
            label="Checked out owing"
            value={
              <FinanceMoney
                amount={summary.checkedOutOwing}
                currency={currency}
              />
            }
            detail={summary.note ?? "Subset of outstanding balances"}
            tone="bg-amber-500"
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
              placeholder="Search by guest or reference"
              className="h-10 w-full rounded-lg border border-line bg-surface pr-3 pl-9 text-[13px] outline-none focus:border-brand-500"
            />
          </label>
          <select
            value={view}
            onChange={(event) => {
              setView(event.target.value as BalanceView);
              setPage(1);
            }}
            className={financeSelectClasses}
            aria-label="View"
          >
            {balanceViews.map((item) => (
              <option key={item} value={item}>
                {viewLabels[item]}
              </option>
            ))}
          </select>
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
            value={dueStatus}
            onChange={(event) => {
              setDueStatus(event.target.value as DueStatus | "");
              setPage(1);
            }}
            className={financeSelectClasses}
            aria-label="Due status"
          >
            <option value="">All due statuses</option>
            {dueStatuses.map((item) => (
              <option key={item} value={item}>
                {humanize(item)}
              </option>
            ))}
          </select>
        </div>

        {!balances.data ? (
          <FinanceQueryState query={balances} />
        ) : balances.data.items.length === 0 ? (
          <FinanceListEmpty
            filtered={filtered}
            title="No outstanding balances match"
            emptyTitle="No outstanding balances"
            emptyDescription="Every open reservation is settled."
            onClear={clear}
          />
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
                  {balances.data.items.map((row) => (
                    <tr
                      key={row.reservationId ?? row.reservationReference}
                      className="border-t border-line"
                    >
                      <td className="px-4 py-3 font-semibold text-ink">
                        {row.reservationReference ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-ink">
                        {row.guestName ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-ink">
                        {row.source ? humanize(row.source) : "—"}
                      </td>
                      <td className="px-4 py-3">
                        {row.stayStatus ? (
                          <FinancePill tone="brand">
                            {humanize(row.stayStatus)}
                          </FinancePill>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <FinanceMoney
                          amount={row.outstanding}
                          currency={row.currency}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <FinanceMoney
                          amount={row.dueNow}
                          currency={row.currency}
                        />
                      </td>
                      <td className="px-4 py-3 text-ink">
                        {formatFinanceDate(row.dueDate)}
                      </td>
                      <td className="px-4 py-3">
                        {row.dueStatus ? (
                          <FinancePill tone={dueTone(row.dueStatus)}>
                            {humanize(row.dueStatus)}
                          </FinancePill>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {row.reservationId ? (
                          <button
                            type="button"
                            onClick={() => setSelectedId(row.reservationId)}
                            className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:text-brand-700"
                          >
                            View
                            <ChevronRight className="size-4" />
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-col gap-3 border-t border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[12px] text-ink-muted">
                {pageLabel(
                  balances.data.pagination,
                  balances.data.items.length,
                )}
              </p>
              <Pagination
                page={balances.data.pagination.page}
                pageCount={Math.max(1, balances.data.pagination.totalPages)}
                onChange={setPage}
              />
            </div>
          </>
        )}
      </section>

      {selectedId ? (
        <BalanceDrawer
          reservationId={selectedId}
          canRecord={can("finance.receipt.record")}
          canDefer={can("finance.payment.defer")}
          onClose={() => setSelectedId(null)}
          onRecord={() => {
            setRecordId(selectedId);
            setSelectedId(null);
          }}
          onDefer={() => {
            setDeferId(selectedId);
            setSelectedId(null);
          }}
        />
      ) : null}

      {recordId ? (
        <RecordForBalance
          reservationId={recordId}
          onClose={() => setRecordId(null)}
        />
      ) : null}

      {deferId ? (
        <DeferBalanceModal
          reservationId={deferId}
          onClose={() => setDeferId(null)}
          onDeferred={() => {
            setSelectedId(deferId);
            setDeferId(null);
          }}
        />
      ) : null}
    </FinanceShell>
  );
}

function useBalance(reservationId: string) {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: financeKeys.detail(propertyId, "balances", reservationId),
    queryFn: () => financeApi.balance(propertyId, reservationId),
  });
}

function BalanceDrawer({
  reservationId,
  canRecord,
  canDefer,
  onClose,
  onRecord,
  onDefer,
}: {
  reservationId: string;
  canRecord: boolean;
  canDefer: boolean;
  onClose: () => void;
  onRecord: () => void;
  onDefer: () => void;
}) {
  const { propertyId, routeKey, can } = useWorkspace();
  const detail = useBalance(reservationId);
  const activity = useQuery({
    queryKey: [
      ...financeKeys.detail(propertyId, "balances", reservationId),
      "activity",
    ],
    queryFn: () => financeApi.balanceActivity(propertyId, reservationId),
  });
  const balance = detail.data;
  const currency = balance?.currency ?? "NGN";
  const owing = (balance?.outstanding ?? 0) > 0;

  return (
    <FinanceDrawer
      title="Outstanding balance"
      subtitle={
        balance
          ? [balance.guestName, balance.reservationReference]
              .filter(Boolean)
              .join(" · ")
          : undefined
      }
      badge={
        balance?.dueStatus ? (
          <FinancePill tone={dueTone(balance.dueStatus)}>
            {humanize(balance.dueStatus)}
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
          {balance && owing && canDefer ? (
            <button
              type="button"
              onClick={onDefer}
              className="inline-flex h-10 items-center rounded-lg border border-line px-4 text-[13px] font-semibold text-brand-600"
            >
              Defer payment
            </button>
          ) : null}
          {balance && owing && canRecord ? (
            <button
              type="button"
              onClick={onRecord}
              className={buttonClasses({
                size: "sm",
                className: "h-10 px-4 text-[13px]",
              })}
            >
              Record payment
            </button>
          ) : null}
        </>
      }
    >
      {!balance ? (
        <FinanceQueryState query={detail} />
      ) : (
        <>
          <p
            className={cn(
              "text-3xl font-bold",
              balance.dueStatus === "OVERDUE" ? "text-danger" : "text-ink",
            )}
          >
            {formatMoney(balance.outstanding, currency)}
          </p>
          <p className="mt-1 text-[12px] text-ink-muted">Outstanding balance</p>

          <div className="mt-5 rounded-xl border border-line px-3 py-1">
            <p className="pt-2 text-[12px] font-semibold text-ink">
              Payment summary
            </p>
            <FinanceDetailRow
              label="Total charges"
              value={formatMoney(balance.totalCharges, currency)}
            />
            <FinanceDetailRow
              label="Payments received"
              value={formatMoney(balance.paymentsReceived, currency)}
            />
            <FinanceDetailRow
              label="Outstanding balance"
              value={formatMoney(balance.outstanding, currency)}
            />
            <FinanceDetailRow
              label="Amount due now"
              value={formatMoney(balance.dueNow, currency)}
            />
            <FinanceDetailRow
              label="Payment due date"
              value={formatFinanceDate(balance.dueDate)}
            />
          </div>

          <div className="mt-4 rounded-xl border border-line px-3 py-1">
            <p className="pt-2 text-[12px] font-semibold text-ink">
              Stay information
            </p>
            <FinanceDetailRow
              label="Stay status"
              value={balance.stayStatus ? humanize(balance.stayStatus) : "—"}
            />
            <FinanceDetailRow
              label="Room"
              value={balance.room ?? "Not allocated"}
            />
            <FinanceDetailRow
              label="Actual check-out"
              value={formatFinanceDateTime(balance.checkedOutAt)}
            />
            {balance.reservationId && can("reservations.read") ? (
              <div className="py-2 text-right">
                <Link
                  href={`/properties/${routeKey}/reservations/${balance.reservationId}`}
                  className="inline-flex items-center gap-0.5 text-[12px] font-semibold text-brand-600 hover:text-brand-700"
                >
                  View reservation
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            ) : null}
          </div>

          {balance.deferral ? (
            <div className="mt-4">
              <FinanceAlert tone="info">
                {formatMoney(balance.deferral.amount, currency)} deferred. New
                due date: {formatFinanceDate(balance.deferral.dueDate)}.
                {balance.deferral.note ? ` ${balance.deferral.note}` : ""}
              </FinanceAlert>
            </div>
          ) : null}

          {balance.note ? (
            <div className="mt-4">
              <FinanceAlert tone="warning">{balance.note}</FinanceAlert>
            </div>
          ) : null}

          {balance.entries.length > 0 ? (
            <div className="mt-4 rounded-xl border border-line px-3 py-1">
              <p className="pt-2 text-[12px] font-semibold text-ink">Entries</p>
              {balance.entries.map((entry) => (
                <FinanceDetailRow
                  key={entry.id}
                  label={`${entry.label || humanize(entry.kind)}${
                    entry.occurredAt
                      ? ` · ${formatFinanceDate(entry.occurredAt)}`
                      : ""
                  }`}
                  value={formatMoney(entry.amount, currency)}
                />
              ))}
            </div>
          ) : null}

          {activity.error ? (
            <FormAlert error={activity.error} className="mt-5" />
          ) : (
            <FinanceActivityList title="Activity" items={activity.data ?? []} />
          )}
        </>
      )}
    </FinanceDrawer>
  );
}

function RecordForBalance({
  reservationId,
  onClose,
}: {
  reservationId: string;
  onClose: () => void;
}) {
  const detail = useBalance(reservationId);
  const balance: BalanceRecord | undefined = detail.data;
  if (!balance) {
    return (
      <Modal onClose={onClose} title="Record payment" size="md">
        <FinanceQueryState query={detail} />
      </Modal>
    );
  }
  return (
    <RecordReceiptModal
      target={{
        reservationId,
        reservationReference: balance.reservationReference,
        guestName: balance.guestName,
        source: balance.source,
        currency: balance.currency,
        outstanding: balance.outstanding,
        totalCharges: balance.totalCharges,
        paymentsReceived: balance.paymentsReceived,
      }}
      onClose={onClose}
    />
  );
}

function DeferBalanceModal({
  reservationId,
  onClose,
  onDeferred,
}: {
  reservationId: string;
  onClose: () => void;
  onDeferred: () => void;
}) {
  const { propertyId } = useWorkspace();
  const invalidate = useInvalidateFinance();
  const detail = useBalance(reservationId);
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [note, setNote] = useState("");
  const defer = useMutation({
    mutationFn: () =>
      financeApi.deferBalance(propertyId, reservationId, {
        amount: Number(amount),
        dueDate,
        note: note.trim() || undefined,
      }),
    onSuccess: () => {
      void invalidate();
      toast({
        title: "Payment deferred",
        description: `${formatMoney(Number(amount), balance?.currency ?? "NGN")} was deferred.`,
      });
      onDeferred();
    },
  });
  const balance = detail.data;
  const parsed = Number(amount);

  return (
    <Modal
      onClose={onClose}
      title="Defer payment"
      description={
        balance
          ? [balance.guestName, balance.reservationReference]
              .filter(Boolean)
              .join(" · ")
          : undefined
      }
      size="md"
      busy={defer.isPending}
    >
      <div className="space-y-3.5">
        {balance ? (
          <div className="rounded-xl bg-brand-50 px-4 py-3 text-[12px]">
            <p className="text-brand-700/80">Outstanding balance</p>
            <p className="mt-1 text-[14px] font-bold text-ink">
              {formatMoney(balance.outstanding, balance.currency)}
            </p>
          </div>
        ) : null}
        <label className="block">
          <span className={financeLabelClasses}>Amount to defer *</span>
          <input
            type="number"
            min={0}
            required
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            className={financeFieldClasses}
          />
          <FieldError
            id="defer-amount"
            message={fieldError(defer.error, "amount")}
          />
        </label>
        <label className="block">
          <span className={financeLabelClasses}>New due date *</span>
          <input
            type="date"
            required
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
            className={financeFieldClasses}
          />
          <FieldError
            id="defer-date"
            message={fieldError(defer.error, "dueDate")}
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
        <FinanceAlert tone="info">
          A deferral is not a payment. It moves the due date and leaves the
          amount owed.
        </FinanceAlert>
        <FormAlert error={defer.error} />
        <div className="flex justify-end gap-2 pt-1">
          <ModalButton tone="secondary" onClick={onClose}>
            Cancel
          </ModalButton>
          <ModalButton
            disabled={!(parsed > 0) || !dueDate}
            pending={defer.isPending}
            onClick={() => defer.mutate()}
          >
            Defer payment
          </ModalButton>
        </div>
      </div>
    </Modal>
  );
}
