"use client";

import {
  ArrowRight,
  CircleAlert,
  ClipboardCheck,
  ClipboardList,
  FileText,
  History,
  ShieldAlert,
  ShieldCheck,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { LoadError } from "@/components/ui/load-error";
import { Paged } from "@/components/ui/paged";
import { PageSpinner } from "@/components/ui/page-spinner";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import {
  maintenanceApi,
  maintenanceKeys,
  toBlock,
  toIssue,
  toMaintenanceEvent,
} from "@/lib/api/operations";
import { formatStamp } from "@/lib/maintenance/model";
import { cn } from "@/lib/utils/cn";
import {
  DataTable,
  EmptyState,
  IssueStatusChart,
  Panel,
  SeverityPill,
  StatCard,
  StatusPill,
  ViewButton,
  activityIcon,
  cellClasses,
  focusRing,
  linkButton,
} from "./maintenance-parts";

const secondaryButton = cn(
  "inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-brand-500/60 bg-surface px-4 text-[13px] font-semibold whitespace-nowrap text-ink transition-colors hover:bg-brand-50",
  focusRing,
);

export function MaintenanceOverview() {
  const { propertyId, routeKey, can } = useWorkspace();
  const overview = useQuery({
    queryKey: maintenanceKeys.overview(propertyId),
    queryFn: () => maintenanceApi.overview(propertyId),
  });

  if (overview.isPending) return <PageSpinner />;
  if (overview.isError) {
    return (
      <LoadError
        error={overview.error}
        onRetry={() => overview.refetch()}
        retrying={overview.isFetching}
      />
    );
  }

  const issuesHref = `/properties/${routeKey}/maintenance/issues`;
  const totals = overview.data.totals;
  const counts = {
    REPORTED: Number(totals?.reported ?? 0),
    IN_PROGRESS: Number(totals?.inProgress ?? 0),
    RESOLVED: Number(totals?.resolved ?? 0),
  };
  const blockedRooms = Number(totals?.roomsWithBlockers ?? 0);
  const blocks = (overview.data.roomsWithActiveBlockers ?? []).map(toBlock);
  const attention = (overview.data.issuesRequiringAttention ?? []).map(toIssue);
  const activity = (overview.data.recentActivity ?? []).map(toMaintenanceEvent);
  const totalIssues = counts.REPORTED + counts.IN_PROGRESS + counts.RESOLVED;

  const stats: {
    label: string;
    value: number;
    hint: string;
    icon: LucideIcon;
    tone: string;
  }[] = [
    {
      label: "Open issues",
      value: counts.REPORTED + counts.IN_PROGRESS,
      hint: "All unresolved issues",
      icon: FileText,
      tone: "bg-brand-50 text-brand-500",
    },
    {
      label: "Reported",
      value: counts.REPORTED,
      hint: "Awaiting work",
      icon: CircleAlert,
      tone: "bg-[#fef6e7] text-[#dd900d]",
    },
    {
      label: "In progress",
      value: counts.IN_PROGRESS,
      hint: "Work currently underway",
      icon: Wrench,
      tone: "bg-brand-50 text-brand-500",
    },
    {
      label: "Blocked rooms",
      value: blockedRooms,
      hint: "Active maintenance blocks",
      icon: ShieldAlert,
      tone: "bg-[#fdecec] text-danger",
    },
  ];

  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-md">
          <h1 className="text-heading font-bold text-ink">
            Maintenance Overview
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Monitor maintenance issues, track repair progress and manage rooms
            affected by maintenance.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/properties/${routeKey}/maintenance/team`}
            className={secondaryButton}
          >
            <Users className="size-4 text-ink-muted" strokeWidth={1.75} />
            Manage maintenance team
          </Link>
          <Link href={issuesHref} className={secondaryButton}>
            View all issues
          </Link>
          {can("maintenance.report") ? (
            <Link
              href={`${issuesHref}/new`}
              className={cn(
                "inline-flex h-11 items-center justify-center rounded-lg bg-brand-500 px-5 text-[13px] font-semibold whitespace-nowrap text-white transition-colors hover:bg-brand-600",
                focusRing,
              )}
            >
              Report an issue
            </Link>
          ) : null}
        </div>
      </header>

      <dl className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </dl>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <Panel title="Issue Status Overview">
          {totalIssues ? (
            <IssueStatusChart counts={counts} />
          ) : (
            <EmptyState
              icon={ClipboardList}
              tone="bg-brand-50 text-brand-500"
              title="No maintenance issues yet"
              description="Reported maintenance issues will appear here."
            />
          )}
        </Panel>
        <Panel title="Rooms with Active Maintenance Blocks">
          {blocks.length ? (
            <Paged rows={blocks} pageSize={5}>
              {(pageRows) => (
                <DataTable
                  columns={[
                    "Room",
                    "Issue",
                    "Severity",
                    "Issue status",
                    "Action",
                  ]}
                  minWidth="520px"
                >
                  {pageRows.map((block, index) => (
                    <tr key={block.id || `${block.spaceId}-${index}`}>
                      <td className={cellClasses}>
                        <span className="inline-block w-11 font-semibold text-ink">
                          {block.identifier ?? "—"}
                        </span>
                        <span className="text-ink-muted">{block.roomType}</span>
                      </td>
                      <td className={cn(cellClasses, "text-ink")}>
                        {block.issueTitle ?? block.reason ?? "—"}
                      </td>
                      <td className={cellClasses}>
                        <SeverityPill
                          value={block.severity}
                          label={block.severityLabel}
                        />
                      </td>
                      <td className={cellClasses}>
                        {block.issueStatus ? (
                          <StatusPill
                            value={block.issueStatus}
                            label={block.issueStatusLabel}
                          />
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className={cellClasses}>
                        {block.issueId ? (
                          <ViewButton
                            label="View issue"
                            description={`View issue for room ${block.identifier ?? ""}`}
                            href={`${issuesHref}/${block.issueId}`}
                          />
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </DataTable>
              )}
            </Paged>
          ) : (
            <EmptyState
              icon={ShieldCheck}
              tone="bg-success-50 text-success"
              title="No active maintenance blocks"
              description="No rooms are currently blocked for maintenance."
            />
          )}
        </Panel>
      </div>

      <div className="mt-4 flex flex-col gap-4">
        <Panel
          title="Issues Requiring Attention"
          action={
            attention.length ? (
              <Link href={issuesHref} className={linkButton}>
                View all issues
                <ArrowRight className="size-4" />
              </Link>
            ) : null
          }
        >
          {attention.length ? (
            <Paged rows={attention} pageSize={5}>
              {(pageRows) => (
                <DataTable
                  columns={[
                    "Issue",
                    "Location",
                    "Severity",
                    "Status",
                    "Assigned to",
                    "Reported on",
                    "Action",
                  ]}
                  minWidth="760px"
                >
                  {pageRows.map((item) => (
                    <tr key={item.id || `${item.title}-${item.location}`}>
                      <td className={cn(cellClasses, "font-semibold text-ink")}>
                        {item.title}
                      </td>
                      <td className={cn(cellClasses, "text-ink-muted")}>
                        {item.location}
                      </td>
                      <td className={cellClasses}>
                        <SeverityPill
                          value={item.severity}
                          label={item.severityLabel}
                        />
                      </td>
                      <td className={cellClasses}>
                        <StatusPill
                          value={item.status}
                          label={item.statusLabel}
                        />
                      </td>
                      <td className={cn(cellClasses, "text-ink-muted")}>
                        {item.technicianName ?? "Unassigned"}
                      </td>
                      <td className={cn(cellClasses, "text-ink-muted")}>
                        {formatStamp(item.reportedAt)}
                      </td>
                      <td className={cellClasses}>
                        <ViewButton
                          label="View"
                          description={`View ${item.title} in ${item.location}`}
                          href={`${issuesHref}/${item.id}`}
                        />
                      </td>
                    </tr>
                  ))}
                </DataTable>
              )}
            </Paged>
          ) : (
            <EmptyState
              icon={ClipboardCheck}
              tone="bg-[#f2f4f7] text-ink-muted"
              title="No issues requiring attention"
              description="There are no outstanding maintenance issues requiring action."
            />
          )}
        </Panel>

        <Panel
          title="Recent Maintenance Activity"
          description={
            activity.length
              ? "Track the latest maintenance activities across your property."
              : undefined
          }
          action={
            <Link
              href={`/properties/${routeKey}/maintenance/history`}
              className={linkButton}
            >
              View full history
              <ArrowRight className="size-4" />
            </Link>
          }
        >
          {activity.length ? (
            <Paged rows={activity} pageSize={5}>
              {(pageRows) => (
                <DataTable
                  columns={[
                    "Date & time",
                    "Location",
                    "Activity",
                    "Issue ref.",
                    "Updated by",
                  ]}
                  minWidth="640px"
                >
                  {pageRows.map((item) => {
                    const { icon: Icon, className } = activityIcon(item.type);
                    return (
                      <tr key={item.id}>
                        <td className={cn(cellClasses, "text-ink-muted")}>
                          {formatStamp(item.at)}
                        </td>
                        <td className={cn(cellClasses, "text-ink-muted")}>
                          {item.location ?? "—"}
                        </td>
                        <td className={cn(cellClasses, "text-ink")}>
                          <span className="flex items-center gap-2.5">
                            <Icon
                              className={cn("size-4 shrink-0", className)}
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                            {item.title}
                          </span>
                        </td>
                        <td className={cn(cellClasses, "text-ink-muted")}>
                          {item.reference ?? "—"}
                        </td>
                        <td className={cn(cellClasses, "text-ink")}>
                          {item.updatedBy ?? "—"}
                        </td>
                      </tr>
                    );
                  })}
                </DataTable>
              )}
            </Paged>
          ) : (
            <EmptyState
              icon={History}
              tone="bg-brand-50 text-brand-500"
              title="No recent maintenance activity"
              description="Issue reports, work updates and room block changes will appear here."
            />
          )}
        </Panel>
      </div>
    </>
  );
}
