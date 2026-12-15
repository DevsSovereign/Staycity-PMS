"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  Bed,
  BedDouble,
  ChartLine,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  Clock,
  Info,
  Landmark,
  ReceiptText,
  User,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import {
  refreshAsOf,
  useAsOf,
  type DashboardRole,
} from "@/lib/dashboard/dashboard-preview-store";
import { useToday } from "@/lib/rooms/registration-store";
import { useAccount } from "@/lib/settings/settings-store";
import { cn } from "@/lib/utils/cn";
import { parseDateKey } from "@/lib/utils/dates";
import { focusRing } from "../maintenance/maintenance-parts";

type Tone = "blue" | "green" | "purple" | "amber" | "red";

const toneCircles: Record<Tone, string> = {
  blue: "bg-brand-50 text-brand-500",
  green: "bg-success-50 text-success",
  purple: "bg-[#f1ebfd] text-[#7a4fd6]",
  amber: "bg-[#fef3e6] text-[#d27b14]",
  red: "bg-[#fdecec] text-danger",
};

const pillTones = {
  overdue: "bg-[#fdecec] text-danger",
  pending: "bg-[#fef3e6] text-[#b25e09]",
  open: "bg-[#fef3e6] text-[#b25e09]",
  progress: "bg-brand-50 text-brand-600",
} as const;

type PillTone = keyof typeof pillTones;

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
  timeZone: "Africa/Lagos",
});

function ArrowLink({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link href={href} className={cn(textLink, className)}>
      {children}
      <ChevronRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
    </Link>
  );
}

function IconCircle({
  icon: Icon,
  tone,
  className,
}: {
  icon: LucideIcon;
  tone: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full",
        toneCircles[tone],
        className,
      )}
    >
      <Icon className="size-5" strokeWidth={1.75} aria-hidden="true" />
    </span>
  );
}

function StatusPill({ tone, children }: { tone: PillTone; children: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold whitespace-nowrap",
        pillTones[tone],
      )}
    >
      {children}
    </span>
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
            <IconCircle icon={stat.icon} tone={stat.tone} />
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
  footer,
  className,
  children,
}: {
  title: string;
  subtitle: string;
  footer?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col rounded-xl border border-line bg-surface px-4 pt-4 pb-4 sm:px-5",
        className,
      )}
    >
      <h2 className="text-[17px] font-bold text-ink">{title}</h2>
      <p className="mt-0.5 text-xs text-ink-subtle">{subtitle}</p>
      <div className="mt-4 flex flex-1 flex-col">{children}</div>
      {footer ? <div className="mt-8">{footer}</div> : null}
    </section>
  );
}

function Grid({ children }: { children: ReactNode }) {
  return (
    <div className="mt-3 grid items-stretch gap-3 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
      {children}
    </div>
  );
}

function ValueRows({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="flex flex-col">
      {rows.map(([label, value]) => (
        <div
          key={label}
          className="flex items-center justify-between gap-3 border-b border-line pt-1 pb-4 not-first:pt-4 last:border-b-0"
        >
          <dt className="text-xs text-ink-muted">{label}</dt>
          <dd className="text-sm font-semibold text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function InfoNote({ title, children }: { title: string; children: string }) {
  return (
    <div className="flex items-start gap-3 rounded-lg bg-brand-50 px-3.5 py-3">
      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-surface text-ink">
        <Info className="size-3.5" strokeWidth={2} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-[13px] font-semibold text-brand-500">{title}</p>
        <p className="mt-0.5 text-xs text-ink">{children}</p>
      </div>
    </div>
  );
}

function Table({
  head,
  rows,
}: {
  head: string[];
  rows: { key: string; cells: ReactNode[] }[];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[460px] border-collapse text-left text-xs">
        <thead>
          <tr className="bg-[#eef1f5] text-ink-muted">
            {head.map((label, index) => (
              <th
                key={label}
                scope="col"
                className={cn(
                  "px-3 py-2.5 font-medium",
                  index === 0 && "rounded-l-md",
                  index === head.length - 1 && "rounded-r-md",
                )}
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="border-b border-line">
              {row.cells.map((cell, index) => (
                <td
                  key={index}
                  className={cn(
                    "px-3 py-3 text-ink",
                    index === 0 && "font-semibold",
                  )}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Header({ firstName }: { firstName: string }) {
  const today = useToday();
  const asOf = useAsOf();
  return (
    <>
      <p className="text-xs font-semibold text-brand-500">Dashboard</p>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[26px] leading-tight font-bold text-ink sm:text-[28px]">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-[13px] text-ink-subtle">
            Here&apos;s what&apos;s happening at your property today.
          </p>
        </div>
        <div className="flex flex-col items-start gap-1.5 sm:items-end">
          <p className="text-[13px] font-semibold text-ink">
            {today ? dateFormat.format(parseDateKey(today)) : " "}
          </p>
          <p className="flex items-center gap-1 text-xs font-semibold text-brand-500">
            <span>{asOf ? `As of ${timeFormat.format(asOf)} · WAT` : " "}</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={refreshAsOf}
              className={cn("rounded hover:underline", focusRing)}
            >
              Refresh
            </button>
          </p>
        </div>
      </div>
    </>
  );
}

type Links = ReturnType<typeof dashboardHrefs>;

function dashboardHrefs(propertyId: string) {
  const base = `/properties/${propertyId}`;
  return {
    frontDesk: `${base}/front-desk`,
    reservations: `${base}/reservations`,
    inventory: `${base}/rooms/physical`,
    roomStatus: `${base}/rooms/physical`,
    roomBlocks: `${base}/rooms/blocks`,
    housekeeping: `${base}/housekeeping`,
    cleaningQueue: `${base}/housekeeping/cleaning-queue`,
    maintenance: `${base}/maintenance`,
    issues: `${base}/maintenance/issues`,
    finance: `${base}/finance`,
    outstanding: `${base}/finance/outstanding`,
    financeIssues: `${base}/finance/issues`,
    reports: `${base}/reports`,
    financial: `${base}/reports/financial`,
  };
}

const occupancy = [
  { label: "Occupied", value: 14, color: "bg-brand-600" },
  { label: "Vacant · Ready", value: 4, color: "bg-[#6cc799]" },
  { label: "Vacant · Not ready", value: 1, color: "bg-[#e9a94a]" },
  { label: "Vacant · Blocked", value: 1, color: "bg-[#a7b3c3]" },
];

const frontDeskStats: Stat[] = [
  {
    icon: BedDouble,
    tone: "blue",
    label: "Current occupancy",
    value: "70%",
    caption: "14 of 20 physical rooms",
  },
  {
    icon: User,
    tone: "green",
    label: "Expected arrivals",
    value: "7",
    caption: "3 checked in · 4 pending",
  },
  {
    icon: Clock,
    tone: "purple",
    label: "Expected departures",
    value: "6",
    caption: "2 checked out · 4 pending",
  },
  {
    icon: BedDouble,
    tone: "blue",
    label: "Vacant ready rooms",
    value: "4",
    caption: "Ready · not operationally blocked",
  },
];

function RoomOverview({ links }: { links: Links }) {
  const total = occupancy.reduce((sum, item) => sum + item.value, 0);
  return (
    <Card title="Room overview" subtitle="20 registered physical rooms">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-[22px] leading-tight font-bold text-ink">
          70% occupied
        </p>
        <ArrowLink href={links.inventory}>View inventory</ArrowLink>
      </div>
      <div
        role="img"
        aria-label="14 occupied, 4 vacant ready, 1 vacant not ready, 1 vacant blocked"
        className="mt-4 flex h-2.5 w-full gap-0.5 overflow-hidden rounded-sm"
      >
        {occupancy.map((item) => (
          <span
            key={item.label}
            className={item.color}
            style={{ width: `${(item.value / total) * 100}%` }}
          />
        ))}
      </div>
      <dl className="mt-5 grid gap-x-10 gap-y-4 sm:grid-cols-2">
        {occupancy.map((item) => (
          <div key={item.label} className="flex items-center gap-2 text-xs">
            <span
              aria-hidden="true"
              className={cn("size-2.5 rounded-[3px]", item.color)}
            />
            <dt className="flex-1 text-ink-muted">{item.label}</dt>
            <dd className="text-sm font-semibold text-ink">{item.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-auto pt-6 text-[11px] text-ink-subtle">
        Actual physical status, not bookable inventory for a selected stay.
      </p>
    </Card>
  );
}

type Attention = {
  title: string;
  detail: string;
  tone: "red" | "amber";
  action: string;
  href: string;
};

function RequiresAttention({ items }: { items: Attention[] }) {
  return (
    <Card title="Requires attention" subtitle="Current unresolved issues">
      <ul className="flex flex-col">
        {items.map((item) => (
          <li
            key={item.title}
            className="border-b border-line pb-2 not-first:pt-3 last:border-b-0"
          >
            <div className="flex items-start gap-3">
              <span
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full",
                  toneCircles[item.tone],
                )}
              >
                <CircleAlert
                  className="size-[18px]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-ink">
                  {item.title}
                </p>
                <p className="mt-0.5 text-[11px] text-ink-subtle">
                  {item.detail}
                </p>
              </div>
            </div>
            <div className="mt-1 flex justify-end">
              <ArrowLink href={item.href}>{item.action}</ArrowLink>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Progress({
  label,
  done,
  total,
  color,
  track,
  caption,
  action,
  href,
}: {
  label: string;
  done: number;
  total: number;
  color: string;
  track: string;
  caption: string;
  action: string;
  href: string;
}) {
  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] font-semibold text-ink">{label}</p>
        <p className="text-xs font-semibold text-ink-muted">
          {done} of {total} complete
        </p>
      </div>
      <div
        role="progressbar"
        aria-label={`${label} complete`}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        className={cn("mt-2.5 h-2.5 overflow-hidden", track)}
      >
        <div
          className={cn("h-full", color)}
          style={{ width: `${(done / total) * 100}%` }}
        />
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-3">
        <p className="text-[11px] text-ink-subtle">{caption}</p>
        <ArrowLink href={href}>{action}</ArrowLink>
      </div>
    </div>
  );
}

const movements = [
  {
    guest: "Emily Carter",
    room: "Room 204",
    movement: "Depart · 9:00 AM",
    status: "Overdue",
    tone: "overdue",
  },
  {
    guest: "Kemi Ajayi",
    room: "Deluxe King",
    movement: "Arrive · 2:00 PM",
    status: "Pending",
    tone: "pending",
  },
  {
    guest: "Grace Williams",
    room: "Standard Queen",
    movement: "Arrive · 3:00 PM",
    status: "Pending",
    tone: "pending",
  },
] as const;

function GuestMovements({ links }: { links: Links }) {
  return (
    <Card
      title="Today’s guest movements"
      subtitle="Today's scheduled room stays · completion progress"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Progress
          label="Arrivals"
          done={3}
          total={7}
          color="bg-brand-600"
          track="bg-[#dde5ee]"
          caption="3 completed · 4 pending"
          action="View arrivals"
          href={links.frontDesk}
        />
        <Progress
          label="Departures"
          done={2}
          total={6}
          color="bg-[#6cc799]"
          track="bg-[#dde5ee]"
          caption="2 completed · 4 pending"
          action="View departures"
          href={links.frontDesk}
        />
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
        <p className="text-[13px] font-semibold text-ink">
          Upcoming &amp; overdue · 3 of 8 pending
        </p>
        <ArrowLink href={links.frontDesk}>View Front Desk</ArrowLink>
      </div>
      <div className="mt-2">
        <Table
          head={["Guest", "Room / type", "Movement / time", "Status"]}
          rows={movements.map((row) => ({
            key: row.guest,
            cells: [
              row.guest,
              row.room,
              row.movement,
              <StatusPill key="status" tone={row.tone}>
                {row.status}
              </StatusPill>,
            ],
          }))}
        />
      </div>
    </Card>
  );
}

function ArrivalReadiness({ links }: { links: Links }) {
  return (
    <Card
      title="Arrival readiness"
      subtitle="Operational status for pending stays"
      footer={
        <ArrowLink href={links.frontDesk}>View Arrival readiness</ArrowLink>
      }
    >
      <ValueRows
        rows={[
          ["Pending arrival room-stays", "4"],
          ["Arrival readiness risks", "1"],
          ["Vacant ready rooms", "4"],
        ]}
      />
      <div className="mt-auto pt-4">
        <InfoNote title="Full-stay eligibility required">
          Ready rooms are not necessarily eligible for every pending
          reservation.
        </InfoNote>
      </div>
    </Card>
  );
}

function frontDeskAttention(links: Links): Attention[] {
  return [
    {
      title: "1 overdue departure",
      detail: "Room 204 · due 9:00 AM",
      tone: "red",
      action: "Review departures",
      href: links.frontDesk,
    },
    {
      title: "1 arrival readiness risk",
      detail: "Grace Williams · Standard Queen",
      tone: "amber",
      action: "Review arrival readiness",
      href: links.frontDesk,
    },
    {
      title: "1 vacant room needs preparation",
      detail: "Room 306 · Dirty",
      tone: "amber",
      action: "View room status",
      href: links.roomStatus,
    },
  ];
}

function FrontDeskView({ links }: { links: Links }) {
  return (
    <>
      <StatRow stats={frontDeskStats} />
      <Grid>
        <RoomOverview links={links} />
        <RequiresAttention items={frontDeskAttention(links)} />
        <GuestMovements links={links} />
        <ArrivalReadiness links={links} />
      </Grid>
      <ArrowLink href={links.reports} className="mt-5 self-start">
        View permitted reports
      </ArrowLink>
    </>
  );
}

function PreparationQueue({ links }: { links: Links }) {
  return (
    <Card
      title="Preparation queue"
      subtitle="Existing housekeeping tasks and readiness"
      footer={
        <ArrowLink href={links.housekeeping}>View Housekeeping</ArrowLink>
      }
    >
      <Table
        head={["Room", "Condition", "Task", "Action"]}
        rows={[
          {
            key: "306",
            cells: [
              "Room 306",
              "Dirty",
              "Awaiting cleaning",
              <ArrowLink key="action" href={links.cleaningQueue}>
                View task
              </ArrowLink>,
            ],
          },
        ]}
      />
      <div className="mt-2">
        <InfoNote title="Preparation before arrival">
          A Standard Queen is required for an arrival today. Open the existing
          housekeeping task queue.
        </InfoNote>
      </div>
    </Card>
  );
}

function HousekeepingView({ links }: { links: Links }) {
  return (
    <>
      <StatRow
        stats={[
          {
            icon: Bed,
            tone: "amber",
            label: "Vacant rooms to prepare",
            value: "1",
            caption: "Current vacant and not blocked",
          },
          {
            icon: Clock,
            tone: "blue",
            label: "Cleaning in progress",
            value: "0",
            caption: "Current cleaning tasks",
          },
          {
            icon: CircleCheck,
            tone: "green",
            label: "Ready rooms",
            value: "4",
            caption: "Vacant and not blocked",
          },
          {
            icon: CircleAlert,
            tone: "amber",
            label: "Arrival readiness risks",
            value: "1",
            caption: "Relevant pending arrivals",
          },
        ]}
      />
      <Grid>
        <PreparationQueue links={links} />
        <Card
          title="Current readiness"
          subtitle="Vacant rooms only · exclusions respected"
          footer={
            <ArrowLink href={links.roomStatus}>View room status</ArrowLink>
          }
        >
          <ValueRows
            rows={[
              ["Ready", "4"],
              ["Not ready", "1"],
              ["Blocked", "1"],
            ]}
          />
        </Card>
      </Grid>
    </>
  );
}

const maintenanceWork = [
  { issue: "MNT-043", location: "Room 308", status: "In progress" },
  { issue: "MNT-047", location: "Common area", status: "Open" },
  { issue: "MNT-048", location: "Room 204", status: "Open" },
];

function MaintenanceWork({ links }: { links: Links }) {
  return (
    <Card
      title="Open maintenance work"
      subtitle="Prioritised existing maintenance records"
      footer={<ArrowLink href={links.maintenance}>View Maintenance</ArrowLink>}
    >
      <Table
        head={["Issue", "Location", "Status", "Action"]}
        rows={maintenanceWork.map((row) => ({
          key: row.issue,
          cells: [
            row.issue,
            row.location,
            <StatusPill
              key="status"
              tone={row.status === "Open" ? "open" : "progress"}
            >
              {row.status}
            </StatusPill>,
            <ArrowLink key="action" href={links.issues}>
              View issue
            </ArrowLink>,
          ],
        }))}
      />
    </Card>
  );
}

function MaintenanceView({ links }: { links: Links }) {
  return (
    <>
      <StatRow
        stats={[
          {
            icon: CircleAlert,
            tone: "amber",
            label: "Open issues",
            value: "5",
            caption: "Current unresolved issues",
          },
          {
            icon: Bed,
            tone: "amber",
            label: "Rooms blocked",
            value: "1",
            caption: "Current active maintenance blocks",
          },
          {
            icon: Clock,
            tone: "blue",
            label: "Active work",
            value: "2",
            caption: "Issues being worked on",
          },
          {
            icon: CircleCheck,
            tone: "green",
            label: "Resolved today",
            value: "1",
            caption: "Actual completion events today",
          },
        ]}
      />
      <Grid>
        <MaintenanceWork links={links} />
        <Card
          title="Current restrictions"
          subtitle="Existing active blocks and handovers"
          footer={
            <ArrowLink href={links.roomBlocks}>View room blocks</ArrowLink>
          }
        >
          <ValueRows
            rows={[
              ["Vacant blocked rooms", "1"],
              ["Occupied blocked rooms", "0"],
              ["Pending handover", "1"],
            ]}
          />
        </Card>
      </Grid>
    </>
  );
}

type Shortcut = {
  icon: LucideIcon;
  title: string;
  detail: string;
  href: string;
};

function ShortcutList({ items }: { items: Shortcut[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item.title}>
          <Link
            href={item.href}
            className={cn(
              "flex items-center gap-3 rounded-lg bg-[#eef1f5] px-3.5 py-3 transition-colors hover:bg-[#e4e9ef]",
              focusRing,
            )}
          >
            <item.icon
              className="size-5 shrink-0 text-brand-500"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold text-ink">
                {item.title}
              </span>
              <span className="block text-[11px] text-ink-subtle">
                {item.detail}
              </span>
            </span>
            <ChevronRight
              className="size-4 shrink-0 text-ink"
              strokeWidth={2}
              aria-hidden="true"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}

const financeStats: Stat[] = [
  {
    icon: Wallet,
    tone: "blue",
    label: "Direct collections today",
    value: "₦60,000",
    caption: "Verified direct receipts",
  },
  {
    icon: Landmark,
    tone: "green",
    label: "Marketplace collections",
    value: "₦220,000",
    caption: "Verified collections today",
  },
  {
    icon: ReceiptText,
    tone: "amber",
    label: "Overdue guest balances",
    value: "₦600,000",
    caption: "As of now · not all outstanding",
  },
  {
    icon: CircleAlert,
    tone: "amber",
    label: "Financial issues",
    value: "1",
    caption: "Unresolved reconciliation case",
  },
];

function AccountantView({ links }: { links: Links }) {
  return (
    <>
      <StatRow stats={financeStats} />
      <div className="mt-3 grid items-stretch gap-3 lg:grid-cols-2">
        <Card
          title="Requires attention"
          subtitle="Financial records within your access"
          footer={<ArrowLink href={links.finance}>View Finance</ArrowLink>}
        >
          <ShortcutList
            items={[
              {
                icon: Wallet,
                title: "Overdue balances",
                detail: "Review due and unpaid reservation balances",
                href: links.outstanding,
              },
              {
                icon: CircleAlert,
                title: "Payment reconciliation",
                detail: "One payment needs reconciliation",
                href: links.financeIssues,
              },
            ]}
          />
        </Card>
        <Card
          title="Financial reports"
          subtitle="Read-only access to permitted reports"
          footer={<ArrowLink href={links.reports}>View Reports</ArrowLink>}
        >
          <ShortcutList
            items={[
              {
                icon: ChartLine,
                title: "Revenue & collections",
                detail: "Receipts, refunds and revenue bases",
                href: links.financial,
              },
              {
                icon: ReceiptText,
                title: "Outstanding balances",
                detail: "Current due timing and ageing",
                href: links.outstanding,
              },
            ]}
          />
        </Card>
      </div>
    </>
  );
}

function ManagerView({ links }: { links: Links }) {
  return (
    <>
      <StatRow stats={frontDeskStats} />
      <Grid>
        <RoomOverview links={links} />
        <RequiresAttention
          items={[
            ...frontDeskAttention(links),
            {
              title: "1 active maintenance block",
              detail: "Room 308 · MNT-043 · In progress",
              tone: "amber",
              action: "View room blocks",
              href: links.roomBlocks,
            },
            {
              title: "1 payment needs reconciliation",
              detail: "Unresolved reconciliation case",
              tone: "amber",
              action: "Review payment",
              href: links.financeIssues,
            },
          ]}
        />
        <GuestMovements links={links} />
        <Card
          title="Collections today"
          subtitle="Verified receipts and overdue balances"
          footer={<ArrowLink href={links.finance}>View Finance</ArrowLink>}
        >
          <ValueRows
            rows={[
              ["Direct collections today", "₦60,000"],
              ["Marketplace collections", "₦220,000"],
              ["Overdue guest balances", "₦600,000"],
              ["Financial issues", "1"],
            ]}
          />
        </Card>
        <PreparationQueue links={links} />
        <MaintenanceWork links={links} />
      </Grid>
      <ArrowLink href={links.reports} className="mt-5 self-start">
        View reports
      </ArrowLink>
    </>
  );
}

const firstNames: Record<Exclude<DashboardRole, "manager">, string> = {
  "front-desk": "Chinwe",
  housekeeping: "Grace",
  maintenance: "David",
  accountant: "Tolu",
};

export function OperationsDashboard({
  propertyId,
  role,
}: {
  propertyId: string;
  role: DashboardRole;
}) {
  const { name } = useAccount();
  const links = dashboardHrefs(propertyId);
  const firstName =
    role === "manager" ? (name.split(" ")[0] ?? name) : firstNames[role];
  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-24 sm:px-6">
      <Header firstName={firstName} />
      {role === "front-desk" ? <FrontDeskView links={links} /> : null}
      {role === "housekeeping" ? <HousekeepingView links={links} /> : null}
      {role === "maintenance" ? <MaintenanceView links={links} /> : null}
      {role === "accountant" ? <AccountantView links={links} /> : null}
      {role === "manager" ? <ManagerView links={links} /> : null}
    </div>
  );
}
