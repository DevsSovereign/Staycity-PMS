"use client";

import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { FileText, Wallet, type LucideIcon } from "lucide-react";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { LoadError } from "@/components/ui/load-error";
import { Menu } from "@/components/ui/menu";
import { Paged } from "@/components/ui/paged";
import { PageSpinner } from "@/components/ui/page-spinner";
import type { StayDetails } from "@/lib/api/front-desk";
import { guestRequestKeys, guestRequestsApi } from "@/lib/api/guests";
import { humanize } from "@/lib/api/labels";
import {
  reservationKeys,
  reservationsApi,
  type LedgerEntry,
  type TimelineItem,
} from "@/lib/api/reservations";
import { money, stamp, stampFull } from "@/lib/front-desk/format";
import { useStay } from "@/lib/front-desk/queries";
import { cn } from "@/lib/utils/cn";
import {
  ArrowButton,
  ArrowLink,
  Breadcrumb,
  DeskDialog,
  Pagination,
  SearchField,
  deskHrefs,
  focusRing,
  primaryAction,
  textLink,
} from "./front-desk-parts";
import {
  PaymentDetailsModal,
  RecordRequestModal,
  RequestDetailsModal,
  requestRow,
  stayLineOf,
  type RequestRow,
} from "./stay-modals";
import { Facts, RequestPill, TinyPill } from "./stay-parts";

function ScopeBanner({
  icon: Icon,
  title,
  text,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
}) {
  return (
    <div className="mt-5 flex items-center gap-3 rounded-lg bg-[#eaf2fb] px-4 py-3">
      <Icon
        className="size-5 shrink-0 text-brand-500"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <div className="min-w-0">
        <p className="text-[13px] font-semibold text-brand-600">{title}</p>
        <p className="text-xs text-ink-muted">{text}</p>
      </div>
    </div>
  );
}

function SimpleFilter({
  title,
  label,
  all,
  options,
  value,
  onChange,
}: {
  title: string;
  label: string;
  all: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  return (
    <Menu
      align="end"
      panelRole="dialog"
      triggerLabel="Filters"
      triggerClassName={(open) =>
        cn(
          "inline-flex h-10 items-center rounded-lg border px-5 text-[13px] font-semibold whitespace-nowrap transition-colors",
          open || value
            ? "border-brand-500 bg-surface text-brand-600"
            : "border-line bg-surface text-ink hover:border-line-strong",
          focusRing,
        )
      }
      trigger={
        <span onClick={() => setDraft(value)}>
          {value ? "Filters (1)" : "Filters"}
        </span>
      }
      panelClassName="mt-1 w-[280px] p-4"
    >
      {(close) => (
        <div>
          <p className="text-[15px] font-bold text-ink">{title}</p>
          <label
            htmlFor="record-filter"
            className="mt-3 mb-1.5 block text-xs font-semibold text-ink"
          >
            {label}
          </label>
          <select
            id="record-filter"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-xs text-ink outline-none focus:border-brand-500"
          >
            <option value="">{all}</option>
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <div className="mt-5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setDraft("");
                onChange("");
                close();
              }}
              className={cn(textLink, "px-3")}
            >
              Reset filters
            </button>
            <button
              type="button"
              onClick={() => {
                onChange(draft);
                close();
              }}
              className={cn(primaryAction, "h-9")}
            >
              Apply filters
            </button>
          </div>
        </div>
      )}
    </Menu>
  );
}

function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[680px] border-collapse text-left text-[13px]">
        <thead>
          <tr className="bg-[#eef1f5] text-xs text-ink-muted">
            {head.map((label, index) => (
              <th
                key={label}
                scope="col"
                className={cn(
                  "px-3 py-2.5 font-medium whitespace-nowrap",
                  index === 0 && "rounded-l-md",
                  index === head.length - 1 && "rounded-r-md",
                )}
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="py-8 text-center text-[13px] text-ink-muted">{children}</p>
  );
}

function useWord() {
  const { property } = useWorkspace();
  return property.propertyKind === "SHORTLET" ? "Unit" : "Room";
}

function WithStay({
  stayId,
  header,
  children,
}: {
  stayId: string;
  header: ReactNode;
  children: (stay: StayDetails) => ReactNode;
}) {
  const query = useStay(stayId);
  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-28 sm:px-6">
      {header}
      {query.error && !query.data ? (
        <section className="mt-5 rounded-xl border border-line bg-surface">
          <LoadError
            error={query.error}
            onRetry={() => query.refetch()}
            retrying={query.isFetching}
          />
        </section>
      ) : !query.data ? (
        <PageSpinner />
      ) : (
        children(query.data)
      )}
    </div>
  );
}

export function GuestRequestsPage({ stayId }: { stayId: string }) {
  const { routeKey, can } = useWorkspace();
  const hrefs = deskHrefs(routeKey);
  const stay = useStay(stayId);
  const [recording, setRecording] = useState(false);
  const canRecord =
    can("guestservice.write") &&
    Boolean(stay.data) &&
    stay.data?.status !== "CHECKED_OUT";
  const header = (
    <>
      <Breadcrumb
        items={[
          {
            label: "Guest Services",
            href: can("guestservice.read") ? hrefs.guestServices : undefined,
          },
          { label: "Requests" },
        ]}
      />
      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[28px] leading-tight font-bold text-ink">
            Guest requests
          </h1>
          <p className="mt-1 text-[13px] text-ink-muted">
            View and manage requests for the selected stay.
          </p>
        </div>
        {canRecord ? (
          <button
            type="button"
            onClick={() => setRecording(true)}
            className={primaryAction}
          >
            Record request
          </button>
        ) : null}
      </div>
    </>
  );
  return (
    <WithStay stayId={stayId} header={header}>
      {(data) => (
        <RequestsView
          stay={data}
          recording={recording}
          onRecordingChange={setRecording}
        />
      )}
    </WithStay>
  );
}

function RequestsView({
  stay,
  recording,
  onRecordingChange,
}: {
  stay: StayDetails;
  recording: boolean;
  onRecordingChange: (value: boolean) => void;
}) {
  const { propertyId, routeKey } = useWorkspace();
  const hrefs = deskHrefs(routeKey);
  const Word = useWord();
  const query = { reservationId: stay.reservation.id, pageSize: 100 };
  const list = useQuery({
    queryKey: guestRequestKeys.list(propertyId, query),
    queryFn: () => guestRequestsApi.list(propertyId, query),
  });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [viewing, setViewing] = useState<RequestRow | null>(null);
  const all = (list.data?.items ?? []).map(requestRow);
  const statuses = [...new Set(all.map((item) => item.status))].filter(Boolean);
  const term = search.trim().toLowerCase();
  const rows = all.filter((request) => {
    if (
      term &&
      ![request.reference, request.subject, request.team, request.category]
        .join(" ")
        .toLowerCase()
        .includes(term)
    )
      return false;
    if (status && request.status !== status) return false;
    return true;
  });
  return (
    <>
      <ScopeBanner
        icon={FileText}
        title={`${stay.reservation.leadGuestName} · ${stay.reservation.reference}${stay.room ? ` · ${Word} ${stay.room.identifier}` : ""}`}
        text="Filtered to this reservation · Same shared guest request records"
      />
      <section className="mt-4 flex min-w-0 flex-col rounded-xl border border-line bg-surface px-4 py-4 sm:px-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-ink">Guest requests</h2>
          <ArrowLink href={hrefs.stay(stay.stayId)} className="text-xs">
            Back to stay
          </ArrowLink>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <SearchField
            value={search}
            onChange={setSearch}
            placeholder="Search requests"
          />
          <SimpleFilter
            title="Filter requests"
            label="Request status"
            all="All statuses"
            options={statuses.map((value) => ({
              value,
              label: humanize(value),
            }))}
            value={status}
            onChange={setStatus}
          />
        </div>
        <div className="mt-3">
          {list.error ? (
            <LoadError
              error={list.error}
              onRetry={() => list.refetch()}
              retrying={list.isFetching}
              className="py-12"
            />
          ) : !list.data ? (
            <PageSpinner />
          ) : (
            <>
              <Paged
                rows={rows}
                resetKey={`${term}|${status}`}
                summary={(range) =>
                  `Showing ${range} of ${rows.length} record${rows.length === 1 ? "" : "s"}`
                }
              >
                {(pageRows) => (
                  <Table
                    head={[
                      "Request ID",
                      "Request",
                      Word,
                      "Team",
                      "Status",
                      "Action",
                    ]}
                  >
                    {pageRows.map((request) => (
                      <tr key={request.id} className="border-b border-line">
                        <td className="px-3 py-3 font-semibold text-ink">
                          {request.reference}
                        </td>
                        <td className="px-3 py-3 text-ink">
                          {request.subject}
                        </td>
                        <td className="px-3 py-3 text-ink">
                          {stay.room ? `${Word} ${stay.room.identifier}` : "—"}
                        </td>
                        <td className="px-3 py-3 text-ink">
                          {humanize(request.team) || "—"}
                        </td>
                        <td className="px-3 py-3">
                          <RequestPill status={request.status} />
                        </td>
                        <td className="px-3 py-3">
                          <ArrowButton
                            onClick={() => setViewing(request)}
                            className="text-xs"
                          >
                            View
                          </ArrowButton>
                        </td>
                      </tr>
                    ))}
                  </Table>
                )}
              </Paged>
              {all.length === 0 ? (
                <Empty>No requests recorded for this stay.</Empty>
              ) : rows.length === 0 ? (
                <Empty>No requests match your search.</Empty>
              ) : null}
            </>
          )}
        </div>
      </section>
      {viewing ? (
        <RequestDetailsModal
          stay={stay}
          request={viewing}
          onClose={() => setViewing(null)}
        />
      ) : null}
      {recording ? (
        <RecordRequestModal
          stay={stay}
          onClose={() => onRecordingChange(false)}
        />
      ) : null}
    </>
  );
}

export function PaymentHistoryPage({ stayId }: { stayId: string }) {
  const { routeKey } = useWorkspace();
  const hrefs = deskHrefs(routeKey);
  const header = (
    <>
      <Breadcrumb
        items={[
          { label: "Front Desk", href: hrefs.frontDesk },
          { label: "In-house guests", href: hrefs.inHouse },
          { label: "Stay details", href: hrefs.stay(stayId) },
          { label: "Payment history" },
        ]}
      />
      <h1 className="mt-2 text-[28px] leading-tight font-bold text-ink">
        Payment history
      </h1>
      <p className="mt-1 text-[13px] text-ink-muted">
        Read the shared payment records for this reservation.
      </p>
    </>
  );
  return (
    <WithStay stayId={stayId} header={header}>
      {(stay) => <PaymentsView stay={stay} />}
    </WithStay>
  );
}

function PaymentsView({ stay }: { stay: StayDetails }) {
  const { propertyId, routeKey } = useWorkspace();
  const hrefs = deskHrefs(routeKey);
  const Word = useWord();
  const ledger = useQuery({
    queryKey: reservationKeys.ledger(propertyId, stay.reservation.id),
    queryFn: () => reservationsApi.ledger(propertyId, stay.reservation.id),
  });
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [viewing, setViewing] = useState<LedgerEntry | null>(null);
  const entries = ledger.data?.entries ?? [];
  const currency = ledger.data?.currency ?? stay.money.currency;
  const types = [...new Set(entries.map((entry) => entry.type))];
  const term = search.trim().toLowerCase();
  const rows = entries.filter((entry) => {
    if (
      term &&
      ![entry.method ?? "", entry.reference ?? "", entry.description ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(term)
    )
      return false;
    if (type && entry.type !== type) return false;
    return true;
  });
  return (
    <>
      <ScopeBanner
        icon={Wallet}
        title={`${stay.reservation.leadGuestName} · ${stay.reservation.reference}${stay.room ? ` · ${Word} ${stay.room.identifier}` : ""}`}
        text="Filtered to this reservation · Same shared payment ledger"
      />
      {ledger.data ? (
        <Facts
          className="mt-4 bg-surface"
          rows={[
            ["Total booking", money(ledger.data.totalAmount, currency)],
            ["Amount received", money(ledger.data.paidAmount, currency)],
            ["Outstanding balance", money(ledger.data.balance, currency)],
          ]}
        />
      ) : null}
      <section className="mt-4 flex min-w-0 flex-col rounded-xl border border-line bg-surface px-4 py-4 sm:px-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-ink">Payment history</h2>
          <ArrowLink href={hrefs.stay(stay.stayId)} className="text-xs">
            Back to stay
          </ArrowLink>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <SearchField
            value={search}
            onChange={setSearch}
            placeholder="Search payments"
          />
          <SimpleFilter
            title="Filter payments"
            label="Entry type"
            all="All entry types"
            options={types.map((value) => ({ value, label: humanize(value) }))}
            value={type}
            onChange={setType}
          />
        </div>
        <div className="mt-3">
          {ledger.error ? (
            <LoadError
              error={ledger.error}
              onRetry={() => ledger.refetch()}
              retrying={ledger.isFetching}
              className="py-12"
            />
          ) : !ledger.data ? (
            <PageSpinner />
          ) : (
            <>
              <Paged
                rows={rows}
                resetKey={`${term}|${type}`}
                summary={(range) =>
                  `Showing ${range} of ${rows.length} record${rows.length === 1 ? "" : "s"}`
                }
              >
                {(pageRows) => (
                  <Table
                    head={[
                      "Date & time",
                      "Type",
                      "Amount",
                      "Method",
                      "Recorded by",
                      "Action",
                    ]}
                  >
                    {pageRows.map((entry) => (
                      <tr key={entry.id} className="border-b border-line">
                        <td className="px-3 py-3 font-semibold whitespace-nowrap text-ink">
                          {stamp(entry.recordedAt)}
                        </td>
                        <td className="px-3 py-3">
                          <TinyPill
                            tone={
                              entry.type === "PAYMENT"
                                ? "green"
                                : entry.type === "CHARGE"
                                  ? "blue"
                                  : "amber"
                            }
                          >
                            {humanize(entry.type)}
                          </TinyPill>
                        </td>
                        <td className="px-3 py-3 text-ink">
                          {money(entry.amount, currency)}
                        </td>
                        <td className="px-3 py-3 text-ink">
                          {entry.method ? humanize(entry.method) : "—"}
                        </td>
                        <td className="px-3 py-3 text-ink">
                          {entry.recordedByName || "—"}
                        </td>
                        <td className="px-3 py-3">
                          <ArrowButton
                            onClick={() => setViewing(entry)}
                            className="text-xs"
                          >
                            View
                          </ArrowButton>
                        </td>
                      </tr>
                    ))}
                  </Table>
                )}
              </Paged>
              {entries.length === 0 ? (
                <Empty>No payments recorded for this reservation.</Empty>
              ) : rows.length === 0 ? (
                <Empty>No payments match your search.</Empty>
              ) : null}
            </>
          )}
        </div>
      </section>
      {viewing ? (
        <PaymentDetailsModal
          stay={stay}
          entry={viewing}
          currency={currency}
          onClose={() => setViewing(null)}
        />
      ) : null}
    </>
  );
}

export function StayActivityPage({ stayId }: { stayId: string }) {
  const { routeKey } = useWorkspace();
  const hrefs = deskHrefs(routeKey);
  const header = (
    <>
      <Breadcrumb
        items={[
          { label: "Front Desk", href: hrefs.frontDesk },
          { label: "Stay details", href: hrefs.stay(stayId) },
          { label: "Reservation activity" },
        ]}
      />
      <h1 className="mt-2 text-[28px] leading-tight font-bold text-ink">
        Front Desk history
      </h1>
      <p className="mt-1 text-[13px] text-ink-muted">
        Read the audit trail filtered to this stay.
      </p>
    </>
  );
  return (
    <WithStay stayId={stayId} header={header}>
      {(stay) => <ActivityView stay={stay} />}
    </WithStay>
  );
}

function ActivityView({ stay }: { stay: StayDetails }) {
  const { propertyId, routeKey } = useWorkspace();
  const hrefs = deskHrefs(routeKey);
  const Word = useWord();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [viewing, setViewing] = useState<TimelineItem | null>(null);
  const paging = { page, pageSize: 50 };
  const timeline = useQuery({
    queryKey: reservationKeys.timeline(propertyId, stay.reservation.id, paging),
    queryFn: () =>
      reservationsApi.timeline(propertyId, stay.reservation.id, paging),
  });
  const items = timeline.data?.items ?? [];
  const categories = [...new Set(items.map((item) => item.category))].filter(
    Boolean,
  );
  const term = search.trim().toLowerCase();
  const rows = items.filter((item) => {
    if (category && item.category !== category) return false;
    if (
      term &&
      ![item.title, item.description ?? "", item.actorName ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(term)
    )
      return false;
    return true;
  });
  const pages = timeline.data?.pagination.totalPages ?? 1;
  return (
    <>
      <ScopeBanner
        icon={FileText}
        title={`${stay.reservation.leadGuestName} · ${stay.reservation.reference}${stay.room ? ` · ${Word} ${stay.room.identifier}` : ""}`}
        text="Filtered to this reservation · Same shared activity records"
      />
      <section className="mt-4 flex min-w-0 flex-col rounded-xl border border-line bg-surface px-4 py-4 sm:px-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-ink">Stay activity</h2>
          <ArrowLink href={hrefs.stay(stay.stayId)} className="text-xs">
            Back to stay
          </ArrowLink>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <SearchField
            value={search}
            onChange={setSearch}
            placeholder="Search activity"
          />
          <SimpleFilter
            title="Filter activity"
            label="Category"
            all="All categories"
            options={categories.map((value) => ({
              value,
              label: humanize(value),
            }))}
            value={category}
            onChange={setCategory}
          />
        </div>
        <div className="mt-3">
          {timeline.error ? (
            <LoadError
              error={timeline.error}
              onRetry={() => timeline.refetch()}
              retrying={timeline.isFetching}
              className="py-12"
            />
          ) : !timeline.data ? (
            <PageSpinner />
          ) : (
            <>
              <Paged
                rows={rows}
                resetKey={`${term}|${category}|${page}`}
                summary={(range) =>
                  `Showing ${range} of ${rows.length} record${rows.length === 1 ? "" : "s"}`
                }
              >
                {(pageRows) => (
                  <Table
                    head={[
                      "Date & time",
                      "Activity",
                      "Details",
                      "Performed by",
                      "Category",
                      "Action",
                    ]}
                  >
                    {pageRows.map((item) => (
                      <tr key={item.id} className="border-b border-line">
                        <td className="px-3 py-3 font-semibold whitespace-nowrap text-ink">
                          {stamp(item.occurredAt)}
                        </td>
                        <td className="px-3 py-3 text-ink">{item.title}</td>
                        <td className="px-3 py-3 text-ink">
                          {item.description ?? "—"}
                        </td>
                        <td className="px-3 py-3 text-ink">
                          {item.actorName || "—"}
                        </td>
                        <td className="px-3 py-3">
                          <TinyPill tone="blue">
                            {humanize(item.category)}
                          </TinyPill>
                        </td>
                        <td className="px-3 py-3">
                          <ArrowButton
                            onClick={() => setViewing(item)}
                            className="text-xs"
                          >
                            View
                          </ArrowButton>
                        </td>
                      </tr>
                    ))}
                  </Table>
                )}
              </Paged>
              {items.length === 0 ? (
                <Empty>No activity recorded for this reservation yet.</Empty>
              ) : rows.length === 0 ? (
                <Empty>No activity matches your search.</Empty>
              ) : null}
            </>
          )}
        </div>
        {timeline.data && pages > 1 ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-ink-muted">
              {items.length} of {timeline.data.pagination.total} records loaded
            </p>
            <Pagination page={page} pages={pages} onChange={setPage} />
          </div>
        ) : null}
      </section>
      {viewing ? (
        <DeskDialog
          title="Activity details"
          subtitle={`${viewing.title} · ${stay.reservation.reference}`}
          onClose={() => setViewing(null)}
          size="md"
          footer={
            <button
              type="button"
              onClick={() => setViewing(null)}
              className={primaryAction}
            >
              Back to history
            </button>
          }
        >
          <div className="rounded-lg bg-[#eaf2fb] px-3.5 py-2.5">
            <p className="text-[13px] font-semibold text-ink">
              {stay.reservation.leadGuestName} · {stay.reservation.reference}
            </p>
            <p className="mt-0.5 text-xs text-ink-muted">
              {stayLineOf(stay, Word)}
            </p>
          </div>
          <Facts
            className="mt-3"
            rows={[
              ["Activity", viewing.title],
              ["Details", viewing.description ?? "—"],
              ["Module", humanize(viewing.module)],
              ["Category", humanize(viewing.category)],
              ["Performed by", viewing.actorName || "—"],
              ["Date and time", stampFull(viewing.occurredAt)],
            ]}
          />
        </DeskDialog>
      ) : null}
    </>
  );
}
