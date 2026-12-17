"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { BedDouble, FileText, Search, Wallet, X } from "lucide-react";
import { Menu } from "@/components/ui/menu";
import { PageSpinner } from "@/components/ui/page-spinner";
import { naira } from "@/lib/data/front-desk";
import {
  remainingRooms,
  shortStamp,
  stampFull,
  type Departure,
  type StayActivity,
  type GuestRequest,
  type StayPayment,
} from "@/lib/data/front-desk-departures";
import { describeActivity } from "@/lib/data/front-desk-history";
import {
  findDeparture,
  useDepartureData,
} from "@/lib/front-desk/departures-store";
import { useToday } from "@/lib/rooms/registration-store";
import { cn } from "@/lib/utils/cn";
import type { LucideIcon } from "lucide-react";
import {
  ArrowButton,
  ArrowLink,
  Breadcrumb,
  DeskDialog,
  DeskPreviewBar,
  EmptyState,
  deskHrefs,
  focusRing,
  primaryAction,
  secondaryAction,
  textLink,
} from "./front-desk-parts";
import {
  PaymentDetailsModal,
  RecordRequestModal,
  RequestDetailsModal,
} from "./stay-modals";
import { Facts, Note, RequestPill, StayBox, TinyPill } from "./stay-parts";

function roomLabel(stay: Departure) {
  const rooms = remainingRooms(stay);
  const list = rooms.length > 0 ? rooms : stay.rooms;
  return `Room ${list.map((room) => room.number).join(", ")}`;
}

function useStay(reference: string, dateParam?: string) {
  const today = useToday();
  const date = dateParam ?? today;
  const data = useDepartureData(date, today);
  return {
    today,
    date,
    stay: data ? findDeparture(data, reference) : null,
    ready: Boolean(today && date && data),
  };
}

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

function SearchBox({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <label className="relative block min-w-0 flex-1">
      <span className="sr-only">{placeholder}</span>
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
        aria-hidden="true"
      />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-lg border border-line bg-surface pr-9 pl-9 text-[13px] text-ink outline-none placeholder:text-ink-placeholder hover:border-line-strong focus:border-brand-500"
      />
      {value ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onChange("")}
          className={cn(
            "absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded text-ink-muted hover:bg-canvas",
            focusRing,
          )}
        >
          <X className="size-4" />
        </button>
      ) : null}
    </label>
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
  options: string[];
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
              <option key={option} value={option}>
                {option}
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

function Missing({ href }: { href: string }) {
  return (
    <section className="mt-5 rounded-xl border border-line bg-surface">
      <EmptyState
        icon={BedDouble}
        title="Stay not found"
        description="This stay isn't available for the selected date."
        action={
          <Link href={href} className={secondaryAction}>
            Back to in-house guests
          </Link>
        }
      />
    </section>
  );
}

export function GuestRequestsPage({
  propertyId,
  reference,
  date: dateParam,
}: {
  propertyId: string;
  reference: string;
  date?: string;
}) {
  const hrefs = deskHrefs(propertyId);
  const { today, date, stay, ready } = useStay(reference, dateParam);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [viewing, setViewing] = useState<GuestRequest | null>(null);
  const [recording, setRecording] = useState(false);
  if (!ready || !today || !date) return <PageSpinner />;

  const header = (
    <>
      <Breadcrumb
        items={[
          { label: "Guest Services", href: hrefs.guestServices },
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
        {stay && stay.rooms.some((room) => !room.checkedOut) ? (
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

  if (!stay) {
    return (
      <div className="flex flex-1 flex-col px-4 pt-5 pb-28 sm:px-6">
        {header}
        <Missing href={hrefs.inHouse} />
      </div>
    );
  }

  const room = roomLabel(stay);
  const query = search.trim().toLowerCase();
  const rows = stay.requests.filter((request) => {
    if (
      query &&
      ![request.id, request.title, request.department].some((value) =>
        value.toLowerCase().includes(query),
      )
    )
      return false;
    if (status === "Pending" && request.status !== "pending") return false;
    if (status === "Completed" && request.status !== "completed") return false;
    return true;
  });
  const single = stay.rooms.length === 1;

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-28 sm:px-6">
      {header}
      <ScopeBanner
        icon={FileText}
        title={`${stay.stayingGuest} · ${stay.reference} · ${room}`}
        text="Filtered to this reservation · Same shared guest request records"
      />
      <section className="mt-4 flex min-w-0 flex-col rounded-xl border border-line bg-surface px-4 py-4 sm:px-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-ink">Guest requests</h2>
          <ArrowLink
            href={hrefs.stay(stay.reference, dateParam)}
            className="text-xs"
          >
            Back to stay
          </ArrowLink>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <SearchBox
            value={search}
            onChange={setSearch}
            placeholder="Search requests"
          />
          <SimpleFilter
            title="Filter requests"
            label="Request status"
            all="All statuses"
            options={["Pending", "Completed"]}
            value={status}
            onChange={setStatus}
          />
        </div>
        <div className="mt-3">
          <Table
            head={[
              "Request ID",
              "Request",
              "Room",
              "Department",
              "Status",
              "Action",
            ]}
          >
            {rows.map((request) => (
              <tr key={request.id} className="border-b border-line">
                <td className="px-3 py-3 font-semibold text-ink">
                  {request.id}
                </td>
                <td className="px-3 py-3 text-ink">{request.title}</td>
                <td className="px-3 py-3 text-ink">
                  Room {single ? stay.rooms[0].number : request.room}
                </td>
                <td className="px-3 py-3 text-ink">{request.department}</td>
                <td className="px-3 py-3">
                  <RequestPill status={request.status} />
                </td>
                <td className="px-3 py-3">
                  <ArrowButton
                    onClick={() => setViewing(request)}
                    className="text-xs"
                  >
                    {request.status === "pending" &&
                    request.department === "Front Desk"
                      ? "Review"
                      : "View"}
                  </ArrowButton>
                </td>
              </tr>
            ))}
          </Table>
          {rows.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-ink-muted">
              No requests match your search.
            </p>
          ) : null}
        </div>
        <p className="mt-4 text-xs text-ink-muted">
          Showing {rows.length} record{rows.length === 1 ? "" : "s"}
        </p>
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
          date={date}
          today={today}
          stay={stay}
          onClose={() => setRecording(false)}
        />
      ) : null}
      <DeskPreviewBar page="in-house" />
    </div>
  );
}

export function PaymentHistoryPage({
  propertyId,
  reference,
  date: dateParam,
}: {
  propertyId: string;
  reference: string;
  date?: string;
}) {
  const hrefs = deskHrefs(propertyId);
  const { stay, ready } = useStay(reference, dateParam);
  const [search, setSearch] = useState("");
  const [method, setMethod] = useState("");
  const [viewing, setViewing] = useState<StayPayment | null>(null);
  if (!ready) return <PageSpinner />;

  const header = (
    <>
      <Breadcrumb
        items={[
          { label: "Front Desk", href: hrefs.frontDesk },
          { label: "In-house guests", href: hrefs.inHouse },
          { label: "Stay details", href: hrefs.stay(reference, dateParam) },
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

  if (!stay) {
    return (
      <div className="flex flex-1 flex-col px-4 pt-5 pb-28 sm:px-6">
        {header}
        <Missing href={hrefs.inHouse} />
      </div>
    );
  }

  const query = search.trim().toLowerCase();
  const rows = stay.payments.filter((payment) => {
    if (
      query &&
      ![payment.id, payment.method, payment.reference].some((value) =>
        value.toLowerCase().includes(query),
      )
    )
      return false;
    if (method && payment.method !== method) return false;
    return true;
  });

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-28 sm:px-6">
      {header}
      <ScopeBanner
        icon={Wallet}
        title={`${stay.stayingGuest} · ${stay.reference} · ${roomLabel(stay)}`}
        text="Filtered to this reservation · Same shared payment ledger"
      />
      <section className="mt-4 flex min-w-0 flex-col rounded-xl border border-line bg-surface px-4 py-4 sm:px-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-ink">Payment history</h2>
          <ArrowLink
            href={hrefs.stay(stay.reference, dateParam)}
            className="text-xs"
          >
            Back to stay
          </ArrowLink>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <SearchBox
            value={search}
            onChange={setSearch}
            placeholder="Search payments"
          />
          <SimpleFilter
            title="Filter payments"
            label="Payment method"
            all="All methods"
            options={["POS", "Cash", "Bank transfer"]}
            value={method}
            onChange={setMethod}
          />
        </div>
        <div className="mt-3">
          <Table
            head={[
              "Payment ID",
              "Date & time",
              "Amount",
              "Method",
              "Status",
              "Action",
            ]}
          >
            {rows.map((payment) => (
              <tr key={payment.id} className="border-b border-line">
                <td className="px-3 py-3 font-semibold text-ink">
                  {payment.id}
                </td>
                <td className="px-3 py-3 text-ink">{shortStamp(payment.at)}</td>
                <td className="px-3 py-3 text-ink">{naira(payment.amount)}</td>
                <td className="px-3 py-3 text-ink">{payment.method}</td>
                <td className="px-3 py-3">
                  <TinyPill tone="green">Recorded</TinyPill>
                </td>
                <td className="px-3 py-3">
                  <ArrowButton
                    onClick={() => setViewing(payment)}
                    className="text-xs"
                  >
                    View
                  </ArrowButton>
                </td>
              </tr>
            ))}
          </Table>
          {rows.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-ink-muted">
              No payments match your search.
            </p>
          ) : null}
        </div>
        <p className="mt-4 text-xs text-ink-muted">
          Showing {rows.length} record{rows.length === 1 ? "" : "s"}
        </p>
      </section>
      {viewing ? (
        <PaymentDetailsModal
          stay={stay}
          payment={viewing}
          onClose={() => setViewing(null)}
        />
      ) : null}
      <DeskPreviewBar page="in-house" />
    </div>
  );
}

export function StayActivityPage({
  propertyId,
  reference,
  date: dateParam,
}: {
  propertyId: string;
  reference: string;
  date?: string;
}) {
  const hrefs = deskHrefs(propertyId);
  const { stay, ready } = useStay(reference, dateParam);
  const [search, setSearch] = useState("");
  const [outcome, setOutcome] = useState("");
  const [viewing, setViewing] = useState<StayActivity | null>(null);
  if (!ready) return <PageSpinner />;

  const header = (
    <>
      <Breadcrumb
        items={[
          { label: "Front Desk", href: hrefs.frontDesk },
          { label: "History", href: hrefs.historyFor(reference, "stay") },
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

  if (!stay) {
    return (
      <div className="flex flex-1 flex-col px-4 pt-5 pb-28 sm:px-6">
        {header}
        <Missing href={hrefs.inHouse} />
      </div>
    );
  }

  const records = stay.activity.map((item) => ({
    item,
    record: describeActivity(stay, item),
  }));
  const outcomes = [
    ...new Set(records.map(({ record }) => record.outcome.label)),
  ];
  const query = search.trim().toLowerCase();
  const rows = records.filter(({ item, record }) => {
    if (outcome && record.outcome.label !== outcome) return false;
    if (
      query &&
      ![record.activity, record.details, item.by]
        .join(" ")
        .toLowerCase()
        .includes(query)
    )
      return false;
    return true;
  });
  const selected = viewing
    ? records.find(({ item }) => item.id === viewing.id)
    : null;

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-28 sm:px-6">
      {header}
      <ScopeBanner
        icon={FileText}
        title={`${stay.stayingGuest} · ${stay.reference} · ${roomLabel(stay)}`}
        text="Filtered to this reservation · Same shared activity records"
      />
      <section className="mt-4 flex min-w-0 flex-col rounded-xl border border-line bg-surface px-4 py-4 sm:px-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-ink">Stay activity</h2>
          <ArrowLink
            href={hrefs.stay(stay.reference, dateParam)}
            className="text-xs"
          >
            Back to stay
          </ArrowLink>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <SearchBox
            value={search}
            onChange={setSearch}
            placeholder="Search activity"
          />
          <SimpleFilter
            title="Filter activity"
            label="Outcome"
            all="All outcomes"
            options={outcomes}
            value={outcome}
            onChange={setOutcome}
          />
        </div>
        <div className="mt-3">
          <Table
            head={[
              "Date & time",
              "Activity",
              "Details",
              "Performed by",
              "Outcome",
              "Action",
            ]}
          >
            {rows.map(({ item, record }) => (
              <tr key={item.id} className="border-b border-line">
                <td className="px-3 py-3 font-semibold whitespace-nowrap text-ink">
                  {shortStamp(item.at)}
                </td>
                <td className="px-3 py-3 text-ink">{record.activity}</td>
                <td className="px-3 py-3 text-ink">{record.details}</td>
                <td className="px-3 py-3 text-ink">{item.by}</td>
                <td className="px-3 py-3">
                  <TinyPill tone={record.outcome.tone}>
                    {record.outcome.label}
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
          {rows.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-ink-muted">
              No activity matches your search.
            </p>
          ) : null}
        </div>
        <p className="mt-4 text-xs text-ink-muted">
          Showing {rows.length} record{rows.length === 1 ? "" : "s"}
        </p>
      </section>
      {selected ? (
        <DeskDialog
          title="Activity details"
          subtitle={`${selected.record.activity} · ${stay.reference}`}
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
          <StayBox stay={stay} />
          {selected.record.from ? (
            <>
              <Facts
                className="mt-3"
                rows={[
                  ["Previous room", `Room ${selected.record.from}`],
                  ["New room", `Room ${selected.record.to}`],
                  [
                    "Booked room type",
                    stay.rooms.find(
                      (room) => room.number === selected.record.to,
                    )?.typeName ?? stay.rooms[0].typeName,
                  ],
                  ["Reason", selected.item.note || "Guest request"],
                  ["Performed by", selected.item.by],
                  ["Date and time", stampFull(selected.item.at)],
                ]}
              />
              <Note tone="info" title="Housekeeping handover" className="mt-3">
                Room {selected.record.from} was made Vacant and Dirty. Any
                existing maintenance blocker remains unchanged.
              </Note>
            </>
          ) : (
            <>
              <Facts
                className="mt-3"
                rows={[
                  ["Activity", selected.record.activity],
                  ["Details", selected.record.details],
                  ["Outcome", selected.record.outcome.label],
                  ["Performed by", selected.item.by],
                  ["Date and time", stampFull(selected.item.at)],
                ]}
              />
              {selected.item.note ? (
                <Note tone="info" title="Note" className="mt-3">
                  {selected.item.note}
                </Note>
              ) : null}
            </>
          )}
        </DeskDialog>
      ) : null}
      <DeskPreviewBar page="in-house" />
    </div>
  );
}
