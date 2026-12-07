"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { StaffPageFrame } from "@/components/staff/staff-page-frame";
import {
  RoleOptionCard,
  StaffDialogShell,
  StaffEmptyState,
  StaffInitials,
  StaffStatusBadge,
} from "@/components/staff/staff-ui";
import { useStaff } from "@/components/staff/use-staff";
import {
  createStaffActivity,
  getStaffRole,
  saveStaff,
  staffRoles,
  type StaffRoleId,
} from "@/lib/data/staff";
import { getProperty } from "@/lib/data/properties";
import { cn } from "@/lib/utils/cn";

export function EditStaffAccess({
  propertyId,
  staffId,
}: {
  propertyId: string;
  staffId: string;
}) {
  const router = useRouter();
  const staff = useStaff(propertyId);
  const property = getProperty(propertyId);
  const propertyName = property?.name ?? "this property";
  const member = staff.find((item) => item.id === staffId) ?? null;

  const detailsHref = `/properties/${propertyId}/staff/${staffId}`;
  const listHref = `/properties/${propertyId}/staff`;

  const [selectedRoles, setSelectedRoles] = useState<StaffRoleId[]>(
    member?.roles ?? [],
  );
  const [roleSourceId, setRoleSourceId] = useState(member?.id ?? null);
  if (member && roleSourceId !== member.id) {
    setRoleSourceId(member.id);
    setSelectedRoles(member.roles);
  }
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!confirmOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setConfirmOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmOpen]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const changes = useMemo(() => {
    if (!member) return { added: [] as StaffRoleId[], removed: [] as StaffRoleId[] };
    const added = selectedRoles.filter((role) => !member.roles.includes(role));
    const removed = member.roles.filter((role) => !selectedRoles.includes(role));
    return { added, removed };
  }, [member, selectedRoles]);

  const hasChanges = changes.added.length > 0 || changes.removed.length > 0;

  const toggleRole = (roleId: StaffRoleId) => {
    setSelectedRoles((current) =>
      current.includes(roleId)
        ? current.filter((id) => id !== roleId)
        : [...current, roleId],
    );
  };

  const saveChanges = () => {
    if (!member) return;
    saveStaff(
      propertyId,
      staff.map((item) =>
        item.id === member.id
          ? {
              ...item,
              roles: selectedRoles,
              activities: [
                createStaffActivity(
                  "Roles updated",
                  `Assigned roles were updated at ${propertyName}.`,
                ),
                ...item.activities,
              ],
            }
          : item,
      ),
    );
    setConfirmOpen(false);
    setToast("Staff roles were updated.");
    router.push(detailsHref);
  };

  if (!member) {
    return (
      <StaffPageFrame
        title="Edit Staff Access"
        description="Update this staff's access at this property."
        backLink={
          <Link
            href={listHref}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:text-brand-700"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to Staff Management
          </Link>
        }
      >
        <section className="rounded-xl border border-line bg-surface">
          <StaffEmptyState
            title="Staff member not found"
            description="This staff member may have been removed."
          >
            <Link
              href={listHref}
              className={buttonClasses({
                size: "sm",
                className: "h-10 rounded-lg px-4 text-[13px] font-semibold",
              })}
            >
              Back to Staff Management
            </Link>
          </StaffEmptyState>
        </section>
      </StaffPageFrame>
    );
  }

  return (
    <StaffPageFrame
      title="Edit Staff Access"
      description="Update this staff's access at this property."
      backLink={
        <Link
          href={detailsHref}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:text-brand-700"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to Staff Details
        </Link>
      }
    >
      <section className="rounded-xl border border-line bg-surface p-4">
        <div className="flex items-center gap-3">
          <StaffInitials name={member.fullName} className="size-12 text-base" />
          <div>
            <h2 className="text-base font-bold text-ink">{member.fullName}</h2>
            <p className="text-xs text-ink-muted">{member.email}</p>
            <div className="mt-2">
              <StaffStatusBadge
                status={
                  member.status === "Pending" ? "Pending" : member.status
                }
              />
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
          <h3 className="text-sm font-bold text-ink">Assigned Roles</h3>
          <p className="mt-1 text-xs text-ink-muted">
            Choose the responsibilities this person needs at {propertyName}.
          </p>
          <div className="mt-4 space-y-2">
            {staffRoles.map((role) => (
              <RoleOptionCard
                key={role.id}
                multi
                selected={selectedRoles.includes(role.id)}
                label={role.label}
                description={role.description}
                onSelect={() => toggleRole(role.id)}
              />
            ))}
          </div>
        </section>

        <aside className="h-fit rounded-xl border border-line bg-surface p-4">
          <h3 className="text-sm font-bold text-ink">Access change summary</h3>
          <div className="mt-4 space-y-3">
            {!hasChanges ? (
              <p className="text-xs text-ink-muted">No role changes yet.</p>
            ) : (
              <>
                {changes.added.map((roleId) => (
                  <div key={`add-${roleId}`} className="text-xs">
                    <p className="font-semibold text-ink">
                      {getStaffRole(roleId)?.label}
                    </p>
                    <p className="mt-0.5 font-medium text-success">
                      New role added
                    </p>
                  </div>
                ))}
                {changes.removed.map((roleId) => (
                  <div key={`remove-${roleId}`} className="text-xs">
                    <p className="font-semibold text-ink">
                      {getStaffRole(roleId)?.label}
                    </p>
                    <p className="mt-0.5 font-medium text-danger">
                      Role removed
                    </p>
                  </div>
                ))}
              </>
            )}
          </div>
          <p className="mt-5 border-t border-line pt-3 text-[11px] leading-5 text-ink-muted">
            Property access remains unchanged: {propertyName}.
          </p>
        </aside>
      </div>

      <div className="flex items-center justify-between gap-3">
        <Link
          href={detailsHref}
          className="inline-flex h-10 items-center rounded-lg border border-line px-4 text-xs font-semibold text-ink hover:bg-canvas"
        >
          Cancel
        </Link>
        <button
          type="button"
          disabled={!hasChanges || selectedRoles.length === 0}
          onClick={() => setConfirmOpen(true)}
          className={cn(
            buttonClasses({
              size: "sm",
              className: "h-10 rounded-lg px-4 text-[13px] font-semibold",
            }),
            (!hasChanges || selectedRoles.length === 0) && "opacity-40",
          )}
        >
          Save Changes
        </button>
      </div>

      {confirmOpen ? (
        <StaffDialogShell
          title={`Save role changes — ${
            member.status === "Pending"
              ? "Pending invitation"
              : member.status === "Suspended"
                ? "Suspended staff"
                : "Active staff"
          }`}
          description={`Saving will immediately update ${member.fullName}'s roles at ${propertyName}.`}
          onClose={() => setConfirmOpen(false)}
        >
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              className="h-9 rounded-lg border border-line px-4 text-xs font-semibold text-ink hover:bg-canvas"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={saveChanges}
              className="h-9 rounded-lg bg-brand-500 px-4 text-xs font-semibold text-white hover:bg-brand-600"
            >
              Save Changes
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
