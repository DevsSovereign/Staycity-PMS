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
  FinancePeriodPicker,
  FinancePill,
  FinanceQueryState,
  FinanceStatCard,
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
  eligibilityStates,
  financeApi,
  financeKeys,
  payoutStatuses,
  type EligibilityState,
  type PayoutStatus,
} from "@/lib/api/finance";
import { humanize } from "@/lib/api/labels";
import { toast } from "@/lib/toast/toast-store";

const PAGE_SIZE = 8;

function payoutTone(status: PayoutStatus | null) {
  if (status === "PAID") return "success" as const;
  if (status === "FAILED") return "danger" as const;
  if (status === "HELD") return "warning" as const;
  if (status === "REVERSED") return "neutral" as const;
  return "purple" as const;
}

function eligibilityTone(state: EligibilityState | null) {
  if (state === "ELIGIBLE" || state === "PAID") return "success" as const;
  if (state === "HELD") return "warning" as const;
  if (state === "PROCESSING") return "purple" as const;
  return "neutral" as const;
}

export function PayoutsView() {
  const { propertyId } = useWorkspace();
  const { period, params } = useFinancePeriod();
  const { overview, can } = useFinanceAccess();
  const [mode, setMode] = useState<"history" | "eligibility">(
    params.get("eligibility") || params.get("reservation")
      ? "eligibility"
      : "history",
  );
  const [query, setQuery] = useState("");
  const search = useDeferredValue(query.trim());
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [selectedPayoutId, setSelectedPayoutId] = useState<string | null>(
    params.get("payout"),
  );
  const [selectedEligibilityId, setSelectedEligibilityId] = useState<
    string | null
  >(params.get("reservation"));
  const [issueId, setIssueId] = useState<string | null>(null);

  const payoutQuery = {
    ...period,
    search: search || undefined,
    status: (status || undefined) as PayoutStatus | undefined,
    page,
    pageSize: PAGE_SIZE,
  };
  const eligibilityQuery = {
    search: search || undefined,
    state: (status || undefined) as EligibilityState | undefined,
    page,
    pageSize: PAGE_SIZE,
  };
  const payouts = useQuery({
    queryKey: financeKeys.list(propertyId, "payouts", payoutQuery),
    queryFn: () => financeApi.payouts(propertyId, payoutQuery),
    enabled: mode === "history",
  });
  const eligibility = useQuery({
    queryKey: financeKeys.list(propertyId, "eligibility", eligibilityQuery),
    queryFn: () => financeApi.eligibility(propertyId, eligibilityQuery),
    enabled: mode === "eligibility",
  });

  const currency = overview.data?.property.currency ?? "NGN";
  const filtered = Boolean(search) || Boolean(status);
  const clear = () => {
    setQuery("");
    setStatus("");
    setPage(1);
  };
  const active = mode === "history" ? payouts : eligibility;
  const pagination = active.data?.pagination;

  return (
    <FinanceShell
      title="Payouts"
      description="Track Marketplace earnings, eligibility and settlement transfers."
      actions={<FinancePeriodPicker />}
    >
      {overview.error ? (
        <FormAlert error={overview.error} />
      ) : overview.data ? (
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <FinanceStatCard
            label="Payouts paid"
            value={
              <FinanceMoney
                amount={overview.data.marketplacePayoutsPaid.total}
                currency={currency}
              />
            }
            detail={`Selected period · ${overview.data.marketplacePayoutsPaid.transfers} confirmed transfers`}
            tone="bg-success"
          />
          <FinanceStatCard
            label="Eligible for settlement"
            value={
              <FinanceMoney
                amount={overview.data.marketplaceSettlement.eligible}
                currency={currency}
              />
            }
            detail="Current · not yet batched"
            tone="bg-brand-500"
          />
          <FinanceStatCard
            label="Processing"
            value={
              <FinanceMoney
                amount={overview.data.marketplaceSettlement.processing}
                currency={currency}
              />
            }
            detail="Current · awaiting transfer confirmation"
            tone="bg-purple-500"
          />
          <FinanceStatCard
            label="Held"
            value={
              <FinanceMoney
                amount={overview.data.marketplaceSettlement.held}
                currency={currency}
              />
            }
            detail={
              overview.data.marketplaceSettlement.note ??
              "Current · paused pending review"
            }
            tone="bg-amber-500"
          />
        </section>
      ) : null}

      <section className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="flex flex-col gap-3 border-b border-line px-4 py-3 lg:flex-row lg:items-center">
          <h2 className="mr-auto text-sm font-bold text-ink">
            {mode === "history" ? "Payout history" : "Earnings eligibility"}
          </h2>
          <label className="relative min-w-0 flex-1 lg:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-placeholder" />
            <input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder={
                mode === "history"
                  ? "Search payout or reservation ID"
                  : "Search reservation ID"
              }
              className="h-10 w-full rounded-lg border border-line pr-3 pl-9 text-[13px] outline-none focus:border-brand-500"
            />
          </label>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className={financeSelectClasses}
            aria-label="Status"
          >
            <option value="">
              {mode === "history" ? "All statuses" : "All eligibility statuses"}
            </option>
            {(mode === "history" ? payoutStatuses : eligibilityStates).map(
              (item) => (
                <option key={item} value={item}>
                  {humanize(item)}
                </option>
              ),
            )}
          </select>
          <button
            type="button"
            onClick={() => {
              setMode((current) =>
                current === "history" ? "eligibility" : "history",
              );
              clear();
            }}
            className="inline-flex h-10 items-center rounded-lg border border-line px-3 text-[13px] font-semibold text-brand-600"
          >
            {mode === "history" ? "View eligibility" : "Payout history"}
          </button>
        </div>

        {mode === "history" ? (
          !payouts.data ? (
            <FinanceQueryState query={payouts} />
          ) : payouts.data.items.length === 0 ? (
            <FinanceListEmpty
              filtered={filtered}
              title="No records match"
              emptyTitle="No payouts in this period"
              onClear={clear}
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-[13px]">
                  <thead className="bg-canvas text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
                    <tr>
                      <th className="px-4 py-3">Payout reference</th>
                      <th className="px-4 py-3">Initiated / held date</th>
                      <th className="px-4 py-3">Included bookings</th>
                      <th className="px-4 py-3">Net transfer</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payouts.data.items.map((row) => (
                      <tr key={row.id} className="border-t border-line">
                        <td className="px-4 py-3 font-semibold">
                          {row.reference || "—"}
                        </td>
                        <td className="px-4 py-3">
                          {formatFinanceDate(row.initiatedAt)}
                        </td>
                        <td className="px-4 py-3">
                          {row.bookingCount === null
                            ? "—"
                            : `${row.bookingCount} reservation${row.bookingCount === 1 ? "" : "s"}`}
                        </td>
                        <td className="px-4 py-3">
                          <FinanceMoney
                            amount={row.netAmount}
                            currency={row.currency}
                          />
                        </td>
                        <td className="px-4 py-3">
                          {row.status ? (
                            <FinancePill tone={payoutTone(row.status)}>
                              {humanize(row.status)}
                            </FinancePill>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => setSelectedPayoutId(row.id)}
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
            </>
          )
        ) : !eligibility.data ? (
          <FinanceQueryState query={eligibility} />
        ) : eligibility.data.items.length === 0 ? (
          <FinanceListEmpty
            filtered={filtered}
            title="No records match"
            emptyTitle="No Marketplace earnings yet"
            emptyDescription="Eligibility appears once Marketplace stays are booked."
            onClear={clear}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-[13px]">
              <thead className="bg-canvas text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Reservation</th>
                  <th className="px-4 py-3">Guest</th>
                  <th className="px-4 py-3">Booked accommodation</th>
                  <th className="px-4 py-3">Net earnings</th>
                  <th className="px-4 py-3">Stay outcome</th>
                  <th className="px-4 py-3">Eligibility</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {eligibility.data.items.map((row, index) => (
                  <tr
                    key={row.reservationId ?? index}
                    className="border-t border-line"
                  >
                    <td className="px-4 py-3 font-semibold">
                      {row.reservationReference ?? "—"}
                    </td>
                    <td className="px-4 py-3">{row.guestName ?? "—"}</td>
                    <td className="px-4 py-3">{row.accommodation ?? "—"}</td>
                    <td className="px-4 py-3">
                      <FinanceMoney
                        amount={row.netEarnings}
                        currency={row.currency}
                      />
                    </td>
                    <td className="px-4 py-3">
                      {row.stayOutcome ? humanize(row.stayOutcome) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      {row.state ? (
                        <FinancePill tone={eligibilityTone(row.state)}>
                          {humanize(row.state)}
                        </FinancePill>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {row.reservationId ? (
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedEligibilityId(row.reservationId)
                          }
                          className="inline-flex items-center gap-1 font-semibold text-brand-600"
                        >
                          View <ChevronRight className="size-4" />
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination && pagination.total > 0 ? (
          <div className="flex justify-between border-t border-line px-4 py-3">
            <p className="text-[12px] text-ink-muted">
              {pageLabel(pagination, active.data?.items.length ?? 0)}
            </p>
            <Pagination
              page={pagination.page}
              pageCount={Math.max(1, pagination.totalPages)}
              onChange={setPage}
            />
          </div>
        ) : null}
      </section>

      {selectedPayoutId ? (
        <PayoutDrawer
          payoutId={selectedPayoutId}
          canReport={can("finance.issue.report")}
          onClose={() => setSelectedPayoutId(null)}
          onReport={() => {
            setIssueId(selectedPayoutId);
            setSelectedPayoutId(null);
          }}
        />
      ) : null}

      {selectedEligibilityId ? (
        <EligibilityDrawer
          reservationId={selectedEligibilityId}
          onClose={() => setSelectedEligibilityId(null)}
        />
      ) : null}

      {issueId ? (
        <PayoutIssueModal
          payoutId={issueId}
          onClose={() => setIssueId(null)}
          onReported={() => {
            setSelectedPayoutId(issueId);
            setIssueId(null);
          }}
        />
      ) : null}
    </FinanceShell>
  );
}

function usePayout(payoutId: string) {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: financeKeys.detail(propertyId, "payouts", payoutId),
    queryFn: () => financeApi.payout(propertyId, payoutId),
  });
}

function PayoutDrawer({
  payoutId,
  canReport,
  onClose,
  onReport,
}: {
  payoutId: string;
  canReport: boolean;
  onClose: () => void;
  onReport: () => void;
}) {
  const { routeKey } = useWorkspace();
  const detail = usePayout(payoutId);
  const payout = detail.data;
  const currency = payout?.currency ?? "NGN";
  const primary = buttonClasses({
    size: "sm",
    className: "h-10 px-4 text-[13px]",
  });

  return (
    <FinanceDrawer
      title="Payout details"
      subtitle={
        payout ? `${payout.reference} · Marketplace settlement` : undefined
      }
      badge={
        payout?.status ? (
          <FinancePill tone={payoutTone(payout.status)}>
            {humanize(payout.status)}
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
          {payout && canReport ? (
            <button
              type="button"
              onClick={onReport}
              className="inline-flex h-10 items-center rounded-lg border border-line px-4 text-[13px] font-semibold text-brand-600"
            >
              Report a problem
            </button>
          ) : null}
          {payout?.issue?.id ? (
            <Link
              href={`/properties/${routeKey}/finance/issues?issue=${payout.issue.id}`}
              className={primary}
            >
              View financial issue
            </Link>
          ) : payout?.status === "PROCESSING" ? (
            <button
              type="button"
              onClick={() => void detail.refetch()}
              disabled={detail.isFetching}
              className={primary}
            >
              Refresh status
            </button>
          ) : null}
        </>
      }
    >
      {!payout ? (
        <FinanceQueryState query={detail} />
      ) : (
        <>
          <p className="text-3xl font-bold text-ink">
            {formatMoney(payout.netAmount, currency)}
          </p>
          <p className="mt-1 text-[12px] text-ink-muted">
            {payout.status === "HELD" ? "Held amount" : "Net payout"}
          </p>

          <div className="mt-5 rounded-xl border border-line px-3 py-1">
            <p className="pt-2 text-[12px] font-semibold">Payout breakdown</p>
            {payout.eligibleAccommodation !== null ? (
              <FinanceDetailRow
                label="Eligible accommodation"
                value={formatMoney(payout.eligibleAccommodation, currency)}
              />
            ) : null}
            {payout.commission !== null ? (
              <FinanceDetailRow
                label="StayCity commission"
                value={formatMoney(payout.commission, currency)}
              />
            ) : null}
            {payout.adjustments !== null ? (
              <FinanceDetailRow
                label="Other adjustments"
                value={formatMoney(payout.adjustments, currency)}
              />
            ) : null}
            <FinanceDetailRow
              label="Net payout"
              value={formatMoney(payout.netAmount, currency)}
            />
            <FinanceDetailRow
              label="Initiated"
              value={formatFinanceDate(payout.initiatedAt)}
            />
            {payout.issue?.reference ? (
              <FinanceDetailRow
                label="Issue reference"
                value={payout.issue.reference}
              />
            ) : null}
          </div>

          {payout.bookings.length > 0 ? (
            <div className="mt-4 rounded-xl border border-line px-3 py-3">
              <p className="text-[12px] font-semibold">Included reservations</p>
              <ul className="mt-2 space-y-2 text-[13px]">
                {payout.bookings.map((item, index) => (
                  <li
                    key={item.reservationId ?? index}
                    className="flex justify-between gap-3"
                  >
                    <span>
                      {[item.reservationReference, item.guestName]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </span>
                    <span className="font-semibold">
                      {formatMoney(item.amount, currency)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {payout.safeReason || payout.nextAction ? (
            <div className="mt-4">
              <FinanceAlert
                tone={
                  payout.status === "PROCESSING"
                    ? "info"
                    : payout.status === "PAID"
                      ? "success"
                      : "warning"
                }
              >
                {[payout.safeReason, payout.nextAction]
                  .filter(Boolean)
                  .join(" ")}
              </FinanceAlert>
            </div>
          ) : null}

          {payout.paidAt ? (
            <div className="mt-4 rounded-xl border border-line px-3 py-1">
              <p className="pt-2 text-[12px] font-semibold">
                Transfer confirmation
              </p>
              <FinanceDetailRow
                label="Bank reference"
                value={payout.bankReference ?? "—"}
              />
              <FinanceDetailRow
                label="Paid at"
                value={formatFinanceDateTime(payout.paidAt)}
              />
            </div>
          ) : null}

          <FinanceActivityList title="Status history" items={payout.history} />
        </>
      )}
    </FinanceDrawer>
  );
}

function EligibilityDrawer({
  reservationId,
  onClose,
}: {
  reservationId: string;
  onClose: () => void;
}) {
  const { propertyId, routeKey, can } = useWorkspace();
  const detail = useQuery({
    queryKey: financeKeys.detail(propertyId, "eligibility", reservationId),
    queryFn: () => financeApi.eligibilityRecord(propertyId, reservationId),
  });
  const record = detail.data;
  const currency = record?.currency ?? "NGN";

  return (
    <FinanceDrawer
      title="Earnings eligibility"
      subtitle={
        record
          ? [record.reservationReference, record.guestName]
              .filter(Boolean)
              .join(" · ")
          : undefined
      }
      badge={
        record?.state ? (
          <FinancePill tone={eligibilityTone(record.state)}>
            {humanize(record.state)}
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
          {can("reservations.read") ? (
            <Link
              href={`/properties/${routeKey}/reservations/${reservationId}`}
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
      {!record ? (
        <FinanceQueryState query={detail} />
      ) : (
        <>
          <p className="text-3xl font-bold text-ink">
            {formatMoney(record.netEarnings, currency)}
          </p>
          <p className="mt-1 text-[12px] text-ink-muted">
            {record.state === "ELIGIBLE"
              ? "Eligible net earnings"
              : "Net accommodation earnings"}
          </p>

          {record.rooms.length > 0 ? (
            <div className="mt-5 rounded-xl border border-line px-3 py-3">
              <p className="text-[12px] font-semibold">Room-stay progress</p>
              <ul className="mt-2 space-y-2">
                {record.rooms.map((room, index) => (
                  <li
                    key={`${room.name}-${index}`}
                    className="flex items-center justify-between text-[13px]"
                  >
                    <span>{room.name}</span>
                    {room.status ? (
                      <FinancePill tone="brand">
                        {humanize(room.status)}
                      </FinancePill>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-4 rounded-xl border border-line px-3 py-1">
            <FinanceDetailRow
              label="Booked accommodation"
              value={record.accommodation ?? "—"}
            />
            <FinanceDetailRow
              label="Stay outcome"
              value={record.stayOutcome ? humanize(record.stayOutcome) : "—"}
            />
            <FinanceDetailRow
              label="Current eligibility"
              value={record.state ? humanize(record.state) : "—"}
            />
            {record.eligibleAt ? (
              <FinanceDetailRow
                label="Eligible from"
                value={formatFinanceDate(record.eligibleAt)}
              />
            ) : null}
            <FinanceDetailRow
              label="Payout reference"
              value={record.payoutReference ?? "Not created"}
            />
          </div>

          {record.reasons.length > 0 ? (
            <div className="mt-4">
              <FinanceAlert tone="info" title="Why">
                <ul className="list-disc space-y-1 pl-4">
                  {record.reasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              </FinanceAlert>
            </div>
          ) : null}
        </>
      )}
    </FinanceDrawer>
  );
}

function PayoutIssueModal({
  payoutId,
  onClose,
  onReported,
}: {
  payoutId: string;
  onClose: () => void;
  onReported: () => void;
}) {
  const { propertyId } = useWorkspace();
  const invalidate = useInvalidateFinance();
  const detail = usePayout(payoutId);
  const [note, setNote] = useState("");
  const report = useMutation({
    mutationFn: () =>
      financeApi.reportPayoutIssue(propertyId, payoutId, note.trim()),
    onSuccess: () => {
      void invalidate();
      toast({ title: "Payout problem reported" });
      onReported();
    },
  });

  return (
    <Modal
      onClose={onClose}
      title="Report a payout problem"
      description={detail.data?.reference}
      size="md"
      busy={report.isPending}
    >
      <div className="space-y-3.5">
        <label className="block">
          <span className={financeLabelClasses}>What is wrong? *</span>
          <textarea
            value={note}
            required
            onChange={(event) => setNote(event.target.value)}
            rows={3}
            className="w-full rounded-lg border border-line px-3 py-2 text-[13px] outline-none focus:border-brand-500"
          />
          <FieldError
            id="payout-note"
            message={fieldError(report.error, "note")}
          />
        </label>
        <FormAlert error={report.error} />
        <div className="flex justify-end gap-2 pt-1">
          <ModalButton tone="secondary" onClick={onClose}>
            Cancel
          </ModalButton>
          <ModalButton
            disabled={!note.trim()}
            pending={report.isPending}
            onClick={() => report.mutate()}
          >
            Report problem
          </ModalButton>
        </div>
      </div>
    </Modal>
  );
}
