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
  commissionSummary,
  formatMoney,
  getCommissions,
  type CommissionStatus,
} from "@/lib/data/finance";

const PAGE_SIZE = 8;

function commissionTone(status: CommissionStatus) {
  if (status === "Applied") return "success" as const;
  if (status === "Reversed") return "purple" as const;
  return "brand" as const;
}

export function CommissionView({ propertyId }: { propertyId: string }) {
  const rows = useMemo(() => getCommissions(propertyId), [propertyId]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | CommissionStatus>("all");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const summary = useMemo(() => commissionSummary(rows), [rows]);
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return rows.filter((row) => {
      const matchesStatus = status === "all" || row.status === status;
      const matchesQuery =
        !term ||
        row.id.toLowerCase().includes(term) ||
        row.reservation.toLowerCase().includes(term) ||
        row.guest.toLowerCase().includes(term);
      return matchesStatus && matchesQuery;
    });
  }, [query, rows, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  const selected = rows.find((row) => row.id === selectedId) ?? null;

  return (
    <FinanceShell
      propertyId={propertyId}
      title="Commission"
      description="Track Marketplace accommodation commission and linked reversals."
      actions={
        <select className="h-10 rounded-lg border border-line px-3 text-[13px]">
          <option>Last 30 days</option>
        </select>
      }
    >
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <FinanceStatCard
          label="Commission applied"
          value={<FinanceMoney amount={summary.applied} />}
          detail="Marketplace accommodation"
        />
        <FinanceStatCard
          label="Commission reversed"
          value={<FinanceMoney amount={summary.reversed} />}
          detail="Linked cancellations / adjustments"
        />
        <FinanceStatCard
          label="Net commission"
          value={<FinanceMoney amount={summary.net} />}
          detail="Applied minus reversed"
        />
        <FinanceStatCard
          label="Current standard rate"
          value={`${summary.rate}%`}
          detail="Marketplace accommodation only"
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
              placeholder="Search reservation or commission ID"
              className="h-10 w-full rounded-lg border border-line pr-3 pl-9 text-[13px] outline-none focus:border-brand-500"
            />
          </label>
          <select className="h-10 rounded-lg border border-line px-3 text-[13px]">
            <option>Marketplace</option>
          </select>
          <select
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as "all" | CommissionStatus)
            }
            className="h-10 rounded-lg border border-line px-3 text-[13px]"
          >
            <option value="all">All statuses</option>
            <option value="Applied">Applied</option>
            <option value="Reversed">Reversed</option>
            <option value="Part reversed">Part reversed</option>
          </select>
        </div>

        {pageItems.length === 0 ? (
          <FinanceEmptyState
            title="No commission records match"
            description="Try another keyword or status filter."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-[13px]">
                <thead className="bg-canvas text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
                  <tr>
                    <th className="px-4 py-3">Commission ID</th>
                    <th className="px-4 py-3">Reservation</th>
                    <th className="px-4 py-3">Guest</th>
                    <th className="px-4 py-3">Accommodation</th>
                    <th className="px-4 py-3">Rate</th>
                    <th className="px-4 py-3">Applied</th>
                    <th className="px-4 py-3">Reversed</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((row) => (
                    <tr key={row.id} className="border-t border-line">
                      <td className="px-4 py-3 font-semibold">{row.id}</td>
                      <td className="px-4 py-3">{row.reservation}</td>
                      <td className="px-4 py-3">{row.guest}</td>
                      <td className="px-4 py-3">
                        <FinanceMoney amount={row.accommodation} />
                      </td>
                      <td className="px-4 py-3">{row.rate}%</td>
                      <td className="px-4 py-3">
                        <FinanceMoney amount={row.applied} />
                      </td>
                      <td className="px-4 py-3">
                        <FinanceMoney amount={row.reversed} />
                      </td>
                      <td className="px-4 py-3">
                        <FinancePill tone={commissionTone(row.status)}>
                          {row.status}
                        </FinancePill>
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
        <FinanceDrawer
          title="Commission details"
          subtitle={`${selected.id} · ${selected.reservation}`}
          badge={
            <FinancePill tone={commissionTone(selected.status)}>
              {selected.status}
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
              <a
                href={`/properties/${propertyId}/reservations/${selected.reservation}`}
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
            {formatMoney(selected.applied)}
          </p>
          <p className="mt-1 text-[12px] text-ink-muted">
            Commission amount · Booked rate {selected.rate}%
          </p>

          <div className="mt-5 rounded-xl border border-line px-3 py-1">
            <p className="pt-2 text-[12px] font-semibold">Accommodation price</p>
            <FinanceDetailRow
              label="Original accommodation"
              value={formatMoney(selected.accommodation)}
            />
            <FinanceDetailRow
              label="Property-funded discount"
              value={formatMoney(-(selected.discount ?? 0))}
            />
            <FinanceDetailRow
              label="Final accommodation value"
              value={formatMoney(
                selected.finalAccommodation ?? selected.accommodation,
              )}
            />
          </div>

          <div className="mt-4 rounded-xl border border-line px-3 py-1">
            <p className="pt-2 text-[12px] font-semibold">
              Commission calculation
            </p>
            <FinanceDetailRow
              label="Booked commission rate"
              value={`${selected.rate}%`}
            />
            <FinanceDetailRow
              label="StayCity commission"
              value={formatMoney(selected.applied)}
            />
            <FinanceDetailRow
              label="Net accommodation earnings"
              value={formatMoney(
                selected.netEarnings ??
                  (selected.finalAccommodation ?? selected.accommodation) -
                    selected.applied,
              )}
            />
          </div>

          <div className="mt-4">
            <FinanceAlert tone="info">
              Commission applies to accommodation. Taxes and refundable security
              deposits are excluded. Other authorized amounts are separately
              classified. This is not the final payout total.
            </FinanceAlert>
          </div>
        </FinanceDrawer>
      ) : null}
    </FinanceShell>
  );
}
