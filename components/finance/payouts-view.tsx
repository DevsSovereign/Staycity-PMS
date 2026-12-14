"use client";

import { useMemo, useState } from "react";
import { ChevronRight, Search } from "lucide-react";
import { FinanceShell } from "@/components/finance/finance-shell";
import {
  FinanceAlert,
  FinanceDetailRow,
  FinanceDrawer,
  FinanceEmptyState,
  FinanceMoney,
  FinancePill,
  FinanceStatCard,
} from "@/components/finance/finance-ui";
import { Pagination } from "@/components/reservations/pagination";
import { buttonClasses } from "@/components/ui/button";
import {
  formatFinanceDate,
  formatFinanceDateTime,
  formatMoney,
  getEarningsEligibility,
  getPayouts,
  payoutsSummary,
  type EligibilityStatus,
  type PayoutStatus,
} from "@/lib/data/finance";
const PAGE_SIZE = 8;

function payoutTone(status: PayoutStatus) {
  if (status === "Paid") return "success" as const;
  if (status === "Failed") return "danger" as const;
  if (status === "Held") return "warning" as const;
  return "purple" as const;
}

export function PayoutsView({ propertyId }: { propertyId: string }) {
  const payouts = useMemo(() => getPayouts(propertyId), [propertyId]);
  const eligibility = useMemo(
    () => getEarningsEligibility(propertyId),
    [propertyId],
  );
  const [mode, setMode] = useState<"history" | "eligibility">("history");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | PayoutStatus | EligibilityStatus>(
    "all",
  );
  const [page, setPage] = useState(1);
  const [selectedPayoutId, setSelectedPayoutId] = useState<string | null>(null);
  const [selectedEligibilityId, setSelectedEligibilityId] = useState<
    string | null
  >(null);

  const summary = useMemo(() => payoutsSummary(payouts), [payouts]);

  const filteredPayouts = useMemo(() => {
    const term = query.trim().toLowerCase();
    return payouts.filter((row) => {
      const matchesStatus = status === "all" || row.status === status;
      const matchesQuery =
        !term ||
        row.id.toLowerCase().includes(term) ||
        (row.issueReference?.toLowerCase().includes(term) ?? false);
      return matchesStatus && matchesQuery;
    });
  }, [payouts, query, status]);

  const filteredEligibility = useMemo(() => {
    const term = query.trim().toLowerCase();
    return eligibility.filter((row) => {
      const matchesStatus = status === "all" || row.eligibility === status;
      const matchesQuery =
        !term ||
        row.reservation.toLowerCase().includes(term) ||
        row.guest.toLowerCase().includes(term);
      return matchesStatus && matchesQuery;
    });
  }, [eligibility, query, status]);

  const list = mode === "history" ? filteredPayouts : filteredEligibility;
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageSlice = list.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const selectedPayout =
    payouts.find((row) => row.id === selectedPayoutId) ?? null;
  const selectedEligibility =
    eligibility.find((row) => row.id === selectedEligibilityId) ?? null;

  return (
    <FinanceShell
      propertyId={propertyId}
      title="Payouts"
      description="Track Marketplace earnings, eligibility and settlement transfers."
      actions={
        <select className="h-10 rounded-lg border border-line px-3 text-[13px]">
          <option>Last 30 days</option>
        </select>
      }
    >
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <FinanceStatCard
          label="Payouts paid"
          value={<FinanceMoney amount={summary.paid} />}
          detail="Last 30 days · confirmed transfers"
          tone="bg-success"
        />
        <FinanceStatCard
          label="Eligible for settlement"
          value={<FinanceMoney amount={summary.eligible} />}
          detail="Current · not yet batched"
          tone="bg-brand-500"
        />
        <FinanceStatCard
          label="Processing"
          value={<FinanceMoney amount={summary.processing} />}
          detail="Awaiting transfer confirmation"
          tone="bg-purple-500"
        />
        <FinanceStatCard
          label="Held"
          value={<FinanceMoney amount={summary.held} />}
          detail="Paused pending review"
          tone="bg-amber-500"
        />
      </section>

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
              setStatus(event.target.value as typeof status);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-line px-3 text-[13px]"
          >
            {mode === "history" ? (
              <>
                <option value="all">All statuses</option>
                <option value="Paid">Paid</option>
                <option value="Processing">Processing</option>
                <option value="Held">Held</option>
                <option value="Failed">Failed</option>
              </>
            ) : (
              <>
                <option value="all">All eligibility statuses</option>
                <option value="Eligible">Eligible</option>
                <option value="Not yet eligible">Not yet eligible</option>
              </>
            )}
          </select>
          <button
            type="button"
            onClick={() => {
              setMode((current) =>
                current === "history" ? "eligibility" : "history",
              );
              setStatus("all");
              setQuery("");
              setPage(1);
            }}
            className="inline-flex h-10 items-center rounded-lg border border-line px-3 text-[13px] font-semibold text-brand-600"
          >
            {mode === "history" ? "View eligibility" : "Payout history"}
          </button>
        </div>

        {pageSlice.length === 0 ? (
          <FinanceEmptyState
            title="No records match"
            description="Try another keyword or clear filters."
          />
        ) : mode === "history" ? (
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
                  {(pageSlice as typeof payouts).map((row) => (
                    <tr key={row.id} className="border-t border-line">
                      <td className="px-4 py-3 font-semibold">{row.id}</td>
                      <td className="px-4 py-3">
                        {formatFinanceDate(row.initiated)}
                      </td>
                      <td className="px-4 py-3">
                        {row.includedBookings} reservation
                        {row.includedBookings === 1 ? "" : "s"}
                      </td>
                      <td className="px-4 py-3">
                        <FinanceMoney amount={row.netTransfer} />
                      </td>
                      <td className="px-4 py-3">
                        <FinancePill tone={payoutTone(row.status)}>
                          {row.status}
                        </FinancePill>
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
            <div className="border-t border-line px-4 py-3">
              <FinanceAlert tone="info">
                Automatic daily settlement. Verified, eligible earnings settle in
                daily batches; bank processing time varies.
              </FinanceAlert>
            </div>
          </>
        ) : (
          <>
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
                  {(pageSlice as typeof eligibility).map((row) => (
                    <tr key={row.id} className="border-t border-line">
                      <td className="px-4 py-3 font-semibold">
                        {row.reservation}
                      </td>
                      <td className="px-4 py-3">{row.guest}</td>
                      <td className="px-4 py-3">{row.accommodationLabel}</td>
                      <td className="px-4 py-3">
                        <FinanceMoney amount={row.netEarnings} />
                      </td>
                      <td className="px-4 py-3">{row.stayOutcome}</td>
                      <td className="px-4 py-3">
                        <FinancePill
                          tone={
                            row.eligibility === "Eligible"
                              ? "success"
                              : "neutral"
                          }
                        >
                          {row.eligibility}
                        </FinancePill>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setSelectedEligibilityId(row.id)}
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
            <div className="border-t border-line px-4 py-3">
              <FinanceAlert tone="info">
                Reservation-level eligibility. No separate payout by room. All
                related stays must end before earnings become eligible.
              </FinanceAlert>
            </div>
          </>
        )}

        <div className="flex justify-between border-t border-line px-4 py-3">
          <p className="text-[12px] text-ink-muted">
            Showing {(currentPage - 1) * PAGE_SIZE + 1}–
            {Math.min(currentPage * PAGE_SIZE, list.length)} of {list.length}
          </p>
          <Pagination
            page={currentPage}
            pageCount={totalPages}
            onChange={setPage}
          />
        </div>
      </section>

      {selectedPayout ? (
        <FinanceDrawer
          title="Payout details"
          subtitle={`${selectedPayout.id} · Marketplace settlement`}
          badge={
            <FinancePill tone={payoutTone(selectedPayout.status)}>
              {selectedPayout.status}
            </FinancePill>
          }
          onClose={() => setSelectedPayoutId(null)}
          footer={
            <>
              <button
                type="button"
                onClick={() => setSelectedPayoutId(null)}
                className="inline-flex h-10 items-center rounded-lg border border-line px-4 text-[13px] font-semibold"
              >
                Close
              </button>
              {selectedPayout.issueReference ? (
                <a
                  href={`/properties/${propertyId}/finance/issues`}
                  className={buttonClasses({
                    size: "sm",
                    className: "h-10 px-4 text-[13px]",
                  })}
                >
                  View financial issue
                </a>
              ) : selectedPayout.status === "Processing" ? (
                <button
                  type="button"
                  className={buttonClasses({
                    size: "sm",
                    className: "h-10 px-4 text-[13px]",
                  })}
                >
                  Refresh status
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSelectedPayoutId(null)}
                  className={buttonClasses({
                    size: "sm",
                    className: "h-10 px-4 text-[13px]",
                  })}
                >
                  Download settlement breakdown
                </button>
              )}
            </>
          }
        >
          <p className="text-3xl font-bold text-ink">
            {formatMoney(selectedPayout.netTransfer)}
          </p>
          <p className="mt-1 text-[12px] text-ink-muted">
            {selectedPayout.status === "Failed"
              ? "Transfer not paid · under reconciliation"
              : selectedPayout.status === "Held"
                ? "Held amount"
                : "Net payout"}
          </p>

          {selectedPayout.status === "Paid" ? (
            <div className="mt-5 rounded-xl border border-line px-3 py-1">
              <p className="pt-2 text-[12px] font-semibold">Payout breakdown</p>
              <FinanceDetailRow
                label="Eligible accommodation"
                value={formatMoney(selectedPayout.eligibleAccommodation ?? 0)}
              />
              <FinanceDetailRow
                label="StayCity commission"
                value={formatMoney(-(selectedPayout.commission ?? 0))}
              />
              <FinanceDetailRow
                label="Other adjustments"
                value={formatMoney(selectedPayout.adjustments ?? 0)}
              />
              <FinanceDetailRow
                label="Net payout"
                value={formatMoney(selectedPayout.netTransfer)}
              />
            </div>
          ) : (
            <div className="mt-5 rounded-xl border border-line px-3 py-1">
              <p className="pt-2 text-[12px] font-semibold">
                Settlement information
              </p>
              <FinanceDetailRow
                label="Payout reference"
                value={selectedPayout.id}
              />
              <FinanceDetailRow
                label="Included reservations"
                value={selectedPayout.includedBookings}
              />
              <FinanceDetailRow
                label="Initiated"
                value={formatFinanceDate(selectedPayout.initiated)}
              />
              {selectedPayout.issueReference ? (
                <FinanceDetailRow
                  label="Issue reference"
                  value={selectedPayout.issueReference}
                />
              ) : null}
            </div>
          )}

          {selectedPayout.reservations?.length ? (
            <div className="mt-4 rounded-xl border border-line px-3 py-3">
              <p className="text-[12px] font-semibold">Included reservations</p>
              <ul className="mt-2 space-y-2 text-[13px]">
                {selectedPayout.reservations.map((item) => (
                  <li
                    key={item.reference}
                    className="flex justify-between gap-3"
                  >
                    <span>{item.reference}</span>
                    <span className="font-semibold">
                      {formatMoney(item.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {selectedPayout.status === "Held" ? (
            <div className="mt-4">
              <FinanceAlert tone="warning" title="Payout destination under review">
                Your Host has requested a payout account replacement. Settlement
                remains held until the new destination is verified.
              </FinanceAlert>
            </div>
          ) : null}

          {selectedPayout.status === "Failed" ? (
            <div className="mt-4">
              <FinanceAlert tone="warning">
                StayCity Finance is reviewing this transfer. Funds will not be
                sent again until the original transfer outcome is verified.
              </FinanceAlert>
            </div>
          ) : null}

          {selectedPayout.status === "Processing" ? (
            <div className="mt-4">
              <FinanceAlert tone="info">
                Transfer still processing. Payout is not marked Paid until the
                authoritative transfer outcome is confirmed. No action is
                required from the property.
              </FinanceAlert>
            </div>
          ) : null}

          {selectedPayout.paidAt ? (
            <div className="mt-4 rounded-xl border border-line px-3 py-1">
              <p className="pt-2 text-[12px] font-semibold">
                Transfer confirmation
              </p>
              <FinanceDetailRow
                label="Bank reference"
                value={selectedPayout.bankReference ?? "—"}
              />
              <FinanceDetailRow
                label="Paid at"
                value={formatFinanceDateTime(selectedPayout.paidAt)}
              />
            </div>
          ) : null}

          {selectedPayout.activities.length > 0 ? (
            <div className="mt-5">
              <p className="mb-2 text-[12px] font-semibold">Status history</p>
              <ul className="space-y-3">
                {selectedPayout.activities.map((item) => (
                  <li key={item.id}>
                    <p className="text-[13px] font-semibold">{item.label}</p>
                    <p className="text-[12px] text-ink-muted">{item.meta}</p>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </FinanceDrawer>
      ) : null}

      {selectedEligibility ? (
        <FinanceDrawer
          title="Earnings eligibility"
          subtitle={`${selectedEligibility.reservation} · ${selectedEligibility.guest}`}
          badge={
            <FinancePill
              tone={
                selectedEligibility.eligibility === "Eligible"
                  ? "success"
                  : "neutral"
              }
            >
              {selectedEligibility.eligibility}
            </FinancePill>
          }
          onClose={() => setSelectedEligibilityId(null)}
          footer={
            <>
              <button
                type="button"
                onClick={() => setSelectedEligibilityId(null)}
                className="inline-flex h-10 items-center rounded-lg border border-line px-4 text-[13px] font-semibold"
              >
                Close
              </button>
              <a
                href={`/properties/${propertyId}/reservations/${selectedEligibility.reservation}`}
                className={buttonClasses({
                  size: "sm",
                  className: "h-10 px-4 text-[13px]",
                })}
              >
                View reservation
              </a>
            </>
          }
        >
          <p className="text-3xl font-bold text-ink">
            {formatMoney(selectedEligibility.netEarnings)}
          </p>
          <p className="mt-1 text-[12px] text-ink-muted">
            {selectedEligibility.eligibility === "Eligible"
              ? "Eligible net earnings"
              : "Net accommodation earnings"}
          </p>

          {selectedEligibility.rooms?.length ? (
            <div className="mt-5 rounded-xl border border-line px-3 py-3">
              <p className="text-[12px] font-semibold">Room-stay progress</p>
              <ul className="mt-2 space-y-2">
                {selectedEligibility.rooms.map((room) => (
                  <li
                    key={room.name}
                    className="flex items-center justify-between text-[13px]"
                  >
                    <span>{room.name}</span>
                    <FinancePill
                      tone={
                        room.status === "Checked out" ? "success" : "brand"
                      }
                    >
                      {room.status}
                    </FinancePill>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {selectedEligibility.stayDetails ? (
            <div className="mt-4 rounded-xl border border-line px-3 py-1">
              <p className="pt-2 text-[12px] font-semibold">Final stay outcome</p>
              {Object.entries(selectedEligibility.stayDetails).map(
                ([label, value]) => (
                  <FinanceDetailRow key={label} label={label} value={value} />
                ),
              )}
            </div>
          ) : null}

          {selectedEligibility.financialOutcome ? (
            <div className="mt-4 rounded-xl border border-line px-3 py-1">
              <p className="pt-2 text-[12px] font-semibold">Financial outcome</p>
              {Object.entries(selectedEligibility.financialOutcome).map(
                ([label, value]) => (
                  <FinanceDetailRow
                    key={label}
                    label={label}
                    value={
                      typeof value === "number" ? formatMoney(value) : value
                    }
                  />
                ),
              )}
            </div>
          ) : null}

          <div className="mt-4">
            <FinanceDetailRow
              label="Current eligibility"
              value={selectedEligibility.eligibility}
            />
            <FinanceDetailRow label="Payout reference" value="Not created" />
          </div>

          {selectedEligibility.info ? (
            <div className="mt-4">
              <FinanceAlert tone="info">{selectedEligibility.info}</FinanceAlert>
            </div>
          ) : null}
        </FinanceDrawer>
      ) : null}
    </FinanceShell>
  );
}
