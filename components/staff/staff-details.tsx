"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowLeft, Ban, Pencil, RefreshCw, Send, Trash2 } from "lucide-react";
import authImage from "@/assets/auth-image.jpg";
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
  formatStaffDate,
  formatStaffDateTime,
  StaffInitials,
  StaffRoleBadge,
  StaffStatusBadge,
} from "@/components/staff/staff-ui";
import { useStaffMember, useStaffRoles } from "@/components/staff/use-staff";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { cn } from "@/lib/utils/cn";

function DetailsFrame({
  backLink,
  actions,
  children,
}: {
  backLink: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <StaffPageFrame
      title="Staff Details"
      description="View staff information, assigned roles and access details."
      backLink={backLink}
      actions={actions}
    >
      {children}
    </StaffPageFrame>
  );
}

export function StaffDetails({ staffId }: { staffId: string }) {
  const router = useRouter();
  const { routeKey, property, can } = useWorkspace();
  const canWrite = can("staff.write");
  const memberQuery = useStaffMember(staffId);
  const rolesQuery = useStaffRoles();
  const member = memberQuery.data ?? null;

  const [dialogKind, setDialogKind] = useState<StaffActionKind | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const listHref = `/properties/${routeKey}/staff`;
  const editHref = `/properties/${routeKey}/staff/${staffId}/edit`;

  useEffect(() => {
    if (!successMessage) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSuccessMessage(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [successMessage]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const backLink = (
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
      <DetailsFrame backLink={backLink}>
        <PageSpinner />
      </DetailsFrame>
    );
  }

  if (!member) {
    return (
      <DetailsFrame backLink={backLink}>
        <LoadError
          error={memberQuery.error}
          onRetry={() => memberQuery.refetch()}
          retrying={memberQuery.isFetching}
        />
      </DetailsFrame>
    );
  }

  const propertyName = member.property?.title ?? property.name;
  const pending = member.status === "PENDING";
  const roleDescription = (roleId: string) =>
    rolesQuery.data?.items.find((role) => role.id === roleId)?.description;

  const onCompleted = (kind: StaffActionKind) => {
    setDialogKind(null);
    if (kind === "remove" || kind === "cancel-invite") {
      router.push(listHref);
      return;
    }
    if (kind === "resend") setSuccessMessage(staffActionToast(kind, member));
    else setToast(staffActionToast(kind, member));
  };

  return (
    <DetailsFrame
      backLink={backLink}
      actions={pending ? <StaffStatusBadge status="PENDING" /> : undefined}
    >
      <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <StaffInitials
              name={member.fullName}
              className="size-12 text-base"
            />
            <div>
              <h2 className="text-base font-bold text-ink">
                {member.fullName}
              </h2>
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

          {canWrite ? (
            <div className="flex flex-wrap gap-2">
              {pending ? (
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
              ) : member.status === "SUSPENDED" ? (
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
          ) : null}
        </div>
      </section>

      <div
        className={cn(
          "grid gap-4",
          pending && "lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.9fr)]",
        )}
      >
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
                <dt className="text-[11px] text-ink-muted">
                  {pending ? "Date Invited" : "Date Added"}
                </dt>
                <dd className="mt-1 text-sm font-semibold text-ink">
                  {formatStaffDate(member.date)}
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
                {member.roles.map((roleId) => (
                  <div key={roleId}>
                    <StaffRoleBadge roleId={roleId} />
                    {roleDescription(roleId) ? (
                      <p className="mt-2 text-xs leading-5 text-ink-muted">
                        {roleDescription(roleId)}
                      </p>
                    ) : null}
                  </div>
                ))}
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

        {pending ? (
          <article className="rounded-xl border border-line bg-surface p-4">
            <h3 className="text-sm font-bold text-ink">Invitation Status</h3>
            <ol className="mt-5 space-y-5">
              <li className="relative flex gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-500 text-white">
                  <Send className="size-3.5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">
                    Invitation sent
                  </p>
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    {formatStaffDateTime(member.date)}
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
          </article>
        ) : null}
      </div>

      {dialogKind ? (
        <StaffActionDialog
          key={dialogKind}
          kind={dialogKind}
          member={member}
          onClose={() => setDialogKind(null)}
          onCompleted={onCompleted}
        />
      ) : null}

      {successMessage ? (
        <InvitationSentDialog
          message={successMessage}
          onClose={() => setSuccessMessage(null)}
        />
      ) : null}

      {toast ? (
        <div
          role="status"
          className="fixed right-4 bottom-4 z-50 rounded-lg border border-line bg-surface px-4 py-3 text-xs font-semibold text-ink shadow-lg"
        >
          {toast}
        </div>
      ) : null}
    </DetailsFrame>
  );
}
