"use client";

import { useSearchParams } from "next/navigation";
import { dateTimeLabel } from "@/lib/settings/format";
import { useChangeHistory } from "@/lib/settings/settings-store";
import {
  CardHeading,
  Notice,
  SettingsCard,
  SettingsPage,
} from "./settings-parts";

const sources = {
  profile: {
    title: "Property profile",
    description:
      "Manage the current property profile and authorised contact details.",
  },
  "stay-policies": {
    title: "Stay policies",
    description: "Manage the property’s current stay rules.",
  },
};

const headings = [
  "Change",
  "Previous value",
  "New value",
  "Effective",
  "Changed by",
];

export function ChangeHistory({ propertyId }: { propertyId: string }) {
  const records = useChangeHistory(propertyId);
  const from = useSearchParams().get("from");
  const source =
    from === "profile" ? sources.profile : sources["stay-policies"];

  return (
    <SettingsPage
      propertyId={propertyId}
      crumb={source.title}
      title={source.title}
      description={source.description}
    >
      <SettingsCard className="mt-4">
        <CardHeading
          title="Recent settings changes"
          description="View changes made to the current property configuration."
        />
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-[13px]">
            <thead>
              <tr className="bg-[#f2f4f7] text-xs text-ink-muted">
                {headings.map((heading, index) => (
                  <th
                    key={heading}
                    scope="col"
                    className={
                      index === 0
                        ? "rounded-l-lg px-3 py-3 font-medium"
                        : index === headings.length - 1
                          ? "rounded-r-lg px-3 py-3 font-medium"
                          : "px-3 py-3 font-medium"
                    }
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {records.map((record) => (
                <tr key={record.id} className="border-b border-line">
                  <th scope="row" className="px-3 py-3.5 font-normal">
                    <span className="block font-semibold text-ink">
                      {record.setting}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-ink-muted">
                      {record.kind}
                    </span>
                  </th>
                  <td className="max-w-[220px] px-3 py-3.5 text-ink">
                    {record.before}
                  </td>
                  <td className="max-w-[220px] px-3 py-3.5 text-ink">
                    {record.after}
                  </td>
                  <td className="px-3 py-3.5 whitespace-nowrap text-ink">
                    {dateTimeLabel(record.at, false)}
                  </td>
                  <td className="px-3 py-3.5 whitespace-nowrap text-ink">
                    {record.by}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Notice title="History is read-only" className="mt-4 mb-6">
          Changes are attributable and retained. Use the current settings form
          to make an authorised new edit; do not rewrite previous records.
        </Notice>
      </SettingsCard>
    </SettingsPage>
  );
}
