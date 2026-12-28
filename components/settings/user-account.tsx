"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Avatar } from "@/components/ui/avatar";
import { FormAlert } from "@/components/ui/form-alert";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { fieldError } from "@/lib/api/errors";
import {
  settingsApi,
  settingsKeys,
  type AccountSettings,
} from "@/lib/api/settings";
import { describeRoles, workspaceKeys } from "@/lib/api/workspace";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { primaryButton } from "../rooms/room-parts";
import {
  CardHeading,
  FormActions,
  QueryState,
  SettingRows,
  SettingsCard,
  SettingsLink,
  SettingsPage,
  fieldInput,
  fieldLabel,
  useSettingsBase,
} from "./settings-parts";

export function UserAccount() {
  const { propertyId } = useWorkspace();
  const accountQuery = useQuery({
    queryKey: settingsKeys.account(propertyId),
    queryFn: () => settingsApi.account(propertyId),
  });
  if (!accountQuery.data) {
    return (
      <SettingsPage
        crumb="My account"
        title="My account"
        description="Manage the personal identity used across your assigned properties."
      >
        <QueryState query={accountQuery} />
      </SettingsPage>
    );
  }
  return <AccountContent account={accountQuery.data} />;
}

function AccountContent({ account }: { account: AccountSettings }) {
  const queryClient = useQueryClient();
  const { propertyId, property, roles, email, actor } = useWorkspace();
  const base = useSettingsBase();
  const currentName = account.fullName ?? actor.name ?? "";
  const signInEmail = account.email ?? email;
  const [draft, setDraft] = useState<string | null>(null);
  const editing = draft !== null;
  const name = draft ?? currentName;
  const trimmed = name.trim();

  const save = useMutation({
    mutationFn: () => settingsApi.updateAccount(propertyId, trimmed),
    onSuccess: () => {
      setDraft(null);
      void queryClient.invalidateQueries({
        queryKey: settingsKeys.account(propertyId),
      });
      void queryClient.invalidateQueries({
        queryKey: workspaceKeys.context(propertyId),
      });
      toast({
        title: "Changes saved",
        description: "Your personal information has been updated.",
      });
    },
  });
  const pending = save.isPending;

  return (
    <SettingsPage
      crumb="My account"
      title="My account"
      description="Manage the personal identity used across your assigned properties."
    >
      <SettingsCard className="mt-4 flex items-center gap-4">
        <Avatar name={currentName || signInEmail} className="size-14 text-lg" />
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-ink">
            {currentName || signInEmail}
          </h2>
          <p className="mt-0.5 text-[13px] text-ink-muted">{signInEmail}</p>
          <p className="mt-0.5 text-xs text-ink-muted">Your StayCity account</p>
        </div>
      </SettingsCard>

      <div className="mt-3 grid items-stretch gap-3 lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]">
        <SettingsCard className="lg:min-h-[290px]">
          <CardHeading title="Personal information" />
          <div className="mt-4 flex flex-col gap-5">
            <label className="block">
              <span className={fieldLabel}>Full name</span>
              <input
                type="text"
                value={name}
                disabled={!editing || pending}
                onChange={(event) => setDraft(event.target.value)}
                className={fieldInput}
              />
              {fieldError(save.error, "fullName") ? (
                <span
                  role="alert"
                  className="mt-1.5 block text-xs font-medium text-danger"
                >
                  {fieldError(save.error, "fullName")}
                </span>
              ) : null}
            </label>
            <label className="block">
              <span className={fieldLabel}>Sign-in email</span>
              <input
                type="email"
                value={signInEmail}
                disabled
                className={fieldInput}
              />
              <span className="mt-1.5 block text-xs text-ink-muted">
                Verified sign-in information uses the existing identity-change
                controls.
              </span>
            </label>
          </div>
        </SettingsCard>
        <SettingsCard>
          <CardHeading
            title="Account and property access"
            description="Your account is not tied to one property."
          />
          <SettingRows
            rows={[
              { label: "Selected property", value: property.name },
              { label: "Current role", value: describeRoles(roles) },
              ...account.notes,
            ]}
          />
          <p className="mt-6 text-xs text-ink-muted">
            Property access and role changes are managed independently in Staff.
            Your personal information is shared across properties.
          </p>
          <SettingsLink href={`${base}/security`} className="mt-6">
            View security settings
          </SettingsLink>
        </SettingsCard>
      </div>

      <FormAlert error={save.error} className="mt-4" />

      {editing ? (
        <FormActions
          submitLabel="Save changes"
          onCancel={() => setDraft(null)}
          onSubmit={() => save.mutate()}
          pending={pending}
          disabled={!trimmed || trimmed === currentName}
        />
      ) : account.nameEditable ? (
        <div className="mt-8 flex justify-end">
          <button
            type="button"
            onClick={() => {
              save.reset();
              setDraft(currentName);
            }}
            className={cn(primaryButton, "h-10 min-w-[140px] px-5 text-[13px]")}
          >
            Edit profile
          </button>
        </div>
      ) : null}
    </SettingsPage>
  );
}
