"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BedDouble,
  CalendarCheck,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  ConciergeBell,
  Ellipsis,
  Search,
  SlidersHorizontal,
  TriangleAlert,
  X,
} from "lucide-react";
import { Menu, menuItemClasses } from "@/components/ui/menu";
import {
  activeArrivals,
  bookedLabel,
  bookingSources,
  deskCounts,
  fullDay,
  pendingStays,
  readinessOf,
  stampLabel,
  statusOf,
  stayRange,
  type Arrival,
  type ArrivalStatus,
  type DeskData,
} from "@/lib/data/front-desk";
import {
  markNoShow,
  recordLateArrival,
  retryLoad,
  useDeskData,
  useDeskPreview,
} from "@/lib/front-desk/front-desk-store";
import { useToday } from "@/lib/rooms/registration-store";
import { cn } from "@/lib/utils/cn";
import { Spinner } from "./arrival-readiness";
import { DeskModalHost, type DeskModal } from "./desk-modals";
import {
  ArrivalPill,
  ArrowButton,
  ArrowLink,
  Breadcrumb,
  Callout,
  DataTable,
  DatePicker,
  DeskPreviewBar,
  EmptyState,
  Kpi,
  deskHrefs,
  focusRing,
  primaryAction,
  secondaryAction,
  textLink,
} from "./front-desk-parts";
import { PageSpinner } from "@/components/ui/page-spinner";

type Filters = {
  status: string;
  typeId: string;
  source: string;
  time: string;
};

const emptyFilters: Filters = { status: "", typeId: "", source: "", time: "" };

const statusOptions: { value: ArrivalStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "late", label: "Late arrival recorded" },
  { value: "partial", label: "Partially checked in" },
  { value: "checked-in", label: "Checked in" },
  { value: "unconfirmed", label: "Check-in unconfirmed" },
];

const timeOptions = [
  { value: "morning", label: "Before 12:00 pm", test: (m: number) => m < 720 },
  {
    value: "afternoon",
    label: "12:00 pm – 5:00 pm",
    test: (m: number) => m >= 720 && m < 1020,
  },
  { value: "evening", label: "After 5:00 pm", test: (m: number) => m >= 1020 },
];

const pageSize = 6;

export type ArrivalsIntent = {
  typeId?: string;
  pending?: boolean;
  review?: boolean;
  readiness?: boolean;
};

export function ArrivalsPage({
  propertyId,
  intent,
}: {
  propertyId: string;
  intent: ArrivalsIntent;
}) {
  const today = useToday();
  const data = useDeskData();
  if (!today || !data) return <PageSpinner />;
  return (
    <ArrivalsView
      key={`${data.type}`}
      propertyId={propertyId}
      today={today}
      data={data}
      intent={intent}
    />
  );
}

function ArrivalsView({
  propertyId,
  today,
  data,
  intent,
}: {
  propertyId: string;
  today: string;
  data: DeskData;
  intent: ArrivalsIntent;
}) {
  const preview = useDeskPreview();
  const hrefs = deskHrefs(propertyId);
  const [date, setDate] = useState(today);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Filters>({
    ...emptyFilters,
    typeId: intent.typeId ?? "",
  });
  const [pendingOnly, setPendingOnly] = useState(Boolean(intent.pending));
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<DeskModal>(
    intent.review
      ? { kind: "unresolved" }
      : intent.readiness
        ? { kind: "readiness" }
        : null,
  );
  const [retrying, setRetrying] = useState(false);

  const shortlet = data.type === "shortlet";
  const failed = preview.scenario === "load-error";
  const counts = deskCounts(data);
  const isToday = date === today;
  const all = isToday ? activeArrivals(data) : [];
  const unconfirmed = all.filter((item) => item.unconfirmed);
  const readiness = readinessOf(data);

  const query = search.trim().toLowerCase();
  const time = timeOptions.find((option) => option.value === filters.time);
  const rows = all.filter((arrival) => {
    if (
      query &&
      ![arrival.guest, arrival.reference, arrival.email, arrival.phone].some(
        (value) => value.toLowerCase().includes(query),
      )
    )
      return false;
    if (filters.status && statusOf(arrival) !== filters.status) return false;
    if (pendingOnly && pendingStays(arrival).length === 0) return false;
    if (filters.typeId) {
      const stays = pendingOnly ? pendingStays(arrival) : arrival.stays;
      if (!stays.some((stay) => stay.typeId === filters.typeId)) return false;
    }
    if (filters.source && arrival.source !== filters.source) return false;
    if (time && !time.test(arrival.minutes)) return false;
    return true;
  });

  const activeCount =
    Object.values(filters).filter(Boolean).length + (pendingOnly ? 1 : 0);
  const filtering = activeCount > 0 || query !== "";
  const affectedView = Boolean(filters.typeId && pendingOnly);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visible = affectedView
    ? rows
    : rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const filterType = data.types.find((type) => type.id === filters.typeId);
  const typeRisk = readiness.find((row) => row.type.id === filters.typeId);

  const clearAll = () => {
    setSearch("");
    setFilters(emptyFilters);
    setPendingOnly(false);
    setPage(1);
  };

  const viewArrivals = (typeId?: string) => {
    setSearch("");
    setFilters({ ...emptyFilters, typeId: typeId ?? "" });
    setPendingOnly(Boolean(typeId));
    setPage(1);
    setDate(today);
  };

  const typeChip = (id: string) => {
    const type = data.types.find((item) => item.id === id);
    if (!type) return id;
    return shortlet && type.unit ? type.unit : type.name;
  };

  const chips = [
    filters.typeId
      ? {
          key: "type",
          label: typeChip(filters.typeId),
          clear: () => setFilters({ ...filters, typeId: "" }),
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
          label: `Status: ${statusOptions.find((o) => o.value === filters.status)?.label}`,
          clear: () => setFilters({ ...filters, status: "" }),
        }
      : null,
    filters.source
      ? {
          key: "source",
          label: `Source: ${filters.source}`,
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

  const action = (arrival: Arrival) => {
    const status = statusOf(arrival);
    if (status === "checked-in")
      return (
        <ArrowLink href={hrefs.reservation(arrival.reference)}>
          View stay
        </ArrowLink>
      );
    if (status === "unconfirmed")
      return (
        <ArrowButton
          onClick={() =>
            setModal({
              kind: "check-in",
              reference: arrival.reference,
              mode: "status",
            })
          }
        >
          Check status
        </ArrowButton>
      );
    return (
      <ArrowButton
        onClick={() =>
          setModal({
            kind: "check-in",
            reference: arrival.reference,
            mode: "check-in",
          })
        }
      >
        {status === "partial" ? "Continue check-in" : "Check in"}
      </ArrowButton>
    );
  };

  const head = [
    "Guest",
    "Reservation",
    shortlet ? "Booked unit" : affectedView ? "Booked room type" : "Room type",
    "Expected arrival",
    "Status",
    "Action",
    <span key="menu" className="sr-only">
      More actions
    </span>,
  ];

  const tableRows = visible.map((arrival) => {
    const status = statusOf(arrival);
    const done = arrival.stays.filter((stay) => stay.checkedIn).length;
    return {
      key: arrival.reference,
      cells: [
        <span key="g" className="font-semibold">
          {arrival.guest}
        </span>,
        arrival.reference,
        <span key="t" className="block">
          <span className="block">{bookedLabel(data, arrival)}</span>
          <span className="block text-[11px] text-ink-subtle">
            {stayRange(arrival.checkIn, arrival.checkOut)}
          </span>
        </span>,
        arrival.arrival,
        <ArrivalPill
          key="s"
          status={status}
          partial={`${done} of ${arrival.stays.length} checked in`}
        />,
        action(arrival),
        <RowMenu
          key="m"
          arrival={arrival}
          href={hrefs.reservation(arrival.reference)}
          onLate={() => recordLateArrival(today, arrival.reference)}
          onNoShow={() => markNoShow(today, arrival.reference)}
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
          value={failed ? "—" : String(isToday ? counts.expected : 0)}
          caption={
            failed
              ? undefined
              : shortlet
                ? "Reservations due today"
                : "Reservations"
          }
        />
        <Kpi
          icon={Clock}
          tone="blue"
          label="Checked in"
          value={failed ? "—" : String(isToday ? counts.checkedIn : 0)}
          caption={failed ? undefined : shortlet ? "Completed today" : "Today"}
        />
        <Kpi
          icon={CalendarDays}
          tone="amber"
          label="Pending check-in"
          value={failed ? "—" : String(isToday ? counts.pending : 0)}
          caption={failed ? undefined : "Reservations still due"}
        />
        <Kpi
          icon={BedDouble}
          tone="green"
          label={shortlet ? "Units ready" : "Rooms ready"}
          value={failed ? "—" : String(counts.ready)}
          action={
            failed ? undefined : (
              <ArrowButton
                onClick={() => setModal({ kind: "readiness" })}
                className="text-xs"
              >
                View arrival readiness
              </ArrowButton>
            )
          }
        />
      </div>
      {unconfirmed.length > 0 && data.activity[0] ? (
        <p className="mt-2 text-xs text-ink-muted">
          Last confirmed: {stampLabel(data.activity[0].at, "long")}
        </p>
      ) : null}

      <section className="mt-4 flex min-w-0 flex-col rounded-xl border border-line bg-surface px-4 py-4 sm:px-5">
        <h2 className="text-lg font-bold text-ink">
          {isToday ? "Today’s arrivals" : `Arrivals · ${fullDay(date)}`}
        </h2>

        <div className="mt-3 flex items-center gap-3">
          <label className="relative block min-w-0 flex-1">
            <span className="sr-only">Search guest, reference or contact</span>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              value={search}
              disabled={failed}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search guest, reference or contact"
              className="h-10 w-full rounded-lg border border-line bg-surface pr-9 pl-9 text-[13px] text-ink outline-none placeholder:text-ink-placeholder hover:border-line-strong focus:border-brand-500 disabled:bg-[#f2f4f7]"
            />
            {search ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch("")}
                className={cn(
                  "absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded text-ink-muted hover:bg-canvas",
                  focusRing,
                )}
              >
                <X className="size-4" />
              </button>
            ) : null}
          </label>
          <FilterMenu
            disabled={failed}
            data={data}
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
            {affectedView ? (
              <ArrowButton onClick={clearAll} className="ml-auto text-xs">
                Clear filters
              </ArrowButton>
            ) : null}
          </div>
        ) : null}

        {!failed && isToday ? (
          <div className="mt-3 flex flex-col gap-2">
            {affectedView && typeRisk && typeRisk.atRisk > 0 && filterType ? (
              <Callout
                tone="warning"
                title={
                  shortlet && filterType.unit
                    ? `Booked ${filterType.unit} is not Ready`
                    : `${typeRisk.atRisk} ${filterType.name} room stay${
                        typeRisk.atRisk === 1 ? "" : "s"
                      } at risk`
                }
                action={
                  <ArrowButton
                    onClick={() =>
                      setModal({
                        kind: "type",
                        typeId: filterType.id,
                        fromReadiness: false,
                      })
                    }
                    className="text-xs"
                  >
                    Review readiness
                  </ArrowButton>
                }
              >
                {shortlet && filterType.unit
                  ? "The specific booked unit is still being cleaned."
                  : "No eligible Ready room for their full stay right now."}
              </Callout>
            ) : null}
            {data.unresolved && !affectedView ? (
              <Callout
                tone="info"
                title="1 unresolved arrival from yesterday"
                action={
                  <ArrowButton
                    onClick={() => setModal({ kind: "unresolved" })}
                    className="text-xs underline"
                  >
                    Review overdue arrival
                  </ArrowButton>
                }
              />
            ) : null}
            {unconfirmed.length > 0 && !affectedView ? (
              <Callout tone="info">
                <span className="text-xs text-ink">
                  {unconfirmed.length} check-in
                  {unconfirmed.length === 1 ? " requires" : "s require"}{" "}
                  verification. Check its status before attempting again.
                </span>
              </Callout>
            ) : null}
          </div>
        ) : null}

        <div className="mt-3">
          {failed ? (
            <>
              <DataTable head={head.slice(0, 6)} rows={[]} />
              <EmptyState
                icon={TriangleAlert}
                tone="red"
                title="Unable to load arrivals"
                description="We couldn't retrieve the arrival records. Please try again."
                action={
                  <button
                    type="button"
                    disabled={retrying}
                    aria-busy={retrying || undefined}
                    onClick={() => {
                      setRetrying(true);
                      setTimeout(() => {
                        setRetrying(false);
                        retryLoad();
                      }, 900);
                    }}
                    className={cn(primaryAction, "min-w-[110px]")}
                  >
                    {retrying ? <Spinner /> : "Try again"}
                  </button>
                }
              />
            </>
          ) : all.length === 0 ? (
            <>
              <DataTable head={head.slice(0, 6)} rows={[]} />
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
              <DataTable head={head.slice(0, 6)} rows={[]} />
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
            <DataTable head={head} rows={tableRows} minWidth={820} />
          )}
        </div>

        {!failed && rows.length > 0 ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-ink-muted">
              {affectedView
                ? rows.length === 1
                  ? "Showing 1 affected reservation"
                  : `Showing all ${rows.length} affected reservations`
                : `Showing ${(currentPage - 1) * pageSize + 1}–${Math.min(
                    currentPage * pageSize,
                    rows.length,
                  )} of ${rows.length} ${filtering ? "matching " : ""}reservations`}
            </p>
            {!affectedView && pages > 1 ? (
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
        propertyId={propertyId}
        today={today}
        data={data}
        modal={modal}
        onChange={setModal}
        onViewArrivals={viewArrivals}
      />
      <DeskPreviewBar page="arrivals" />
    </div>
  );
}

function Pagination({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}) {
  const button = (active: boolean) =>
    cn(
      "flex size-8 items-center justify-center rounded-md border text-[13px] font-semibold transition-colors disabled:opacity-40",
      active
        ? "border-brand-500 bg-brand-500 text-white"
        : "border-line bg-surface text-ink hover:bg-canvas",
      focusRing,
    );
  return (
    <nav aria-label="Pagination" className="flex items-center gap-1.5">
      <button
        type="button"
        aria-label="Previous page"
        disabled={page === 1}
        onClick={() => onChange(page - 1)}
        className={button(false)}
      >
        <ChevronLeft className="size-4" />
      </button>
      {Array.from({ length: pages }, (_, i) => i + 1).map((number) => (
        <button
          key={number}
          type="button"
          aria-current={number === page ? "page" : undefined}
          onClick={() => onChange(number)}
          className={button(number === page)}
        >
          {number}
        </button>
      ))}
      <button
        type="button"
        aria-label="Next page"
        disabled={page === pages}
        onClick={() => onChange(page + 1)}
        className={button(false)}
      >
        <ChevronRight className="size-4" />
      </button>
    </nav>
  );
}

function RowMenu({
  arrival,
  href,
  onLate,
  onNoShow,
}: {
  arrival: Arrival;
  href: string;
  onLate: () => void;
  onNoShow: () => void;
}) {
  const status = statusOf(arrival);
  return (
    <Menu
      align="end"
      floating
      triggerLabel={`More actions for ${arrival.guest}`}
      triggerClassName={cn(
        "flex size-8 items-center justify-center rounded-md text-ink hover:bg-canvas",
        focusRing,
      )}
      trigger={<Ellipsis className="size-4" aria-hidden="true" />}
      panelClassName="w-52"
    >
      {(close) => (
        <>
          <Link
            href={href}
            role="menuitem"
            onClick={close}
            className={menuItemClasses}
          >
            View reservation
          </Link>
          {status === "pending" ? (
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
          ) : null}
          {status === "pending" || status === "late" ? (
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
          ) : null}
        </>
      )}
    </Menu>
  );
}

function FilterMenu({
  disabled,
  data,
  filters,
  count,
  onApply,
  onReset,
}: {
  disabled: boolean;
  data: DeskData;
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
            {select("status", "Check-in status", "All statuses", statusOptions)}
            {select(
              "typeId",
              data.type === "shortlet" ? "Booked unit" : "Room type",
              data.type === "shortlet" ? "All units" : "All room types",
              data.types.map((type) => ({ value: type.id, label: type.name })),
            )}
            {select(
              "source",
              "Booking source",
              "All sources",
              bookingSources.map((source) => ({
                value: source,
                label: source,
              })),
            )}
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
