"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BedDouble,
  CalendarDays,
  Clock,
  Ellipsis,
  LogOut,
  UserRound,
  Wallet,
} from "lucide-react";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { LoadError } from "@/components/ui/load-error";
import { Menu, menuItemClasses } from "@/components/ui/menu";
import { PageSpinner } from "@/components/ui/page-spinner";
import type { DeskStayRow } from "@/lib/api/front-desk";
import {
  clock,
  dayMonth,
  groupByReservation,
  hasBalances,
  money,
  offerLabel,
  outstandingOf,
  roomsOf,
  sourceLabel,
  type ReservationGroup,
} from "@/lib/front-desk/format";
import { useDayList, useDeskOverview } from "@/lib/front-desk/queries";
import { cn } from "@/lib/utils/cn";
import { ChangeRoomFlow } from "./change-room";
import { CheckOutFlow } from "./check-out";
import { ExtendStayFlow, LateCheckOutFlow } from "./stay-flows";
import {
  ArrowLink,
  Breadcrumb,
  EmptyState,
  Kpi,
  Pagination,
  SearchField,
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
  offer: string;
  source: string;
};

const emptyFilters: Filters = {
  status: "",
  payment: "",
  offer: "",
  source: "",
};

const paymentOptions = [
  { value: "due", label: "Balance due" },
  { value: "paid", label: "Settled" },
];

const pageSize = 6;

type InHouseStatus = "in-house" | "due" | "overdue";

const statusTone: Record<InHouseStatus, "green" | "amber" | "red"> = {
  "in-house": "green",
  due: "amber",
  overdue: "red",
};

const statusOptions: { value: InHouseStatus; label: string }[] = [
  { value: "in-house", label: "In-house" },
  { value: "due", label: "Departing today" },
  { value: "overdue", label: "Departure overdue" },
];

function statusOf(group: ReservationGroup, today: string): InHouseStatus {
  if (group.rows.some((row) => row.checkOutDate < today)) return "overdue";
  if (group.rows.some((row) => row.checkOutDate === today)) return "due";
  return "in-house";
}

type Modal =
  | null
  | { kind: "checkout"; rows: DeskStayRow[] }
  | { kind: "payment"; rows: DeskStayRow[] }
  | {
      kind: "change";
      stayId: string;
      preselect?: { spaceId: string; identifier: string };
    }
  | { kind: "late"; stayId: string }
  | { kind: "extend"; stayId: string };

export function InHousePage() {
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
    <InHouseView
      today={overview.data.date}
      guests={overview.data.totals.inHouse}
    />
  );
}

function InHouseView({ today, guests }: { today: string; guests: number }) {
  const { routeKey, property, can } = useWorkspace();
  const hrefs = deskHrefs(routeKey);
  const router = useRouter();
  const list = useDayList("in-house", today);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<Modal>(null);

  const shortlet = property.propertyKind === "SHORTLET";
  const Word = shortlet ? "Unit" : "Room";
  const all = list.data ? groupByReservation(list.data) : [];
  const occupied = (list.data ?? []).filter((row) => row.assignedRoom).length;
  const departing = all.filter(
    (group) => statusOf(group, today) === "due",
  ).length;
  const offers = [
    ...new Set((list.data ?? []).map((row) => row.offerName)),
  ].sort();
  const withBalances = hasBalances(list.data ?? []);
  const outstanding = outstandingOf(all);
  const sources = [
    ...new Map(
      all
        .filter((group) => group.source)
        .map((group) => [
          group.source as string,
          sourceLabel(group.source, group.sourceLabel),
        ]),
    ),
  ]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const query = search.trim().toLowerCase();
  const rows = all.filter((group) => {
    if (
      query &&
      ![group.guestName, group.reference, ...roomsOf(group.rows)].some(
        (value) => value.toLowerCase().includes(query),
      )
    )
      return false;
    if (filters.status && statusOf(group, today) !== filters.status)
      return false;
    if (
      filters.offer &&
      !group.rows.some((row) => row.offerName === filters.offer)
    )
      return false;
    if (filters.payment === "due" && !group.balanceOutstanding) return false;
    if (filters.payment === "paid" && group.balanceOutstanding) return false;
    if (filters.source && group.source !== filters.source) return false;
    return true;
  });
  const activeCount = Object.values(filters).filter(Boolean).length;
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

  const close = () => setModal(null);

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
          value={String(guests)}
          caption="Checked-in guests"
        />
        <Kpi
          icon={BedDouble}
          tone="blue"
          label={`Occupied ${shortlet ? "units" : "rooms"}`}
          value={list.data ? String(occupied) : "—"}
          caption={
            list.data
              ? `Physical ${shortlet ? "units" : "rooms"} occupied`
              : undefined
          }
        />
        <Kpi
          icon={LogOut}
          tone="green"
          label="Departing today"
          value={list.data ? String(departing) : "—"}
          caption={list.data ? "Reservations still in-house" : undefined}
        />
        <Kpi
          icon={Wallet}
          tone="amber"
          label="Outstanding balances"
          value={list.data && withBalances ? outstanding.total : "—"}
          caption={
            list.data && withBalances
              ? `Across ${outstanding.owing} active reservation${outstanding.owing === 1 ? "" : "s"}`
              : undefined
          }
        />
      </div>

      <section className="mt-4 flex min-w-0 flex-col rounded-xl border border-line bg-surface px-4 py-4 sm:px-5">
        <h2 className="text-lg font-bold text-ink">Active stays</h2>
        <div className="mt-3 flex items-center gap-3">
          <SearchField
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder={`Search guest, reservation or ${Word.toLowerCase()}`}
          />
          <FilterMenu
            filters={filters}
            count={activeCount}
            offers={offers}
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
          {list.error ? (
            <LoadError
              error={list.error}
              onRetry={() => list.refetch()}
              retrying={list.isFetching}
              className="py-12"
            />
          ) : !list.data ? (
            <PageSpinner />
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
              <table className="w-full min-w-[920px] border-collapse text-left text-[13px]">
                <thead>
                  <tr className="bg-[#eef1f5] text-xs text-ink-muted">
                    {[
                      "Guest / reservation",
                      `${Word}(s)`,
                      `Booked ${Word.toLowerCase()} type`,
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
                  {visible.map((group) => (
                    <StayRow
                      key={group.reservationId}
                      group={group}
                      status={statusOf(group, today)}
                      checkOutTime={property.checkOutTime}
                      stayHref={hrefs.stay(group.rows[0].stayId)}
                      desk={can("frontdesk.write")}
                      canPay={can("payments.record")}
                      onLate={(stayId) => setModal({ kind: "late", stayId })}
                      onExtend={(stayId) =>
                        setModal({ kind: "extend", stayId })
                      }
                      onCheckOut={() =>
                        setModal({ kind: "checkout", rows: group.rows })
                      }
                      onChange={(stayId) =>
                        setModal({ kind: "change", stayId })
                      }
                      onPayment={() =>
                        setModal({ kind: "payment", rows: group.rows })
                      }
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {!list.error && rows.length > 0 ? (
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

      {modal?.kind === "checkout" ? (
        <CheckOutFlow rows={modal.rows} onClose={close} />
      ) : null}
      {modal?.kind === "payment" ? (
        <CheckOutFlow
          rows={modal.rows}
          mode="payment"
          standalone
          onClose={close}
        />
      ) : null}
      {modal?.kind === "change" ? (
        <ChangeRoomFlow
          stayId={modal.stayId}
          preselect={modal.preselect}
          onClose={close}
        />
      ) : null}
      {modal?.kind === "late" ? (
        <LateCheckOutFlow
          stayId={modal.stayId}
          onClose={close}
          onBackToDepartures={() => router.push(hrefs.departures)}
          onViewStay={() => router.push(hrefs.stay(modal.stayId))}
        />
      ) : null}
      {modal?.kind === "extend" ? (
        <ExtendStayFlow
          stayId={modal.stayId}
          onClose={close}
          onBackToDepartures={() => router.push(hrefs.departures)}
          onViewStay={() => router.push(hrefs.stay(modal.stayId))}
          onReviewRoomChange={(preselect) =>
            setModal({ kind: "change", stayId: modal.stayId, preselect })
          }
        />
      ) : null}
    </div>
  );
}

function StayRow({
  group,
  status,
  checkOutTime,
  stayHref,
  desk,
  canPay,
  onLate,
  onExtend,
  onCheckOut,
  onChange,
  onPayment,
}: {
  group: ReservationGroup;
  status: InHouseStatus;
  checkOutTime: string;
  stayHref: string;
  desk: boolean;
  canPay: boolean;
  onLate: (stayId: string) => void;
  onExtend: (stayId: string) => void;
  onCheckOut: () => void;
  onChange: (stayId: string) => void;
  onPayment: () => void;
}) {
  const lead = group.rows[0];
  const icon = "size-4 text-ink-muted";
  const item = (
    Icon: typeof LogOut,
    label: string,
    onClick: () => void,
    close: () => void,
  ) => (
    <button
      type="button"
      role="menuitem"
      onClick={() => {
        close();
        onClick();
      }}
      className={cn(menuItemClasses, "text-[13px]")}
    >
      <Icon className={icon} strokeWidth={1.75} aria-hidden="true" />
      {label}
    </button>
  );
  return (
    <tr className="border-b border-line align-middle">
      <td className="px-3 py-2.5">
        <p className="font-semibold whitespace-nowrap text-ink">
          {group.guestName}
        </p>
        <p className="text-[11px] text-ink-subtle">{group.reference}</p>
      </td>
      <td className="px-3 py-2.5 whitespace-nowrap text-ink">
        {roomsOf(group.rows).join(", ") || "—"}
      </td>
      <td className="px-3 py-2.5 whitespace-nowrap text-ink">
        {offerLabel(group.rows)}
      </td>
      <td className="px-3 py-2.5 whitespace-nowrap text-ink">
        {dayMonth(lead.checkOutDate)} ·{" "}
        {clock(lead.expectedCheckOutTime ?? checkOutTime)}
      </td>
      <td
        className={cn(
          "px-3 py-2.5 whitespace-nowrap",
          group.balanceOutstanding
            ? "font-semibold text-[#b25e09]"
            : "text-ink",
        )}
      >
        {group.balance === null ? "—" : money(group.balance, group.currency)}
      </td>
      <td className="px-3 py-2.5">
        <TinyPill tone={statusTone[status]}>
          {statusOptions.find((option) => option.value === status)?.label}
        </TinyPill>
      </td>
      <td className="px-3 py-2.5">
        <ArrowLink href={stayHref} className="text-xs">
          View stay
        </ArrowLink>
      </td>
      <td className="px-3 py-2.5">
        {desk || canPay ? (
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
                {desk ? item(LogOut, "Check out", onCheckOut, close) : null}
                {desk
                  ? item(
                      BedDouble,
                      "Change room",
                      () => onChange(lead.stayId),
                      close,
                    )
                  : null}
                {canPay
                  ? item(Wallet, "Record payment", onPayment, close)
                  : null}
                {desk
                  ? item(
                      Clock,
                      "Late check-out",
                      () => onLate(lead.stayId),
                      close,
                    )
                  : null}
                {desk
                  ? item(
                      CalendarDays,
                      "Extend stay",
                      () => onExtend(lead.stayId),
                      close,
                    )
                  : null}
              </>
            )}
          </Menu>
        ) : null}
      </td>
    </tr>
  );
}

function FilterMenu({
  filters,
  count,
  offers,
  sources,
  onApply,
  onReset,
}: {
  filters: Filters;
  count: number;
  offers: string[];
  sources: { value: string; label: string }[];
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
            {select("status", "Stay status", "All statuses", statusOptions)}
            {select(
              "payment",
              "Payment status",
              "All payment statuses",
              paymentOptions,
            )}
            {select(
              "offer",
              "Room type",
              "All room types",
              offers.map((offer) => ({ value: offer, label: offer })),
            )}
            {select("source", "Booking source", "All booking sources", sources)}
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
