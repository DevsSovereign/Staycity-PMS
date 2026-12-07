"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Pencil,
  RefreshCw,
  Send,
  Trash2,
} from "lucide-react";
import authImage from "@/assets/auth-image.jpg";
import { buttonClasses } from "@/components/ui/button";
import { StaffPageFrame } from "@/components/staff/staff-page-frame";
import {
  formatStaffDate,
  formatStaffDateTime,
  StaffDialogShell,
  StaffEmptyState,
  StaffInitials,
  StaffRoleBadge,
  StaffStatusBadge,
} from "@/components/staff/staff-ui";
import { useStaff } from "@/components/staff/use-staff";
import {
  createStaffActivity,
  getStaffRole,
  saveStaff,
  type StaffMember,
} from "@/lib/data/staff";
import { getProperty } from "@/lib/data/properties";
import { cn } from "@/lib/utils/cn";

type DialogKind =
  | "suspend"
  | "reactivate"
  | "remove"
  | "resend"
  | "cancel-invite"
  | "success";

export function StaffDetails({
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

  const [dialogKind, setDialogKind] = useState<DialogKind | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const listHref = `/properties/${propertyId}/staff`;
  const editHref = `/properties/${propertyId}/staff/${staffId}/edit`;

  useEffect(() => {
    if (!dialogKind) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDialogKind(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dialogKind]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const updateMember = (updater: (value: StaffMember) => StaffMember) => {
    if (!member) return;
    saveStaff(
      propertyId,
      staff.map((item) => (item.id === member.id ? updater(item) : item)),
    );
  };

  const removeMember = () => {
    if (!member) return;
    saveStaff(
      propertyId,
      staff.filter((item) => item.id !== member.id),
    );
    router.push(listHref);
  };

  if (!member) {
    return (
      <StaffPageFrame
        title="Staff Details"
        description="View staff information, assigned roles and access details."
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
            description="This staff member may have been removed or the invitation was cancelled."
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

  const primaryRole = member.roles[0]
    ? getStaffRole(member.roles[0])
    : undefined;

  return (
    <StaffPageFrame
      title="Staff Details"
      description="View staff information, assigned roles and access details."
      backLink={
        <Link
          href={listHref}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:text-brand-700"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to Staff Management
        </Link>
      }
      actions={
        member.status === "Pending" ? (
          <StaffStatusBadge status="Pending" />
        ) : undefined
      }
    >
      <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <StaffInitials name={member.fullName} className="size-12 text-base" />
            <div>
              <h2 className="text-base font-bold text-ink">{member.fullName}</h2>
              <p className="text-xs text-ink-muted">{member.email}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <StaffStatusBadge status={member.status} />
                <span className="inline-flex rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700">
                  {member.roles.length} assigned role
                  {member.roles.length === 1 ? "" : "s"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {member.status === "Pending" ? (
              <>
                <button
                  type="button"
                  onClick={() => setDialogKind("resend")}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-semibold text-ink hover:bg-canvas"
                >
                  <Send className="size-3.5" aria-hidden="true" />
                  Resend Invitation
                </button>
                <button
                  type="button"
                  onClick={() => setDialogKind("cancel-invite")}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-semibold text-ink hover:bg-canvas"
                >
                  Cancel Invitation
                </button>
                <Link
                  href={editHref}
                  className={buttonClasses({
                    size: "sm",
                    className: "h-10 rounded-lg px-3 text-xs font-semibold",
                  })}
                >
                  <Pencil className="size-3.5" aria-hidden="true" />
                  Manage Roles
                </Link>
              </>
            ) : member.status === "Suspended" ? (
              <>
                <Link
                  href={editHref}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-semibold text-ink hover:bg-canvas"
                >
                  <Pencil className="size-3.5" aria-hidden="true" />
                  Manage roles
                </Link>
                <button
                  type="button"
                  onClick={() => setDialogKind("remove")}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-danger px-3 text-xs font-semibold text-white hover:bg-danger/90"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                  Remove Access
                </button>
                <button
                  type="button"
                  onClick={() => setDialogKind("reactivate")}
                  className={buttonClasses({
                    size: "sm",
                    className: "h-10 rounded-lg px-3 text-xs font-semibold",
                  })}
                >
                  <RefreshCw className="size-3.5" aria-hidden="true" />
                  Reactivate access
                </button>
              </>
            ) : (
              <>
                <Link
                  href={editHref}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-semibold text-ink hover:bg-canvas"
                >
                  <Pencil className="size-3.5" aria-hidden="true" />
                  Manage roles
                </Link>
                <button
                  type="button"
                  onClick={() => setDialogKind("suspend")}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-amber-500 px-3 text-xs font-semibold text-white hover:bg-amber-600"
                >
                  <Ban className="size-3.5" aria-hidden="true" />
                  Suspend Access
                </button>
                <button
                  type="button"
                  onClick={() => setDialogKind("remove")}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-danger px-3 text-xs font-semibold text-white hover:bg-danger/90"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                  Remove Access
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.9fr)]">
        <div className="space-y-4">
          <article className="rounded-xl border border-line bg-surface p-4">
            <h3 className="text-sm font-bold text-ink">Staff Information</h3>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-[11px] text-ink-muted">Full Name</dt>
                <dd className="mt-1 text-sm font-semibold text-ink">
                  {member.fullName}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-ink-muted">Email</dt>
                <dd className="mt-1 text-sm font-semibold text-ink">
                  {member.email}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-ink-muted">Date Invited</dt>
                <dd className="mt-1 text-sm font-semibold text-ink">
                  {formatStaffDate(member.invitedAt)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-ink-muted">Account Status</dt>
                <dd className="mt-1">
                  <StaffStatusBadge status={member.status} />
                </dd>
              </div>
            </dl>
          </article>

          <article className="rounded-xl border border-line bg-surface p-4">
            <h3 className="text-sm font-bold text-ink">Assigned Role</h3>
            {member.roles.length ? (
              <div className="mt-4 space-y-3">
                {member.roles.map((roleId) => {
                  const role = getStaffRole(roleId);
                  return (
                    <div key={roleId}>
                      <StaffRoleBadge roleId={roleId} />
                      <p className="mt-2 text-xs leading-5 text-ink-muted">
                        {role?.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="mt-4 text-xs text-ink-muted">
                No roles assigned yet.
              </p>
            )}
          </article>

          <article className="rounded-xl border border-line bg-surface p-4">
            <h3 className="text-sm font-bold text-ink">Property Access</h3>
            <div className="mt-4 flex items-center gap-3">
              <Image
                src={authImage}
                alt=""
                className="size-12 rounded-lg object-cover"
              />
              <div>
                <p className="text-sm font-semibold text-ink">{propertyName}</p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Access is limited to this assigned property.
                </p>
              </div>
            </div>
          </article>
        </div>

        <article className="rounded-xl border border-line bg-surface p-4">
          <h3 className="text-sm font-bold text-ink">
            {member.status === "Pending" ? "Invitation Status" : "Activity History"}
          </h3>

          {member.status === "Pending" ? (
            <ol className="mt-5 space-y-5">
              <li className="relative flex gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-500 text-[10px] font-bold text-white">
                  JD
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">Invitation sent</p>
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    {formatStaffDateTime(member.invitedAt)}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    Invitation sent by {member.activities[0]?.actor ?? "John Doe"}.
                  </p>
                </div>
              </li>
              <li className="relative flex gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-line bg-canvas text-[10px] font-bold text-ink-muted">
                  ··
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink-muted">
                    Awaiting acceptance
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    The staff member has not yet accepted the invitation.
                  </p>
                </div>
              </li>
            </ol>
          ) : member.activities.length ? (
            <ol className="mt-5 space-y-5">
              {member.activities.map((activity, index) => {
                const initials = activity.actor
                  .split(/\s+/)
                  .map((part) => part[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase();
                return (
                  <li key={activity.id} className="relative flex gap-3">
                    {index < member.activities.length - 1 ? (
                      <span
                        className="absolute top-8 left-4 h-[calc(100%-0.5rem)] w-px bg-line"
                        aria-hidden="true"
                      />
                    ) : null}
                    <span
                      className={cn(
                        "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                        index === 0
                          ? "bg-brand-500 text-white"
                          : "bg-brand-50 text-brand-700",
                      )}
                    >
                      {initials || "SC"}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        {activity.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-muted">
                        {formatStaffDateTime(activity.createdAt)}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-ink-muted">
                        {activity.description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <div className="mt-6">
              <StaffEmptyState
                title="No activity yet"
                description="Activity for this staff member will appear here."
              />
            </div>
          )}
        </article>
      </div>

      {dialogKind === "suspend" ? (
        <StaffDialogShell
          title="Suspend staff access to this property?"
          description={`${member.fullName} will temporarily lose access to ${propertyName}. You can reactivate their access later.`}
          onClose={() => setDialogKind(null)}
        >
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDialogKind(null)}
              className="h-9 rounded-lg border border-line px-4 text-xs font-semibold text-ink hover:bg-canvas"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                updateMember((value) => ({
                  ...value,
                  status: "Suspended",
                  activities: [
                    createStaffActivity(
                      "Access suspended",
                      `Access to ${propertyName} was suspended.`,
                    ),
                    ...value.activities,
                  ],
                }));
                setToast(`${member.fullName}'s access was suspended.`);
                setDialogKind(null);
              }}
              className="h-9 rounded-lg bg-danger px-4 text-xs font-semibold text-white hover:bg-danger/90"
            >
              Suspend Access
            </button>
          </div>
        </StaffDialogShell>
      ) : null}

      {dialogKind === "reactivate" ? (
        <StaffDialogShell
          title="Reactivate staff access?"
          description={`${member.fullName} will regain access to ${propertyName} with the ${primaryRole?.label ?? "assigned"} role.`}
          onClose={() => setDialogKind(null)}
        >
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDialogKind(null)}
              className="h-9 rounded-lg border border-brand-500 px-4 text-xs font-semibold text-brand-600 hover:bg-brand-50"
            >
              Keep suspended
            </button>
            <button
              type="button"
              onClick={() => {
                updateMember((value) => ({
                  ...value,
                  status: "Active",
                  activities: [
                    createStaffActivity(
                      "Access reactivated",
                      `Access to ${propertyName} was reactivated.`,
                    ),
                    ...value.activities,
                  ],
                }));
                setToast(`${member.fullName}'s access was reactivated.`);
                setDialogKind(null);
              }}
              className="h-9 rounded-lg bg-brand-500 px-4 text-xs font-semibold text-white hover:bg-brand-600"
            >
              Reactivate Access
            </button>
          </div>
        </StaffDialogShell>
      ) : null}

      {dialogKind === "remove" ? (
        <StaffDialogShell
          title="Remove staff access to this property?"
          description={`This will remove ${member.fullName}'s roles and access to ${propertyName}. They will no longer be able to manage this property.`}
          onClose={() => setDialogKind(null)}
        >
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDialogKind(null)}
              className="h-9 rounded-lg border border-line px-4 text-xs font-semibold text-ink hover:bg-canvas"
            >
              Keep Access
            </button>
            <button
              type="button"
              onClick={removeMember}
              className="h-9 rounded-lg bg-danger px-4 text-xs font-semibold text-white hover:bg-danger/90"
            >
              Remove Access
            </button>
          </div>
        </StaffDialogShell>
      ) : null}

      {dialogKind === "resend" ? (
        <StaffDialogShell
          title="Resend invitation?"
          description={`We'll email a new invitation to ${member.fullName} at ${member.email}.`}
          onClose={() => setDialogKind(null)}
        >
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDialogKind(null)}
              className="h-9 rounded-lg border border-line px-4 text-xs font-semibold text-ink hover:bg-canvas"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                updateMember((value) => ({
                  ...value,
                  activities: [
                    createStaffActivity(
                      "Invitation resent",
                      `Invitation resent to ${value.email}.`,
                    ),
                    ...value.activities,
                  ],
                }));
                setSuccessMessage(
                  `An invitation has been emailed to ${member.fullName} at ${member.email}`,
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

      {dialogKind === "cancel-invite" ? (
        <StaffDialogShell
          title="Cancel invitation?"
          description={`This will cancel the pending invitation for ${member.fullName}.`}
          onClose={() => setDialogKind(null)}
        >
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDialogKind(null)}
              className="h-9 rounded-lg border border-line px-4 text-xs font-semibold text-ink hover:bg-canvas"
            >
              Keep Invitation
            </button>
            <button
              type="button"
              onClick={removeMember}
              className="h-9 rounded-lg bg-danger px-4 text-xs font-semibold text-white hover:bg-danger/90"
            >
              Cancel Invitation
            </button>
          </div>
        </StaffDialogShell>
      ) : null}

      {dialogKind === "success" && successMessage ? (
        <StaffDialogShell title="Invitation sent" onClose={() => setDialogKind(null)}>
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
              onClick={() => setDialogKind(null)}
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
