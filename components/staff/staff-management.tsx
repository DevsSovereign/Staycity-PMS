"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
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
import { buttonClasses } from "@/components/ui/button";
import { StaffPageFrame } from "@/components/staff/staff-page-frame";
import {
  formatStaffDateTime,
  StaffDialogShell,
  StaffEmptyState,
  StaffRoleBadge,
  StaffStatusBadge,
} from "@/components/staff/staff-ui";
import { useStaff } from "@/components/staff/use-staff";
import {
  createStaffActivity,
  saveStaff,
  type StaffMember,
  type StaffStatus,
} from "@/lib/data/staff";
import { getProperty } from "@/lib/data/properties";
import { cn } from "@/lib/utils/cn";

type StaffTab = "all" | StaffStatus;
type DialogKind =
  | "suspend"
  | "reactivate"
  | "remove"
  | "resend"
  | "cancel-invite"
  | "success";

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
  value: number;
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
        <p className="text-lg leading-5 font-bold text-ink">{value}</p>
        <p className="truncate text-[10px] text-ink-subtle">{detail}</p>
      </div>
    </article>
  );
}

export function StaffManagement({ propertyId }: { propertyId: string }) {
  const staff = useStaff(propertyId);
  const property = getProperty(propertyId);
  const propertyName = property?.name ?? "this property";

  const [tab, setTab] = useState<StaffTab>("all");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | StaffStatus>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const filterKey = `${tab}|${query}|${statusFilter}`;
  const [pageFilterKey, setPageFilterKey] = useState(filterKey);
  if (pageFilterKey !== filterKey) {
    setPageFilterKey(filterKey);
    setPage(1);
  }
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [dialogKind, setDialogKind] = useState<DialogKind | null>(null);
  const [dialogStaffId, setDialogStaffId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const inviteHref = `/properties/${propertyId}/staff/invite`;

  const counts = useMemo(() => {
    const active = staff.filter((member) => member.status === "Active").length;
    const pending = staff.filter((member) => member.status === "Pending").length;
    const suspended = staff.filter(
      (member) => member.status === "Suspended",
    ).length;
    return {
      total: staff.length,
      active,
      pending,
      suspended,
    };
  }, [staff]);

  const filtered = useMemo(() => {
    const searchTerm = query.trim().toLowerCase();
    return staff.filter((member) => {
      const matchesTab = tab === "all" || member.status === tab;
      const matchesStatus =
        statusFilter === "all" || member.status === statusFilter;
      const matchesQuery =
        !searchTerm ||
        member.fullName.toLowerCase().includes(searchTerm) ||
        member.email.toLowerCase().includes(searchTerm);
      return matchesTab && matchesStatus && matchesQuery;
    });
  }, [query, staff, statusFilter, tab]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const dialogStaff =
    staff.find((member) => member.id === dialogStaffId) ?? null;

  const openDialog = (kind: DialogKind, member: StaffMember) => {
    setOpenMenuId(null);
    setDialogStaffId(member.id);
    setDialogKind(kind);
  };

  const closeDialog = () => {
    setDialogKind(null);
    setDialogStaffId(null);
    setSuccessMessage(null);
  };

  const updateMember = (
    memberId: string,
    updater: (member: StaffMember) => StaffMember,
  ) => {
    saveStaff(
      propertyId,
      staff.map((member) =>
        member.id === memberId ? updater(member) : member,
      ),
    );
  };

  const removeMember = (memberId: string) => {
    saveStaff(
      propertyId,
      staff.filter((member) => member.id !== memberId),
    );
  };

  useEffect(() => {
    if (!dialogKind && !openMenuId && !filtersOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeDialog();
        setOpenMenuId(null);
        setFiltersOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dialogKind, filtersOpen, openMenuId]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const tabs: { id: StaffTab; label: string; count: number }[] = [
    { id: "all", label: "All Staff", count: counts.total },
    { id: "Active", label: "Active", count: counts.active },
    { id: "Pending", label: "Pending Invitation", count: counts.pending },
    { id: "Suspended", label: "Suspended", count: counts.suspended },
  ];

  const hasActiveFilters = statusFilter !== "all";
  const isSearching = query.trim().length > 0;
  const showEmptyTeam = staff.length === 0;
  const showNoResults = !showEmptyTeam && filtered.length === 0;

  return (
    <StaffPageFrame
      title="Staff Management"
      description="Manage your team and their access to this property."
      actions={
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
      }
    >
      <section
        aria-label="Staff totals"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <SummaryCard
          label="Total Staff"
          detail="Team members"
          value={counts.total}
          icon={Users}
          iconClassName="bg-brand-50 text-brand-600"
        />
        <SummaryCard
          label="Active"
          detail="Access enabled"
          value={counts.active}
          icon={CheckCircle2}
          iconClassName="bg-success-50 text-success"
        />
        <SummaryCard
          label="Pending Invitations"
          detail="Awaiting acceptance"
          value={counts.pending}
          icon={Clock3}
          iconClassName="bg-amber-50 text-amber-700"
        />
        <SummaryCard
          label="Suspended"
          detail="Access disabled"
          value={counts.suspended}
          icon={Ban}
          iconClassName="bg-purple-50 text-purple-700"
        />
      </section>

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
                      ["Active", "Active"],
                      ["Pending", "Pending"],
                      ["Suspended", "Suspended"],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => {
                        setStatusFilter(value);
                        setFiltersOpen(false);
                      }}
                      className={cn(
                        "flex w-full rounded-md px-2.5 py-2 text-left text-xs hover:bg-canvas",
                        statusFilter === value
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
              {item.label} ({item.count})
            </button>
          ))}
        </div>

        {showEmptyTeam ? (
          <StaffEmptyState
            title="No staff members yet"
            description="You haven't added any team members to this property. Invite staff to give them access to the responsibilities they need."
          >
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
                setStatusFilter("all");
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
                    <th className="px-4 py-3 font-semibold">Assigned Role(s)</th>
                    <th className="px-4 py-3 font-semibold">Date Added</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((member) => (
                    <tr key={member.id} className="border-b border-line last:border-b-0">
                      <td className="px-4 py-3">
                        <Link
                          href={`/properties/${propertyId}/staff/${member.id}`}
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
                          {member.roles.length > 2 ? (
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
                        {formatStaffDateTime(member.invitedAt)}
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
                            {member.status === "Pending" ? (
                              <>
                                <Link
                                  href={`/properties/${propertyId}/staff/${member.id}`}
                                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-ink hover:bg-canvas"
                                  onClick={() => setOpenMenuId(null)}
                                >
                                  <Eye className="size-3.5" aria-hidden="true" />
                                  View invitation
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => openDialog("resend", member)}
                                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-ink hover:bg-canvas"
                                >
                                  <Send className="size-3.5" aria-hidden="true" />
                                  Resend invitation
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    openDialog("cancel-invite", member)
                                  }
                                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-danger hover:bg-danger/5"
                                >
                                  <Trash2 className="size-3.5" aria-hidden="true" />
                                  Cancel invitation
                                </button>
                              </>
                            ) : (
                              <>
                                <Link
                                  href={`/properties/${propertyId}/staff/${member.id}`}
                                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-ink hover:bg-canvas"
                                  onClick={() => setOpenMenuId(null)}
                                >
                                  <Eye className="size-3.5" aria-hidden="true" />
                                  View details
                                </Link>
                                <Link
                                  href={`/properties/${propertyId}/staff/${member.id}/edit`}
                                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-ink hover:bg-canvas"
                                  onClick={() => setOpenMenuId(null)}
                                >
                                  <Pencil className="size-3.5" aria-hidden="true" />
                                  Edit staff access
                                </Link>
                                {member.status === "Active" ? (
                                  <button
                                    type="button"
                                    onClick={() => openDialog("suspend", member)}
                                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-amber-700 hover:bg-amber-50"
                                  >
                                    <Ban className="size-3.5" aria-hidden="true" />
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
                                  onClick={() => openDialog("remove", member)}
                                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-danger hover:bg-danger/5"
                                >
                                  <UserX className="size-3.5" aria-hidden="true" />
                                  Remove access
                                </button>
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
                Show {(currentPage - 1) * PAGE_SIZE + 1} to{" "}
                {Math.min(currentPage * PAGE_SIZE, filtered.length)} of{" "}
                {filtered.length} Staff member
                {filtered.length === 1 ? "" : "s"}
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

      {dialogKind === "suspend" && dialogStaff ? (
        <StaffDialogShell
          title="Suspend staff access to this property?"
          description={`${dialogStaff.fullName} will temporarily lose access to ${propertyName}. You can reactivate their access later.`}
          onClose={closeDialog}
        >
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={closeDialog}
              className="h-9 rounded-lg border border-line px-4 text-xs font-semibold text-ink hover:bg-canvas"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                updateMember(dialogStaff.id, (member) => ({
                  ...member,
                  status: "Suspended",
                  activities: [
                    createStaffActivity(
                      "Access suspended",
                      `Access to ${propertyName} was suspended.`,
                    ),
                    ...member.activities,
                  ],
                }));
                setToast(`${dialogStaff.fullName}'s access was suspended.`);
                closeDialog();
              }}
              className="h-9 rounded-lg bg-danger px-4 text-xs font-semibold text-white hover:bg-danger/90"
            >
              Suspend Access
            </button>
          </div>
        </StaffDialogShell>
      ) : null}

      {dialogKind === "reactivate" && dialogStaff ? (
        <StaffDialogShell
          title="Reactivate staff access?"
          description={`${dialogStaff.fullName} will regain access to ${propertyName} with their assigned roles.`}
          onClose={closeDialog}
        >
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={closeDialog}
              className="h-9 rounded-lg border border-brand-500 px-4 text-xs font-semibold text-brand-600 hover:bg-brand-50"
            >
              Keep suspended
            </button>
            <button
              type="button"
              onClick={() => {
                updateMember(dialogStaff.id, (member) => ({
                  ...member,
                  status: "Active",
                  activities: [
                    createStaffActivity(
                      "Access reactivated",
                      `Access to ${propertyName} was reactivated.`,
                    ),
                    ...member.activities,
                  ],
                }));
                setToast(`${dialogStaff.fullName}'s access was reactivated.`);
                closeDialog();
              }}
              className="h-9 rounded-lg bg-brand-500 px-4 text-xs font-semibold text-white hover:bg-brand-600"
            >
              Reactivate Access
            </button>
          </div>
        </StaffDialogShell>
      ) : null}

      {dialogKind === "remove" && dialogStaff ? (
        <StaffDialogShell
          title="Remove staff access to this property?"
          description={`This will remove ${dialogStaff.fullName}'s roles and access to ${propertyName}. They will no longer be able to manage this property.`}
          onClose={closeDialog}
        >
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={closeDialog}
              className="h-9 rounded-lg border border-line px-4 text-xs font-semibold text-ink hover:bg-canvas"
            >
              Keep Access
            </button>
            <button
              type="button"
              onClick={() => {
                removeMember(dialogStaff.id);
                setToast(`${dialogStaff.fullName}'s access was removed.`);
                closeDialog();
              }}
              className="h-9 rounded-lg bg-danger px-4 text-xs font-semibold text-white hover:bg-danger/90"
            >
              Remove Access
            </button>
          </div>
        </StaffDialogShell>
      ) : null}

      {dialogKind === "resend" && dialogStaff ? (
        <StaffDialogShell
          title="Resend invitation?"
          description={`We'll email a new invitation to ${dialogStaff.fullName} at ${dialogStaff.email}.`}
          onClose={closeDialog}
        >
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={closeDialog}
              className="h-9 rounded-lg border border-line px-4 text-xs font-semibold text-ink hover:bg-canvas"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                updateMember(dialogStaff.id, (member) => ({
                  ...member,
                  activities: [
                    createStaffActivity(
                      "Invitation resent",
                      `Invitation resent to ${member.email}.`,
                    ),
                    ...member.activities,
                  ],
                }));
                setSuccessMessage(
                  `An invitation has been emailed to ${dialogStaff.fullName} at ${dialogStaff.email}`,
                );
                setDialogKind("success");
              }}
              className="h-9 rounded-lg bg-brand-500 px-4 text-xs font-semibold text-white hover:bg-brand-600"
            >
              Resend Invitation
            </button>
          </div>
        </StaffDialogShell>
      ) : null}

      {dialogKind === "cancel-invite" && dialogStaff ? (
        <StaffDialogShell
          title="Cancel invitation?"
          description={`This will cancel the pending invitation for ${dialogStaff.fullName}. They will no longer be able to join ${propertyName}.`}
          onClose={closeDialog}
        >
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={closeDialog}
              className="h-9 rounded-lg border border-line px-4 text-xs font-semibold text-ink hover:bg-canvas"
            >
              Keep Invitation
            </button>
            <button
              type="button"
              onClick={() => {
                removeMember(dialogStaff.id);
                setToast(`Invitation for ${dialogStaff.fullName} was cancelled.`);
                closeDialog();
              }}
              className="h-9 rounded-lg bg-danger px-4 text-xs font-semibold text-white hover:bg-danger/90"
            >
              Cancel Invitation
            </button>
          </div>
        </StaffDialogShell>
      ) : null}

      {dialogKind === "success" && successMessage ? (
        <StaffDialogShell title="Invitation sent" onClose={closeDialog}>
          <div className="mt-2 flex flex-col items-center text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
              <CheckCircle2 className="size-6" aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-bold text-ink">Invitation sent</p>
            <p className="mt-1 text-xs leading-5 text-ink-muted">
              {successMessage}
            </p>
            <button
              type="button"
              onClick={closeDialog}
              className="mt-5 h-10 w-full rounded-lg bg-brand-500 text-sm font-semibold text-white hover:bg-brand-600"
            >
              Close
            </button>
          </div>
        </StaffDialogShell>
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
