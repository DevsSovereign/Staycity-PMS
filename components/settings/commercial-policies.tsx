"use client";

import Link from "next/link";
import {
  ChevronRight,
  Clock,
  Percent,
  ReceiptText,
  type LucideIcon,
} from "lucide-react";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { humanize } from "@/lib/api/labels";
import { displayValue, listOf, text } from "@/lib/api/settings";
import { requiredPermissions } from "@/lib/navigation/route-access";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";
import {
  CardHeading,
  QueryState,
  SettingRows,
  SettingsCard,
  SettingsLink,
  SettingsPage,
} from "./settings-parts";
import { usePropertySettings } from "./stay-policies";
const workflows: {
  href: string;
  title: string;
  description: string;
  icon: LucideIcon;
}[] = [
  {
    href: "rooms/rates",
    title: "Rates and restrictions",
    description: "Rates, booking window and minimum stay.",
    icon: Percent,
  },
  {
    href: "rooms/charges",
    title: "Guest charges",
    description: "Applicable validated property charges.",
    icon: ReceiptText,
  },
  {
    href: "reservations",
    title: "Direct reservation terms",
    description: "Agreed payment and cancellation terms.",
    icon: Clock,
  },
];

type Section = {
  key: string;
  title: string;
  description: string | null;
  rows: { label: string; value: string }[];
  note: string | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function sectionRows(value: unknown): { label: string; value: string }[] {
  const items = listOf(value, "rules", "items", "terms", "rows");
  if (items.length) {
    return items.map((item) => ({
      label: text(item, "label", "title", "name", "window") ?? "",
      value: displayValue(item.value ?? item.description ?? item.outcome),
    }));
  }
  if (isRecord(value)) {
    return Object.entries(value)
      .filter(
        ([key]) =>
          !["title", "label", "description", "note", "managedBy"].includes(key),
      )
      .map(([key, item]) => ({
        label: humanize(key),
        value: displayValue(item),
      }));
  }
  return [];
}

function toSections(commercial: unknown): Section[] {
  if (!isRecord(commercial)) return [];
  return Object.entries(commercial).map(([key, value]) => ({
    key,
    title: text(value, "title", "label") ?? humanize(key),
    description: text(value, "description", "managedBy"),
    rows:
      isRecord(value) || Array.isArray(value)
        ? sectionRows(value)
        : [{ label: humanize(key), value: displayValue(value) }],
    note: text(value, "note"),
  }));
}

export function CommercialPolicies() {
  const { routeKey, can } = useWorkspace();
  const settingsQuery = usePropertySettings();
  const sections = settingsQuery.data
    ? toSections(settingsQuery.data.commercial)
    : [];

  return (
    <SettingsPage
      crumb="Commercial policies"
      title="Commercial policies"
      description="View applicable platform terms and open the existing commercial workflows."
    >
      {!settingsQuery.data ? (
        <QueryState query={settingsQuery} />
      ) : sections.length ? (
        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          {sections.map((section) => (
            <SettingsCard key={section.key}>
              <CardHeading
                title={section.title}
                description={section.description ?? undefined}
              />
              <SettingRows rows={section.rows} />
              {section.note ? (
                <p className="mt-4 text-xs text-ink-muted">{section.note}</p>
              ) : null}
            </SettingsCard>
          ))}
        </div>
      ) : (
        <SettingsCard className="mt-4">
          <CardHeading
            title="Marketplace booking policies"
            description="No commercial policies are recorded for this property."
          />
        </SettingsCard>
      )}
      {can("finance.read") ? (
        <SettingsLink href={`/properties/${routeKey}/finance`} className="mt-4">
          View Finance
        </SettingsLink>
      ) : null}

      <SettingsCard className="mt-3">
        <CardHeading
          title="Manage property commercial settings"
          description="Use the existing owning workflows. No second price or fee calculator."
        />
        <ul className="mt-3 flex flex-col gap-1.5">
          {workflows
            .filter((item) => requiredPermissions(item.href).every(can))
            .map((item) => (
              <li key={item.title}>
                <Link
                  href={`/properties/${routeKey}/${item.href}`}
                  className={cn(
                    "flex items-center gap-3 rounded-lg bg-[#f0f3f7] px-3 py-2 transition-colors hover:bg-brand-50",
                    focusRing,
                  )}
                >
                  <item.icon
                    className="size-5 shrink-0 text-brand-500"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold text-ink">
                      {item.title}
                    </span>
                    <span className="block text-xs text-ink-muted">
                      {item.description}
                    </span>
                  </span>
                  <ChevronRight
                    className="size-4 shrink-0 text-brand-600"
                    strokeWidth={2.25}
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
        </ul>
      </SettingsCard>
    </SettingsPage>
  );
}
