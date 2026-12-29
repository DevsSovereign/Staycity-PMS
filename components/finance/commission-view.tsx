"use client";

import { useDeferredValue, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Search } from "lucide-react";
import {
  formatFinanceDate,
  formatMoney,
  pageLabel,
  useFinanceAccess,
  useFinancePeriod,
} from "@/components/finance/finance-data";
import { FinanceShell } from "@/components/finance/finance-shell";
import {
  FinanceAlert,
  FinanceDetailRow,
  FinanceDrawer,
  FinanceListEmpty,
  FinanceMoney,
  FinancePeriodPicker,
  FinancePill,
  FinanceQueryState,
  FinanceStatCard,
  financeSelectClasses,
} from "@/components/finance/finance-ui";
import { Pagination } from "@/components/reservations/pagination";
import { buttonClasses } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import {
  commissionStatuses,
  financeApi,
  financeKeys,
  type CommissionStatus,
} from "@/lib/api/finance";
import { humanize } from "@/lib/api/labels";

const PAGE_SIZE = 8;

function commissionTone(status: CommissionStatus | null) {
  if (status === "APPLIED") return "success" as const;
  if (status === "REVERSED") return "purple" as const;
  return "brand" as const;
}

function percent(value: number | null) {
  return value === null ? "—" : `${value}%`;
}

export function CommissionView() {
  const { propertyId } = useWorkspace();
  const { period, params } = useFinancePeriod();
  const { overview } = useFinanceAccess();
  const [query, setQuery] = useState("");
  const search = useDeferredValue(query.trim());
  const [status, setStatus] = useState<CommissionStatus | "">("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(
    params.get("commission"),
  );

  const listQuery = {
    ...period,
    search: search || undefined,
    status: status || undefined,
    page,
    pageSize: PAGE_SIZE,
  };
  const commission = useQuery({
    queryKey: financeKeys.list(propertyId, "commission", listQuery),
    queryFn: () => financeApi.commission(propertyId, listQuery),
  });

  const currency = overview.data?.property.currency ?? "NGN";
  const filtered = Boolean(search) || Boolean(status);

  return (
    <FinanceShell
      title="Commission"
      description="Track Marketplace accommodation commission and linked reversals."
      actions={<FinancePeriodPicker />}
    >
      {overview.error ? (
        <FormAlert error={overview.error} />
      ) : overview.data ? (
        <section className="grid gap-3 sm:grid-cols-2">
          <FinanceStatCard
            label="Commission applied"
            value={
              <FinanceMoney
                amount={overview.data.commission.applied}
                currency={currency}
              />
            }
            detail="Selected period · Marketplace accommodation"
          />
          <FinanceStatCard
            label="Commission reversed"
            value={
              <FinanceMoney
                amount={overview.data.commission.reversed}
                currency={currency}
              />
            }
            detail="Selected period · linked cancellations / adjustments"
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
              placeholder="Search reservation or commission ID"
              className="h-10 w-full rounded-lg border border-line pr-3 pl-9 text-[13px] outline-none focus:border-brand-500"
            />
          </label>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as CommissionStatus | "");
              setPage(1);
            }}
            className={financeSelectClasses}
            aria-label="Status"
          >
            <option value="">All statuses</option>
            {commissionStatuses.map((item) => (
              <option key={item} value={item}>
                {humanize(item)}
              </option>
            ))}
          </select>
        </div>

        {!commission.data ? (
          <FinanceQueryState query={commission} />
        ) : commission.data.items.length === 0 ? (
          <FinanceListEmpty
            filtered={filtered}
            title="No commission records match"
            emptyTitle="No commission in this period"
            onClear={() => {
              setQuery("");
              setStatus("");
              setPage(1);
            }}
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
                  {commission.data.items.map((row) => (
                    <tr key={row.id} className="border-t border-line">
                      <td className="px-4 py-3 font-semibold">
                        {row.reference || "—"}
                      </td>
                      <td className="px-4 py-3">
                        {row.reservationReference ?? "—"}
                      </td>
                      <td className="px-4 py-3">{row.guestName ?? "—"}</td>
                      <td className="px-4 py-3">
                        <FinanceMoney
                          amount={row.accommodation}
                          currency={row.currency}
                        />
                      </td>
                      <td className="px-4 py-3">{percent(row.rate)}</td>
                      <td className="px-4 py-3">
                        <FinanceMoney
                          amount={row.applied}
                          currency={row.currency}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <FinanceMoney
                          amount={row.reversed}
                          currency={row.currency}
                        />
                      </td>
                      <td className="px-4 py-3">
                        {row.status ? (
                          <FinancePill tone={commissionTone(row.status)}>
                            {humanize(row.status)}
                          </FinancePill>
                        ) : (
                          "—"
                        )}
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
                  commission.data.pagination,
                  commission.data.items.length,
                )}
              </p>
              <Pagination
                page={commission.data.pagination.page}
                pageCount={Math.max(1, commission.data.pagination.totalPages)}
                onChange={setPage}
              />
            </div>
          </>
        )}
      </section>

      {selectedId ? (
        <CommissionDrawer
          commissionId={selectedId}
          onClose={() => setSelectedId(null)}
        />
      ) : null}
    </FinanceShell>
  );
}

function CommissionDrawer({
  commissionId,
  onClose,
}: {
  commissionId: string;
  onClose: () => void;
}) {
  const { propertyId, routeKey, can } = useWorkspace();
  const detail = useQuery({
    queryKey: financeKeys.detail(propertyId, "commission", commissionId),
    queryFn: () => financeApi.commissionRecord(propertyId, commissionId),
  });
  const record = detail.data;
  const currency = record?.currency ?? "NGN";

  return (
    <FinanceDrawer
      title="Commission details"
      subtitle={
        record
          ? [record.reference, record.reservationReference]
              .filter(Boolean)
              .join(" · ")
          : undefined
      }
      badge={
        record?.status ? (
          <FinancePill tone={commissionTone(record.status)}>
            {humanize(record.status)}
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
          {record?.reservationId && can("reservations.read") ? (
            <Link
              href={`/properties/${routeKey}/reservations/${record.reservationId}`}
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
            {formatMoney(record.applied, currency)}
          </p>
          <p className="mt-1 text-[12px] text-ink-muted">
            Commission amount · Booked rate {percent(record.rate)}
            {record.appliedAt
              ? ` · ${formatFinanceDate(record.appliedAt)}`
              : ""}
          </p>

          <div className="mt-5 rounded-xl border border-line px-3 py-1">
            <p className="pt-2 text-[12px] font-semibold">
              Accommodation price
            </p>
            <FinanceDetailRow
              label="Original accommodation"
              value={formatMoney(record.accommodation, currency)}
            />
            {record.discount !== null ? (
              <FinanceDetailRow
                label="Property-funded discount"
                value={formatMoney(record.discount, currency)}
              />
            ) : null}
            {record.finalAccommodation !== null ? (
              <FinanceDetailRow
                label="Final accommodation value"
                value={formatMoney(record.finalAccommodation, currency)}
              />
            ) : null}
          </div>

          <div className="mt-4 rounded-xl border border-line px-3 py-1">
            <p className="pt-2 text-[12px] font-semibold">
              Commission calculation
            </p>
            <FinanceDetailRow
              label="Booked commission rate"
              value={percent(record.rate)}
            />
            <FinanceDetailRow
              label="StayCity commission"
              value={formatMoney(record.applied, currency)}
            />
            {record.reversed !== null ? (
              <FinanceDetailRow
                label="Reversed"
                value={formatMoney(record.reversed, currency)}
              />
            ) : null}
            {record.netEarnings !== null ? (
              <FinanceDetailRow
                label="Net accommodation earnings"
                value={formatMoney(record.netEarnings, currency)}
              />
            ) : null}
          </div>

          {record.note ? (
            <div className="mt-4">
              <FinanceAlert tone="info">{record.note}</FinanceAlert>
            </div>
          ) : null}
        </>
      )}
    </FinanceDrawer>
  );
}
