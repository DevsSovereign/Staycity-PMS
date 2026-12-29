"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BedDouble,
  CalendarCheck,
  CalendarDays,
  ChevronLeft,
  Clock,
  ConciergeBell,
  Ellipsis,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { LoadError } from "@/components/ui/load-error";
import { Menu, menuItemClasses } from "@/components/ui/menu";
import { PageSpinner } from "@/components/ui/page-spinner";
import { humanize } from "@/lib/api/labels";
import {
  arrivalMinutes,
  clock,
  fullDay,
  groupByReservation,
  offerLabel,
  rowStatusLabel,
  sourceLabel,
  stayRange,
  type ReservationGroup,
} from "@/lib/front-desk/format";
import { useDayList, useDeskOverview } from "@/lib/front-desk/queries";
import { cn } from "@/lib/utils/cn";
import { DeskModalHost, type DeskModal } from "./desk-modals";
import {
  ArrowButton,
  ArrowLink,
  Breadcrumb,
  Callout,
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

type Filters = { status: string; offer: string; source: string; time: string };

const emptyFilters: Filters = { status: "", offer: "", source: "", time: "" };

const timeOptions = [
  {
    value: "morning",
    label: "Before 12:00 pm",
    test: (minutes: number) => minutes < 720,
  },
  {
    value: "afternoon",
    label: "12:00 pm – 5:00 pm",
    test: (minutes: number) => minutes >= 720 && minutes < 1020,
  },
  {
    value: "evening",
    label: "After 5:00 pm",
    test: (minutes: number) => minutes >= 1020,
  },
];

const pageSize = 6;

export type ArrivalsIntent = {
  offer?: string;
  pending?: boolean;
  review?: boolean;
  readiness?: boolean;
};

function isDone(status: string) {
  return status === "CHECKED_IN" || status === "CHECKED_OUT";
}

function groupStatus(group: ReservationGroup) {
  const done = group.rows.filter((row) => isDone(row.status)).length;
  if (done === group.rows.length) return group.rows[0].status;
  if (done > 0) return "PARTIAL";
  return group.rows.find((row) => !isDone(row.status))?.status ?? "";
}

export function ArrivalsPage({ intent }: { intent: ArrivalsIntent }) {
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
  return (
    <ArrivalsView
      today={overview.data.date}
      readyRooms={overview.data.totals.readyRooms}
      intent={intent}
    />
  );
}

function ArrivalsView({
  today,
  readyRooms,
  intent,
}: {
  today: string;
  readyRooms: number;
  intent: ArrivalsIntent;
}) {
  const { routeKey, property, can } = useWorkspace();
  const hrefs = deskHrefs(routeKey);
  const [date, setDate] = useState(today);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Filters>({
    ...emptyFilters,
    offer: intent.offer ?? "",
  });
  const [pendingOnly, setPendingOnly] = useState(Boolean(intent.pending));
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<DeskModal>(
    intent.readiness ? { kind: "readiness" } : null,
  );
  const list = useDayList("arrivals", date);
  const awaiting = useDayList("awaiting", today);
  const [reviewOpened, setReviewOpened] = useState(false);

  const shortlet = property.propertyKind === "SHORTLET";
  const isToday = date === today;
  const failed = list.error;
  const groups = list.data ? groupByReservation(list.data) : [];
  const unresolved = awaiting.data ?? [];
  if (
    intent.review &&
    !reviewOpened &&
    unresolved.length > 0 &&
    modal === null
  ) {
    setReviewOpened(true);
    setModal({ kind: "unresolved", rows: unresolved });
  }

  const stays = list.data ?? [];
  const checkedIn = stays.filter((row) => isDone(row.status)).length;
  const statuses = [...new Set(groups.map(groupStatus))].filter(Boolean);
  const offers = [...new Set(stays.map((row) => row.offerName))].sort();
  const sources = [
    ...new Map(
      groups
        .filter((group) => group.source)
        .map((group) => [
          group.source as string,
          sourceLabel(group.source, group.sourceLabel),
        ]),
    ),
  ]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const time = timeOptions.find((option) => option.value === filters.time);

  const query = search.trim().toLowerCase();
  const rows = groups.filter((group) => {
    if (
      query &&
      ![group.guestName, group.reference].some((value) =>
        value.toLowerCase().includes(query),
      )
    )
      return false;
    if (filters.status && groupStatus(group) !== filters.status) return false;
    const pending = group.rows.filter((row) => !isDone(row.status));
    if (pendingOnly && pending.length === 0) return false;
    if (filters.offer) {
      const scope = pendingOnly ? pending : group.rows;
      if (!scope.some((row) => row.offerName === filters.offer)) return false;
    }
    if (filters.source && group.source !== filters.source) return false;
    if (time) {
      const minutes = arrivalMinutes(group);
      if (minutes === null || !time.test(minutes)) return false;
    }
    return true;
  });

  const activeCount =
    Object.values(filters).filter(Boolean).length + (pendingOnly ? 1 : 0);
  const filtering = activeCount > 0 || query !== "";
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visible = rows.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  const clearAll = () => {
    setSearch("");
    setFilters(emptyFilters);
    setPendingOnly(false);
    setPage(1);
  };

  const viewArrivals = (offer?: string) => {
    setSearch("");
    setFilters({ ...emptyFilters, offer: offer ?? "" });
    setPendingOnly(Boolean(offer));
    setPage(1);
    setDate(today);
  };

  const chips = [
    filters.offer
      ? {
          key: "offer",
          label: filters.offer,
          clear: () => setFilters({ ...filters, offer: "" }),
        }
      : null,
    pendingOnly
      ? {
          key: "pending",
          label: shortlet ? "Pending unit stays" : "Pending room stays",
          clear: () => setPendingOnly(false),
        }
      : null,
    filters.status
      ? {
          key: "status",
          label: `Status: ${filters.status === "PARTIAL" ? "Partially checked in" : (rowStatusLabel(stays, filters.status) ?? humanize(filters.status))}`,
          clear: () => setFilters({ ...filters, status: "" }),
        }
      : null,
    filters.source
      ? {
          key: "source",
          label: `Source: ${sources.find((item) => item.value === filters.source)?.label ?? sourceLabel(filters.source)}`,
          clear: () => setFilters({ ...filters, source: "" }),
        }
      : null,
    time
      ? {
          key: "time",
          label: `Arrival: ${time.label}`,
          clear: () => setFilters({ ...filters, time: "" }),
        }
      : null,
  ].filter((chip) => chip !== null);

  const action = (group: ReservationGroup) => {
    const status = groupStatus(group);
    const pending = group.rows.filter((row) => !isDone(row.status));
    if (pending.length === 0 || !can("frontdesk.write"))
      return (
        <ArrowLink href={hrefs.stay(group.rows[0].stayId)}>View stay</ArrowLink>
      );
    return (
      <ArrowButton
        onClick={() => setModal({ kind: "check-in", rows: group.rows })}
      >
        {status === "PARTIAL" ? "Continue check-in" : "Check in"}
      </ArrowButton>
    );
  };

  const head = [
    "Guest",
    "Reservation",
    shortlet ? "Booked unit" : "Room type",
    "Expected arrival",
    "Source",
    "Status",
    "Action",
    <span key="menu" className="sr-only">
      More actions
    </span>,
  ];

  const tableRows = visible.map((group) => {
    const status = groupStatus(group);
    const done = group.rows.filter((row) => isDone(row.status)).length;
    return {
      key: group.reservationId,
      cells: [
        <span key="g" className="font-semibold">
          {group.guestName}
        </span>,
        group.reference,
        <span key="t" className="block">
          <span className="block">{offerLabel(group.rows)}</span>
          <span className="block text-[11px] text-ink-subtle">
            {stayRange(group.rows[0].checkInDate, group.rows[0].checkOutDate)}
          </span>
        </span>,
        <span key="a" className="whitespace-nowrap">
          {clock(group.expectedArrivalTime)}
        </span>,
        <span key="src" className="whitespace-nowrap">
          {sourceLabel(group.source, group.sourceLabel)}
        </span>,
        status === "PARTIAL" ? (
          <Pill key="s" tone="blue">
            {done} of {group.rows.length} checked in
          </Pill>
        ) : (
          <StatusPill
            key="s"
            status={status}
            label={rowStatusLabel(group.rows, status)}
          />
        ),
        action(group),
        <RowMenu
          key="m"
          group={group}
          href={hrefs.reservation(group.reservationId)}
          canView={can("reservations.read")}
          canReserve={can("reservations.write")}
          onLate={() => setModal({ kind: "late", row: group.rows[0] })}
          onNoShow={() => setModal({ kind: "no-show", row: group.rows[0] })}
        />,
      ],
    };
  });

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-28 sm:px-6">
      <Breadcrumb
        items={[
          { label: "Front Desk", href: hrefs.frontDesk },
          { label: "Arrivals" },
        ]}
      />
      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[28px] leading-tight font-bold text-ink">
            Arrivals
          </h1>
          <p className="mt-1 text-[13px] text-ink-muted">
            View bookings expected to check in.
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

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          icon={ConciergeBell}
          tone="blue"
          label="Expected arrivals"
          value={list.data ? String(groups.length) : "—"}
          caption={list.data ? "Reservations" : undefined}
        />
        <Kpi
          icon={Clock}
          tone="blue"
          label="Checked in"
          value={list.data ? String(checkedIn) : "—"}
          caption={
            list.data ? `${shortlet ? "Unit" : "Room"} stays` : undefined
          }
        />
        <Kpi
          icon={CalendarDays}
          tone="amber"
          label="Pending check-in"
          value={list.data ? String(stays.length - checkedIn) : "—"}
          caption={
            list.data
              ? `${shortlet ? "Unit" : "Room"} stays still due`
              : undefined
          }
        />
        <Kpi
          icon={BedDouble}
          tone="green"
          label={shortlet ? "Units ready" : "Rooms ready"}
          value={String(readyRooms)}
          action={
            <ArrowButton
              onClick={() => setModal({ kind: "readiness" })}
              className="text-xs"
            >
              View arrival readiness
            </ArrowButton>
          }
        />
      </div>

      <section className="mt-4 flex min-w-0 flex-col rounded-xl border border-line bg-surface px-4 py-4 sm:px-5">
        <h2 className="text-lg font-bold text-ink">
          {isToday ? "Today’s arrivals" : `Arrivals · ${fullDay(date)}`}
        </h2>

        <div className="mt-3 flex items-center gap-3">
          <SearchField
            value={search}
            disabled={Boolean(failed)}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="Search guest or reference"
          />
          <FilterMenu
            disabled={Boolean(failed)}
            shortlet={shortlet}
            statuses={statuses.map((status) => ({
              value: status,
              label:
                status === "PARTIAL"
                  ? "Partially checked in"
                  : (rowStatusLabel(stays, status) ?? humanize(status)),
            }))}
            offers={offers}
            sources={sources}
            filters={filters}
            count={activeCount}
            onApply={(next) => {
              setFilters(next);
              setPage(1);
            }}
            onReset={() => {
              setFilters(emptyFilters);
              setPendingOnly(false);
              setPage(1);
            }}
          />
        </div>

        {!failed && chips.length > 0 ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {chips.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex h-7 items-center gap-1.5 rounded-full bg-brand-50 pr-1.5 pl-3 text-xs font-semibold text-brand-600"
              >
                {chip.label}
                <button
                  type="button"
                  aria-label={`Remove ${chip.label}`}
                  onClick={() => {
                    chip.clear();
                    setPage(1);
                  }}
                  className={cn(
                    "flex size-5 items-center justify-center rounded-full hover:bg-brand-100",
                    focusRing,
                  )}
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
            <ArrowButton onClick={clearAll} className="ml-auto text-xs">
              Clear filters
            </ArrowButton>
          </div>
        ) : null}

        {!failed && isToday && unresolved.length > 0 ? (
          <div className="mt-3 flex flex-col gap-2">
            <Callout
              tone="info"
              title={`${unresolved.length} unresolved arrival${unresolved.length === 1 ? "" : "s"} from a previous day`}
              action={
                <ArrowButton
                  onClick={() =>
                    setModal({ kind: "unresolved", rows: unresolved })
                  }
                  className="text-xs underline"
                >
                  Review overdue arrival{unresolved.length === 1 ? "" : "s"}
                </ArrowButton>
              }
            />
          </div>
        ) : null}

        <div className="mt-3">
          {failed ? (
            <>
              <DataTable head={head.slice(0, 7)} rows={[]} />
              <LoadError
                error={failed}
                onRetry={() => list.refetch()}
                retrying={list.isFetching}
                className="py-12"
              />
            </>
          ) : !list.data ? (
            <PageSpinner />
          ) : groups.length === 0 ? (
            <>
              <DataTable head={head.slice(0, 7)} rows={[]} />
              <EmptyState
                icon={CalendarCheck}
                title={
                  isToday
                    ? "No arrivals expected today"
                    : `No arrivals expected on ${fullDay(date)}`
                }
                description="Bookings scheduled to arrive on this date will appear here."
              />
            </>
          ) : rows.length === 0 ? (
            <>
              <DataTable head={head.slice(0, 7)} rows={[]} />
              <EmptyState
                icon={Search}
                title="No matching arrivals"
                description="Try a different search or adjust your filters."
                action={
                  <button
                    type="button"
                    onClick={clearAll}
                    className={secondaryAction}
                  >
                    Clear search and filters
                  </button>
                }
              />
            </>
          ) : (
            <DataTable head={head} rows={tableRows} minWidth={960} />
          )}
        </div>

        {!failed && rows.length > 0 ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-ink-muted">
              Showing {(currentPage - 1) * pageSize + 1}–
              {Math.min(currentPage * pageSize, rows.length)} of {rows.length}{" "}
              {filtering ? "matching " : ""}reservations
            </p>
            {pages > 1 ? (
              <Pagination page={currentPage} pages={pages} onChange={setPage} />
            ) : null}
          </div>
        ) : null}
      </section>

      <Link href={hrefs.frontDesk} className={cn(textLink, "mt-4 self-start")}>
        <ChevronLeft className="size-3.5" aria-hidden="true" />
        Back to Front Desk
      </Link>

      <DeskModalHost
        today={today}
        modal={modal}
        onChange={setModal}
        onViewArrivals={viewArrivals}
      />
    </div>
  );
}

function RowMenu({
  group,
  href,
  canView,
  canReserve,
  onLate,
  onNoShow,
}: {
  group: ReservationGroup;
  href: string;
  canView: boolean;
  canReserve: boolean;
  onLate: () => void;
  onNoShow: () => void;
}) {
  const pending = group.rows.every((row) => !isDone(row.status));
  if (!canView && !(pending && canReserve)) return null;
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
      panelClassName="w-52"
    >
      {(close) => (
        <>
          {canView ? (
            <Link
              href={href}
              role="menuitem"
              onClick={close}
              className={menuItemClasses}
            >
              View reservation
            </Link>
          ) : null}
          {pending && canReserve ? (
            <>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onLate();
                  close();
                }}
                className={menuItemClasses}
              >
                Record late arrival
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onNoShow();
                  close();
                }}
                className={cn(menuItemClasses, "text-danger")}
              >
                Mark as no-show
              </button>
            </>
          ) : null}
        </>
      )}
    </Menu>
  );
}

function FilterMenu({
  disabled,
  shortlet,
  statuses,
  offers,
  sources,
  filters,
  count,
  onApply,
  onReset,
}: {
  disabled: boolean;
  shortlet: boolean;
  statuses: { value: string; label: string }[];
  offers: string[];
  sources: { value: string; label: string }[];
  filters: Filters;
  count: number;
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
        htmlFor={`filter-${id}`}
        className="mb-1 block text-xs font-semibold text-ink"
      >
        {label}
      </label>
      <select
        id={`filter-${id}`}
        value={draft[id]}
        onChange={(event) => setDraft({ ...draft, [id]: event.target.value })}
        className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-[13px] text-ink outline-none focus:border-brand-500"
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
  if (disabled) {
    return (
      <button
        type="button"
        disabled
        className={cn(secondaryAction, "border-line text-ink-muted")}
      >
        <SlidersHorizontal className="size-4" aria-hidden="true" />
        Filters
      </button>
    );
  }
  return (
    <Menu
      align="end"
      panelRole="dialog"
      triggerLabel="Filters"
      triggerClassName={(open) =>
        cn(
          "inline-flex h-10 items-center gap-2 rounded-lg border px-4 text-[13px] font-semibold whitespace-nowrap transition-colors",
          count > 0 || open
            ? "border-brand-500 bg-brand-50 text-brand-600"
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
          {count > 0 ? `Filters (${count})` : "Filters"}
        </span>
      }
      panelClassName="mt-1 w-[280px] p-4"
    >
      {(close) => (
        <div>
          <div className="flex items-center justify-between">
            <p className="text-[15px] font-bold text-ink">Filter arrivals</p>
            <button
              type="button"
              aria-label="Close filters"
              onClick={close}
              className={cn(
                "flex size-7 items-center justify-center rounded text-ink-muted hover:bg-canvas",
                focusRing,
              )}
            >
              <X className="size-4" />
            </button>
          </div>
          <div className="mt-3 flex flex-col gap-3">
            {select("status", "Check-in status", "All statuses", statuses)}
            {select(
              "offer",
              shortlet ? "Booked unit" : "Room type",
              shortlet ? "All units" : "All room types",
              offers.map((offer) => ({ value: offer, label: offer })),
            )}
            {select("source", "Booking source", "All sources", sources)}
            {select("time", "Expected arrival time", "Any time", timeOptions)}
          </div>
          <div className="mt-4 flex justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setDraft(emptyFilters);
                onReset();
                close();
              }}
              className={cn(secondaryAction, "h-9 flex-1")}
            >
              Reset filters
            </button>
            <button
              type="button"
              onClick={() => {
                onApply(draft);
                close();
              }}
              className={cn(primaryAction, "h-9 flex-1")}
            >
              Apply filters
            </button>
          </div>
        </div>
      )}
    </Menu>
  );
}
