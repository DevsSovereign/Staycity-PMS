"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarCheck,
  CalendarDays,
  ChevronLeft,
  Clock,
  Ellipsis,
  LogOut,
  Search,
  SlidersHorizontal,
  Users,
  Wallet,
} from "lucide-react";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { LoadError } from "@/components/ui/load-error";
import { Menu, menuItemClasses } from "@/components/ui/menu";
import { PageSpinner } from "@/components/ui/page-spinner";
import type { DeskStayRow } from "@/lib/api/front-desk";
import { humanize } from "@/lib/api/labels";
import {
  clock,
  fullDay,
  groupByReservation,
  roomsOf,
  type ReservationGroup,
} from "@/lib/front-desk/format";
import { useDayList, useDeskOverview } from "@/lib/front-desk/queries";
import { cn } from "@/lib/utils/cn";
import { ChangeRoomFlow } from "./change-room";
import { CheckOutFlow, type CheckOutMode } from "./check-out";
import { ExtendStayFlow, LateCheckOutFlow } from "./stay-flows";
import {
  ArrowButton,
  ArrowLink,
  Breadcrumb,
  DataTable,
  DatePicker,
  EmptyState,
  Kpi,
  Pagination,
  Pill,
  SearchField,
  StatusPill,
  deskHrefs,
  focusRing,
  primaryAction,
  secondaryAction,
  textLink,
} from "./front-desk-parts";

type Filters = { status: string; offer: string };

const emptyFilters: Filters = { status: "", offer: "" };

const pageSize = 6;

type Modal = { rows: DeskStayRow[]; mode: CheckOutMode } | null;

type Flow =
  | null
  | { kind: "late"; stayId: string }
  | { kind: "extend"; stayId: string }
  | {
      kind: "change";
      stayId: string;
      preselect?: { spaceId: string; identifier: string };
    };

function groupStatus(group: ReservationGroup) {
  const out = group.rows.filter((row) => row.status === "CHECKED_OUT").length;
  if (out === group.rows.length) return "CHECKED_OUT";
  if (out > 0) return "PARTIAL";
  return group.rows[0].status;
}

export function DeparturesPage() {
  const overview = useDeskOverview();
  if (overview.error && !overview.data) {
    return (
      <LoadError
        error={overview.error}
        onRetry={() => overview.refetch()}
        retrying={overview.isFetching}
      />
    );
  }
  if (!overview.data) return <PageSpinner />;
  return <DeparturesView today={overview.data.date} />;
}

function DeparturesView({ today }: { today: string }) {
  const { routeKey, property, can } = useWorkspace();
  const hrefs = deskHrefs(routeKey);
  const router = useRouter();
  const [date, setDate] = useState(today);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<Modal>(null);
  const [flow, setFlow] = useState<Flow>(null);
  const list = useDayList("departures", date);

  const shortlet = property.propertyKind === "SHORTLET";
  const Word = shortlet ? "Unit" : "Room";
  const desk = can("frontdesk.write");
  const isToday = date === today;
  const failed = list.error;
  const all = list.data ? groupByReservation(list.data) : [];
  const stays = list.data ?? [];
  const checkedOut = stays.filter((row) => row.status === "CHECKED_OUT").length;
  const statuses = [...new Set(all.map(groupStatus))];
  const offers = [...new Set(stays.map((row) => row.offerName))].sort();
  const stayHref = (stayId: string) => hrefs.stay(stayId, "departures");

  const query = search.trim().toLowerCase();
  const rows = all.filter((group) => {
    if (
      query &&
      ![group.guestName, group.reference, roomsOf(group.rows).join(" ")].some(
        (value) => value.toLowerCase().includes(query),
      )
    )
      return false;
    if (filters.status && groupStatus(group) !== filters.status) return false;
    if (
      filters.offer &&
      !group.rows.some((row) => row.offerName === filters.offer)
    )
      return false;
    return true;
  });

  const activeCount =
    Object.values(filters).filter(Boolean).length + (query ? 1 : 0);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visible = rows.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  const clearAll = () => {
    setSearch("");
    setFilters(emptyFilters);
    setPage(1);
  };

  const action = (group: ReservationGroup) => {
    const status = groupStatus(group);
    const open = group.rows.some((row) => row.status === "CHECKED_IN");
    if (!open || !desk) {
      return (
        <ArrowLink href={stayHref(group.rows[0].stayId)}>View stay</ArrowLink>
      );
    }
    return (
      <ArrowButton
        onClick={() => setModal({ rows: group.rows, mode: "check-out" })}
      >
        {status === "PARTIAL" ? "Continue check-out" : "Check out"}
      </ArrowButton>
    );
  };

  const head = [
    "Guest",
    "Reservation",
    Word,
    "Expected check-out",
    "Status",
    "Action",
    <span key="menu" className="sr-only">
      More actions
    </span>,
  ];

  const tableRows = visible.map((group) => {
    const status = groupStatus(group);
    const done = group.rows.filter(
      (row) => row.status === "CHECKED_OUT",
    ).length;
    const lead = group.rows[0];
    return {
      key: group.reservationId,
      cells: [
        <span key="g" className="font-semibold whitespace-nowrap">
          {group.guestName}
        </span>,
        <Link
          key="r"
          href={hrefs.reservation(group.reservationId)}
          className={cn(
            "rounded text-brand-500 hover:text-brand-700 hover:underline",
            focusRing,
          )}
        >
          {group.reference}
        </Link>,
        <span key="room" className="whitespace-nowrap">
          {roomsOf(group.rows).join(", ") || "—"}
        </span>,
        <span key="t" className="whitespace-nowrap">
          {clock(lead.expectedCheckOutTime ?? property.checkOutTime)}
        </span>,
        status === "PARTIAL" ? (
          <Pill key="s" tone="blue">
            {done} of {group.rows.length} checked out
          </Pill>
        ) : (
          <StatusPill key="s" status={status} />
        ),
        action(group),
        <RowMenu
          key="m"
          group={group}
          desk={desk}
          canPay={can("payments.record")}
          stayHref={stayHref(lead.stayId)}
          onLate={(stayId) => setFlow({ kind: "late", stayId })}
          onExtend={(stayId) => setFlow({ kind: "extend", stayId })}
          onCheckOut={() => setModal({ rows: group.rows, mode: "check-out" })}
          onPayment={() => setModal({ rows: group.rows, mode: "payment" })}
        />,
      ],
    };
  });

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-28 sm:px-6">
      <Breadcrumb
        items={[
          { label: "Front Desk", href: hrefs.frontDesk },
          { label: "Departures" },
        ]}
      />
      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[28px] leading-tight font-bold text-ink">
            Departures
          </h1>
          <p className="mt-1 text-[13px] text-ink-muted">
            Review expected departures and complete guest check-out.
          </p>
        </div>
        <DatePicker
          today={today}
          value={date}
          onChange={(value) => {
            setDate(value);
            setPage(1);
          }}
        />
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Kpi
          icon={Users}
          tone="blue"
          label="Expected departures"
          value={list.data ? String(all.length) : "—"}
        />
        <Kpi
          icon={LogOut}
          tone="green"
          label="Checked out"
          value={list.data ? String(checkedOut) : "—"}
        />
        <Kpi
          icon={Clock}
          tone="amber"
          label="Pending check-out"
          value={list.data ? String(stays.length - checkedOut) : "—"}
        />
      </div>

      <section className="mt-4 flex min-w-0 flex-col rounded-xl border border-line bg-surface px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-ink">
            {isToday ? "Today’s departures" : `Departures on ${fullDay(date)}`}
          </h2>
        </div>

        <div className="mt-3 flex items-center gap-3">
          <SearchField
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder={`Search guest, reference or ${Word.toLowerCase()}`}
          />
          <FilterMenu
            filters={filters}
            count={activeCount}
            statuses={statuses}
            offers={offers}
            onApply={(next) => {
              setFilters(next);
              setPage(1);
            }}
            onReset={() => {
              setFilters(emptyFilters);
              setPage(1);
            }}
          />
        </div>

        <div className="mt-3">
          {failed ? (
            <LoadError
              error={failed}
              onRetry={() => list.refetch()}
              retrying={list.isFetching}
              className="py-12"
            />
          ) : !list.data ? (
            <PageSpinner />
          ) : all.length === 0 ? (
            <EmptyState
              icon={CalendarCheck}
              title="No departures scheduled"
              description="There are no reservations scheduled to depart on this date."
            />
          ) : rows.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching departures"
              description="Try a different search or clear your filters."
              action={
                <button
                  type="button"
                  onClick={clearAll}
                  className={secondaryAction}
                >
                  Clear filters
                </button>
              }
            />
          ) : (
            <DataTable head={head} rows={tableRows} minWidth={860} />
          )}
        </div>

        {!failed && rows.length > 0 ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-ink-muted">
              Showing {(currentPage - 1) * pageSize + 1}–
              {Math.min(currentPage * pageSize, rows.length)} of {rows.length}{" "}
              departures
            </p>
            <Pagination page={currentPage} pages={pages} onChange={setPage} />
          </div>
        ) : null}
      </section>

      <Link href={hrefs.frontDesk} className={cn(textLink, "mt-4 self-start")}>
        <ChevronLeft className="size-3.5" aria-hidden="true" />
        Back to Front Desk
      </Link>

      {modal ? (
        <CheckOutFlow
          key={`${modal.rows[0].stayId}-${modal.mode}`}
          rows={modal.rows}
          mode={modal.mode}
          standalone={modal.mode === "payment"}
          onClose={() => setModal(null)}
        />
      ) : null}
      {flow?.kind === "late" ? (
        <LateCheckOutFlow
          stayId={flow.stayId}
          onClose={() => setFlow(null)}
          onBackToDepartures={() => setFlow(null)}
          onViewStay={() => router.push(stayHref(flow.stayId))}
        />
      ) : null}
      {flow?.kind === "extend" ? (
        <ExtendStayFlow
          stayId={flow.stayId}
          onClose={() => setFlow(null)}
          onBackToDepartures={() => setFlow(null)}
          onViewStay={() => router.push(stayHref(flow.stayId))}
          onReviewRoomChange={(preselect) =>
            setFlow({ kind: "change", stayId: flow.stayId, preselect })
          }
        />
      ) : null}
      {flow?.kind === "change" ? (
        <ChangeRoomFlow
          stayId={flow.stayId}
          preselect={flow.preselect}
          onClose={() => setFlow(null)}
        />
      ) : null}
    </div>
  );
}

function RowMenu({
  group,
  desk,
  canPay,
  stayHref,
  onLate,
  onExtend,
  onCheckOut,
  onPayment,
}: {
  group: ReservationGroup;
  desk: boolean;
  canPay: boolean;
  stayHref: string;
  onLate: (stayId: string) => void;
  onExtend: (stayId: string) => void;
  onCheckOut: () => void;
  onPayment: () => void;
}) {
  const live = group.rows.find((row) => row.status === "CHECKED_IN");
  const icon = "size-4 text-ink-muted";
  return (
    <Menu
      align="end"
      floating
      triggerLabel={`More actions for ${group.guestName}`}
      triggerClassName={cn(
        "flex size-8 items-center justify-center rounded-md text-ink hover:bg-canvas",
        focusRing,
      )}
      trigger={<Ellipsis className="size-4" aria-hidden="true" />}
      panelClassName="w-48"
    >
      {(close) => (
        <>
          {live && desk ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                close();
                onCheckOut();
              }}
              className={cn(menuItemClasses, "text-[13px]")}
            >
              <LogOut className={icon} strokeWidth={1.75} aria-hidden="true" />
              Check out
            </button>
          ) : (
            <Link
              href={stayHref}
              role="menuitem"
              onClick={close}
              className={cn(menuItemClasses, "text-[13px]")}
            >
              <LogOut className={icon} strokeWidth={1.75} aria-hidden="true" />
              View stay
            </Link>
          )}
          {canPay ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                close();
                onPayment();
              }}
              className={cn(menuItemClasses, "text-[13px]")}
            >
              <Wallet className={icon} strokeWidth={1.75} aria-hidden="true" />
              Record payment
            </button>
          ) : null}
          {live && desk ? (
            <>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  close();
                  onLate(live.stayId);
                }}
                className={cn(menuItemClasses, "text-[13px]")}
              >
                <Clock className={icon} strokeWidth={1.75} aria-hidden="true" />
                Late check-out
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  close();
                  onExtend(live.stayId);
                }}
                className={cn(menuItemClasses, "text-[13px]")}
              >
                <CalendarDays
                  className={icon}
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                Extend stay
              </button>
            </>
          ) : null}
        </>
      )}
    </Menu>
  );
}

function FilterMenu({
  filters,
  count,
  statuses,
  offers,
  onApply,
  onReset,
}: {
  filters: Filters;
  count: number;
  statuses: string[];
  offers: string[];
  onApply: (filters: Filters) => void;
  onReset: () => void;
}) {
  const [draft, setDraft] = useState(filters);
  const select = (
    id: keyof Filters,
    label: string,
    all: string,
    options: { value: string; label: string }[],
  ) => (
    <div>
      <label
        htmlFor={`departure-filter-${id}`}
        className="mb-1.5 block text-xs font-semibold text-ink"
      >
        {label}
      </label>
      <select
        id={`departure-filter-${id}`}
        value={draft[id]}
        onChange={(event) => setDraft({ ...draft, [id]: event.target.value })}
        className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-xs text-ink outline-none focus:border-brand-500"
      >
        <option value="">{all}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
  return (
    <Menu
      align="end"
      panelRole="dialog"
      triggerLabel="Filters"
      triggerClassName={(open) =>
        cn(
          "inline-flex h-10 items-center gap-2 rounded-lg border px-4 text-[13px] font-semibold whitespace-nowrap transition-colors",
          open
            ? "border-brand-500 bg-surface text-brand-600"
            : "border-line bg-surface text-ink hover:border-line-strong",
          focusRing,
        )
      }
      trigger={
        <span
          className="flex items-center gap-2"
          onClick={() => setDraft(filters)}
        >
          <SlidersHorizontal className="size-4" aria-hidden="true" />
          Filters
          {count > 0 ? <span className="text-brand-500">{count}</span> : null}
        </span>
      }
      panelClassName="mt-1 w-[300px] p-4"
    >
      {(close) => (
        <div>
          <p className="text-[15px] font-bold text-ink">Filter departures</p>
          <div className="mt-3 flex flex-col gap-3">
            {select(
              "status",
              "Departure status",
              "All statuses",
              statuses.map((status) => ({
                value: status,
                label:
                  status === "PARTIAL"
                    ? "Partially checked out"
                    : humanize(status),
              })),
            )}
            {select(
              "offer",
              "Room type",
              "All room types",
              offers.map((offer) => ({ value: offer, label: offer })),
            )}
          </div>
          <div className="mt-5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setDraft(emptyFilters);
                onReset();
                close();
              }}
              className={cn(textLink, "px-3")}
            >
              Reset filters
            </button>
            <button
              type="button"
              onClick={() => {
                onApply(draft);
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
