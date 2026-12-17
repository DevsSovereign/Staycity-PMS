"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarCheck,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Ellipsis,
  LogOut,
  Search,
  SlidersHorizontal,
  TriangleAlert,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { Menu, menuItemClasses } from "@/components/ui/menu";
import { PageSpinner } from "@/components/ui/page-spinner";
import { fullDay, naira, shiftKey } from "@/lib/data/front-desk";
import {
  balanceOf,
  departureCounts,
  departureStatus,
  departureStatusOptions,
  expectedCell,
  paymentStatusOptions,
  roomsLabel,
  type Departure,
  type DepartureStatus,
} from "@/lib/data/front-desk-departures";
import {
  retryDepartures,
  useDepartureData,
  useDeparturePreview,
  findDeparture,
} from "@/lib/front-desk/departures-store";
import { useToday } from "@/lib/rooms/registration-store";
import { cn } from "@/lib/utils/cn";
import { Spinner } from "./arrival-readiness";
import { ChangeRoomFlow, type ChangeRoomStep } from "./change-room";
import { CheckOutFlow, type CheckOutMode } from "./check-out";
import { ExtendStayFlow, LateCheckOutFlow } from "./stay-flows";
import {
  ArrowButton,
  ArrowLink,
  Breadcrumb,
  Callout,
  DataTable,
  DatePicker,
  DeskPreviewBar,
  EmptyState,
  Kpi,
  Pill,
  deskHrefs,
  focusRing,
  primaryAction,
  secondaryAction,
  textLink,
  type Tone,
} from "./front-desk-parts";

type Filters = {
  status: string;
  payment: string;
  roomType: string;
  source: string;
};

const emptyFilters: Filters = {
  status: "",
  payment: "",
  roomType: "",
  source: "",
};

const pageSize = 6;

const statusTones: Record<DepartureStatus, Tone> = {
  pending: "amber",
  overdue: "red",
  partial: "blue",
  "checked-out": "green",
  unconfirmed: "amber",
};

type Modal = { reference: string; mode: CheckOutMode } | null;

type Flow =
  | null
  | { kind: "late"; reference: string }
  | { kind: "extend"; reference: string }
  | { kind: "change"; reference: string; initial: ChangeRoomStep };

export function DeparturesPage({
  propertyId,
  review,
}: {
  propertyId: string;
  review: boolean;
}) {
  const today = useToday();
  const preview = useDeparturePreview();
  if (!today) return <PageSpinner />;
  return (
    <DeparturesView
      key={preview.scenario}
      propertyId={propertyId}
      today={today}
      review={review}
      initialDate={
        preview.scenario.startsWith("group") ? shiftKey(today, 3) : today
      }
    />
  );
}

function DeparturesView({
  propertyId,
  today,
  review,
  initialDate,
}: {
  propertyId: string;
  today: string;
  review: boolean;
  initialDate: string;
}) {
  const preview = useDeparturePreview();
  const hrefs = deskHrefs(propertyId);
  const [date, setDate] = useState(initialDate);
  const [overdueView, setOverdueView] = useState(
    review && initialDate === today,
  );
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<Modal>(null);
  const [flow, setFlow] = useState<Flow>(null);
  const [retrying, setRetrying] = useState(false);
  const router = useRouter();
  const data = useDepartureData(date, today);
  if (!data) return <PageSpinner />;

  const failed = preview.scenario === "load-error";
  const isToday = date === today;
  const flowStay = flow ? findDeparture(data, flow.reference) : null;
  const counts = departureCounts(data.departures);
  const openUnresolved = data.unresolved.filter(
    (item) => departureStatus(item) !== "checked-out",
  );
  const showOverdue = overdueView && isToday;
  const all = showOverdue ? data.unresolved : data.departures;
  const stayHref = (reference: string) =>
    hrefs.stay(reference, isToday ? undefined : date, "departures");

  const query = search.trim().toLowerCase();
  const rows = all.filter((departure) => {
    if (
      query &&
      ![departure.guest, departure.reference, roomsLabel(departure)].some(
        (value) => value.toLowerCase().includes(query),
      )
    )
      return false;
    if (filters.status && departureStatus(departure) !== filters.status)
      return false;
    if (filters.payment === "paid" && balanceOf(departure) > 0) return false;
    if (filters.payment === "due" && balanceOf(departure) === 0) return false;
    if (
      filters.roomType &&
      !departure.rooms.some((room) => room.typeName === filters.roomType)
    )
      return false;
    if (filters.source && departure.source !== filters.source) return false;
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

  const action = (departure: Departure) => {
    const status = departureStatus(departure);
    if (status === "checked-out") {
      return (
        <ArrowLink href={stayHref(departure.reference)}>View stay</ArrowLink>
      );
    }
    if (status === "unconfirmed") {
      return (
        <ArrowButton
          onClick={() =>
            setModal({ reference: departure.reference, mode: "status" })
          }
        >
          Check status
        </ArrowButton>
      );
    }
    return (
      <ArrowButton
        onClick={() =>
          setModal({ reference: departure.reference, mode: "check-out" })
        }
      >
        {showOverdue
          ? "Review stay"
          : status === "partial"
            ? "Continue check-out"
            : "Check out"}
      </ArrowButton>
    );
  };

  const head = [
    "Guest",
    "Reservation",
    "Room",
    "Expected check-out",
    "Balance due",
    "Status",
    "Action",
    <span key="menu" className="sr-only">
      More actions
    </span>,
  ];

  const tableRows = visible.map((departure) => {
    const status = departureStatus(departure);
    const balance = balanceOf(departure);
    const done = departure.rooms.filter((room) => room.checkedOut).length;
    return {
      key: departure.reference,
      cells: [
        <span key="g" className="font-semibold whitespace-nowrap">
          {departure.guest}
        </span>,
        <Link
          key="r"
          href={hrefs.reservation(departure.reference)}
          className={cn(
            "rounded text-brand-500 hover:text-brand-700 hover:underline",
            focusRing,
          )}
        >
          {departure.reference}
        </Link>,
        <span key="room" className="whitespace-nowrap">
          {roomsLabel(departure)}
        </span>,
        <span key="t" className="whitespace-nowrap">
          {expectedCell(departure, date)}
        </span>,
        <span
          key="b"
          className={cn(
            "whitespace-nowrap",
            balance > 0 && "font-semibold text-[#b25e09]",
          )}
        >
          {naira(balance)}
        </span>,
        <Pill key="s" tone={statusTones[status]}>
          {status === "partial"
            ? `${done} of ${departure.rooms.length} checked out`
            : departureStatusOptions.find((o) => o.value === status)?.label}
        </Pill>,
        action(departure),
        <RowMenu
          key="m"
          departure={departure}
          stayHref={stayHref(departure.reference)}
          onLate={() =>
            setFlow({ kind: "late", reference: departure.reference })
          }
          onExtend={() =>
            setFlow({ kind: "extend", reference: departure.reference })
          }
          onCheckOut={() =>
            setModal({ reference: departure.reference, mode: "check-out" })
          }
          onPayment={() =>
            setModal({ reference: departure.reference, mode: "payment" })
          }
        />,
      ],
    };
  });

  const roomTypes = [
    ...new Set(
      all.flatMap((departure) => departure.rooms.map((room) => room.typeName)),
    ),
  ].sort();
  const sources = [...new Set(all.map((departure) => departure.source))].sort();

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
            setOverdueView(false);
            setPage(1);
          }}
        />
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          icon={Users}
          tone="blue"
          label="Expected departures"
          value={failed ? "—" : String(counts.expected)}
        />
        <Kpi
          icon={LogOut}
          tone="green"
          label="Checked out"
          value={failed ? "—" : String(counts.checkedOut)}
        />
        <Kpi
          icon={Clock}
          tone="amber"
          label="Pending check-out"
          value={failed ? "—" : String(counts.pending)}
        />
        <Kpi
          icon={Wallet}
          tone="amber"
          label="Outstanding balances"
          value={failed ? "—" : naira(counts.outstanding)}
          caption={
            failed
              ? undefined
              : `Across ${counts.owing} departing reservation${
                  counts.owing === 1 ? "" : "s"
                }`
          }
        />
      </div>

      <section className="mt-4 flex min-w-0 flex-col rounded-xl border border-line bg-surface px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-ink">
            {showOverdue
              ? "Overdue departures"
              : isToday
                ? "Today’s departures"
                : `Departures on ${fullDay(date)}`}
          </h2>
          {showOverdue ? (
            <button
              type="button"
              onClick={() => {
                setOverdueView(false);
                clearAll();
              }}
              className={cn(textLink, "text-xs")}
            >
              Back to today&apos;s departures
            </button>
          ) : null}
        </div>

        <div className="mt-3 flex items-center gap-3">
          <label className="relative block min-w-0 flex-1">
            <span className="sr-only">Search guest, reference or room</span>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search guest, reference or room"
              className="h-10 w-full rounded-lg border border-line bg-surface pr-9 pl-9 text-[13px] text-ink outline-none placeholder:text-ink-placeholder hover:border-line-strong focus:border-brand-500"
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
            filters={filters}
            count={activeCount}
            roomTypes={roomTypes}
            sources={sources}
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

        {!failed && isToday && !showOverdue && openUnresolved.length > 0 ? (
          <Callout
            tone="info"
            className="mt-3 py-2"
            title={`${openUnresolved.length} unresolved departure${
              openUnresolved.length === 1 ? "" : "s"
            } from yesterday`}
            action={
              <ArrowButton
                onClick={() => {
                  setOverdueView(true);
                  clearAll();
                }}
                className="text-xs"
              >
                {openUnresolved.length === 1
                  ? "Review overdue departure"
                  : "Review overdue departures"}
              </ArrowButton>
            }
          />
        ) : null}

        <div className="mt-3">
          {failed ? (
            <EmptyState
              icon={TriangleAlert}
              tone="red"
              title="Unable to load departures"
              description="Something went wrong. Please try again."
              action={
                <button
                  type="button"
                  disabled={retrying}
                  aria-busy={retrying || undefined}
                  onClick={() => {
                    setRetrying(true);
                    setTimeout(() => {
                      setRetrying(false);
                      retryDepartures();
                    }, 900);
                  }}
                  className={cn(primaryAction, "min-w-[110px]")}
                >
                  {retrying ? <Spinner /> : "Try again"}
                </button>
              }
            />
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
            <DataTable head={head} rows={tableRows} minWidth={900} />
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
          key={`${modal.reference}-${modal.mode}`}
          date={date}
          today={today}
          data={data}
          reference={modal.reference}
          mode={modal.mode}
          stayHref={stayHref(modal.reference)}
          onClose={() => setModal(null)}
        />
      ) : null}
      {flow && flowStay && flow.kind === "late" ? (
        <LateCheckOutFlow
          date={date}
          today={today}
          stay={flowStay}
          onClose={() => setFlow(null)}
          onBackToDepartures={() => setFlow(null)}
          onViewStay={() => router.push(stayHref(flow.reference))}
        />
      ) : null}
      {flow && flowStay && flow.kind === "extend" ? (
        <ExtendStayFlow
          date={date}
          today={today}
          data={data}
          stay={flowStay}
          onClose={() => setFlow(null)}
          onBackToDepartures={() => setFlow(null)}
          onViewStay={() => router.push(stayHref(flow.reference))}
          onReviewRoomChange={(roomId, to) =>
            setFlow({
              kind: "change",
              reference: flow.reference,
              initial: { kind: "confirm", roomId, to },
            })
          }
        />
      ) : null}
      {flow && flowStay && flow.kind === "change" ? (
        <ChangeRoomFlow
          date={date}
          today={today}
          data={data}
          reference={flow.reference}
          initial={flow.initial}
          inHouseHref={hrefs.inHouse}
          onClose={() => setFlow(null)}
        />
      ) : null}
      <DeskPreviewBar page="departures" />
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
  departure,
  stayHref,
  onLate,
  onExtend,
  onCheckOut,
  onPayment,
}: {
  departure: Departure;
  stayHref: string;
  onLate: () => void;
  onExtend: () => void;
  onCheckOut: () => void;
  onPayment: () => void;
}) {
  const status = departureStatus(departure);
  const open = status !== "checked-out" && status !== "unconfirmed";
  const balance = balanceOf(departure);
  const icon = "size-4 text-ink-muted";
  return (
    <Menu
      align="end"
      floating
      triggerLabel={`More actions for ${departure.guest}`}
      triggerClassName={cn(
        "flex size-8 items-center justify-center rounded-md text-ink hover:bg-canvas",
        focusRing,
      )}
      trigger={<Ellipsis className="size-4" aria-hidden="true" />}
      panelClassName="w-48"
    >
      {(close) => (
        <>
          {open ? (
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
          {balance > 0 ? (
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
          {open ? (
            <>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  close();
                  onLate();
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
                  onExtend();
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
  roomTypes,
  sources,
  onApply,
  onReset,
}: {
  filters: Filters;
  count: number;
  roomTypes: string[];
  sources: string[];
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
              departureStatusOptions,
            )}
            {select(
              "payment",
              "Payment status",
              "All payment statuses",
              paymentStatusOptions,
            )}
            {select(
              "roomType",
              "Room type",
              "All room types",
              roomTypes.map((type) => ({ value: type, label: type })),
            )}
            {select(
              "source",
              "Booking source",
              "All booking sources",
              sources.map((source) => ({ value: source, label: source })),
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
