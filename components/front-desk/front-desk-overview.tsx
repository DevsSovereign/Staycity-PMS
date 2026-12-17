"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BedDouble,
  BrushCleaning,
  CalendarCheck,
  CalendarDays,
  ChevronRight,
  CircleCheck,
  Clock,
  ConciergeBell,
  Info,
  LogOut,
  Plus,
  TriangleAlert,
  User,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import {
  activeArrivals,
  bookedLabel,
  deskCounts,
  deskOverview,
  fullDay,
  readinessOf,
  shiftKey,
  stampLabel,
  statusOf,
  type Arrival,
  type DeskData,
} from "@/lib/data/front-desk";
import { useDeskData, useDeskPreview } from "@/lib/front-desk/front-desk-store";
import { useToday } from "@/lib/rooms/registration-store";
import { cn } from "@/lib/utils/cn";
import { PageSpinner } from "@/components/ui/page-spinner";
import { DeskModalHost, type DeskModal } from "./desk-modals";
import {
  ArrivalPill,
  ArrowButton,
  ArrowLink,
  Breadcrumb,
  DataTable,
  DatePicker,
  DeskPreviewBar,
  EmptyState,
  IconCircle,
  Kpi,
  Pill,
  SectionCard,
  deskHrefs,
  focusRing,
  primaryAction,
  secondaryAction,
  type Tone,
} from "./front-desk-parts";

export function FrontDeskOverview({ propertyId }: { propertyId: string }) {
  const today = useToday();
  const data = useDeskData();
  const preview = useDeskPreview();
  if (!today || !data) return <PageSpinner />;
  return (
    <OverviewView
      propertyId={propertyId}
      today={today}
      data={data}
      state={preview.overview}
    />
  );
}

function OverviewView({
  propertyId,
  today,
  data,
  state,
}: {
  propertyId: string;
  today: string;
  data: DeskData;
  state: "initial" | "quiet" | "operating";
}) {
  const router = useRouter();
  const hrefs = deskHrefs(propertyId);
  const [date, setDate] = useState(today);
  const [modal, setModal] = useState<DeskModal>(null);
  const operating = state === "operating";
  const counts = deskCounts(data);
  const shortlet = data.type === "shortlet";

  const viewArrivals = (typeId?: string) => {
    router.push(
      typeId ? `${hrefs.arrivals}?type=${typeId}&pending=1` : hrefs.arrivals,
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
          <DatePicker
            today={today}
            value={date}
            onChange={setDate}
            style={operating ? "short" : "long"}
          />
          <Link href={hrefs.newReservation} className={primaryAction}>
            <Plus className="size-4" aria-hidden="true" />
            New reservation
          </Link>
        </div>
      </div>

      {operating ? (
        <Operating
          propertyId={propertyId}
          today={today}
          data={data}
          shortlet={shortlet}
          counts={counts}
          onModal={setModal}
        />
      ) : (
        <Quiet
          propertyId={propertyId}
          today={today}
          initial={state === "initial"}
          ready={counts.ready}
        />
      )}

      <DeskModalHost
        propertyId={propertyId}
        today={today}
        data={data}
        modal={modal}
        onChange={setModal}
        onViewArrivals={viewArrivals}
      />
      <DeskPreviewBar page="overview" />
    </div>
  );
}

function Quiet({
  propertyId,
  today,
  initial,
  ready,
}: {
  propertyId: string;
  today: string;
  initial: boolean;
  ready: number;
}) {
  const hrefs = deskHrefs(propertyId);
  const yesterday = shiftKey(today, -1);
  return (
    <>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          icon={ConciergeBell}
          tone="blue"
          label="Expected Arrivals"
          value="0"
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
          value="0"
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
          value="0"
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
          value={initial ? "0" : String(ready)}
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
                <Link href={hrefs.reservations} className={secondaryAction}>
                  View reservations
                </Link>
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
            <ArrowLink href={hrefs.rooms} className="underline">
              Set up rooms and inventory
            </ArrowLink>
          </div>
        </>
      ) : (
        <>
          <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
            <SectionCard>
              <EmptyState
                icon={CalendarCheck}
                title="No arrivals or departures today"
                description="Your rooms are ready. Upcoming bookings can be reviewed in Reservations."
                action={
                  <Link href={hrefs.reservations} className={secondaryAction}>
                    View upcoming reservations
                  </Link>
                }
              />
            </SectionCard>
            <SectionCard title="Front desk alerts">
              <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
                <IconCircle icon={CircleCheck} tone="green" size="xl" />
                <p className="mt-4 text-lg font-bold text-ink">
                  You&apos;re all caught up
                </p>
                <p className="mt-1 text-[13px] text-ink-muted">
                  No operational issues need attention.
                </p>
              </div>
            </SectionCard>
          </div>
          <SectionCard title="Recent activity" className="mt-4">
            <DataTable
              minWidth={640}
              head={["Date & time", "Activity", "Details", "Performed by"]}
              rows={[
                {
                  key: "out",
                  cells: [
                    <DateCell
                      key="d"
                      text={`${fullDay(yesterday)}, 11:20 am`}
                    />,
                    <ActivityCell
                      key="a"
                      icon={LogOut}
                      tone="green"
                      text="Guest checked out"
                    />,
                    "Room 305 • Mr. Tunde Okafor",
                    "Emeka",
                  ],
                },
                {
                  key: "hk",
                  cells: [
                    <DateCell
                      key="d"
                      text={`${fullDay(yesterday)}, 11:28 am`}
                    />,
                    <ActivityCell
                      key="a"
                      icon={BrushCleaning}
                      tone="blue"
                      text="Room handed to Housekeeping"
                    />,
                    "Room 305 • Set to Clean",
                    "Femi",
                  ],
                },
              ]}
            />
          </SectionCard>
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

function ActivityCell({
  icon,
  tone,
  text,
}: {
  icon: LucideIcon;
  tone: Tone;
  text: string;
}) {
  return (
    <span className="flex items-center gap-2 font-semibold">
      <IconCircle icon={icon} tone={tone} size="sm" />
      {text}
    </span>
  );
}

function Operating({
  propertyId,
  today,
  data,
  shortlet,
  counts,
  onModal,
}: {
  propertyId: string;
  today: string;
  data: DeskData;
  shortlet: boolean;
  counts: ReturnType<typeof deskCounts>;
  onModal: (modal: DeskModal) => void;
}) {
  const hrefs = deskHrefs(propertyId);
  const arrivals = activeArrivals(data);
  const featured =
    data.type === "hotel"
      ? ["RES-1047", "RES-1049", "RES-1048"]
          .map((ref) => arrivals.find((item) => item.reference === ref))
          .filter((item): item is Arrival => Boolean(item))
      : arrivals.slice(0, 3);
  const risk = readinessOf(data).filter((row) => row.atRisk > 0);
  const atRisk = risk.reduce((sum, row) => sum + row.atRisk, 0);
  const word = shortlet ? "unit" : "room";

  const alerts: {
    key: string;
    icon: LucideIcon;
    color: string;
    title: string;
    detail?: string;
    href: string;
    highlight?: boolean;
  }[] = [
    ...(atRisk > 0
      ? [
          {
            key: "risk",
            icon: TriangleAlert,
            color: "text-danger",
            title: `${atRisk} ${word} stay${atRisk === 1 ? "" : "s"} at risk`,
            detail: `${risk.map((row) => row.type.name).join(", ")} · Insufficient Ready capacity`,
            href: `${hrefs.arrivals}?type=${risk[0].type.id}&pending=1`,
            highlight: true,
          },
        ]
      : []),
    {
      key: "overdue",
      icon: Clock,
      color: "text-[#d27b14]",
      title: "2 overdue departures",
      href: hrefs.departures,
    },
    ...(data.unresolved
      ? [
          {
            key: "unresolved",
            icon: User,
            color: "text-brand-500",
            title: "1 unresolved arrival from yesterday",
            href: `${hrefs.arrivals}?review=overdue`,
          },
        ]
      : []),
    {
      key: "balances",
      icon: Wallet,
      color: "text-[#d27b14]",
      title: "3 departures with balances due",
      href: hrefs.outstanding,
    },
  ];

  return (
    <>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          icon={User}
          tone="blue"
          label="Expected arrivals"
          value={String(counts.expected)}
          caption={`${counts.checkedIn} checked in · ${counts.pending} pending`}
        />
        <Kpi
          icon={Clock}
          tone="blue"
          label="Expected departures"
          value={String(deskOverview.departuresExpected)}
          caption={`${deskOverview.departuresDone} checked out · ${
            deskOverview.departuresExpected - deskOverview.departuresDone
          } pending`}
        />
        <Kpi
          icon={User}
          tone="green"
          label="In-house guests"
          value={String(deskOverview.inHouseGuests)}
          caption={`Across ${deskOverview.occupiedRooms} occupied rooms`}
        />
        <Kpi
          icon={BedDouble}
          tone="green"
          label={shortlet ? "Units ready" : "Rooms ready"}
          value={String(counts.ready)}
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
            minWidth={560}
            head={[
              "Guest / ref",
              shortlet ? "Booked unit" : "Room type",
              "Expected arrival",
              "Status",
              "Action",
            ]}
            rows={featured.map((arrival) => {
              const status = statusOf(arrival);
              const done = arrival.stays.filter((s) => s.checkedIn).length;
              return {
                key: arrival.reference,
                cells: [
                  `${arrival.guest} · ${arrival.reference}`,
                  bookedLabel(data, arrival).split(" · Room")[0],
                  arrival.arrival,
                  <ArrivalPill
                    key="s"
                    status={status}
                    short
                    partial={`${done} of ${arrival.stays.length} checked in`}
                  />,
                  status === "checked-in" ? (
                    <ArrowLink
                      key="a"
                      href={hrefs.reservation(arrival.reference)}
                    >
                      View stay
                    </ArrowLink>
                  ) : (
                    <ArrowButton
                      key="a"
                      onClick={() =>
                        onModal({
                          kind: "check-in",
                          reference: arrival.reference,
                          mode:
                            status === "unconfirmed" ? "status" : "check-in",
                        })
                      }
                    >
                      {status === "partial"
                        ? "Continue check-in"
                        : status === "unconfirmed"
                          ? "Check status"
                          : "Check in"}
                    </ArrowButton>
                  ),
                ],
              };
            })}
          />
        </SectionCard>

        <SectionCard title="Front desk alerts">
          <ul className="flex flex-col gap-2">
            {alerts.map((alert) => (
              <li key={alert.key}>
                <Link
                  href={alert.href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors",
                    alert.highlight
                      ? "bg-[#fef3e6] hover:bg-[#fde9d1]"
                      : "bg-[#f2f4f7] hover:bg-[#e9edf2]",
                    focusRing,
                  )}
                >
                  <alert.icon
                    className={cn("size-5 shrink-0", alert.color)}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold text-ink">
                      {alert.title}
                    </span>
                    {alert.detail ? (
                      <span className="block text-[11px] text-ink-subtle">
                        {alert.detail}
                      </span>
                    ) : null}
                  </span>
                  <ChevronRight
                    className="size-4 shrink-0 text-ink-muted"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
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
            rows={deskOverview.departures.map((row) => ({
              key: row.guest,
              cells: [
                row.guest,
                row.room,
                row.time,
                <Pill key="s" tone="red">
                  {row.status}
                </Pill>,
              ],
            }))}
          />
        </SectionCard>
        <SectionCard
          title="In-house guests"
          action={<ArrowLink href={hrefs.inHouse}>View all</ArrowLink>}
        >
          <DataTable
            minWidth={420}
            head={["Guest", "Room", "Room type", "Check-out"]}
            rows={deskOverview.inHouse.map((row) => ({
              key: row.guest,
              cells: [
                row.guest,
                row.room,
                row.type,
                fullDay(shiftKey(today, row.out)),
              ],
            }))}
          />
        </SectionCard>
      </div>

      <SectionCard
        title="Recent front desk activity"
        action={<ArrowLink href={hrefs.history}>View all history</ArrowLink>}
        className="mt-4"
      >
        <DataTable
          minWidth={640}
          head={[
            "Date & time",
            "Activity",
            "Guest / reservation",
            shortlet ? "Unit" : "Room",
            "Performed by",
          ]}
          rows={data.activity.slice(0, 5).map((entry) => ({
            key: entry.id,
            cells: [
              stampLabel(entry.at),
              entry.activity,
              entry.guest,
              entry.room,
              entry.by,
            ],
          }))}
        />
      </SectionCard>
    </>
  );
}
