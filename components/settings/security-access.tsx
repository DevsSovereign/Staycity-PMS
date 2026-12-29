"use client";

import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, LoaderCircle } from "lucide-react";
import { FormAlert } from "@/components/ui/form-alert";
import { Paged } from "@/components/ui/paged";
import { Modal, ModalButton, ModalFooter } from "@/components/ui/modal";
import { authApi, authKeys, type StaffSession } from "@/lib/api/auth";
import { fieldError } from "@/lib/api/errors";
import { useSignOut } from "@/lib/api/use-session";
import { dateTimeLabel } from "@/lib/settings/format";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";
import { primaryButton } from "../rooms/room-parts";
import {
  CardHeading,
  Notice,
  Pill,
  QueryState,
  SettingsCard,
  SettingsPage,
  fieldInput,
  fieldLabel,
} from "./settings-parts";

function deviceLabel(session: StaffSession) {
  const agent = session.userAgent ?? "";
  const browser =
    [
      [/Edg\//, "Edge"],
      [/OPR\/|Opera/, "Opera"],
      [/Firefox\//, "Firefox"],
      [/Chrome\//, "Chrome"],
      [/Safari\//, "Safari"],
    ].find(([pattern]) => (pattern as RegExp).test(agent))?.[1] ?? null;
  const system =
    [
      [/iPhone|iPad/, "iOS"],
      [/Android/, "Android"],
      [/Windows/, "Windows"],
      [/Mac OS X|Macintosh/, "macOS"],
      [/Linux/, "Linux"],
    ].find(([pattern]) => (pattern as RegExp).test(agent))?.[1] ?? null;
  const device = [browser, system].filter(Boolean).join(" on ");
  return device || agent || session.scope;
}

function Table({
  headings,
  children,
}: {
  headings: string[];
  children: ReactNode;
}) {
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-[13px]">
        <thead>
          <tr className="bg-[#f2f4f7] text-xs text-ink-muted">
            {headings.map((heading, index) => (
              <th
                key={heading}
                scope="col"
                className={cn(
                  "px-3 py-3 font-medium",
                  index === 0 && "rounded-l-lg",
                  index === headings.length - 1 && "rounded-r-lg",
                )}
              >
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

const cell = "px-3 py-3.5 text-ink";

function PasswordModal({ onClose }: { onClose: () => void }) {
  const signOut = useSignOut();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const change = useMutation({
    mutationFn: () => authApi.changePassword(current, next),
    onSuccess: (result) => {
      toast({ title: "Password changed", description: result.message });
      signOut.mutate();
    },
  });
  const pending = change.isPending || signOut.isPending || change.isSuccess;

  const fields: {
    label: string;
    value: string;
    set: (value: string) => void;
    autoComplete: string;
    path?: string;
  }[] = [
    {
      label: "Current password",
      value: current,
      set: setCurrent,
      autoComplete: "current-password",
      path: "currentPassword",
    },
    {
      label: "New password",
      value: next,
      set: setNext,
      autoComplete: "new-password",
      path: "newPassword",
    },
    {
      label: "Confirm new password",
      value: confirm,
      set: setConfirm,
      autoComplete: "new-password",
    },
  ];

  return (
    <Modal
      title="Change password"
      description="Use the existing authenticated password-change and security requirements."
      onClose={onClose}
      busy={pending}
      size="lg"
    >
      <div className="flex flex-col gap-4">
        {fields.map((field) => (
          <label key={field.label} className="block">
            <span className={fieldLabel}>{field.label}</span>
            <input
              type="password"
              value={field.value}
              autoComplete={field.autoComplete}
              disabled={pending}
              required
              onChange={(event) => field.set(event.target.value)}
              className={fieldInput}
            />
            {field.path && fieldError(change.error, field.path) ? (
              <span
                role="alert"
                className="mt-1.5 block text-xs font-medium text-danger"
              >
                {fieldError(change.error, field.path)}
              </span>
            ) : null}
          </label>
        ))}
      </div>
      <FormAlert error={change.error} className="mt-4" />
      <p className="mt-4 mb-6 text-xs text-ink-muted">
        Changing your password signs you out of every session, including this
        one. Sign in again with the new password.
      </p>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton
          onClick={() => change.mutate()}
          pending={pending}
          disabled={!current || !next || next !== confirm}
        >
          Change password
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

function SignOutModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const revoke = useMutation({
    mutationFn: authApi.revokeOtherSessions,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: authKeys.sessions });
      toast({
        title: "Other sessions signed out",
        description: "Your current session stays active.",
      });
      onClose();
    },
  });

  return (
    <Modal
      title="Sign out other sessions?"
      description="This signs your account out of its other supported active sessions."
      onClose={onClose}
      busy={revoke.isPending}
      size="lg"
    >
      <Notice title="Your current session stays active" className="mb-6">
        This affects your own account across properties. It does not remove any
        property assignment or sign out other staff members.
      </Notice>
      <FormAlert error={revoke.error} className="mb-10" />
      <ModalFooter>
        <ModalButton
          tone="secondary"
          onClick={onClose}
          disabled={revoke.isPending}
        >
          Cancel
        </ModalButton>
        <ModalButton onClick={() => revoke.mutate()} pending={revoke.isPending}>
          Sign out other sessions
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

const textButton = cn(
  "inline-flex items-center gap-1 rounded text-xs font-semibold text-brand-600 hover:text-brand-700 disabled:opacity-60",
  focusRing,
);

export function SecurityAccess() {
  const queryClient = useQueryClient();
  const signOutSelf = useSignOut();
  const [modal, setModal] = useState<"password" | "sign-out" | null>(null);
  const sessionsQuery = useQuery({
    queryKey: authKeys.sessions,
    queryFn: authApi.sessions,
  });
  const revoke = useMutation({
    mutationFn: authApi.revokeSession,
    onSuccess: (result) => {
      if (result.wasCurrentSession) {
        signOutSelf.mutate();
        return;
      }
      void queryClient.invalidateQueries({ queryKey: authKeys.sessions });
      toast({
        title: "Session signed out",
        description: "That device has been signed out of your account.",
      });
    },
  });
  const sessions = sessionsQuery.data?.sessions ?? [];
  const others = sessions.filter((session) => !session.current);

  return (
    <SettingsPage
      crumb="Security"
      title="Security"
      description="Protect your own account and review supported security information."
    >
      <SettingsCard className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <CardHeading
            title="Password"
            description="Your password is used by your StayCity sign-in identity."
          />
        </div>
        <button
          type="button"
          onClick={() => setModal("password")}
          className={cn(primaryButton, "h-10 w-[200px] text-[13px]")}
        >
          Change password
        </button>
      </SettingsCard>

      <SettingsCard className="mt-3">
        <CardHeading
          title="Active sessions"
          description="Manage devices currently signed in to your account."
        />
        {!sessionsQuery.data ? (
          <QueryState query={sessionsQuery} />
        ) : (
          <>
            <FormAlert error={revoke.error} className="mt-3" />
            <Paged rows={sessions}>
              {(pageRows) => (
                <Table
                  headings={[
                    "Session",
                    "Last active",
                    "Expires",
                    "Status",
                    "Action",
                  ]}
                >
                  {pageRows.map((session) => {
                    const signingOut =
                      revoke.isPending && revoke.variables === session.id;
                    return (
                      <tr key={session.id} className="border-b border-line">
                        <th scope="row" className={cn(cell, "font-semibold")}>
                          {deviceLabel(session)}
                          {session.ipAddress ? (
                            <span className="mt-0.5 block text-xs font-normal text-ink-muted">
                              {session.ipAddress}
                            </span>
                          ) : null}
                        </th>
                        <td className={cell}>
                          {dateTimeLabel(session.lastActiveAt)}
                        </td>
                        <td className={cell}>
                          {dateTimeLabel(session.expiresAt)}
                        </td>
                        <td className={cell}>
                          {session.current ? (
                            <Pill tone="green">Current session</Pill>
                          ) : (
                            <Pill tone="blue">Active</Pill>
                          )}
                        </td>
                        <td className={cell}>
                          {session.current ? (
                            "Current"
                          ) : (
                            <button
                              type="button"
                              onClick={() => revoke.mutate(session.id)}
                              disabled={revoke.isPending}
                              aria-label={`Sign out ${deviceLabel(session)}`}
                              className={cn(
                                textButton,
                                "text-[13px] font-medium",
                              )}
                            >
                              {signingOut ? (
                                <LoaderCircle
                                  className="size-4 animate-spin"
                                  aria-label="Loading"
                                />
                              ) : (
                                "Sign out"
                              )}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </Table>
              )}
            </Paged>
            {others.length > 0 ? (
              <button
                type="button"
                onClick={() => setModal("sign-out")}
                className={cn(textButton, "mt-4")}
              >
                Sign out of other sessions
                <ChevronRight
                  className="size-3.5"
                  strokeWidth={2.5}
                  aria-hidden="true"
                />
              </button>
            ) : null}
          </>
        )}
      </SettingsCard>

      {modal === "password" ? (
        <PasswordModal onClose={() => setModal(null)} />
      ) : null}
      {modal === "sign-out" ? (
        <SignOutModal onClose={() => setModal(null)} />
      ) : null}
    </SettingsPage>
  );
}
