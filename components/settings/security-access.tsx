"use client";

import { useState, useTransition, type ReactNode } from "react";
import { ChevronRight, LoaderCircle } from "lucide-react";
import { Modal, ModalButton, ModalFooter } from "@/components/ui/modal";
import { dateTimeLabel, dayLabel } from "@/lib/settings/format";
import {
  changePassword,
  signOutSessions,
  useAccount,
} from "@/lib/settings/settings-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import { focusRing } from "../maintenance/maintenance-parts";
import { primaryButton } from "../rooms/room-parts";
import {
  CardHeading,
  Notice,
  Pill,
  SettingsCard,
  SettingsPage,
  fieldInput,
  fieldLabel,
} from "./settings-parts";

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
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pending, startTransition] = useTransition();
  const mismatch = confirm.length > 0 && next !== confirm;

  const submit = () =>
    startTransition(async () => {
      await wait(900);
      changePassword();
      toast({
        title: "Password changed",
        description: "Your StayCity sign-in password has been updated.",
      });
      onClose();
    });

  const fields: {
    label: string;
    value: string;
    set: (value: string) => void;
    autoComplete: string;
  }[] = [
    {
      label: "Current password",
      value: current,
      set: setCurrent,
      autoComplete: "current-password",
    },
    {
      label: "New password",
      value: next,
      set: setNext,
      autoComplete: "new-password",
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
              onChange={(event) => field.set(event.target.value)}
              className={fieldInput}
            />
          </label>
        ))}
      </div>
      {mismatch ? (
        <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
          New passwords do not match.
        </p>
      ) : null}
      <p className="mt-4 mb-6 text-xs text-ink-muted">
        Follow the current account password requirements. Additional
        verification may be required by the existing identity service.
      </p>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton
          onClick={submit}
          pending={pending}
          disabled={!current || !next || !confirm || mismatch}
        >
          Change password
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

function SignOutModal({
  ids,
  onClose,
}: {
  ids: string[];
  onClose: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const submit = () =>
    startTransition(async () => {
      await wait(900);
      signOutSessions(ids);
      toast({
        title: "Other sessions signed out",
        description: "Your current session stays active.",
      });
      onClose();
    });

  return (
    <Modal
      title="Sign out other sessions?"
      description="This signs your account out of its other supported active sessions."
      onClose={onClose}
      busy={pending}
      size="lg"
    >
      <Notice title="Your current session stays active" className="mb-16">
        This affects your own account across properties. It does not remove any
        property assignment or sign out other staff members.
      </Notice>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton onClick={submit} pending={pending}>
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

export function SecurityAccess({ propertyId }: { propertyId: string }) {
  const account = useAccount();
  const [modal, setModal] = useState<"password" | "sign-out" | null>(null);
  const [signingOut, setSigningOut] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const others = account.sessions.filter((session) => !session.current);

  const signOut = (id: string) => {
    setSigningOut(id);
    startTransition(async () => {
      await wait(800);
      signOutSessions([id]);
      setSigningOut(null);
      toast({
        title: "Session signed out",
        description: "That device has been signed out of your account.",
      });
    });
  };

  return (
    <SettingsPage
      propertyId={propertyId}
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
          <p className="mt-2 text-[13px] font-semibold text-ink">
            Last password change: {dayLabel(account.passwordChangedAt)}
          </p>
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
        <Table headings={["Session", "Last active", "Status", "Action"]}>
          {account.sessions.map((session) => (
            <tr key={session.id} className="border-b border-line">
              <th scope="row" className={cn(cell, "font-semibold")}>
                {session.device}
              </th>
              <td className={cell}>{dateTimeLabel(session.lastActive)}</td>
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
                    onClick={() => signOut(session.id)}
                    disabled={signingOut === session.id}
                    aria-label={`Sign out ${session.device}`}
                    className={cn(textButton, "text-[13px] font-medium")}
                  >
                    {signingOut === session.id ? (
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
          ))}
        </Table>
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
      </SettingsCard>

      <SettingsCard className="mt-3">
        <CardHeading
          title="Recent account security events"
          description="Only your own security events. Property access activity belongs in Staff."
        />
        <Table headings={["Activity", "Date and time", "Result"]}>
          {account.events.map((event) => (
            <tr key={event.id} className="border-b border-line last:border-b-0">
              <th scope="row" className={cn(cell, "font-semibold")}>
                {event.activity}
              </th>
              <td className={cell}>{dateTimeLabel(event.at)}</td>
              <td className={cell}>
                <Pill tone="green">{event.result}</Pill>
              </td>
            </tr>
          ))}
        </Table>
      </SettingsCard>

      {modal === "password" ? (
        <PasswordModal onClose={() => setModal(null)} />
      ) : null}
      {modal === "sign-out" ? (
        <SignOutModal
          ids={others.map((session) => session.id)}
          onClose={() => setModal(null)}
        />
      ) : null}
    </SettingsPage>
  );
}
