"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Checkbox } from "@/components/ui/checkbox";
import {
  saveNotificationPreferences,
  useAccount,
  type NotificationCategory,
  type NotificationPreferences as Preferences,
} from "@/lib/settings/settings-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import {
  CardHeading,
  FormActions,
  Notice,
  Pill,
  SettingsCard,
  SettingsPage,
} from "./settings-parts";

const categories: {
  key: NotificationCategory;
  title: string;
  description: string;
}[] = [
  {
    key: "reservations",
    title: "Reservation updates",
    description: "Routine booking changes",
  },
  {
    key: "housekeeping",
    title: "Housekeeping updates",
    description: "Routine task completion",
  },
  {
    key: "maintenance",
    title: "Maintenance updates",
    description: "Non-actionable status changes",
  },
  {
    key: "property",
    title: "Property updates",
    description: "General configuration updates",
  },
];

const channels = [
  { key: "inApp", label: "In-app" },
  { key: "email", label: "Email" },
] as const;

export function NotificationPreferences({
  propertyId,
}: {
  propertyId: string;
}) {
  const router = useRouter();
  const saved = useAccount().notifications;
  const [draft, setDraft] = useState<Preferences>(saved);
  const [pending, startTransition] = useTransition();
  const changed = JSON.stringify(draft) !== JSON.stringify(saved);

  const toggle = (category: NotificationCategory, channel: "inApp" | "email") =>
    setDraft((current) => ({
      ...current,
      [category]: {
        ...current[category],
        [channel]: !current[category][channel],
      },
    }));

  const save = () =>
    startTransition(async () => {
      await wait(900);
      saveNotificationPreferences(draft);
      toast({
        title: "Notification preferences saved",
        description: "Optional updates will use the channels you selected.",
      });
    });

  return (
    <SettingsPage
      propertyId={propertyId}
      crumb="Notification preferences"
      title="Notification preferences"
      description="Choose which optional updates you receive. Changes affect your account, not your team."
    >
      <SettingsCard className="mt-4">
        <CardHeading
          title="Required notifications"
          description="Important account security and assigned actionable notifications remain enabled under platform policy."
        />
        <p className="mt-3 flex flex-wrap items-center gap-3 text-xs text-ink-muted">
          <Pill tone="gray">Always enabled</Pill>
          Required notifications cannot be disabled here.
        </p>
      </SettingsCard>

      <SettingsCard className="mt-3">
        <CardHeading
          title="Optional notifications"
          description="Select the channels you prefer for routine updates."
        />
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-[13px]">
            <thead>
              <tr className="bg-[#f2f4f7] text-xs text-ink-muted">
                <th scope="col" className="rounded-l-lg px-3 py-3 font-medium">
                  Notification category
                </th>
                {channels.map((channel, index) => (
                  <th
                    key={channel.key}
                    scope="col"
                    className={cn(
                      "w-[22%] px-3 py-3 text-center font-medium",
                      index === channels.length - 1 && "rounded-r-lg",
                    )}
                  >
                    {channel.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => (
                <tr key={category.key} className="border-b border-line">
                  <th scope="row" className="px-3 py-3 font-normal">
                    <span className="block font-semibold text-ink">
                      {category.title}
                    </span>
                    <span className="mt-0.5 block text-xs text-ink-muted">
                      {category.description}
                    </span>
                  </th>
                  {channels.map((channel) => (
                    <td key={channel.key} className="px-3 py-3 text-center">
                      <Checkbox
                        checked={draft[category.key][channel.key]}
                        disabled={pending}
                        onChange={() => toggle(category.key, channel.key)}
                        aria-label={`${category.title}: ${channel.label}`}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SettingsCard>

      <Notice title="Preferences are personal" className="mt-4">
        You cannot suppress another staff member’s messages or disable mandatory
        alerts. Property relevance and recipient permissions still apply.
      </Notice>

      <FormActions
        submitLabel="Save changes"
        onCancel={() => router.push(`/properties/${propertyId}/settings`)}
        onSubmit={save}
        pending={pending}
        disabled={!changed}
      />
    </SettingsPage>
  );
}
