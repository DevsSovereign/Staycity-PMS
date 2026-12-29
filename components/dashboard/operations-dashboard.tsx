"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BedDouble,
  ChevronRight,
  CircleAlert,
  Clock,
  RotateCw,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";
import { FormAlert } from "@/components/ui/form-alert";
import { LoadError } from "@/components/ui/load-error";
import { Paged } from "@/components/ui/paged";
import { PageSpinner } from "@/components/ui/page-spinner";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import {
  dashboardApi,
  dashboardKeys,
  type Activity,
  type AttentionRoom,
  type Dashboard,
  type DashboardAlert,
  type DashboardSection,
  type DashboardSections,
  type MaintenanceItem,
  type MovementRow,
  type PreparationEntry,
  type SectionName,
} from "@/lib/api/dashboard";
import { firstName, humanize } from "@/lib/api/labels";
import { useToday } from "@/lib/hooks/use-today";
import { money } from "@/lib/front-desk/format";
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

function count(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function show(value: unknown) {
  const number = count(value);
  return number === null ? "—" : String(number);
}

function list<T>(value: T[] | null | undefined): T[] {
  return Array.isArray(value) ? value : [];
}

function label(
  text: string | null | undefined,
  raw: string | null | undefined,
) {
  return text || humanize(raw);
}

type Retry = {
  run: (section: SectionName) => void;
  pending: SectionName | null;
  error: unknown;
  failed: SectionName | null;
};

function ArrowLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className={textLink}>
      {children}
      <ChevronRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
    </Link>
  );
}

function RetryButton({
  section,
  retry,
}: {
  section: SectionName;
  retry: Retry;
}) {
  const pending = retry.pending === section;
  return (
    <button
      type="button"
      onClick={() => retry.run(section)}
      disabled={pending}
      className={cn(textLink, "disabled:opacity-60")}
    >
      <RotateCw
        className={cn("size-3.5", pending && "animate-spin")}
        strokeWidth={2}
        aria-hidden="true"
      />
      Retry
    </button>
  );
}

function Unavailable({
  section,
  retry,
}: {
  section: SectionName;
  retry: Retry;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 py-6 text-center">
      <p className="text-xs text-ink-subtle">Data unavailable</p>
      <RetryButton section={section} retry={retry} />
      {retry.failed === section ? (
        <FormAlert error={retry.error} className="mt-1 text-xs" />
      ) : null}
    </div>
  );
}

function SectionBody<T>({
  name,
  section,
  retry,
  children,
}: {
  name: SectionName;
  section: DashboardSection<T>;
  retry: Retry;
  children: (data: T) => ReactNode;
}) {
  if (section.state === "UNAVAILABLE" || !section.data) {
    return <Unavailable section={name} retry={retry} />;
  }
  return (
    <>
      {section.state === "PARTIAL" && section.note ? (
        <p className="mb-3 rounded-lg bg-[#fef3e6] px-3 py-2 text-xs text-[#b25e09]">
          {section.note}
        </p>
      ) : null}
      {children(section.data)}
    </>
  );
}

type Stat = {
  icon: LucideIcon;
  tone: Tone;
  label: string;
  value: string;
  caption: string;
  section: SectionName;
  unavailable: boolean;
};

function StatRow({ stats, retry }: { stats: Stat[]; retry: Retry }) {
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
                {stat.unavailable ? "—" : stat.value}
              </p>
            </div>
          </div>
          {stat.unavailable ? (
            <div className="mt-3 flex items-center justify-between gap-2">
              <p className="text-xs text-ink-subtle">Data unavailable</p>
              <RetryButton section={stat.section} retry={retry} />
            </div>
          ) : (
            <p className="mt-3 text-xs text-ink-subtle">{stat.caption}</p>
          )}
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

function Row({
  primary,
  secondary,
  badge,
}: {
  primary: string;
  secondary?: string;
  badge?: string;
}) {
  return (
    <li className="flex items-start justify-between gap-3 border-b border-line py-3 first:pt-0 last:border-b-0">
      <div className="min-w-0">
        <p className="text-[13px] font-semibold text-ink">{primary}</p>
        {secondary ? (
          <p className="mt-0.5 text-xs text-ink-muted">{secondary}</p>
        ) : null}
      </div>
      {badge ? (
        <span className="inline-flex h-6 shrink-0 items-center rounded-full bg-canvas px-2.5 text-[11px] font-semibold whitespace-nowrap text-ink-muted">
          {badge}
        </span>
      ) : null}
    </li>
  );
}

function roomOf(item: {
  identifier?: string;
  roomIdentifier?: string | null;
  room?: { identifier?: string } | null;
  space?: { identifier?: string } | null;
}) {
  return (
    item.room?.identifier ??
    item.space?.identifier ??
    item.roomIdentifier ??
    item.identifier ??
    ""
  );
}

const readinessBars = [
  { key: "ready", label: "Ready", color: "bg-[#6cc799]" },
  { key: "clean", label: "Clean", color: "bg-brand-600" },
  { key: "dirty", label: "Dirty", color: "bg-[#e9a94a]" },
  { key: "notAssessed", label: "Not assessed", color: "bg-[#c5ccd6]" },
  {
    key: "awaitingReassessment",
    label: "Awaiting reassessment",
    color: "bg-[#a7b3c3]",
  },
] as const;

type ReadinessData = NonNullable<DashboardSections["readiness"]["data"]>;

function readinessTotal(readiness: ReadinessData) {
  return readinessBars.reduce(
    (sum, bar) => sum + (count(readiness[bar.key]) ?? 0),
    0,
  );
}

function ReadinessContent({ readiness }: { readiness: ReadinessData }) {
  const total = readinessTotal(readiness);
  const attention = list<AttentionRoom>(readiness.needingAttention);
  return (
    <>
      {total > 0 ? (
        <div className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-sm">
          {readinessBars.map((bar) => (
            <span
              key={bar.key}
              className={bar.color}
              style={{
                width: `${((count(readiness[bar.key]) ?? 0) / total) * 100}%`,
              }}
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
              {show(readiness[bar.key])}
            </dd>
          </div>
        ))}
      </dl>
      {attention.length > 0 ? (
        <Paged rows={attention} pageSize={5}>
          {(pageRows) => (
            <ul className="mt-5 flex flex-col border-t border-line pt-3">
              {pageRows.map((room, index) => (
                <Row
                  key={room.id ?? room.spaceId ?? index}
                  primary={roomOf(room)}
                  secondary={room.reason ?? room.message ?? undefined}
                  badge={label(room.conditionLabel, room.condition)}
                />
              ))}
            </ul>
          )}
        </Paged>
      ) : null}
    </>
  );
}

type MovementsData = NonNullable<DashboardSections["movements"]["data"]>;

function movementRows(movements: MovementsData) {
  const tag = (rows: MovementRow[] | undefined, kind: string) =>
    list(rows).map((row) => ({ row, kind }));
  return [
    ...tag(movements.overdue?.arrivals, "Overdue arrival"),
    ...tag(movements.overdue?.departures, "Overdue departure"),
    ...tag(movements.arrivals?.items, "Arrival"),
    ...tag(movements.departures?.items, "Departure"),
  ];
}

function MovementsContent({ movements }: { movements: MovementsData }) {
  const rows = movementRows(movements);
  if (rows.length === 0) {
    return <EmptyLine>No guest movements scheduled today.</EmptyLine>;
  }
  return (
    <Paged rows={rows} pageSize={5}>
      {(pageRows) => (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[460px] border-collapse text-left text-xs">
            <thead>
              <tr className="bg-[#eef1f5] text-ink-muted">
                {["Guest", "Room / type", "Stay", "Status"].map((heading) => (
                  <th
                    key={heading}
                    scope="col"
                    className="px-3 py-2.5 font-medium"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageRows.map(({ row, kind }, index) => (
                <tr
                  key={`${kind}-${row.stayId ?? row.reservationId ?? index}`}
                  className="border-b border-line"
                >
                  <td className="px-3 py-3 font-semibold text-ink">
                    {row.guestName ?? ""}
                  </td>
                  <td className="px-3 py-3 text-ink">
                    {row.assignedRoom?.identifier ?? row.offerName ?? ""}
                  </td>
                  <td className="px-3 py-3 text-ink">
                    {row.checkInDate ?? ""} – {row.checkOutDate ?? ""}
                  </td>
                  <td className="px-3 py-3 text-ink">
                    {kind.startsWith("Overdue")
                      ? kind
                      : label(row.statusLabel, row.status)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Paged>
  );
}

const urgentLevels = new Set(["URGENT", "CRITICAL", "HIGH"]);

function AlertsContent({ alerts }: { alerts: DashboardAlert[] }) {
  if (alerts.length === 0) {
    return <EmptyLine>Nothing needs attention right now.</EmptyLine>;
  }
  return (
    <Paged rows={alerts} pageSize={5}>
      {(pageRows) => (
        <ul className="flex flex-col">
          {pageRows.map((alert, index) => {
            const level = alert.severity ?? alert.level ?? "";
            const urgent = urgentLevels.has(level.toUpperCase());
            const text = alert.message ?? alert.description ?? "";
            return (
              <li
                key={alert.id ?? `${alert.code ?? alert.type}-${index}`}
                className="flex items-start gap-3 border-b border-line py-3 first:pt-0 last:border-b-0"
              >
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-full",
                    urgent
                      ? "bg-danger/10 text-danger"
                      : "bg-[#fef3e6] text-[#d27b14]",
                  )}
                >
                  <CircleAlert
                    className="size-[18px]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </span>
                <div className="min-w-0">
                  {alert.title ? (
                    <p className="text-[13px] font-semibold text-ink">
                      {alert.title}
                    </p>
                  ) : null}
                  {text ? <p className="text-[13px] text-ink">{text}</p> : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Paged>
  );
}

function PreparationContent({ queue }: { queue: PreparationEntry[] }) {
  if (queue.length === 0) {
    return <EmptyLine>No rooms waiting for preparation.</EmptyLine>;
  }
  return (
    <Paged rows={queue} pageSize={5}>
      {(pageRows) => (
        <ul className="flex flex-col">
          {pageRows.map((entry, index) => (
            <Row
              key={entry.id ?? index}
              primary={roomOf(entry)}
              secondary={
                [
                  entry.guestName,
                  entry.reservationReference,
                  entry.expectedArrivalTime ?? entry.dueBy,
                ]
                  .filter(Boolean)
                  .join(" · ") || undefined
              }
              badge={label(entry.statusLabel, entry.status)}
            />
          ))}
        </ul>
      )}
    </Paged>
  );
}

function MaintenanceContent({ items }: { items: MaintenanceItem[] }) {
  if (items.length === 0) {
    return <EmptyLine>No open maintenance issues.</EmptyLine>;
  }
  return (
    <Paged rows={items} pageSize={5}>
      {(pageRows) => (
        <ul className="flex flex-col">
          {pageRows.map((item, index) => (
            <Row
              key={item.id ?? item.reference ?? index}
              primary={item.title ?? item.reference ?? ""}
              secondary={
                [
                  item.reference,
                  roomOf(item) || item.facilityLocation || item.location,
                  label(item.statusLabel, item.status),
                ]
                  .filter(Boolean)
                  .join(" · ") || undefined
              }
              badge={label(item.severityLabel, item.severity) || undefined}
            />
          ))}
        </ul>
      )}
    </Paged>
  );
}

type FinanceData = NonNullable<DashboardSections["finance"]["data"]>;

function FinanceContent({ finance }: { finance: FinanceData }) {
  const currency = finance.currency || "NGN";
  const receipts = finance.receipts;
  const lines = [
    { label: "Direct", value: receipts?.direct },
    { label: "Marketplace", value: receipts?.marketplace },
    { label: "Other", value: receipts?.other },
  ];
  const exceptions = list(finance.unresolvedExceptions).length;
  return (
    <>
      <p className="text-[22px] leading-tight font-bold text-ink">
        {count(receipts?.total) === null
          ? "—"
          : money(receipts.total, currency)}
      </p>
      <dl className="mt-4 flex flex-col gap-3">
        {lines.map((line) => (
          <div key={line.label} className="flex items-center gap-2 text-xs">
            <dt className="flex-1 text-ink-muted">{line.label}</dt>
            <dd className="text-sm font-semibold text-ink">
              {count(line.value) === null ? "—" : money(line.value, currency)}
            </dd>
          </div>
        ))}
        <div className="flex items-center gap-2 border-t border-line pt-3 text-xs">
          <dt className="flex-1 text-ink-muted">
            Overdue balances ({show(finance.overdueBalances?.reservations)})
          </dt>
          <dd className="text-sm font-semibold text-ink">
            {count(finance.overdueBalances?.amount) === null
              ? "—"
              : money(finance.overdueBalances.amount, currency)}
          </dd>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <dt className="flex-1 text-ink-muted">Unresolved exceptions</dt>
          <dd className="text-sm font-semibold text-ink">{exceptions}</dd>
        </div>
      </dl>
    </>
  );
}

function RecentActivity({ activity }: { activity: Activity[] }) {
  return (
    <Card title="Recent activity">
      {activity.length === 0 ? (
        <EmptyLine>No recent activity.</EmptyLine>
      ) : (
        <Paged rows={activity} pageSize={5}>
          {(pageRows) => (
            <ul className="flex flex-col">
              {pageRows.map((item) => (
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
        </Paged>
      )}
    </Card>
  );
}

function useSectionRetry(propertyId: string): Retry {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (section: SectionName) =>
      dashboardApi.section(propertyId, section),
    onSuccess: (fresh, section) => {
      queryClient.setQueryData<Dashboard>(
        dashboardKeys.get(propertyId),
        (current) =>
          current
            ? {
                ...current,
                sections: { ...current.sections, [section]: fresh },
              }
            : current,
      );
    },
  });
  return {
    run: (section) => mutation.mutate(section),
    pending: mutation.isPending ? (mutation.variables ?? null) : null,
    error: mutation.error,
    failed: mutation.isError ? (mutation.variables ?? null) : null,
  };
}

export function OperationsDashboard() {
  const { propertyId, routeKey, actor, can } = useWorkspace();
  const today = useToday();
  const retry = useSectionRetry(propertyId);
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
  const sections = data.sections ?? {};
  const allowed = new Set(list(data.viewer?.sections));

  const visible = <K extends SectionName>(
    key: K,
  ): DashboardSections[K] | null => {
    const section = sections[key];
    if (!section || !allowed.has(key)) return null;
    if (section.state === "NOT_PERMITTED") return null;
    return section as DashboardSections[K];
  };
  const usable = <K extends SectionName>(key: K) => {
    const section = visible(key);
    return section && section.state !== "UNAVAILABLE" && section.data
      ? (section.data as NonNullable<DashboardSections[K]["data"]>)
      : null;
  };

  const occupancySection = visible("occupancy");
  const movementsSection = visible("movements");
  const readinessSection = visible("readiness");
  const preparationSection = visible("preparation");
  const maintenanceSection = visible("maintenance");
  const financeSection = visible("finance");
  const alertsSection = visible("alerts");

  const occupancy = usable("occupancy");
  const movements = usable("movements");
  const readiness = usable("readiness");
  const preparation = usable("preparation");
  const maintenance = usable("maintenance");
  const alerts = usable("alerts");
  const finance = usable("finance");

  const date = movements?.date ?? today;
  const rate =
    occupancy &&
    occupancy.denominator !== "MISSING" &&
    count(occupancy.occupancyRate) !== null
      ? `${occupancy.occupancyRate}%`
      : "—";

  const stats: Stat[] = [];
  if (occupancySection) {
    stats.push({
      icon: BedDouble,
      tone: "blue",
      label: "Current occupancy",
      value: rate,
      caption: occupancy
        ? `${show(occupancy.occupied)} of ${show(occupancy.sellableToday)} sellable rooms occupied`
        : "",
      section: "occupancy",
      unavailable: !occupancy,
    });
  }
  if (movementsSection) {
    stats.push(
      {
        icon: User,
        tone: "green",
        label: "Expected arrivals",
        value: show(movements?.arrivals?.expected),
        caption: `${show(movements?.arrivals?.arrived)} arrived · ${show(movements?.arrivals?.outstanding)} to come`,
        section: "movements",
        unavailable: !movements,
      },
      {
        icon: Clock,
        tone: "purple",
        label: "Expected departures",
        value: show(movements?.departures?.expected),
        caption: `${show(movements?.departures?.departed)} departed · ${show(movements?.departures?.outstanding)} to go`,
        section: "movements",
        unavailable: !movements,
      },
      {
        icon: Users,
        tone: "amber",
        label: "In house",
        value: show(movements?.inHouse),
        caption: occupancy
          ? `${show(occupancy.readyNow)} rooms ready`
          : readiness
            ? `${show(readiness.ready)} rooms ready`
            : "Guests staying tonight",
        section: "movements",
        unavailable: !movements,
      },
    );
  }

  const activity = Array.isArray(data.recentActivity)
    ? data.recentActivity
    : null;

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
          {date ? (
            <p className="text-[13px] font-semibold text-ink">
              {dateFormat.format(parseDateKey(date))}
            </p>
          ) : null}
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

      {stats.length > 0 ? <StatRow stats={stats} retry={retry} /> : null}

      <div className="mt-3 grid items-stretch gap-3 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        {movementsSection ? (
          <Card
            title="Today’s guest movements"
            subtitle={
              movements
                ? `${show(movements.arrivals?.expected)} arrivals · ${show(movements.departures?.expected)} departures · ${show(movements.inHouse)} in house`
                : undefined
            }
            action={
              can("frontdesk.read") ? (
                <ArrowLink href={`${base}/front-desk`}>
                  View Front Desk
                </ArrowLink>
              ) : undefined
            }
          >
            <SectionBody
              name="movements"
              section={movementsSection}
              retry={retry}
            >
              {(value) => <MovementsContent movements={value} />}
            </SectionBody>
          </Card>
        ) : null}
        {alertsSection ? (
          <Card
            title="Requires attention"
            subtitle={
              alerts
                ? `${show(alerts.counts?.URGENT)} urgent · ${show(alerts.counts?.ATTENTION)} attention · ${show(alerts.counts?.INFORMATION)} information`
                : "Current unresolved issues"
            }
          >
            <SectionBody name="alerts" section={alertsSection} retry={retry}>
              {(value) => <AlertsContent alerts={list(value.alerts)} />}
            </SectionBody>
          </Card>
        ) : null}
        {readinessSection ? (
          <Card
            title="Room readiness"
            subtitle={
              readiness
                ? `${count(occupancy?.registered) ?? readinessTotal(readiness)} registered rooms`
                : undefined
            }
            action={
              can("housekeeping.read") ? (
                <ArrowLink href={`${base}/housekeeping`}>
                  View housekeeping
                </ArrowLink>
              ) : undefined
            }
          >
            <SectionBody
              name="readiness"
              section={readinessSection}
              retry={retry}
            >
              {(value) => <ReadinessContent readiness={value} />}
            </SectionBody>
          </Card>
        ) : null}
        {preparationSection ? (
          <Card
            title="Preparation queue"
            subtitle={
              preparation
                ? `${show(preparation.openEntries)} open · ${show(preparation.completedToday)} completed today · ${show(preparation.awaitingConfirmation)} awaiting confirmation`
                : undefined
            }
            action={
              can("housekeeping.read") ? (
                <ArrowLink href={`${base}/housekeeping`}>
                  View housekeeping
                </ArrowLink>
              ) : undefined
            }
          >
            <SectionBody
              name="preparation"
              section={preparationSection}
              retry={retry}
            >
              {(value) => <PreparationContent queue={list(value.queue)} />}
            </SectionBody>
          </Card>
        ) : null}
        {maintenanceSection ? (
          <Card
            title="Open maintenance"
            subtitle={
              maintenance
                ? `${show(maintenance.openIssues)} open · ${show(maintenance.urgentIssues)} urgent · ${show(maintenance.overdueIssues)} overdue · ${show(maintenance.activeBlocks)} rooms blocked`
                : undefined
            }
            action={
              can("maintenance.read") ? (
                <ArrowLink href={`${base}/maintenance`}>
                  View maintenance
                </ArrowLink>
              ) : undefined
            }
          >
            <SectionBody
              name="maintenance"
              section={maintenanceSection}
              retry={retry}
            >
              {(value) => <MaintenanceContent items={list(value.items)} />}
            </SectionBody>
          </Card>
        ) : null}
        {financeSection ? (
          <Card
            title="Collections today"
            subtitle={
              finance?.payoutsExcluded ? "Payouts are not included" : undefined
            }
            action={
              can("finance.read") ? (
                <ArrowLink href={`${base}/finance`}>View finance</ArrowLink>
              ) : undefined
            }
          >
            <SectionBody name="finance" section={financeSection} retry={retry}>
              {(value) => <FinanceContent finance={value} />}
            </SectionBody>
          </Card>
        ) : null}
        {activity ? <RecentActivity activity={activity} /> : null}
      </div>
    </div>
  );
}
