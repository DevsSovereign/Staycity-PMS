"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { StaffPageFrame } from "@/components/staff/staff-page-frame";
import {
  RoleOptionCard,
  StaffDialogShell,
  StaffRoleBadge,
} from "@/components/staff/staff-ui";
import { useStaff } from "@/components/staff/use-staff";
import {
  createStaffInvite,
  saveStaff,
  staffRoles,
  type StaffRoleId,
} from "@/lib/data/staff";
import { getProperty } from "@/lib/data/properties";

export function InviteStaff({ propertyId }: { propertyId: string }) {
  const router = useRouter();
  const staff = useStaff(propertyId);
  const property = getProperty(propertyId);
  const propertyName = property?.name ?? "this property";
  const listHref = `/properties/${propertyId}/staff`;

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [selectedRoles, setSelectedRoles] = useState<StaffRoleId[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [successOpen, setSuccessOpen] = useState(false);
  const [invitedName, setInvitedName] = useState("");
  const [invitedEmail, setInvitedEmail] = useState("");

  const summaryRoles = useMemo(
    () => staffRoles.filter((role) => selectedRoles.includes(role.id)),
    [selectedRoles],
  );

  useEffect(() => {
    if (!successOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSuccessOpen(false);
        router.push(listHref);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [listHref, router, successOpen]);

  const toggleRole = (roleId: StaffRoleId) => {
    setSelectedRoles((current) =>
      current.includes(roleId)
        ? current.filter((id) => id !== roleId)
        : [...current, roleId],
    );
    setError(null);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedName) return setError("Enter the staff member's full name.");
    if (!trimmedEmail) return setError("Enter a work email address.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return setError("Enter a valid email address.");
    }
    if (!selectedRoles.length) {
      return setError("Choose at least one role for this invitation.");
    }
    if (
      staff.some((member) => member.email.toLowerCase() === trimmedEmail)
    ) {
      return setError("A staff member with this email already exists.");
    }

    const invite = createStaffInvite({
      fullName: trimmedName,
      email: trimmedEmail,
      roles: selectedRoles,
    });
    saveStaff(propertyId, [invite, ...staff]);
    setInvitedName(trimmedName);
    setInvitedEmail(trimmedEmail);
    setSuccessOpen(true);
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
      <form onSubmit={onSubmit} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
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
                  onChange={(event) => {
                    setFullName(event.target.value);
                    setError(null);
                  }}
                  placeholder="Enter staff member's full name"
                  className="mt-1.5 h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink outline-none placeholder:text-ink-subtle focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
                />
              </label>
              <label className="block text-xs font-semibold text-ink">
                Email address <span className="text-danger">*</span>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setError(null);
                  }}
                  placeholder="Enter their work email address"
                  className="mt-1.5 h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink outline-none placeholder:text-ink-subtle focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
                />
              </label>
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

          {error ? (
            <p role="alert" className="text-xs font-medium text-danger">
              {error}
            </p>
          ) : null}

          <div className="flex items-center justify-between gap-3">
            <Link
              href={listHref}
              className="inline-flex h-10 items-center rounded-lg border border-line px-4 text-xs font-semibold text-ink hover:bg-canvas"
            >
              Cancel
            </Link>
            <button
              type="submit"
              className={buttonClasses({
                size: "sm",
                className: "h-10 rounded-lg px-4 text-[13px] font-semibold",
              })}
            >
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
              <dd className="mt-1 font-semibold text-ink">{propertyName}</dd>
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

      {successOpen ? (
        <StaffDialogShell
          title="Invitation sent"
          onClose={() => {
            setSuccessOpen(false);
            router.push(listHref);
          }}
        >
          <div className="mt-2 flex flex-col items-center text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
              <CheckCircle2 className="size-6" aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-bold text-ink">Invitation sent</p>
            <p className="mt-1 text-xs leading-5 text-ink-muted">
              An invitation has been emailed to {invitedName} at {invitedEmail}
            </p>
            <button
              type="button"
              onClick={() => {
                setSuccessOpen(false);
                router.push(listHref);
              }}
              className="mt-5 h-10 w-full rounded-lg bg-brand-500 text-sm font-semibold text-white hover:bg-brand-600"
            >
              Close
            </button>
          </div>
        </StaffDialogShell>
      ) : null}
    </StaffPageFrame>
  );
}
