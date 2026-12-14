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
  formatFinanceDateTime,
  formatMoney,
  getFinancialIssues,
  issuesSummary,
  type IssueStatus,
  type IssueType,
} from "@/lib/data/finance";

const PAGE_SIZE = 8;

function issueTone(status: IssueStatus) {
  if (status === "Resolved") return "success" as const;
  if (status === "Action required") return "danger" as const;
  return "warning" as const;
}

export function IssuesView({
  propertyId,
  initialIssueId = null,
}: {
  propertyId: string;
  initialIssueId?: string | null;
}) {
  const rows = useMemo(() => getFinancialIssues(propertyId), [propertyId]);
  const [query, setQuery] = useState("");
  const [type, setType] = useState<"all" | IssueType>("all");
  const [status, setStatus] = useState<"all" | IssueStatus>("all");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialIssueId,
  );

  const summary = useMemo(() => issuesSummary(rows), [rows]);
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return rows.filter((row) => {
      const matchesType = type === "all" || row.type === type;
      const matchesStatus = status === "all" || row.status === status;
      const matchesQuery =
        !term ||
        row.id.toLowerCase().includes(term) ||
        row.linkedRecord.toLowerCase().includes(term) ||
        row.type.toLowerCase().includes(term);
      return matchesType && matchesStatus && matchesQuery;
    });
  }, [query, rows, status, type]);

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
      title="Financial issues"
      description="Track financial exceptions, linked corrections and StayCity reviews."
      showBack={false}
      actions={
        <select className="h-10 rounded-lg border border-line bg-surface px-3 text-[13px] shadow-sm">
          <option>Last 30 days</option>
        </select>
      }
    >
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <FinanceStatCard
          label="Open issues"
          value={summary.open}
          detail="Not yet resolved"
          tone="bg-amber-500"
        />
        <FinanceStatCard
          label="Property action"
          value={summary.propertyAction}
          detail="Needs property management"
          tone="bg-danger"
        />
        <FinanceStatCard
          label="StayCity review"
          value={summary.staycityReview}
          detail="Central finance handling"
          tone="bg-purple-500"
        />
        <FinanceStatCard
          label="Resolved"
          value={summary.resolved}
          detail="Closed in current list"
          tone="bg-success"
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
              placeholder="Search issue or financial reference"
              className="h-10 w-full rounded-lg border border-line pr-3 pl-9 text-[13px] outline-none focus:border-brand-500"
            />
          </label>
          <select
            value={type}
            onChange={(event) =>
              setType(event.target.value as "all" | IssueType)
            }
            className="h-10 rounded-lg border border-line px-3 text-[13px]"
          >
            <option value="all">All types</option>
            <option value="Payment / booking mismatch">
              Payment / booking mismatch
            </option>
            <option value="Payout destination held">
              Payout destination held
            </option>
            <option value="High-value refund">High-value refund</option>
            <option value="Payout transfer failed">Payout transfer failed</option>
            <option value="Receipt correction reported">
              Receipt correction reported
            </option>
            <option value="Central financial adjustment">
              Central financial adjustment
            </option>
          </select>
          <select
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as "all" | IssueStatus)
            }
            className="h-10 rounded-lg border border-line px-3 text-[13px]"
          >
            <option value="all">All statuses</option>
            <option value="Under review">Under review</option>
            <option value="Action required">Action required</option>
            <option value="Resolved">Resolved</option>
          </select>
        </div>

        {pageItems.length === 0 ? (
          <FinanceEmptyState
            title="No issues match your search"
            description="Try another keyword or clear filters to see other financial issues."
          >
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setType("all");
                setStatus("all");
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
                    <th className="px-4 py-3">Issue reference</th>
                    <th className="px-4 py-3">Issue type</th>
                    <th className="px-4 py-3">Linked record</th>
                    <th className="px-4 py-3">Affected amount</th>
                    <th className="px-4 py-3">Responsible team</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((row) => (
                    <tr key={row.id} className="border-t border-line">
                      <td className="px-4 py-3 font-semibold">{row.id}</td>
                      <td className="px-4 py-3">{row.type}</td>
                      <td className="px-4 py-3">{row.linkedRecord}</td>
                      <td className="px-4 py-3">
                        <FinanceMoney
                          amount={row.amount}
                          tone={row.amount < 0 ? "danger" : "default"}
                        />
                      </td>
                      <td className="px-4 py-3">{row.responsible}</td>
                      <td className="px-4 py-3">
                        <FinancePill tone={issueTone(row.status)}>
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
          title="Financial issue details"
          subtitle={`${selected.id} · ${selected.type}`}
          badge={
            <FinancePill tone={issueTone(selected.status)}>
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
              {selected.primaryActionHref ? (
                <a
                  href={`/properties/${propertyId}/finance/${selected.primaryActionHref}`}
                  className={buttonClasses({
                    size: "sm",
                    className: "h-10 px-4 text-[13px]",
                  })}
                >
                  {selected.primaryActionLabel ?? "View linked record"}
                </a>
              ) : null}
            </>
          }
        >
          <p className="text-3xl font-bold text-ink">
            {formatMoney(selected.amount)}
          </p>
          <p className="mt-1 text-[12px] text-ink-muted">
            {selected.status === "Action required"
              ? "Reported discrepancy"
              : selected.status === "Resolved"
                ? "Linked adjustment"
                : "Affected amount"}
          </p>

          <div className="mt-5 rounded-xl border border-line px-3 py-1">
            <p className="pt-2 text-[12px] font-semibold">Issue information</p>
            <FinanceDetailRow
              label="Detected"
              value={formatFinanceDateTime(selected.detected)}
            />
            <FinanceDetailRow
              label="Responsible team"
              value={selected.responsible}
            />
            <FinanceDetailRow
              label="Linked record"
              value={selected.linkedRecord}
            />
            {selected.providerOutcome ? (
              <FinanceDetailRow
                label="Provider outcome"
                value={selected.providerOutcome}
              />
            ) : null}
            {selected.reservation ? (
              <FinanceDetailRow
                label="Reservation"
                value={selected.reservation}
              />
            ) : null}
            {selected.reason ? (
              <FinanceDetailRow label="Reason" value={selected.reason} />
            ) : null}
          </div>

          {selected.impact ? (
            <div className="mt-4 rounded-xl border border-line px-3 py-1">
              <p className="pt-2 text-[12px] font-semibold">Financial impact</p>
              {Object.entries(selected.impact).map(([label, value]) => (
                <FinanceDetailRow
                  key={label}
                  label={label}
                  value={typeof value === "number" ? formatMoney(value) : value}
                />
              ))}
            </div>
          ) : null}

          {selected.detail ? (
            <div className="mt-4">
              <FinanceAlert
                tone={
                  selected.status === "Action required" ||
                  selected.type === "High-value refund"
                    ? "warning"
                    : selected.status === "Resolved"
                      ? "success"
                      : "info"
                }
                title={
                  selected.status === "Action required"
                    ? "Management action required"
                    : selected.type === "High-value refund"
                      ? "Central Finance review required"
                      : selected.status === "Resolved"
                        ? "Original records retained"
                        : undefined
                }
              >
                {selected.detail}
              </FinanceAlert>
            </div>
          ) : null}

          {selected.activities.length > 0 ? (
            <div className="mt-5">
              <p className="mb-3 text-[12px] font-semibold">Review history</p>
              <ul className="relative space-y-4 pl-4">
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 bottom-1.5 left-[5px] w-px bg-brand-100"
                />
                {selected.activities.map((item, index) => (
                  <li key={item.id} className="relative">
                    <span
                      className={`absolute top-1.5 -left-4 size-2.5 rounded-full ${
                        index === selected.activities.length - 1
                          ? "border-2 border-brand-600 bg-surface"
                          : "bg-brand-600"
                      }`}
                    />
                    <p className="text-[13px] font-semibold text-ink">
                      {item.label}
                    </p>
                    <p className="mt-0.5 text-[12px] text-ink-muted">
                      {item.meta}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </FinanceDrawer>
      ) : null}
    </FinanceShell>
  );
}
