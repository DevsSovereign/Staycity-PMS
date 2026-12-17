"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BedDouble,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Ellipsis,
  LogOut,
  Search,
  TriangleAlert,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import { Menu, menuItemClasses } from "@/components/ui/menu";
import { PageSpinner } from "@/components/ui/page-spinner";
import { dayMonth, naira } from "@/lib/data/front-desk";
import {
  balanceOf,
  bookedTypeLabel,
  inHouseCounts,
  inHouseList,
  inHouseStatus,
  inHouseStatusOptions,
  paymentStatusOptions,
  remainingRooms,
  shortTime,
  type Departure,
  type InHouseStatus,
} from "@/lib/data/front-desk-departures";
import {
  retryInHouse,
  useDepartureData,
  useDeparturePreview,
} from "@/lib/front-desk/departures-store";
import { useToday } from "@/lib/rooms/registration-store";
import { cn } from "@/lib/utils/cn";
import { Spinner } from "./arrival-readiness";
import {
  ChangeRoomFlow,
  startRoomChange,
  type ChangeRoomStep,
} from "./change-room";
import { CheckOutFlow } from "./check-out";
import { ExtendStayFlow, LateCheckOutFlow } from "./stay-flows";
import {
  ArrowLink,
  Breadcrumb,
  DeskPreviewBar,
  EmptyState,
  Kpi,
  deskHrefs,
  focusRing,
  primaryAction,
  secondaryAction,
  textLink,
} from "./front-desk-parts";
import { TinyPill } from "./stay-parts";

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

const statusTone: Record<InHouseStatus, "green" | "amber" | "red" | "blue"> = {
  "in-house": "green",
  due: "amber",
  overdue: "red",
  partial: "blue",
};

type Modal =
  | null
  | { kind: "checkout"; reference: string }
  | { kind: "payment"; reference: string }
  | { kind: "change"; reference: string; initial: ChangeRoomStep }
  | { kind: "late"; reference: string }
  | { kind: "extend"; reference: string };

export function InHousePage({ propertyId }: { propertyId: string }) {
  const today = useToday();
  const preview = useDeparturePreview();
  if (!today) return <PageSpinner />;
  return (
    <InHouseView key={preview.inHouse} propertyId={propertyId} today={today} />
  );
}

function InHouseView({
  propertyId,
  today,
}: {
  propertyId: string;
  today: string;
}) {
  const preview = useDeparturePreview();
  const hrefs = deskHrefs(propertyId);
  const data = useDepartureData(today, today);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<Modal>(null);
  const [retrying, setRetrying] = useState(false);
  const router = useRouter();
  if (!data) return <PageSpinner />;

  const failed = preview.inHouse === "load-error";
  const all = preview.inHouse === "empty" ? [] : inHouseList(data);
  const counts = inHouseCounts(all, today);
  const query = search.trim().toLowerCase();
  const rows = all.filter((stay) => {
    if (
      query &&
      ![
        stay.stayingGuest,
        stay.guest,
        stay.reference,
        ...remainingRooms(stay).map((room) => room.number),
      ].some((value) => value.toLowerCase().includes(query))
    )
      return false;
    if (filters.status && inHouseStatus(stay, today) !== filters.status)
      return false;
    if (filters.payment === "paid" && balanceOf(stay) > 0) return false;
    if (filters.payment === "due" && balanceOf(stay) === 0) return false;
    if (
      filters.roomType &&
      !stay.rooms.some((room) => room.typeName === filters.roomType)
    )
      return false;
    if (filters.source && stay.source !== filters.source) return false;
    return true;
  });
  const activeCount = Object.values(filters).filter(Boolean).length;
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visible = rows.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const roomTypes = [
    ...new Set(all.flatMap((stay) => stay.rooms.map((room) => room.typeName))),
  ].sort();
  const sources = [...new Set(all.map((stay) => stay.source))].sort();

  const clearAll = () => {
    setSearch("");
    setFilters(emptyFilters);
    setPage(1);
  };

  const stayFor = (reference: string) =>
    all.find((stay) => stay.reference === reference) ??
    inHouseList(data).find((stay) => stay.reference === reference);

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-28 sm:px-6">
      <Breadcrumb
        items={[
          { label: "Front Desk", href: hrefs.frontDesk },
          { label: "In-house guests" },
        ]}
      />
      <h1 className="mt-2 text-[28px] leading-tight font-bold text-ink">
        In-house guests
      </h1>
      <p className="mt-1 text-[13px] text-ink-muted">
        Manage guests currently staying at your property.
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          icon={UserRound}
          tone="blue"
          label="Current guests"
          value={failed ? "—" : String(counts.guests)}
          caption={failed ? undefined : "Checked-in guests"}
        />
        <Kpi
          icon={BedDouble}
          tone="blue"
          label="Occupied rooms"
          value={failed ? "—" : String(counts.rooms)}
          caption={failed ? undefined : "Physical rooms occupied"}
        />
        <Kpi
          icon={LogOut}
          tone="green"
          label="Departing today"
          value={failed ? "—" : String(counts.departing)}
          caption={failed ? undefined : "Reservations still in-house"}
        />
        <Kpi
          icon={Wallet}
          tone="amber"
          label="Outstanding balances"
          value={failed ? "—" : naira(counts.outstanding)}
          caption={
            failed || counts.owing === 0
              ? undefined
              : `Across ${counts.owing} active reservation${
                  counts.owing === 1 ? "" : "s"
                }`
          }
        />
      </div>

      <section className="mt-4 flex min-w-0 flex-col rounded-xl border border-line bg-surface px-4 py-4 sm:px-5">
        <h2 className="text-lg font-bold text-ink">Active stays</h2>
        <div className="mt-3 flex items-center gap-3">
          <label className="relative block min-w-0 flex-1">
            <span className="sr-only">Search guest, reservation or room</span>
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
              placeholder="Search guest, reservation or room"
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

        <div className="mt-3">
          {failed ? (
            <EmptyState
              icon={TriangleAlert}
              tone="red"
              title="Unable to load in-house guests"
              description="We could not retrieve active stays. Please try again."
              action={
                <button
                  type="button"
                  disabled={retrying}
                  aria-busy={retrying || undefined}
                  onClick={() => {
                    setRetrying(true);
                    setTimeout(() => {
                      setRetrying(false);
                      retryInHouse();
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
              icon={BedDouble}
              title="No guests in-house"
              description="Guests will appear here once check-in is completed."
              action={
                <Link href={hrefs.arrivals} className={secondaryAction}>
                  View arrivals
                </Link>
              }
            />
          ) : rows.length === 0 ? (
            <EmptyState
              icon={UserRound}
              title="No matching stays"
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
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] border-collapse text-left text-[13px]">
                <thead>
                  <tr className="bg-[#eef1f5] text-xs text-ink-muted">
                    {[
                      "Guest / reservation",
                      "Room(s)",
                      "Booked room type",
                      "Expected check-out",
                      "Balance due",
                      "Stay status",
                      "Action",
                    ].map((label, index) => (
                      <th
                        key={label}
                        scope="col"
                        className={cn(
                          "px-3 py-2.5 font-medium whitespace-nowrap",
                          index === 0 && "rounded-l-md",
                        )}
                      >
                        {label}
                      </th>
                    ))}
                    <th scope="col" className="rounded-r-md px-3 py-2.5">
                      <span className="sr-only">More actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((stay) => (
                    <StayRow
                      key={stay.reference}
                      stay={stay}
                      today={today}
                      stayHref={hrefs.stay(stay.reference)}
                      onLate={() =>
                        setModal({ kind: "late", reference: stay.reference })
                      }
                      onExtend={() =>
                        setModal({ kind: "extend", reference: stay.reference })
                      }
                      onCheckOut={() =>
                        setModal({
                          kind: "checkout",
                          reference: stay.reference,
                        })
                      }
                      onChange={() =>
                        setModal({
                          kind: "change",
                          reference: stay.reference,
                          initial: startRoomChange(stay),
                        })
                      }
                      onPayment={() =>
                        setModal({ kind: "payment", reference: stay.reference })
                      }
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {!failed && rows.length > 0 ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-ink-muted">
              Showing {(currentPage - 1) * pageSize + 1}–
              {Math.min(currentPage * pageSize, rows.length)} of {rows.length}{" "}
              active reservations
            </p>
            <Pagination page={currentPage} pages={pages} onChange={setPage} />
          </div>
        ) : null}
      </section>

      {modal?.kind === "checkout" && stayFor(modal.reference) ? (
        <CheckOutFlow
          date={today}
          today={today}
          data={data}
          reference={modal.reference}
          stayHref={hrefs.stay(modal.reference)}
          onClose={() => setModal(null)}
        />
      ) : null}
      {modal?.kind === "payment" ? (
        <CheckOutFlow
          date={today}
          today={today}
          data={data}
          reference={modal.reference}
          mode="payment"
          standalone
          stayHref={hrefs.stay(modal.reference)}
          onClose={() => setModal(null)}
        />
      ) : null}
      {modal?.kind === "change" ? (
        <ChangeRoomFlow
          date={today}
          today={today}
          data={data}
          reference={modal.reference}
          initial={modal.initial}
          inHouseHref={hrefs.inHouse}
          onClose={() => setModal(null)}
        />
      ) : null}
      {modal?.kind === "late" && stayFor(modal.reference) ? (
        <LateCheckOutFlow
          date={today}
          today={today}
          stay={stayFor(modal.reference) as Departure}
          onClose={() => setModal(null)}
          onBackToDepartures={() => router.push(hrefs.departures)}
          onViewStay={() => router.push(hrefs.stay(modal.reference))}
        />
      ) : null}
      {modal?.kind === "extend" && stayFor(modal.reference) ? (
        <ExtendStayFlow
          date={today}
          today={today}
          data={data}
          stay={stayFor(modal.reference) as Departure}
          onClose={() => setModal(null)}
          onBackToDepartures={() => router.push(hrefs.departures)}
          onViewStay={() => router.push(hrefs.stay(modal.reference))}
          onReviewRoomChange={(roomId, to) =>
            setModal({
              kind: "change",
              reference: modal.reference,
              initial: { kind: "confirm", roomId, to },
            })
          }
        />
      ) : null}
      <DeskPreviewBar page="in-house" />
    </div>
  );
}

function StayRow({
  stay,
  today,
  stayHref,
  onLate,
  onExtend,
  onCheckOut,
  onChange,
  onPayment,
}: {
  stay: Departure;
  today: string;
  stayHref: string;
  onLate: () => void;
  onExtend: () => void;
  onCheckOut: () => void;
  onChange: () => void;
  onPayment: () => void;
}) {
  const status = inHouseStatus(stay, today);
  const live = remainingRooms(stay);
  const balance = balanceOf(stay);
  const icon = "size-4 text-ink-muted";
  return (
    <tr className="border-b border-line align-middle">
      <td className="px-3 py-2.5">
        <p className="font-semibold whitespace-nowrap text-ink">
          {stay.stayingGuest}
        </p>
        <p className="text-[11px] text-ink-subtle">{stay.reference}</p>
      </td>
      <td className="px-3 py-2.5 whitespace-nowrap text-ink">
        {live.map((room) => room.number).join(", ")}
      </td>
      <td className="px-3 py-2.5 whitespace-nowrap text-ink">
        {bookedTypeLabel(stay)}
      </td>
      <td className="px-3 py-2.5 whitespace-nowrap text-ink">
        {dayMonth(stay.checkOut)} · {shortTime(stay.time)}
      </td>
      <td
        className={cn(
          "px-3 py-2.5 whitespace-nowrap",
          balance > 0 ? "font-semibold text-[#b25e09]" : "text-ink",
        )}
      >
        {naira(balance)}
      </td>
      <td className="px-3 py-2.5">
        <TinyPill tone={statusTone[status]}>
          {status === "partial"
            ? `${live.length} of ${stay.rooms.length} in-house`
            : inHouseStatusOptions.find((o) => o.value === status)?.label}
        </TinyPill>
      </td>
      <td className="px-3 py-2.5">
        <ArrowLink href={stayHref} className="text-xs">
          View stay
        </ArrowLink>
      </td>
      <td className="px-3 py-2.5">
        <Menu
          align="end"
          floating
          triggerLabel={`More actions for ${stay.stayingGuest}`}
          triggerClassName={cn(
            "flex size-8 items-center justify-center rounded-md text-ink hover:bg-canvas",
            focusRing,
          )}
          trigger={<Ellipsis className="size-4" aria-hidden="true" />}
          panelClassName="w-48"
        >
          {(close) => (
            <>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  close();
                  onCheckOut();
                }}
                className={cn(menuItemClasses, "text-[13px]")}
              >
                <LogOut
                  className={icon}
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                Check out
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  close();
                  onChange();
                }}
                className={cn(menuItemClasses, "text-[13px]")}
              >
                <BedDouble
                  className={icon}
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                Change room
              </button>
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
                  <Wallet
                    className={icon}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  Record payment
                </button>
              ) : null}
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
          )}
        </Menu>
      </td>
    </tr>
  );
}

export function Pagination({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}) {
  const start = Math.min(Math.max(1, page - 1), Math.max(1, pages - 2));
  const numbers = Array.from(
    { length: Math.min(3, pages) },
    (_, index) => start + index,
  );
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
      {numbers.map((number) => (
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
        htmlFor={`stay-filter-${id}`}
        className="mb-1.5 block text-xs font-semibold text-ink"
      >
        {label}
      </label>
      <select
        id={`stay-filter-${id}`}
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
          "inline-flex h-10 items-center rounded-lg border px-5 text-[13px] font-semibold whitespace-nowrap transition-colors",
          open || count > 0
            ? "border-brand-500 bg-surface text-brand-600"
            : "border-line bg-surface text-ink hover:border-line-strong",
          focusRing,
        )
      }
      trigger={
        <span onClick={() => setDraft(filters)}>
          {count > 0 ? `Filters (${count})` : "Filters"}
        </span>
      }
      panelClassName="mt-1 w-[300px] p-4"
    >
      {(close) => (
        <div>
          <p className="text-[15px] font-bold text-ink">Filter active stays</p>
          <div className="mt-3 flex flex-col gap-3">
            {select(
              "status",
              "Stay status",
              "All statuses",
              inHouseStatusOptions,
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
