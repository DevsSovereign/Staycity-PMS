"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Checkbox } from "@/components/ui/checkbox";
import { FormAlert } from "@/components/ui/form-alert";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { humanize } from "@/lib/api/labels";
import { notificationKeys, notificationsApi } from "@/lib/api/notifications";
import {
  settingsApi,
  settingsKeys,
  type NotificationPreference,
  type NotificationPreferenceRow,
} from "@/lib/api/settings";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import {
  CardHeading,
  FormActions,
  Notice,
  Pill,
  QueryState,
  SettingsCard,
  SettingsPage,
  useSettingsBase,
} from "./settings-parts";

const channels = [
  { key: "IN_APP", label: "In-app" },
  { key: "EMAIL", label: "Email" },
] as const;

type Category = {
  key: string;
  title: string;
  description: string | null;
  mandatory: boolean;
};

const cellKey = (category: string, channel: string) => `${category}|${channel}`;

function categoriesOf(
  rows: NotificationPreferenceRow[],
  mandatoryCategories: string[],
) {
  const categories: Category[] = [];
  for (const row of rows) {
    const mandatory =
      row.mandatory || mandatoryCategories.includes(row.category);
    const existing = categories.find((item) => item.key === row.category);
    if (existing) {
      existing.mandatory ||= mandatory;
      continue;
    }
    categories.push({
      key: row.category,
      title: row.label ?? humanize(row.category),
      description: row.description,
      mandatory,
    });
  }
  for (const key of mandatoryCategories) {
    if (categories.some((item) => item.key === key)) continue;
    categories.push({
      key,
      title: humanize(key),
      description: null,
      mandatory: true,
    });
  }
  return categories;
}

export function NotificationPreferences() {
  const { propertyId } = useWorkspace();
  const preferencesQuery = useQuery({
    queryKey: settingsKeys.notifications(propertyId),
    queryFn: () => settingsApi.notificationPreferences(propertyId),
  });
  const inboxQuery = useQuery({
    queryKey: notificationKeys.unread(propertyId),
    queryFn: () =>
      notificationsApi.list(propertyId, { unreadOnly: true, pageSize: 1 }),
  });

  if (!preferencesQuery.data) {
    return (
      <SettingsPage
        crumb="Notification preferences"
        title="Notification preferences"
        description="Choose which optional updates you receive. Changes affect your account, not your team."
      >
        <QueryState query={preferencesQuery} />
      </SettingsPage>
    );
  }
  return (
    <PreferencesForm
      rows={preferencesQuery.data}
      mandatoryCategories={inboxQuery.data?.mandatoryCategories ?? []}
    />
  );
}

function PreferencesForm({
  rows,
  mandatoryCategories,
}: {
  rows: NotificationPreferenceRow[];
  mandatoryCategories: string[];
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { propertyId } = useWorkspace();
  const base = useSettingsBase();
  const saved = new Map(
    rows.map((row) => [cellKey(row.category, row.channel), row]),
  );
  const [draft, setDraft] = useState(
    () =>
      new Map(
        rows.map((row) => [cellKey(row.category, row.channel), row.enabled]),
      ),
  );
  const categories = categoriesOf(rows, mandatoryCategories);
  const mandatoryKeys = new Set(
    categories.filter((category) => category.mandatory).map((c) => c.key),
  );
  const required = categories.filter((category) => category.mandatory);
  const optional = categories.filter((category) => !category.mandatory);

  const changed: NotificationPreference[] = [...draft.entries()]
    .filter(
      ([key, enabled]) =>
        saved.get(key)?.enabled !== enabled &&
        !mandatoryKeys.has(saved.get(key)?.category ?? ""),
    )
    .map(([key, enabled]) => {
      const row = saved.get(key)!;
      return { category: row.category, channel: row.channel, enabled };
    });

  const save = useMutation({
    mutationFn: () =>
      settingsApi.updateNotificationPreferences(propertyId, changed),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: settingsKeys.notifications(propertyId),
      });
      toast({
        title: "Notification preferences saved",
        description: "Optional updates will use the channels you selected.",
      });
    },
  });

  const toggle = (key: string) =>
    setDraft((current) => new Map(current).set(key, !current.get(key)));

  return (
    <SettingsPage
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
          {required.length
            ? required.map((category) => category.title).join(", ")
            : "Required notifications cannot be disabled here."}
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
              {optional.map((category) => (
                <tr key={category.key} className="border-b border-line">
                  <th scope="row" className="px-3 py-3 font-normal">
                    <span className="block font-semibold text-ink">
                      {category.title}
                    </span>
                    {category.description ? (
                      <span className="mt-0.5 block text-xs text-ink-muted">
                        {category.description}
                      </span>
                    ) : null}
                  </th>
                  {channels.map((channel) => {
                    const key = cellKey(category.key, channel.key);
                    return (
                      <td key={channel.key} className="px-3 py-3 text-center">
                        {draft.has(key) ? (
                          <Checkbox
                            checked={draft.get(key) ?? false}
                            disabled={save.isPending}
                            onChange={() => toggle(key)}
                            aria-label={`${category.title}: ${channel.label}`}
                          />
                        ) : (
                          <span className="text-ink-muted">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
              {optional.length === 0 ? (
                <tr>
                  <td
                    colSpan={channels.length + 1}
                    className="px-3 py-8 text-center text-xs text-ink-muted"
                  >
                    There are no optional notifications to configure.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </SettingsCard>

      <Notice title="Preferences are personal" className="mt-4">
        You cannot suppress another staff member’s messages or disable mandatory
        alerts. Property relevance and recipient permissions still apply.
      </Notice>

      <FormAlert error={save.error} className="mt-4" />

      <FormActions
        submitLabel="Save changes"
        onCancel={() => router.push(base)}
        onSubmit={() => save.mutate()}
        pending={save.isPending}
        disabled={changed.length === 0}
      />
    </SettingsPage>
  );
}
