"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Ban,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Ellipsis,
  Eye,
  Filter,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  Trash2,
  Users,
  UserX,
} from "lucide-react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { buttonClasses } from "@/components/ui/button";
import { LoadError } from "@/components/ui/load-error";
import { PageSpinner } from "@/components/ui/page-spinner";
import { StaffPageFrame } from "@/components/staff/staff-page-frame";
import {
  InvitationSentDialog,
  StaffActionDialog,
  staffActionToast,
  type StaffActionKind,
} from "@/components/staff/staff-actions";
import {
  formatStaffDateTime,
  StaffEmptyState,
  StaffRoleBadge,
  StaffStatusBadge,
} from "@/components/staff/staff-ui";
import { useStaffRoles } from "@/components/staff/use-staff";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import {
  pageSizeOf,
  staffApi,
  staffKeys,
  type GrantStatus,
  type StaffGrant,
  type StaffQuery,
} from "@/lib/api/staff";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { cn } from "@/lib/utils/cn";

type StaffTab = "all" | GrantStatus;

const PAGE_SIZE = 6;

function SummaryCard({
  label,
  detail,
  value,
  icon: Icon,
  iconClassName,
}: {
  label: string;
  detail: string;
  value?: number;
  icon: typeof Users;
  iconClassName: string;
}) {
  return (
    <article className="flex min-h-[72px] items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-3">
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-full",
          iconClassName,
        )}
      >
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-medium text-ink">{label}</p>
        <p className="text-lg leading-5 font-bold text-ink">{value ?? "—"}</p>
        <p className="truncate text-[10px] text-ink-subtle">{detail}</p>
      </div>
    </article>
  );
}

export function StaffManagement() {
  const { propertyId, routeKey, can } = useWorkspace();
  const canWrite = can("staff.write");

  const [tab, setTab] = useState<StaffTab>("all");
  const [query, setQuery] = useState("");
  const search = useDebouncedValue(query.trim());
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const filterKey = `${tab}|${search}`;
  const [pageFilterKey, setPageFilterKey] = useState(filterKey);
  if (pageFilterKey !== filterKey) {
    setPageFilterKey(filterKey);
    setPage(1);
  }
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{
    kind: StaffActionKind;
    member: StaffGrant;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const inviteHref = `/properties/${routeKey}/staff/invite`;

  const listQuery: StaffQuery = {
    page,
    pageSize: PAGE_SIZE,
    search: search || undefined,
    status: tab === "all" ? undefined : tab,
  };
  const staffQuery = useQuery({
    queryKey: staffKeys.list(propertyId, listQuery),
    queryFn: () => staffApi.list(propertyId, listQuery),
    placeholderData: keepPreviousData,
  });
  const coverageQuery = useQuery({
    queryKey: staffKeys.coverage(propertyId),
    queryFn: () => staffApi.coverage(propertyId),
  });
  const rolesQuery = useStaffRoles();

  const summary = staffQuery.data?.summary;
  const items = staffQuery.data?.items ?? [];
  const pagination = staffQuery.data?.pagination;
  const pageSize = pagination ? pageSizeOf(pagination, PAGE_SIZE) : PAGE_SIZE;
  const total = pagination?.total ?? items.length;
  const totalPages = Math.max(1, pagination?.totalPages ?? 1);
  const currentPage = Math.min(page, totalPages);

  const openDialog = (kind: StaffActionKind, member: StaffGrant) => {
    setOpenMenuId(null);
    setDialog({ kind, member });
  };

  const closeDialog = () => {
    setDialog(null);
    setSuccessMessage(null);
  };

  const onCompleted = (kind: StaffActionKind, member: StaffGrant) => {
    setDialog(null);
    if (kind === "resend") setSuccessMessage(staffActionToast(kind, member));
    else setToast(staffActionToast(kind, member));
  };

  useEffect(() => {
    if (!dialog && !successMessage && !openMenuId && !filtersOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSuccessMessage(null);
        setOpenMenuId(null);
        setFiltersOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dialog, successMessage, filtersOpen, openMenuId]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const tabs: { id: StaffTab; label: string; count?: number }[] = [
    { id: "all", label: "All Staff", count: summary?.totalStaff },
    { id: "ACTIVE", label: "Active", count: summary?.activeStaff },
    {
      id: "PENDING",
      label: "Pending Invitation",
      count: summary?.pendingInvitations,
    },
    { id: "SUSPENDED", label: "Suspended", count: summary?.suspendedStaff },
  ];

  const hasActiveFilters = tab !== "all";
  const isSearching = search.length > 0;
  const showEmptyTeam =
    !hasActiveFilters && !isSearching && staffQuery.isSuccess && total === 0;
  const showNoResults = !showEmptyTeam && staffQuery.isSuccess && total === 0;

  const uncoveredRoles =
    coverageQuery.data?.available && rolesQuery.data
      ? rolesQuery.data.items.filter(
          (role) => !(coverageQuery.data.roles ?? []).includes(role.id),
        )
      : [];
  const coverageNotice = coverageQuery.data
    ? coverageQuery.data.available
      ? typeof coverageQuery.data.emptyState === "string"
        ? coverageQuery.data.emptyState
        : (coverageQuery.data.emptyState?.message ?? null)
      : (coverageQuery.data.message ?? null)
    : null;

  return (
    <StaffPageFrame
      title="Staff Management"
      description="Manage your team and their access to this property."
      actions={
        canWrite ? (
          <Link
            href={inviteHref}
            className={buttonClasses({
              size: "sm",
              className:
                "h-10 rounded-lg px-4 text-[13px] font-semibold focus-visible:ring-4 focus-visible:ring-brand-500/25",
            })}
          >
            <Plus className="size-4" aria-hidden="true" />
            Invite Staff
          </Link>
        ) : undefined
      }
    >
      <section
        aria-label="Staff totals"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <SummaryCard
          label="Total Staff"
          detail="Team members"
          value={summary?.totalStaff}
          icon={Users}
          iconClassName="bg-brand-50 text-brand-600"
        />
        <SummaryCard
          label="Active"
          detail="Access enabled"
          value={summary?.activeStaff}
          icon={CheckCircle2}
          iconClassName="bg-success-50 text-success"
        />
        <SummaryCard
          label="Pending Invitations"
          detail="Awaiting acceptance"
          value={summary?.pendingInvitations}
          icon={Clock3}
          iconClassName="bg-amber-50 text-amber-700"
        />
        <SummaryCard
          label="Suspended"
          detail="Access disabled"
          value={summary?.suspendedStaff}
          icon={Ban}
          iconClassName="bg-purple-50 text-purple-700"
        />
      </section>

      {coverageNotice || uncoveredRoles.length ? (
        <section
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800"
        >
          {coverageNotice ? <p>{coverageNotice}</p> : null}
          {uncoveredRoles.length ? (
            <p>
              No active staff currently cover:{" "}
              {uncoveredRoles.map((role) => role.label).join(", ")}.
            </p>
          ) : null}
        </section>
      ) : null}

      <section className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-bold text-ink">Your Team</h2>
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative min-w-[220px] flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-ink-subtle"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by name or email..."
                className="h-9 w-full rounded-lg border border-line bg-surface pr-3 pl-9 text-xs text-ink outline-none placeholder:text-ink-subtle focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
              />
            </label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setFiltersOpen((open) => !open)}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30",
                  hasActiveFilters
                    ? "border-brand-500 bg-brand-50 text-brand-700"
                    : "border-line text-ink hover:bg-canvas",
                )}
              >
                <Filter className="size-3.5" aria-hidden="true" />
                Filters
                <ChevronDown className="size-3.5" aria-hidden="true" />
              </button>
              {filtersOpen ? (
                <div className="absolute top-10 right-0 z-20 w-52 rounded-lg border border-line bg-surface p-2 shadow-lg">
                  <p className="px-2 py-1 text-[11px] font-semibold text-ink-muted">
                    Status
                  </p>
                  {(
                    [
                      ["all", "All statuses"],
                      ["ACTIVE", "Active"],
                      ["PENDING", "Pending"],
                      ["SUSPENDED", "Suspended"],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => {
                        setTab(value);
                        setFiltersOpen(false);
                      }}
                      className={cn(
                        "flex w-full rounded-md px-2.5 py-2 text-left text-xs hover:bg-canvas",
                        tab === value
                          ? "font-semibold text-brand-600"
                          : "text-ink",
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex gap-1 overflow-x-auto border-b border-line px-2">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                "shrink-0 border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30",
                tab === item.id
                  ? "border-brand-500 text-brand-600"
                  : "border-transparent text-ink-muted hover:text-ink",
              )}
            >
              {item.label}
              {item.count === undefined ? "" : ` (${item.count})`}
            </button>
          ))}
        </div>

        {staffQuery.isPending ? (
          <PageSpinner />
        ) : staffQuery.isError ? (
          <LoadError
            error={staffQuery.error}
            onRetry={() => staffQuery.refetch()}
            retrying={staffQuery.isFetching}
          />
        ) : showEmptyTeam ? (
          <StaffEmptyState
            title="No staff members yet"
            description="You haven't added any team members to this property. Invite staff to give them access to the responsibilities they need."
          >
            {canWrite ? (
              <Link
                href={inviteHref}
                className={buttonClasses({
                  size: "sm",
                  className: "h-10 rounded-lg px-4 text-[13px] font-semibold",
                })}
              >
                <Plus className="size-4" aria-hidden="true" />
                Invite Staff
              </Link>
            ) : null}
          </StaffEmptyState>
        ) : showNoResults ? (
          <StaffEmptyState
            title="No matching staff found"
            description={
              isSearching
                ? "Try searching with a different name or email address."
                : "No staff members match the selected filters."
            }
          >
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setTab("all");
              }}
              className={buttonClasses({
                size: "sm",
                className: "h-10 rounded-lg px-4 text-[13px] font-semibold",
              })}
            >
              {isSearching ? "Clear Search" : "Clear Filters"}
            </button>
          </StaffEmptyState>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse">
                <thead>
                  <tr className="border-b border-line bg-canvas/60 text-left text-[11px] font-semibold text-ink-muted">
                    <th className="px-4 py-3 font-semibold">Staff Member</th>
                    <th className="px-4 py-3 font-semibold">
                      Assigned Role(s)
                    </th>
                    <th className="px-4 py-3 font-semibold">Date Added</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((member) => (
                    <tr
                      key={member.id}
                      className="border-b border-line last:border-b-0"
                    >
                      <td className="px-4 py-3">
                        <Link
                          href={`/properties/${routeKey}/staff/${member.id}`}
                          className="block min-w-0 hover:opacity-80"
                        >
                          <span className="block text-sm font-semibold text-ink">
                            {member.fullName}
                          </span>
                          <span className="mt-0.5 block text-xs text-ink-muted">
                            {member.email}
                          </span>
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {member.roles.length > 1 ? (
                            <span className="inline-flex rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700">
                              Multiple roles
                            </span>
                          ) : (
                            member.roles.map((roleId) => (
                              <StaffRoleBadge key={roleId} roleId={roleId} />
                            ))
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-muted">
                        {formatStaffDateTime(member.date)}
                      </td>
                      <td className="px-4 py-3">
                        <StaffStatusBadge status={member.status} />
                      </td>
                      <td className="relative px-4 py-2 text-right">
                        <button
                          type="button"
                          aria-label={`Actions for ${member.fullName}`}
                          aria-expanded={openMenuId === member.id}
                          onClick={() =>
                            setOpenMenuId((current) =>
                              current === member.id ? null : member.id,
                            )
                          }
                          className="inline-flex size-8 items-center justify-center rounded-md text-ink-muted hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
                        >
                          <Ellipsis className="size-4" aria-hidden="true" />
                        </button>
                        {openMenuId === member.id ? (
                          <div className="absolute top-10 right-3 z-20 w-52 rounded-lg border border-line bg-surface p-1 shadow-lg">
                            {member.status === "PENDING" ? (
                              <>
                                <Link
                                  href={`/properties/${routeKey}/staff/${member.id}`}
                                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-ink hover:bg-canvas"
                                  onClick={() => setOpenMenuId(null)}
                                >
                                  <Eye
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                  View invitation
                                </Link>
                                {canWrite ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        openDialog("resend", member)
                                      }
                                      className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-ink hover:bg-canvas"
                                    >
                                      <Send
                                        className="size-3.5"
                                        aria-hidden="true"
                                      />
                                      Resend invitation
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        openDialog("cancel-invite", member)
                                      }
                                      className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-danger hover:bg-danger/5"
                                    >
                                      <Trash2
                                        className="size-3.5"
                                        aria-hidden="true"
                                      />
                                      Cancel invitation
                                    </button>
                                  </>
                                ) : null}
                              </>
                            ) : (
                              <>
                                <Link
                                  href={`/properties/${routeKey}/staff/${member.id}`}
                                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-ink hover:bg-canvas"
                                  onClick={() => setOpenMenuId(null)}
                                >
                                  <Eye
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                  View details
                                </Link>
                                {canWrite ? (
                                  <>
                                    <Link
                                      href={`/properties/${routeKey}/staff/${member.id}/edit`}
                                      className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-ink hover:bg-canvas"
                                      onClick={() => setOpenMenuId(null)}
                                    >
                                      <Pencil
                                        className="size-3.5"
                                        aria-hidden="true"
                                      />
                                      Edit staff access
                                    </Link>
                                    {member.status === "ACTIVE" ? (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          openDialog("suspend", member)
                                        }
                                        className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-amber-700 hover:bg-amber-50"
                                      >
                                        <Ban
                                          className="size-3.5"
                                          aria-hidden="true"
                                        />
                                        Suspend access
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          openDialog("reactivate", member)
                                        }
                                        className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-success hover:bg-success-50"
                                      >
                                        <RefreshCw
                                          className="size-3.5"
                                          aria-hidden="true"
                                        />
                                        Reactivate access
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        openDialog("remove", member)
                                      }
                                      className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-danger hover:bg-danger/5"
                                    >
                                      <UserX
                                        className="size-3.5"
                                        aria-hidden="true"
                                      />
                                      Remove access
                                    </button>
                                  </>
                                ) : null}
                              </>
                            )}
                          </div>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[11px] text-ink-muted">
                Show {(currentPage - 1) * pageSize + 1} to{" "}
                {Math.min((currentPage - 1) * pageSize + items.length, total)}{" "}
                of {total} Staff member
                {total === 1 ? "" : "s"}
              </p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  className="inline-flex size-8 items-center justify-center rounded-md border border-line text-ink-muted hover:bg-canvas disabled:opacity-40"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </button>
                {Array.from({ length: totalPages }, (_, index) => index + 1)
                  .slice(0, 5)
                  .map((pageNumber) => (
                    <button
                      key={pageNumber}
                      type="button"
                      onClick={() => setPage(pageNumber)}
                      className={cn(
                        "inline-flex size-8 items-center justify-center rounded-md text-xs font-semibold",
                        currentPage === pageNumber
                          ? "bg-brand-500 text-white"
                          : "border border-line text-ink-muted hover:bg-canvas",
                      )}
                    >
                      {pageNumber}
                    </button>
                  ))}
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() =>
                    setPage((value) => Math.min(totalPages, value + 1))
                  }
                  className="inline-flex size-8 items-center justify-center rounded-md border border-line text-ink-muted hover:bg-canvas disabled:opacity-40"
                  aria-label="Next page"
                >
                  <ChevronRight className="size-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {dialog ? (
        <StaffActionDialog
          key={`${dialog.kind}-${dialog.member.id}`}
          kind={dialog.kind}
          member={dialog.member}
          onClose={closeDialog}
          onCompleted={onCompleted}
        />
      ) : null}

      {successMessage ? (
        <InvitationSentDialog message={successMessage} onClose={closeDialog} />
      ) : null}

      {toast ? (
        <div
          role="status"
          className="fixed right-4 bottom-4 z-50 rounded-lg border border-line bg-surface px-4 py-3 text-xs font-semibold text-ink shadow-lg"
        >
          {toast}
        </div>
      ) : null}
    </StaffPageFrame>
  );
}
