"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  BedDouble,
  ChevronRight,
  CircleAlert,
  Clock,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";
import { LoadError } from "@/components/ui/load-error";
import { PageSpinner } from "@/components/ui/page-spinner";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import {
  dashboardApi,
  dashboardKeys,
  type Dashboard,
} from "@/lib/api/dashboard";
import { firstName, humanize } from "@/lib/api/labels";
import { cn } from "@/lib/utils/cn";
import { parseDateKey } from "@/lib/utils/dates";
import { focusRing } from "../maintenance/maintenance-parts";

const POLL_MS = 60_000;

type Tone = "blue" | "green" | "purple" | "amber";

const toneCircles: Record<Tone, string> = {
  blue: "bg-brand-50 text-brand-500",
  green: "bg-success-50 text-success",
  purple: "bg-[#f1ebfd] text-[#7a4fd6]",
  amber: "bg-[#fef3e6] text-[#d27b14]",
};

const textLink = cn(
  "inline-flex items-center gap-1 rounded text-xs font-semibold whitespace-nowrap text-brand-500 hover:text-brand-700 hover:underline",
  focusRing,
);

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const timeFormat = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
});

const dateTimeFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

function ArrowLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className={textLink}>
      {children}
      <ChevronRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
    </Link>
  );
}

type Stat = {
  icon: LucideIcon;
  tone: Tone;
  label: string;
  value: string;
  caption: string;
};

function StatRow({ stats }: { stats: Stat[] }) {
  return (
    <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => (
        <section
          key={stat.label}
          className="flex flex-col rounded-xl border border-line bg-surface px-3.5 py-3.5"
        >
          <div className="flex items-start gap-3">
            <span
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-full",
                toneCircles[stat.tone],
              )}
            >
              <stat.icon
                className="size-5"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </span>
            <div className="min-w-0">
              <h2 className="text-[13px] font-semibold text-ink">
                {stat.label}
              </h2>
              <p className="mt-1.5 text-[22px] leading-tight font-bold text-ink">
                {stat.value}
              </p>
            </div>
          </div>
          <p className="mt-3 text-xs text-ink-subtle">{stat.caption}</p>
        </section>
      ))}
    </div>
  );
}

function Card({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex min-w-0 flex-col rounded-xl border border-line bg-surface px-4 pt-4 pb-4 sm:px-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[17px] font-bold text-ink">{title}</h2>
          {subtitle ? (
            <p className="mt-0.5 text-xs text-ink-subtle">{subtitle}</p>
          ) : null}
        </div>
        {action}
      </div>
      <div className="mt-4 flex flex-1 flex-col">{children}</div>
    </section>
  );
}

function EmptyLine({ children }: { children: string }) {
  return <p className="py-6 text-center text-xs text-ink-subtle">{children}</p>;
}

const readinessBars = [
  { key: "ready", label: "Ready", color: "bg-[#6cc799]" },
  { key: "clean", label: "Clean", color: "bg-brand-600" },
  { key: "dirty", label: "Dirty", color: "bg-[#e9a94a]" },
  { key: "notAssessed", label: "Not assessed", color: "bg-[#c5ccd6]" },
  { key: "maintenance", label: "Maintenance", color: "bg-[#a7b3c3]" },
] as const;

function RoomReadiness({
  readiness,
  href,
}: {
  readiness: Dashboard["readiness"];
  href: string;
}) {
  const total = readinessBars.reduce((sum, bar) => sum + readiness[bar.key], 0);
  return (
    <Card
      title="Room readiness"
      subtitle={`${total} registered rooms`}
      action={<ArrowLink href={href}>View housekeeping</ArrowLink>}
    >
      {total > 0 ? (
        <div className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-sm">
          {readinessBars.map((bar) => (
            <span
              key={bar.key}
              className={bar.color}
              style={{ width: `${(readiness[bar.key] / total) * 100}%` }}
            />
          ))}
        </div>
      ) : null}
      <dl className="mt-5 grid gap-x-10 gap-y-4 sm:grid-cols-2">
        {readinessBars.map((bar) => (
          <div key={bar.key} className="flex items-center gap-2 text-xs">
            <span
              aria-hidden="true"
              className={cn("size-2.5 rounded-[3px]", bar.color)}
            />
            <dt className="flex-1 text-ink-muted">{bar.label}</dt>
            <dd className="text-sm font-semibold text-ink">
              {readiness[bar.key]}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

function Movements({
  movements,
  href,
}: {
  movements: Dashboard["movements"];
  href: string;
}) {
  return (
    <Card
      title="Today’s guest movements"
      subtitle={`${movements.arrivals} arrivals · ${movements.departures} departures · ${movements.inHouse} in house`}
      action={<ArrowLink href={href}>View Front Desk</ArrowLink>}
    >
      {movements.today.length === 0 ? (
        <EmptyLine>No guest movements scheduled today.</EmptyLine>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[460px] border-collapse text-left text-xs">
            <thead>
              <tr className="bg-[#eef1f5] text-ink-muted">
                {["Guest", "Room / type", "Stay", "Status"].map((label) => (
                  <th
                    key={label}
                    scope="col"
                    className="px-3 py-2.5 font-medium"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {movements.today.map((row) => (
                <tr key={row.stayId} className="border-b border-line">
                  <td className="px-3 py-3 font-semibold text-ink">
                    {row.guestName}
                  </td>
                  <td className="px-3 py-3 text-ink">
                    {row.assignedRoom?.identifier ?? row.offerName}
                  </td>
                  <td className="px-3 py-3 text-ink">
                    {row.checkInDate} – {row.checkOutDate}
                  </td>
                  <td className="px-3 py-3 text-ink">{humanize(row.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function Alerts({ alerts }: { alerts: Dashboard["alerts"] }) {
  return (
    <Card title="Requires attention" subtitle="Current unresolved issues">
      {alerts.length === 0 ? (
        <EmptyLine>Nothing needs attention right now.</EmptyLine>
      ) : (
        <ul className="flex flex-col">
          {alerts.map((alert, index) => (
            <li
              key={`${alert.type}-${index}`}
              className="flex items-start gap-3 border-b border-line py-3 first:pt-0 last:border-b-0"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#fef3e6] text-[#d27b14]">
                <CircleAlert
                  className="size-[18px]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </span>
              <p className="text-[13px] text-ink">{alert.message}</p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function RecentActivity({
  activity,
}: {
  activity: Dashboard["recentActivity"];
}) {
  return (
    <Card title="Recent activity">
      {activity.length === 0 ? (
        <EmptyLine>No recent activity.</EmptyLine>
      ) : (
        <ul className="flex flex-col">
          {activity.map((item) => (
            <li
              key={item.id}
              className="border-b border-line py-3 first:pt-0 last:border-b-0"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-[13px] font-semibold text-ink">
                  {item.title}
                </p>
                <time
                  dateTime={item.occurredAt}
                  className="shrink-0 text-[11px] text-ink-subtle"
                >
                  {dateTimeFormat.format(new Date(item.occurredAt))}
                </time>
              </div>
              {item.description ? (
                <p className="mt-0.5 text-xs text-ink-muted">
                  {item.description}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function OperationsDashboard() {
  const { propertyId, routeKey, actor, can } = useWorkspace();
  const query = useQuery({
    queryKey: dashboardKeys.get(propertyId),
    queryFn: () => dashboardApi.get(propertyId),
    refetchInterval: POLL_MS,
  });

  if (query.isPending) return <PageSpinner />;
  if (query.error) {
    return (
      <LoadError
        error={query.error}
        onRetry={() => query.refetch()}
        retrying={query.isFetching}
      />
    );
  }

  const data = query.data;
  const base = `/properties/${routeKey}`;
  const name = firstName(actor.name);
  const { occupancy, movements, readiness } = data;

  const stats: Stat[] = [
    {
      icon: BedDouble,
      tone: "blue",
      label: "Current occupancy",
      value: occupancy.rate === null ? "—" : `${occupancy.rate}%`,
      caption: `${occupancy.occupied} of ${occupancy.totalRooms} rooms occupied`,
    },
    {
      icon: User,
      tone: "green",
      label: "Expected arrivals",
      value: String(movements.arrivals),
      caption: "Arriving today",
    },
    {
      icon: Clock,
      tone: "purple",
      label: "Expected departures",
      value: String(movements.departures),
      caption: "Departing today",
    },
    {
      icon: Users,
      tone: "amber",
      label: "In house",
      value: String(movements.inHouse),
      caption: `${readiness.ready} rooms ready`,
    },
  ];

  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      <p className="text-xs font-semibold text-brand-500">Dashboard</p>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[26px] leading-tight font-bold text-ink sm:text-[28px]">
            Welcome back{name ? `, ${name}` : ""}
          </h1>
          <p className="mt-1 text-[13px] text-ink-subtle">
            Here&apos;s what&apos;s happening at your property today.
          </p>
        </div>
        <div className="flex flex-col items-start gap-1.5 sm:items-end">
          <p className="text-[13px] font-semibold text-ink">
            {dateFormat.format(parseDateKey(data.date))}
          </p>
          <p className="flex items-center gap-1 text-xs font-semibold text-brand-500">
            <span>As of {timeFormat.format(query.dataUpdatedAt)}</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => query.refetch()}
              disabled={query.isFetching}
              className={cn("rounded hover:underline", focusRing)}
            >
              Refresh
            </button>
          </p>
        </div>
      </div>

      {can("frontdesk.read") ? <StatRow stats={stats} /> : null}

      <div className="mt-3 grid items-stretch gap-3 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        {can("frontdesk.read") ? (
          <Movements movements={movements} href={`${base}/front-desk`} />
        ) : null}
        <Alerts alerts={data.alerts} />
        {can("housekeeping.read") ? (
          <RoomReadiness readiness={readiness} href={`${base}/housekeeping`} />
        ) : null}
        {can("activity.read") ? (
          <RecentActivity activity={data.recentActivity} />
        ) : null}
      </div>
    </div>
  );
}
