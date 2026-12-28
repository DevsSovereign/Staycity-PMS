"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, LoaderCircle } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { buttonClasses } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { FormAlert } from "@/components/ui/form-alert";
import { LoadError } from "@/components/ui/load-error";
import { PageSpinner } from "@/components/ui/page-spinner";
import { StaffPageFrame } from "@/components/staff/staff-page-frame";
import { InvitationSentDialog } from "@/components/staff/staff-actions";
import { RoleOptionCard, StaffRoleBadge } from "@/components/staff/staff-ui";
import { useStaffRoles } from "@/components/staff/use-staff";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { fieldError } from "@/lib/api/errors";
import { staffApi, staffKeys, type AssignableRole } from "@/lib/api/staff";

export function InviteStaff() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { propertyId, routeKey, property } = useWorkspace();
  const rolesQuery = useStaffRoles();
  const roles = rolesQuery.data?.items ?? [];
  const listHref = `/properties/${routeKey}/staff`;

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [selectedRoles, setSelectedRoles] = useState<AssignableRole[]>([]);
  const [invited, setInvited] = useState<{
    name: string;
    email: string;
  } | null>(null);

  const summaryRoles = roles.filter((role) => selectedRoles.includes(role.id));

  const invite = useMutation({
    mutationFn: (body: {
      fullName: string;
      email: string;
      roles: AssignableRole[];
    }) => staffApi.invite(propertyId, body),
    onSuccess: (_, body) => {
      setInvited({ name: body.fullName, email: body.email });
      void queryClient.invalidateQueries({
        queryKey: staffKeys.all(propertyId),
      });
    },
  });

  const closeSuccess = () => {
    setInvited(null);
    router.push(listHref);
  };

  useEffect(() => {
    if (!invited) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setInvited(null);
        router.push(listHref);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [listHref, router, invited]);

  const toggleRole = (roleId: AssignableRole) => {
    setSelectedRoles((current) =>
      current.includes(roleId)
        ? current.filter((id) => id !== roleId)
        : [...current, roleId],
    );
  };

  const canSubmit =
    fullName.trim().length > 0 &&
    email.trim().length > 0 &&
    selectedRoles.length > 0 &&
    !invite.isPending;

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;
    invite.mutate({
      fullName: fullName.trim(),
      email: email.trim(),
      roles: selectedRoles,
    });
  };

  return (
    <StaffPageFrame
      title="Invite Staff"
      description="Invite a team member and choose their access to this property."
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
      <form
        onSubmit={onSubmit}
        className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]"
      >
        <div className="space-y-5">
          <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
            <h2 className="text-sm font-bold text-ink">
              Step 01 — Staff details
            </h2>
            <div className="mt-4 grid gap-4">
              <label className="block text-xs font-semibold text-ink">
                Full name <span className="text-danger">*</span>
                <input
                  type="text"
                  value={fullName}
                  required
                  aria-describedby="invite-full-name-error"
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Enter staff member's full name"
                  className="mt-1.5 h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink outline-none placeholder:text-ink-subtle focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
                />
              </label>
              <FieldError
                id="invite-full-name-error"
                message={fieldError(invite.error, "fullName")}
              />
              <label className="block text-xs font-semibold text-ink">
                Email address <span className="text-danger">*</span>
                <input
                  type="email"
                  value={email}
                  required
                  aria-describedby="invite-email-error"
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Enter their work email address"
                  className="mt-1.5 h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink outline-none placeholder:text-ink-subtle focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
                />
              </label>
              <FieldError
                id="invite-email-error"
                message={fieldError(invite.error, "email")}
              />
            </div>
          </section>

          <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
            <h2 className="text-sm font-bold text-ink">
              Step 02 — Role assignment
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              Choose the responsibilities this person needs. You can assign more
              than one compatible role.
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
                {roles.map((role) => (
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
              id="invite-roles-error"
              message={fieldError(invite.error, "roles")}
            />
          </section>

          <FormAlert error={invite.error} />

          <div className="flex items-center justify-between gap-3">
            <Link
              href={listHref}
              className="inline-flex h-10 items-center rounded-lg border border-line px-4 text-xs font-semibold text-ink hover:bg-canvas"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={!canSubmit}
              className={buttonClasses({
                size: "sm",
                className:
                  "h-10 rounded-lg px-4 text-[13px] font-semibold disabled:opacity-40",
              })}
            >
              {invite.isPending ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-label="Loading"
                />
              ) : null}
              Send Invitation
            </button>
          </div>
        </div>

        <aside className="h-fit rounded-xl border border-line bg-surface p-4 lg:sticky lg:top-4">
          <h2 className="text-sm font-bold text-ink">Invitation summary</h2>
          <dl className="mt-4 space-y-4 text-xs">
            <div>
              <dt className="text-ink-muted">Recipient</dt>
              <dd className="mt-1 font-semibold text-ink">
                {fullName.trim() || "—"}
              </dd>
              <dd className="mt-0.5 text-ink-muted">
                {email.trim() || "Email will appear here"}
              </dd>
            </div>
            <div>
              <dt className="text-ink-muted">Property access</dt>
              <dd className="mt-1 font-semibold text-ink">{property.name}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">Selected roles</dt>
              <dd className="mt-2 flex flex-wrap gap-1.5">
                {summaryRoles.length ? (
                  summaryRoles.map((role) => (
                    <StaffRoleBadge key={role.id} roleId={role.id} />
                  ))
                ) : (
                  <span className="text-ink-muted">No roles selected yet</span>
                )}
              </dd>
            </div>
          </dl>
          <div className="mt-5 rounded-lg border border-brand-100 bg-brand-50 px-3 py-2.5 text-[11px] leading-5 text-brand-700">
            Access starts after the first sign-in. We&apos;ll email PMS sign-in
            instructions.
          </div>
        </aside>
      </form>

      {invited ? (
        <InvitationSentDialog
          message={`An invitation has been emailed to ${invited.name} at ${invited.email}`}
          onClose={closeSuccess}
        />
      ) : null}
    </StaffPageFrame>
  );
}
