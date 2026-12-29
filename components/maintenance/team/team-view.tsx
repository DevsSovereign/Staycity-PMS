"use client";

import { useState } from "react";
import {
  CircleAlert,
  CircleCheck,
  Info,
  Search,
  Users,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { LoadError } from "@/components/ui/load-error";
import { Paged } from "@/components/ui/paged";
import { PageSpinner } from "@/components/ui/page-spinner";
import { SelectMenu } from "@/components/ui/select-menu";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { humanize } from "@/lib/api/labels";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance-parts";
import { useIssueList, useTechnicians } from "../use-maintenance";
import { TechnicianAvatar, TechnicianStatusPill } from "./team-parts";

const columns = ["Technician", "Roles", "Open issues", "Status", "Action"];

const primaryButton = cn(
  "inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-brand-500 px-5 text-[13px] font-semibold whitespace-nowrap text-white transition-colors hover:bg-brand-600",
  focusRing,
);

const cell = "h-14 px-3 whitespace-nowrap first:pl-4";

function Stat({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  tone: string;
}) {
  return (
    <div className="flex items-start gap-3 p-4">
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-full",
          tone,
        )}
      >
        <Icon className="size-5" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <dt className="text-[13px] text-ink">{label}</dt>
        <dd className="mt-1 text-2xl leading-none font-bold text-ink">
          {value}
        </dd>
      </div>
    </div>
  );
}

export function TeamView() {
  const { routeKey, can } = useWorkspace();
  const roster = useTechnicians();
  const issueList = useIssueList();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  if (roster.isPending || issueList.isPending) return <PageSpinner />;
  if (roster.isError || issueList.isError) {
    return (
      <LoadError
        error={roster.error ?? issueList.error}
        onRetry={() => {
          roster.refetch();
          issueList.refetch();
        }}
        retrying={roster.isFetching || issueList.isFetching}
      />
    );
  }

  const unavailable = !roster.data.available;
  const technicians = roster.data.technicians ?? [];
  const issuesHref = `/properties/${routeKey}/maintenance/issues`;
  const staffHref = `/properties/${routeKey}/staff`;
  const openIssues = issueList.data.items.filter(
    (issue) => issue.status !== "RESOLVED",
  );
  const openFor = (id: string) =>
    openIssues.filter((issue) => issue.technicianId === id).length;
  const assigned = openIssues.filter((issue) => issue.technicianId).length;
  const statusOptions = [
    { value: "all", label: "All statuses" },
    ...[...new Set(technicians.map((item) => item.status))].map((value) => ({
      value,
      label: humanize(value),
    })),
  ];
  const rolesOf = (roles: string[]) =>
    roles.map((role) => humanize(role)).join(", ");

  const term = search.trim().toLowerCase();
  const visible = technicians.filter(
    (item) =>
      (status === "all" || item.status === status) &&
      (!term ||
        item.fullName.toLowerCase().includes(term) ||
        rolesOf(item.roles).toLowerCase().includes(term)),
  );

  const addButton = can("staff.read") ? (
    <Link href={staffHref} className={primaryButton}>
      <Users className="size-4" />
      Manage in Staff
    </Link>
  ) : null;

  return (
    <>
      <nav aria-label="Breadcrumb" className="text-[13px]">
        <ol className="flex items-center gap-1.5">
          <li>
            <Link
              href={`/properties/${routeKey}/maintenance`}
              className={cn(
                "rounded font-semibold text-brand-600 hover:text-brand-700",
                focusRing,
              )}
            >
              Maintenance
            </Link>
          </li>
          <li aria-hidden="true" className="text-ink-placeholder">
            /
          </li>
          <li aria-current="page" className="text-ink-muted">
            Maintenance team
          </li>
        </ol>
      </nav>

      <header className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">Maintenance team</h1>
          <p className="mt-1 text-sm text-ink-muted">
            View technicians and track their outstanding maintenance
            assignments.
          </p>
        </div>
        {technicians.length ? addButton : null}
      </header>

      <dl className="mt-6 grid grid-cols-2 divide-line rounded-xl border border-line bg-surface max-xl:[&>*:nth-child(-n+2)]:border-b max-xl:[&>*:nth-child(-n+2)]:border-line xl:grid-cols-4 xl:divide-x [&>*:nth-child(odd)]:max-xl:border-r [&>*:nth-child(odd)]:max-xl:border-line">
        <Stat
          label="Total technicians"
          value={technicians.length}
          icon={Users}
          tone="bg-brand-50 text-brand-500"
        />
        <Stat
          label="Active technicians"
          value={technicians.filter((item) => item.status === "ACTIVE").length}
          icon={CircleCheck}
          tone="bg-success-50 text-success"
        />
        <Stat
          label="Assigned open issues"
          value={assigned}
          icon={Wrench}
          tone="bg-brand-50 text-brand-500"
        />
        <Stat
          label="Unassigned open issues"
          value={openIssues.length - assigned}
          icon={CircleAlert}
          tone="bg-[#fef6e7] text-[#dd900d]"
        />
      </dl>

      <section
        aria-label="Your technicians"
        className="mt-4 rounded-xl border border-line bg-surface p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-ink">Your technicians</h2>
          {technicians.length ? (
            <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
              <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-line bg-surface px-3 transition-colors focus-within:border-brand-500 sm:w-[240px] sm:flex-none">
                <Search
                  className="size-4 shrink-0 text-ink-muted"
                  strokeWidth={1.75}
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name or role"
                  aria-label="Search technicians"
                  className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-placeholder [&::-webkit-search-cancel-button]:hidden"
                />
                {search ? (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearch("")}
                    className={cn(
                      "flex size-6 shrink-0 items-center justify-center rounded text-ink-muted hover:text-ink",
                      focusRing,
                    )}
                  >
                    <X className="size-4" />
                  </button>
                ) : null}
              </label>
              <div className="w-[140px]">
                <SelectMenu
                  label="Status"
                  value={status}
                  onChange={setStatus}
                  options={statusOptions}
                  className="[&>button]:h-10"
                />
              </div>
            </div>
          ) : null}
        </div>

        {unavailable ? (
          <LoadError
            error={null}
            onRetry={() => roster.refetch()}
            retrying={roster.isFetching}
            className="py-12"
          />
        ) : technicians.length ? (
          <Paged rows={visible} resetKey={`${term}|${status}`}>
            {(pageRows) => (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-[13px]">
                  <thead className="bg-brand-50/70">
                    <tr>
                      {columns.map((column) => (
                        <th
                          key={column}
                          scope="col"
                          className="h-10 px-3 text-xs font-semibold whitespace-nowrap text-ink first:rounded-l-lg first:pl-4 last:rounded-r-lg last:text-right"
                        >
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line border-b border-line">
                    {visible.length ? (
                      pageRows.map((technician) => {
                        const index = technicians.indexOf(technician);
                        const open = openFor(technician.staffIdentityId);
                        return (
                          <tr key={technician.staffIdentityId}>
                            <td className={cell}>
                              <span className="flex items-center gap-3">
                                <TechnicianAvatar
                                  name={technician.fullName}
                                  index={index}
                                />
                                <span className="font-bold text-ink">
                                  {technician.fullName}
                                </span>
                              </span>
                            </td>
                            <td className={cn(cell, "text-ink")}>
                              {rolesOf(technician.roles) || "—"}
                            </td>
                            <td className={cell}>
                              {open ? (
                                <Link
                                  href={`${issuesHref}?technician=${technician.staffIdentityId}&status=open`}
                                  className={cn(
                                    "rounded font-semibold text-brand-600 underline underline-offset-2 hover:text-brand-700",
                                    focusRing,
                                  )}
                                >
                                  {open} {open === 1 ? "issue" : "issues"}
                                </Link>
                              ) : (
                                <span className="text-ink-muted">0 issues</span>
                              )}
                            </td>
                            <td className={cell}>
                              <TechnicianStatusPill
                                status={technician.status}
                              />
                            </td>
                            <td className={cn(cell, "text-right")}>
                              {can("staff.read") ? (
                                <Link
                                  href={staffHref}
                                  className={cn(
                                    "rounded text-[13px] font-semibold text-brand-600 hover:text-brand-700",
                                    focusRing,
                                  )}
                                >
                                  Manage in Staff
                                </Link>
                              ) : null}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={columns.length}>
                          <div className="flex flex-col items-center px-4 py-10 text-center">
                            <p className="text-sm font-bold text-ink">
                              No technicians found
                            </p>
                            <p className="mt-1 text-[13px] text-ink-muted">
                              Try a different search or status.
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                setSearch("");
                                setStatus("all");
                              }}
                              className={cn(
                                "mt-3 rounded text-[13px] font-semibold text-brand-600 hover:text-brand-700",
                                focusRing,
                              )}
                            >
                              Clear search and status
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </Paged>
        ) : (
          <div className="flex flex-col items-center border-b border-line px-4 py-12 text-center">
            <span className="flex size-16 items-center justify-center rounded-full bg-brand-50 text-brand-500">
              <Users className="size-7" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <p className="mt-5 text-xl font-bold text-ink">
              No technicians added yet
            </p>
            <p className="mt-1.5 text-sm text-ink-muted">
              Give staff the Maintenance role in Staff to assign them
              maintenance issues.
            </p>
            {addButton ? <div className="mt-5">{addButton}</div> : null}
          </div>
        )}

        <p className="mt-4 flex items-center gap-2 text-xs text-ink-muted">
          <Info className="size-4 shrink-0" strokeWidth={1.75} />
          Technicians are staff members with maintenance access. Manage them in
          Staff.
        </p>
      </section>
    </>
  );
}
