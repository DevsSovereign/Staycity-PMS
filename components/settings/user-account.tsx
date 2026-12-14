"use client";

import { useState, useTransition } from "react";
import { Avatar } from "@/components/ui/avatar";
import type { Property } from "@/lib/data/properties";
import { updateAccountName, useAccount } from "@/lib/settings/settings-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import { primaryButton } from "../rooms/room-parts";
import {
  CardHeading,
  FormActions,
  SettingRows,
  SettingsCard,
  SettingsLink,
  SettingsPage,
  fieldInput,
  fieldLabel,
} from "./settings-parts";

export function UserAccount({ property }: { property: Property }) {
  const account = useAccount();
  const [draft, setDraft] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const editing = draft !== null;
  const name = draft ?? account.name;
  const trimmed = name.trim();

  const save = () =>
    startTransition(async () => {
      await wait(900);
      updateAccountName(trimmed);
      setDraft(null);
      toast({
        title: "Changes saved",
        description: "Your personal information has been updated.",
      });
    });

  return (
    <SettingsPage
      propertyId={property.id}
      crumb="My account"
      title="My account"
      description="Manage the personal identity used across your assigned properties."
    >
      <SettingsCard className="mt-4 flex items-center gap-4">
        <Avatar name={account.name} className="size-14 text-lg" />
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-ink">{account.name}</h2>
          <p className="mt-0.5 text-[13px] text-ink-muted">{account.email}</p>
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
            </label>
            <label className="block">
              <span className={fieldLabel}>Sign-in email</span>
              <input
                type="email"
                value={account.email}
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
              { label: "Current role", value: property.role },
            ]}
          />
          <p className="mt-6 text-xs text-ink-muted">
            Property access and role changes are managed independently in Staff.
            Your personal information is shared across properties.
          </p>
          <SettingsLink
            href={`/properties/${property.id}/settings/security`}
            className="mt-6"
          >
            View security settings
          </SettingsLink>
        </SettingsCard>
      </div>

      {editing ? (
        <FormActions
          submitLabel="Save changes"
          onCancel={() => setDraft(null)}
          onSubmit={save}
          pending={pending}
          disabled={!trimmed || trimmed === account.name}
        />
      ) : (
        <div className="mt-8 flex justify-end">
          <button
            type="button"
            onClick={() => setDraft(account.name)}
            className={cn(primaryButton, "h-10 min-w-[140px] px-5 text-[13px]")}
          >
            Edit profile
          </button>
        </div>
      )}
    </SettingsPage>
  );
}
