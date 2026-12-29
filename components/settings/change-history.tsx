"use client";

import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Paged } from "@/components/ui/paged";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { humanize } from "@/lib/api/labels";
import { settingsApi, settingsKeys } from "@/lib/api/settings";
import { dateTimeLabel } from "@/lib/settings/format";
import {
  CardHeading,
  Notice,
  QueryState,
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

export function ChangeHistory() {
  const { propertyId } = useWorkspace();
  const from = useSearchParams().get("from");
  const source =
    from === "profile" ? sources.profile : sources["stay-policies"];
  const area = from === "profile" ? "PROPERTY_PROFILE" : undefined;
  const historyQuery = useQuery({
    queryKey: settingsKeys.history(propertyId, area),
    queryFn: () => settingsApi.history(propertyId, area),
  });
  const records = historyQuery.data ?? [];

  return (
    <SettingsPage
      crumb={source.title}
      title={source.title}
      description={source.description}
    >
      <SettingsCard className="mt-4">
        <CardHeading
          title="Recent settings changes"
          description="View changes made to the current property configuration."
        />
        {!historyQuery.data ? (
          <QueryState query={historyQuery} />
        ) : (
          <Paged rows={records}>
            {(pageRows) => (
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
                    {pageRows.map((record) => (
                      <tr key={record.id} className="border-b border-line">
                        <th scope="row" className="px-3 py-3.5 font-normal">
                          <span className="block font-semibold text-ink">
                            {record.setting}
                          </span>
                          {record.area ? (
                            <span className="mt-0.5 block text-[11px] text-ink-muted">
                              {humanize(record.area)}
                            </span>
                          ) : null}
                          {record.reason ? (
                            <span className="mt-0.5 block text-[11px] text-ink-muted">
                              {record.reason}
                            </span>
                          ) : null}
                        </th>
                        <td className="max-w-[220px] px-3 py-3.5 text-ink">
                          {record.before}
                        </td>
                        <td className="max-w-[220px] px-3 py-3.5 text-ink">
                          {record.after}
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap text-ink">
                          {record.at ? dateTimeLabel(record.at, false) : "—"}
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap text-ink">
                          {record.by ?? "—"}
                        </td>
                      </tr>
                    ))}
                    {records.length === 0 ? (
                      <tr>
                        <td
                          colSpan={headings.length}
                          className="px-3 py-10 text-center text-[13px] text-ink-muted"
                        >
                          No settings changes have been recorded yet.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            )}
          </Paged>
        )}
        <Notice title="History is read-only" className="mt-4 mb-6">
          Changes are attributable and retained. Use the current settings form
          to make an authorised new edit; do not rewrite previous records.
        </Notice>
      </SettingsCard>
    </SettingsPage>
  );
}
