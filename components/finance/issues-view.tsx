"use client";

import { useDeferredValue, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ChevronRight, LoaderCircle, Search } from "lucide-react";
import {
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
  FinanceStatCard,
  financeFieldClasses,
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
  financeApi,
  financeKeys,
  issueOwners,
  issueStatuses,
  type IssueOwner,
  type IssueQuery,
  type IssueStatus,
} from "@/lib/api/finance";
import { humanize } from "@/lib/api/labels";
import { useOperationReference } from "@/lib/api/use-operation";
import { toast } from "@/lib/toast/toast-store";

const PAGE_SIZE = 8;

function issueTone(status: IssueStatus | null) {
  if (status === "RESOLVED") return "success" as const;
  if (status === "ACTION_REQUIRED") return "danger" as const;
  return "warning" as const;
}

function useIssueCount(query: IssueQuery) {
  const { propertyId } = useWorkspace();
  const counted = { ...query, page: 1, pageSize: 1 };
  return useQuery({
    queryKey: financeKeys.list(propertyId, "issues", counted),
    queryFn: () => financeApi.issues(propertyId, counted),
    select: (data) => data.pagination.total,
  });
}

function CountValue({ count }: { count: ReturnType<typeof useIssueCount> }) {
  if (count.error) return <span className="text-ink-muted">—</span>;
  if (count.data === undefined) {
    return (
      <LoaderCircle
        className="size-5 animate-spin text-brand-500"
        aria-label="Loading"
      />
    );
  }
  return <>{count.data}</>;
}

export function IssuesView() {
  const { propertyId } = useWorkspace();
  const { params } = useFinancePeriod();
  const { can } = useFinanceAccess();
  const [query, setQuery] = useState("");
  const search = useDeferredValue(query.trim());
  const [owner, setOwner] = useState<IssueOwner | "">("");
  const [status, setStatus] = useState<IssueStatus | "">("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(
    params.get("issue"),
  );
  const [raiseOpen, setRaiseOpen] = useState(false);

  const actionRequired = useIssueCount({ status: "ACTION_REQUIRED" });
  const underReview = useIssueCount({ status: "UNDER_REVIEW" });
  const staycity = useIssueCount({ owner: "STAYCITY_FINANCE" });
  const resolved = useIssueCount({ status: "RESOLVED" });

  const listQuery = {
    search: search || undefined,
    owner: owner || undefined,
    status: status || undefined,
    page,
    pageSize: PAGE_SIZE,
  };
  const issues = useQuery({
    queryKey: financeKeys.list(propertyId, "issues", listQuery),
    queryFn: () => financeApi.issues(propertyId, listQuery),
  });

  const filtered = Boolean(search) || Boolean(owner) || Boolean(status);
  const clear = () => {
    setQuery("");
    setOwner("");
    setStatus("");
    setPage(1);
  };

  return (
    <FinanceShell
      title="Financial issues"
      description="Track financial exceptions, linked corrections and StayCity reviews."
      showBack={false}
      actions={
        can("finance.issue.report") ? (
          <button
            type="button"
            onClick={() => setRaiseOpen(true)}
            className={buttonClasses({
              size: "sm",
              className: "h-10 px-4 text-[13px]",
            })}
          >
            Raise an issue
          </button>
        ) : undefined
      }
    >
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <FinanceStatCard
          label="Property action"
          value={<CountValue count={actionRequired} />}
          detail="Action required"
          tone="bg-danger"
        />
        <FinanceStatCard
          label="Under review"
          value={<CountValue count={underReview} />}
          detail="Not yet resolved"
          tone="bg-amber-500"
        />
        <FinanceStatCard
          label="StayCity review"
          value={<CountValue count={staycity} />}
          detail="Owned by StayCity Finance"
          tone="bg-purple-500"
        />
        <FinanceStatCard
          label="Resolved"
          value={<CountValue count={resolved} />}
          detail="Closed issues"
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
            value={owner}
            onChange={(event) => {
              setOwner(event.target.value as IssueOwner | "");
              setPage(1);
            }}
            className={financeSelectClasses}
            aria-label="Responsible team"
          >
            <option value="">All teams</option>
            {issueOwners.map((item) => (
              <option key={item} value={item}>
                {humanize(item)}
              </option>
            ))}
          </select>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as IssueStatus | "");
              setPage(1);
            }}
            className={financeSelectClasses}
            aria-label="Status"
          >
            <option value="">All statuses</option>
            {issueStatuses.map((item) => (
              <option key={item} value={item}>
                {humanize(item)}
              </option>
            ))}
          </select>
        </div>

        {!issues.data ? (
          <FinanceQueryState query={issues} />
        ) : issues.data.items.length === 0 ? (
          <FinanceListEmpty
            filtered={filtered}
            title="No issues match your search"
            emptyTitle="No financial issues"
            emptyDescription="Nothing needs attention right now."
            onClear={clear}
          />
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
                  {issues.data.items.map((row) => (
                    <tr key={row.id} className="border-t border-line">
                      <td className="px-4 py-3 font-semibold">
                        {row.reference || "—"}
                      </td>
                      <td className="px-4 py-3">
                        {row.type ? humanize(row.type) : (row.summary ?? "—")}
                      </td>
                      <td className="px-4 py-3">
                        {row.linkedReference ?? row.reservationReference ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        <FinanceMoney
                          amount={row.amount}
                          currency={row.currency}
                          tone={(row.amount ?? 0) < 0 ? "danger" : "default"}
                        />
                      </td>
                      <td className="px-4 py-3">
                        {row.owner ? humanize(row.owner) : "—"}
                      </td>
                      <td className="px-4 py-3">
                        {row.status ? (
                          <FinancePill tone={issueTone(row.status)}>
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
                {pageLabel(issues.data.pagination, issues.data.items.length)}
              </p>
              <Pagination
                page={issues.data.pagination.page}
                pageCount={Math.max(1, issues.data.pagination.totalPages)}
                onChange={setPage}
              />
            </div>
          </>
        )}
      </section>

      {selectedId ? (
        <IssueDrawer issueId={selectedId} onClose={() => setSelectedId(null)} />
      ) : null}

      {raiseOpen ? (
        <RaiseIssueModal
          onClose={() => setRaiseOpen(false)}
          onRaised={(id) => {
            setRaiseOpen(false);
            if (id) setSelectedId(id);
          }}
        />
      ) : null}
    </FinanceShell>
  );
}

function IssueDrawer({
  issueId,
  onClose,
}: {
  issueId: string;
  onClose: () => void;
}) {
  const { propertyId, routeKey, can } = useWorkspace();
  const invalidate = useInvalidateFinance();
  const detail = useQuery({
    queryKey: financeKeys.detail(propertyId, "issues", issueId),
    queryFn: () => financeApi.issue(propertyId, issueId),
  });
  const [note, setNote] = useState("");
  const addNote = useMutation({
    mutationFn: () => financeApi.addIssueNote(propertyId, issueId, note.trim()),
    onSuccess: () => {
      setNote("");
      void invalidate();
      toast({
        title: "Note added",
        description: "Your note was added to the issue.",
      });
    },
  });
  const issue = detail.data;
  const currency = issue?.currency ?? "NGN";

  return (
    <FinanceDrawer
      title="Financial issue details"
      subtitle={
        issue
          ? [issue.reference, issue.type ? humanize(issue.type) : null]
              .filter(Boolean)
              .join(" · ")
          : undefined
      }
      badge={
        issue?.status ? (
          <FinancePill tone={issueTone(issue.status)}>
            {humanize(issue.status)}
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
          {issue?.reservationId && can("reservations.read") ? (
            <Link
              href={`/properties/${routeKey}/reservations/${issue.reservationId}`}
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
      {!issue ? (
        <FinanceQueryState query={detail} />
      ) : (
        <>
          <p className="text-3xl font-bold text-ink">
            {formatMoney(issue.amount, currency)}
          </p>
          <p className="mt-1 text-[12px] text-ink-muted">Affected amount</p>

          {issue.summary ? (
            <p className="mt-4 text-[14px] font-semibold text-ink">
              {issue.summary}
            </p>
          ) : null}
          {issue.detail ? (
            <p className="mt-1 text-[13px] text-ink">{issue.detail}</p>
          ) : null}

          <div className="mt-5 rounded-xl border border-line px-3 py-1">
            <p className="pt-2 text-[12px] font-semibold">Issue information</p>
            <FinanceDetailRow
              label="Detected"
              value={formatFinanceDateTime(issue.detectedAt)}
            />
            <FinanceDetailRow
              label="Responsible team"
              value={issue.owner ? humanize(issue.owner) : "—"}
            />
            <FinanceDetailRow
              label="Linked record"
              value={issue.linkedReference ?? "—"}
            />
            {issue.reservationReference ? (
              <FinanceDetailRow
                label="Reservation"
                value={issue.reservationReference}
              />
            ) : null}
            {issue.blocksSettlement ? (
              <FinanceDetailRow
                label="Settlement"
                value={<FinancePill tone="warning">Payout held</FinancePill>}
              />
            ) : null}
          </div>

          {issue.safeReason || issue.nextAction ? (
            <div className="mt-4">
              <FinanceAlert
                tone={
                  issue.status === "ACTION_REQUIRED"
                    ? "warning"
                    : issue.status === "RESOLVED"
                      ? "success"
                      : "info"
                }
                title={issue.nextAction ? "Next action" : undefined}
              >
                {[issue.safeReason, issue.nextAction].filter(Boolean).join(" ")}
              </FinanceAlert>
            </div>
          ) : null}

          {issue.notes.length > 0 ? (
            <div className="mt-5">
              <p className="mb-2 text-[12px] font-semibold">Notes</p>
              <ul className="space-y-3">
                {issue.notes.map((item) => (
                  <li key={item.id} className="text-[13px]">
                    <p className="text-ink">{item.note}</p>
                    <p className="text-[12px] text-ink-muted">
                      {[item.authorName, formatFinanceDateTime(item.createdAt)]
                        .filter((part) => part && part !== "—")
                        .join(" · ")}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {issue.status !== "RESOLVED" && can("finance.issue.report") ? (
            <div className="mt-5 space-y-2">
              <label className="block">
                <span className={financeLabelClasses}>Add a note</span>
                <textarea
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  rows={2}
                  className="w-full rounded-lg border border-line px-3 py-2 text-[13px] outline-none focus:border-brand-500"
                />
              </label>
              <FormAlert error={addNote.error} />
              <div className="flex justify-end">
                <ModalButton
                  disabled={!note.trim()}
                  pending={addNote.isPending}
                  onClick={() => addNote.mutate()}
                >
                  Add note
                </ModalButton>
              </div>
            </div>
          ) : null}

          <FinanceActivityList title="Review history" items={issue.history} />
        </>
      )}
    </FinanceDrawer>
  );
}

function RaiseIssueModal({
  onClose,
  onRaised,
}: {
  onClose: () => void;
  onRaised: (id: string) => void;
}) {
  const { propertyId } = useWorkspace();
  const invalidate = useInvalidateFinance();
  const op = useOperationReference("OP-ISS");
  const [summary, setSummary] = useState("");
  const [detail, setDetail] = useState("");
  const [amount, setAmount] = useState("");
  const [linked, setLinked] = useState("");
  const raise = useMutation({
    mutationFn: () =>
      financeApi.raiseIssue(propertyId, {
        summary: summary.trim(),
        detail: detail.trim(),
        affectedAmount: amount === "" ? undefined : Number(amount),
        linkedReference: linked.trim() || undefined,
        operationReference: op.current(),
      }),
    onSuccess: (data) => {
      op.settle();
      void invalidate();
      toast({ title: "Issue raised" });
      onRaised(data.id);
    },
    onError: (error) => op.settle(error),
  });

  return (
    <Modal
      onClose={onClose}
      title="Raise an issue"
      description="Report a financial problem to the team responsible for it."
      size="lg"
      busy={raise.isPending}
    >
      <div className="space-y-3.5">
        <label className="block">
          <span className={financeLabelClasses}>Summary *</span>
          <input
            value={summary}
            required
            onChange={(event) => setSummary(event.target.value)}
            className={financeFieldClasses}
          />
          <FieldError
            id="issue-summary"
            message={fieldError(raise.error, "summary")}
          />
        </label>
        <label className="block">
          <span className={financeLabelClasses}>Detail *</span>
          <textarea
            value={detail}
            required
            onChange={(event) => setDetail(event.target.value)}
            rows={3}
            className="w-full rounded-lg border border-line px-3 py-2 text-[13px] outline-none focus:border-brand-500"
          />
          <FieldError
            id="issue-detail"
            message={fieldError(raise.error, "detail")}
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className={financeLabelClasses}>Affected amount</span>
            <input
              type="number"
              min={0}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              className={financeFieldClasses}
            />
          </label>
          <label className="block">
            <span className={financeLabelClasses}>Linked reference</span>
            <input
              value={linked}
              onChange={(event) => setLinked(event.target.value)}
              placeholder="Payment, refund or payout reference"
              className={financeFieldClasses}
            />
          </label>
        </div>
        <FormAlert error={raise.error} />
        <div className="flex justify-end gap-2 pt-1">
          <ModalButton tone="secondary" onClick={onClose}>
            Cancel
          </ModalButton>
          <ModalButton
            disabled={!summary.trim() || !detail.trim()}
            pending={raise.isPending}
            onClick={() => raise.mutate()}
          >
            Raise issue
          </ModalButton>
        </div>
      </div>
    </Modal>
  );
}
