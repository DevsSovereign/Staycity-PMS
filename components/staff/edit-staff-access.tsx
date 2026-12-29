"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, LoaderCircle } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { FormAlert } from "@/components/ui/form-alert";
import { LoadError } from "@/components/ui/load-error";
import { PageSpinner } from "@/components/ui/page-spinner";
import { StaffPageFrame } from "@/components/staff/staff-page-frame";
import {
  RoleOptionCard,
  StaffDialogShell,
  StaffEmptyState,
  StaffInitials,
  StaffStatusBadge,
} from "@/components/staff/staff-ui";
import {
  useStaffMember,
  useStaffRoleLabel,
  useStaffRoles,
} from "@/components/staff/use-staff";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { fieldError } from "@/lib/api/errors";
import {
  staffApi,
  staffKeys,
  type AssignableRole,
  type StaffGrant,
} from "@/lib/api/staff";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";

function EditFrame({
  backLink,
  children,
}: {
  backLink: ReactNode;
  children: ReactNode;
}) {
  return (
    <StaffPageFrame
      title="Edit Staff Access"
      description="Update this staff's access at this property."
      backLink={backLink}
    >
      {children}
    </StaffPageFrame>
  );
}

export function EditStaffAccess({ staffId }: { staffId: string }) {
  const { routeKey, can } = useWorkspace();
  const memberQuery = useStaffMember(staffId);
  const listHref = `/properties/${routeKey}/staff`;
  const detailsHref = `/properties/${routeKey}/staff/${staffId}`;

  const backToList = (
    <Link
      href={listHref}
      className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:text-brand-700"
    >
      <ArrowLeft className="size-3.5" aria-hidden="true" />
      Back to Staff Management
    </Link>
  );

  if (memberQuery.isPending) {
    return (
      <EditFrame backLink={backToList}>
        <PageSpinner />
      </EditFrame>
    );
  }

  if (!memberQuery.data) {
    return (
      <EditFrame backLink={backToList}>
        <LoadError
          error={memberQuery.error}
          onRetry={() => memberQuery.refetch()}
          retrying={memberQuery.isFetching}
        />
      </EditFrame>
    );
  }

  if (!can("staff.write")) {
    return (
      <EditFrame backLink={backToList}>
        <section className="rounded-xl border border-line bg-surface">
          <StaffEmptyState
            title="You don't have access to edit staff"
            description="Only staff with permission to manage staff can change roles or names."
          >
            <Link
              href={detailsHref}
              className={buttonClasses({
                size: "sm",
                className: "h-10 rounded-lg px-4 text-[13px] font-semibold",
              })}
            >
              Back to Staff Details
            </Link>
          </StaffEmptyState>
        </section>
      </EditFrame>
    );
  }

  return (
    <EditFrame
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
      <EditStaffForm
        key={memberQuery.data.id}
        member={memberQuery.data}
        detailsHref={detailsHref}
      />
    </EditFrame>
  );
}

function EditStaffForm({
  member,
  detailsHref,
}: {
  member: StaffGrant;
  detailsHref: string;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { propertyId, property } = useWorkspace();
  const rolesQuery = useStaffRoles();
  const roleLabel = useStaffRoleLabel();
  const propertyName = member.property?.title ?? property.name;

  const [fullName, setFullName] = useState(member.fullName);
  const [selectedRoles, setSelectedRoles] = useState<AssignableRole[]>(
    member.roles,
  );
  const [confirmOpen, setConfirmOpen] = useState(false);

  const update = useMutation({
    mutationFn: (body: { fullName?: string; roles?: AssignableRole[] }) =>
      staffApi.update(propertyId, member.id, body),
    onSuccess: () => {
      setConfirmOpen(false);
      void queryClient.invalidateQueries({
        queryKey: staffKeys.all(propertyId),
      });
      toast({
        title: "Staff access updated",
        description: `${member.fullName}'s changes were saved.`,
      });
      router.push(detailsHref);
    },
  });

  useEffect(() => {
    if (!confirmOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !update.isPending) setConfirmOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmOpen, update.isPending]);

  const changes = useMemo(() => {
    const added = selectedRoles.filter((role) => !member.roles.includes(role));
    const removed = member.roles.filter(
      (role) => !selectedRoles.includes(role),
    );
    return { added, removed };
  }, [member, selectedRoles]);

  const trimmedName = fullName.trim();
  const nameChanged = trimmedName.length > 0 && trimmedName !== member.fullName;
  const rolesChanged = changes.added.length > 0 || changes.removed.length > 0;
  const hasChanges = nameChanged || rolesChanged;
  const canSave =
    hasChanges && selectedRoles.length > 0 && trimmedName.length > 0;

  const toggleRole = (roleId: AssignableRole) => {
    setSelectedRoles((current) =>
      current.includes(roleId)
        ? current.filter((id) => id !== roleId)
        : [...current, roleId],
    );
  };

  const saveChanges = () => {
    update.mutate({
      ...(nameChanged ? { fullName: trimmedName } : {}),
      ...(rolesChanged ? { roles: selectedRoles } : {}),
    });
  };

  return (
    <>
      <section className="rounded-xl border border-line bg-surface p-4">
        <div className="flex items-center gap-3">
          <StaffInitials name={member.fullName} className="size-12 text-base" />
          <div>
            <h2 className="text-base font-bold text-ink">{member.fullName}</h2>
            <p className="text-xs text-ink-muted">{member.email}</p>
            <div className="mt-2">
              <StaffStatusBadge status={member.status} />
            </div>
          </div>
        </div>
        <label className="mt-4 block text-xs font-semibold text-ink">
          Full name <span className="text-danger">*</span>
          <input
            type="text"
            value={fullName}
            required
            aria-describedby="edit-full-name-error"
            onChange={(event) => setFullName(event.target.value)}
            className="mt-1.5 h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink outline-none placeholder:text-ink-subtle focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
          />
        </label>
        <FieldError
          id="edit-full-name-error"
          message={fieldError(update.error, "fullName")}
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
          <h3 className="text-sm font-bold text-ink">Assigned Roles</h3>
          <p className="mt-1 text-xs text-ink-muted">
            Choose the responsibilities this person needs at {propertyName}.
          </p>
          {rolesQuery.isPending ? (
            <PageSpinner />
          ) : rolesQuery.isError ? (
            <LoadError
              error={rolesQuery.error}
              onRetry={() => rolesQuery.refetch()}
              retrying={rolesQuery.isFetching}
              className="py-10"
            />
          ) : (
            <div className="mt-4 space-y-2">
              {rolesQuery.data.items.map((role) => (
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
          )}
          <FieldError
            id="edit-roles-error"
            message={fieldError(update.error, "roles")}
          />
        </section>

        <aside className="h-fit rounded-xl border border-line bg-surface p-4">
          <h3 className="text-sm font-bold text-ink">Access change summary</h3>
          <div className="mt-4 space-y-3">
            {!hasChanges ? (
              <p className="text-xs text-ink-muted">No role changes yet.</p>
            ) : (
              <>
                {nameChanged ? (
                  <div className="text-xs">
                    <p className="font-semibold text-ink">{trimmedName}</p>
                    <p className="mt-0.5 font-medium text-brand-600">
                      Name updated
                    </p>
                  </div>
                ) : null}
                {changes.added.map((roleId) => (
                  <div key={`add-${roleId}`} className="text-xs">
                    <p className="font-semibold text-ink">
                      {roleLabel(roleId)}
                    </p>
                    <p className="mt-0.5 font-medium text-success">
                      New role added
                    </p>
                  </div>
                ))}
                {changes.removed.map((roleId) => (
                  <div key={`remove-${roleId}`} className="text-xs">
                    <p className="font-semibold text-ink">
                      {roleLabel(roleId)}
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
          disabled={!canSave}
          onClick={() => {
            update.reset();
            setConfirmOpen(true);
          }}
          className={cn(
            buttonClasses({
              size: "sm",
              className: "h-10 rounded-lg px-4 text-[13px] font-semibold",
            }),
            !canSave && "opacity-40",
          )}
        >
          Save Changes
        </button>
      </div>

      {confirmOpen ? (
        <StaffDialogShell
          title={`Save role changes — ${
            member.status === "PENDING"
              ? "Pending invitation"
              : member.status === "SUSPENDED"
                ? "Suspended staff"
                : "Active staff"
          }`}
          description={`Saving will immediately update ${member.fullName}'s roles at ${propertyName}.`}
          onClose={() => {
            if (!update.isPending) setConfirmOpen(false);
          }}
        >
          <FormAlert error={update.error} className="mt-4" />
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              disabled={update.isPending}
              onClick={() => setConfirmOpen(false)}
              className="h-9 rounded-lg border border-line px-4 text-xs font-semibold text-ink hover:bg-canvas disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={update.isPending}
              onClick={saveChanges}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-500 px-4 text-xs font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
            >
              {update.isPending ? (
                <LoaderCircle
                  className="size-3.5 animate-spin"
                  aria-label="Loading"
                />
              ) : null}
              Save Changes
            </button>
          </div>
        </StaffDialogShell>
      ) : null}
    </>
  );
}
