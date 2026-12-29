"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BedDouble,
  CalendarCheck,
  CalendarDays,
  ChevronRight,
  CircleCheck,
  Clock,
  ConciergeBell,
  Info,
  Plus,
  TriangleAlert,
  User,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { LoadError } from "@/components/ui/load-error";
import { PageSpinner } from "@/components/ui/page-spinner";
import type { DeskActivity, DeskOverview } from "@/lib/api/front-desk";
import {
  byArrivalTime,
  clock,
  fullDay,
  groupByReservation,
  offerLabel,
  stamp,
  stayRange,
} from "@/lib/front-desk/format";
import { useDayList, useDeskOverview } from "@/lib/front-desk/queries";
import { cn } from "@/lib/utils/cn";
import { DeskModalHost, type DeskModal } from "./desk-modals";
import {
  ArrowButton,
  ArrowLink,
  Breadcrumb,
  DataTable,
  EmptyState,
  IconCircle,
  Kpi,
  Pill,
  SectionCard,
  StatusPill,
  deskHrefs,
  focusRing,
  primaryAction,
  secondaryAction,
} from "./front-desk-parts";

export function FrontDeskOverview() {
  const overview = useDeskOverview(true);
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
  return <OverviewView data={overview.data} />;
}

function OverviewView({ data }: { data: DeskOverview }) {
  const router = useRouter();
  const { routeKey, property, can } = useWorkspace();
  const hrefs = deskHrefs(routeKey);
  const [modal, setModal] = useState<DeskModal>(null);
  const initial = property.dashboardStage === "SETUP";
  const { totals } = data;
  const operating =
    !initial &&
    (totals.expectedArrivals > 0 ||
      totals.expectedDepartures > 0 ||
      totals.inHouse > 0 ||
      data.arrivals.length > 0 ||
      data.departures.length > 0);

  const viewArrivals = (offer?: string) => {
    router.push(
      offer
        ? `${hrefs.arrivals}?offer=${encodeURIComponent(offer)}&pending=1`
        : hrefs.arrivals,
    );
  };

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-28 sm:px-6">
      {operating ? <Breadcrumb items={[{ label: "Front Desk" }]} /> : null}
      <div
        className={cn(
          "flex flex-wrap items-start justify-between gap-3",
          operating && "mt-2",
        )}
      >
        <div>
          <h1 className="text-[28px] leading-tight font-bold text-ink">
            Front Desk
          </h1>
          <p className="mt-1 text-[13px] text-ink-muted">
            {operating
              ? "Manage arrivals, departures and active stays across your property."
              : "Manage guest arrivals, departures and in-house stays from one place."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex h-10 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-[13px] font-medium text-ink">
            <CalendarDays
              className="size-4 text-ink-muted"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            Today, {fullDay(data.date)}
          </span>
          {can("reservations.write") ? (
            <Link href={hrefs.newReservation} className={primaryAction}>
              <Plus className="size-4" aria-hidden="true" />
              New reservation
            </Link>
          ) : null}
        </div>
      </div>

      {operating ? (
        <Operating data={data} onModal={setModal} />
      ) : (
        <Quiet data={data} initial={initial} />
      )}

      <DeskModalHost
        today={data.date}
        modal={modal}
        onChange={setModal}
        onViewArrivals={viewArrivals}
      />
    </div>
  );
}

function ActivityTable({
  rows,
  minWidth = 640,
}: {
  rows: DeskActivity[];
  minWidth?: number;
}) {
  return (
    <DataTable
      minWidth={minWidth}
      head={["Date & time", "Activity", "Details", "Performed by"]}
      rows={rows.map((entry) => ({
        key: entry.id,
        cells: [
          <DateCell key="d" text={stamp(entry.occurredAt)} />,
          <span key="a" className="font-semibold">
            {entry.title}
          </span>,
          entry.description ?? "—",
          entry.actorName ?? "—",
        ],
      }))}
    />
  );
}

function Quiet({ data, initial }: { data: DeskOverview; initial: boolean }) {
  const { routeKey, can } = useWorkspace();
  const reservations = can("reservations.read");
  const hrefs = deskHrefs(routeKey);
  const ready = data.totals.readyRooms;
  return (
    <>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          icon={ConciergeBell}
          tone="blue"
          label="Expected Arrivals"
          value={String(data.totals.expectedArrivals)}
          caption={
            initial
              ? "Guests scheduled to arrive today."
              : "No arrivals scheduled"
          }
        />
        <Kpi
          icon={Users}
          tone="purple"
          label="Expected Departures"
          value={String(data.totals.expectedDepartures)}
          caption={
            initial
              ? "Guests scheduled to depart today."
              : "No departures scheduled"
          }
        />
        <Kpi
          icon={User}
          tone="green"
          label="In-house Guests"
          value={String(data.totals.inHouse)}
          caption={
            initial
              ? "Guests currently staying at your property."
              : "No active stays"
          }
        />
        <Kpi
          icon={BedDouble}
          tone="amber"
          label="Rooms Ready"
          value={String(ready)}
          caption={
            initial
              ? "Rooms cleaned and ready for new arrivals."
              : "Eligible for assignment now"
          }
        />
      </div>

      {initial ? (
        <>
          <SectionCard className="mt-4">
            <EmptyState
              icon={ConciergeBell}
              title="No front desk activity yet"
              description="Reservations, arrivals, departures and active stays will appear here as your property begins operating."
              action={
                reservations ? (
                  <Link href={hrefs.reservations} className={secondaryAction}>
                    View reservations
                  </Link>
                ) : undefined
              }
            />
          </SectionCard>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3.5">
            <p className="flex items-center gap-3 text-[13px] font-semibold text-ink">
              <Info
                className="size-5 text-brand-500"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              Register rooms to begin managing stays.
            </p>
            {can("inventory.write") ? (
              <ArrowLink href={hrefs.rooms} className="underline">
                Set up rooms and inventory
              </ArrowLink>
            ) : null}
          </div>
        </>
      ) : (
        <>
          <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
            <SectionCard>
              <EmptyState
                icon={CalendarCheck}
                title="No arrivals or departures today"
                description="Upcoming bookings can be reviewed in Reservations."
                action={
                  reservations ? (
                    <Link href={hrefs.reservations} className={secondaryAction}>
                      View upcoming reservations
                    </Link>
                  ) : undefined
                }
              />
            </SectionCard>
            <SectionCard title="Front desk alerts">
              <Alerts data={data} />
            </SectionCard>
          </div>
          {data.recentActivity.length > 0 ? (
            <SectionCard
              title="Recent activity"
              action={
                <ArrowLink href={hrefs.history}>View all history</ArrowLink>
              }
              className="mt-4"
            >
              <ActivityTable rows={data.recentActivity.slice(0, 5)} />
            </SectionCard>
          ) : null}
        </>
      )}
    </>
  );
}

function DateCell({ text }: { text: string }) {
  return (
    <span className="flex items-center gap-2 whitespace-nowrap">
      <CalendarDays
        className="size-4 text-ink-muted"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      {text}
    </span>
  );
}

const alertStyles: Record<
  string,
  { icon: LucideIcon; color: string; highlight?: boolean }
> = {
  UNASSIGNED_ARRIVALS: {
    icon: TriangleAlert,
    color: "text-danger",
    highlight: true,
  },
  OVERDUE_DEPARTURES: { icon: Clock, color: "text-[#d27b14]" },
  UNRESOLVED_ARRIVALS: { icon: User, color: "text-brand-500" },
  OUTSTANDING_BALANCES: { icon: Wallet, color: "text-[#d27b14]" },
};

function Alerts({ data }: { data: DeskOverview }) {
  const { routeKey, can } = useWorkspace();
  const hrefs = deskHrefs(routeKey);
  if (data.alerts.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
        <IconCircle icon={CircleCheck} tone="green" size="xl" />
        <p className="mt-4 text-lg font-bold text-ink">
          You&apos;re all caught up
        </p>
        <p className="mt-1 text-[13px] text-ink-muted">
          No operational issues need attention.
        </p>
      </div>
    );
  }
  const hrefFor = (type: string) => {
    if (type === "OVERDUE_DEPARTURES")
      return `${hrefs.departures}?review=overdue`;
    if (type.includes("DEPARTURE")) return hrefs.departures;
    if (type.includes("BALANCE"))
      return can("finance.read") ? hrefs.outstanding : null;
    if (type.includes("ARRIVAL")) return hrefs.arrivals;
    return hrefs.frontDesk;
  };
  return (
    <ul className="flex flex-col gap-2">
      {data.alerts.map((alert, index) => {
        const style = alertStyles[alert.type] ?? {
          icon: Info,
          color: "text-brand-500",
        };
        const href = hrefFor(alert.type);
        const content = (
          <>
            <style.icon
              className={cn("size-5 shrink-0", style.color)}
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold text-ink">
                {alert.message}
              </span>
            </span>
          </>
        );
        return (
          <li key={`${alert.type}-${index}`}>
            {href ? (
              <Link
                href={href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors",
                  style.highlight
                    ? "bg-[#fef3e6] hover:bg-[#fde9d1]"
                    : "bg-[#f2f4f7] hover:bg-[#e9edf2]",
                  focusRing,
                )}
              >
                {content}
                <ChevronRight
                  className="size-4 shrink-0 text-ink-muted"
                  aria-hidden="true"
                />
              </Link>
            ) : (
              <div
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5",
                  style.highlight ? "bg-[#fef3e6]" : "bg-[#f2f4f7]",
                )}
              >
                {content}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Operating({
  data,
  onModal,
}: {
  data: DeskOverview;
  onModal: (modal: DeskModal) => void;
}) {
  const { routeKey, property, can } = useWorkspace();
  const hrefs = deskHrefs(routeKey);
  const inHouse = useDayList("in-house", data.date);
  const shortlet = property.propertyKind === "SHORTLET";
  const arrivals = groupByReservation(data.arrivals).sort(byArrivalTime);
  const checkedIn = data.arrivals.filter(
    (row) => row.status === "CHECKED_IN",
  ).length;
  const checkedOut = data.departures.filter(
    (row) => row.status === "CHECKED_OUT",
  ).length;
  const occupied = inHouse.data
    ? inHouse.data.filter((row) => row.assignedRoom).length
    : null;

  return (
    <>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          icon={User}
          tone="blue"
          label="Expected arrivals"
          value={String(data.totals.expectedArrivals)}
          caption={`${checkedIn} checked in · ${Math.max(
            0,
            data.arrivals.length - checkedIn,
          )} pending`}
        />
        <Kpi
          icon={Clock}
          tone="blue"
          label="Expected departures"
          value={String(data.totals.expectedDepartures)}
          caption={`${checkedOut} checked out · ${Math.max(
            0,
            data.departures.length - checkedOut,
          )} pending`}
        />
        <Kpi
          icon={User}
          tone="green"
          label="In-house guests"
          value={String(data.totals.inHouse)}
          caption={
            occupied === null
              ? undefined
              : `Across ${occupied} occupied ${shortlet ? "unit" : "room"}${occupied === 1 ? "" : "s"}`
          }
        />
        <Kpi
          icon={BedDouble}
          tone="green"
          label={shortlet ? "Units ready" : "Rooms ready"}
          value={String(data.totals.readyRooms)}
          action={
            <ArrowButton
              onClick={() => onModal({ kind: "readiness" })}
              className="text-xs"
            >
              View arrival readiness
            </ArrowButton>
          }
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <SectionCard
          title="Today's arrivals"
          action={<ArrowLink href={hrefs.arrivals}>View all</ArrowLink>}
        >
          <DataTable
            minWidth={640}
            head={[
              "Guest / ref",
              shortlet ? "Booked unit" : "Room type",
              "Stay",
              "Expected arrival",
              "Status",
              "Action",
            ]}
            rows={arrivals.slice(0, 5).map((group) => {
              const done = group.rows.filter(
                (row) => row.status === "CHECKED_IN",
              ).length;
              const all = done === group.rows.length;
              return {
                key: group.reservationId,
                cells: [
                  `${group.guestName} · ${group.reference}`,
                  offerLabel(group.rows),
                  stayRange(
                    group.rows[0].checkInDate,
                    group.rows[0].checkOutDate,
                  ),
                  clock(group.expectedArrivalTime),
                  group.rows.length > 1 && done > 0 && !all ? (
                    <Pill key="s" tone="blue">
                      {done} of {group.rows.length} checked in
                    </Pill>
                  ) : (
                    <StatusPill
                      key="s"
                      status={group.rows[0].status}
                      label={group.rows[0].statusLabel ?? undefined}
                    />
                  ),
                  all ? (
                    <ArrowLink key="a" href={hrefs.stay(group.rows[0].stayId)}>
                      View stay
                    </ArrowLink>
                  ) : can("frontdesk.write") ? (
                    <ArrowButton
                      key="a"
                      onClick={() =>
                        onModal({ kind: "check-in", rows: group.rows })
                      }
                    >
                      {done > 0 ? "Continue check-in" : "Check in"}
                    </ArrowButton>
                  ) : (
                    <ArrowLink key="a" href={hrefs.stay(group.rows[0].stayId)}>
                      View stay
                    </ArrowLink>
                  ),
                ],
              };
            })}
            empty={
              <p className="py-6 text-center text-[13px] text-ink-muted">
                No arrivals expected today.
              </p>
            }
          />
        </SectionCard>

        <SectionCard title="Front desk alerts">
          <Alerts data={data} />
        </SectionCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <SectionCard
          title="Today's departures"
          action={<ArrowLink href={hrefs.departures}>View all</ArrowLink>}
        >
          <DataTable
            minWidth={420}
            head={["Guest", "Room", "Expected departure", "Status"]}
            rows={data.departures.slice(0, 5).map((row) => ({
              key: row.stayId,
              cells: [
                row.guestName,
                row.assignedRoom?.identifier ?? "—",
                clock(row.expectedCheckOutTime ?? property.checkOutTime),
                <StatusPill
                  key="s"
                  status={row.status}
                  label={row.statusLabel ?? undefined}
                />,
              ],
            }))}
            empty={
              <p className="py-6 text-center text-[13px] text-ink-muted">
                No departures expected today.
              </p>
            }
          />
        </SectionCard>
        <SectionCard
          title="In-house guests"
          action={<ArrowLink href={hrefs.inHouse}>View all</ArrowLink>}
        >
          {inHouse.error ? (
            <LoadError
              error={inHouse.error}
              onRetry={() => inHouse.refetch()}
              retrying={inHouse.isFetching}
              className="py-8"
            />
          ) : !inHouse.data ? (
            <PageSpinner />
          ) : (
            <DataTable
              minWidth={420}
              head={["Guest", "Room", "Room type", "Check-out"]}
              rows={inHouse.data.slice(0, 5).map((row) => ({
                key: row.stayId,
                cells: [
                  row.guestName,
                  row.assignedRoom?.identifier ?? "—",
                  row.offerName,
                  fullDay(row.checkOutDate),
                ],
              }))}
              empty={
                <p className="py-6 text-center text-[13px] text-ink-muted">
                  No guests in-house.
                </p>
              }
            />
          )}
        </SectionCard>
      </div>

      <SectionCard
        title="Recent front desk activity"
        action={<ArrowLink href={hrefs.history}>View all history</ArrowLink>}
        className="mt-4"
      >
        {data.recentActivity.length > 0 ? (
          <ActivityTable rows={data.recentActivity.slice(0, 5)} />
        ) : (
          <p className="py-6 text-center text-[13px] text-ink-muted">
            No front desk activity recorded yet.
          </p>
        )}
      </SectionCard>
    </>
  );
}
