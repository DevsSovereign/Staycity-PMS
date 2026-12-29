"use client";

import { useQuery } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { helpApi, helpKeys, supportApi, supportKeys } from "@/lib/api/settings";
import {
  QueryState,
  SettingsCard,
  SettingsLink,
} from "../settings/settings-parts";
import { useSupportChat } from "@/components/support-chat/support-chat-provider";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";
import {
  CardHeader,
  HelpPage,
  HelpSearch,
  LinkTile,
  RequestsTable,
  topicIcon,
  useHelpBase,
} from "./help-parts";

const closedStatuses = new Set(["Resolved", "Closed"]);
const caseQuery = { page: 1, pageSize: 20 };

export function HelpOverview() {
  const { propertyId } = useWorkspace();
  const base = useHelpBase();
  const chat = useSupportChat();
  const casesQuery = useQuery({
    queryKey: supportKeys.cases(propertyId, caseQuery),
    queryFn: () => supportApi.cases(propertyId, caseQuery),
  });
  const categoriesQuery = useQuery({
    queryKey: helpKeys.categories(propertyId),
    queryFn: () => helpApi.categories(propertyId),
  });
  const requests = (casesQuery.data?.items ?? [])
    .filter((request) => !closedStatuses.has(request.status))
    .slice(0, 2);
  const categories = categoriesQuery.data;

  return (
    <HelpPage
      title="Help & Support"
      description="Find guidance, contact StayCity and follow your open requests."
      tab="overview"
    >
      <HelpSearch hero />

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <SettingsCard className="flex min-h-[120px] flex-col">
          <CardHeader
            title="Help Centre"
            description="Browse PMS guides and answers relevant to your role."
          />
          <SettingsLink href={`${base}/centre`} className="mt-auto pt-5">
            Explore articles
          </SettingsLink>
        </SettingsCard>
        <SettingsCard className="flex min-h-[120px] flex-col">
          <CardHeader
            title="Contact Support"
            description="Chat with StayCity now, or send a request about a platform or booking issue."
          />
          <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-5">
            <button
              type="button"
              onClick={chat.open}
              className={cn(
                "rounded text-xs font-semibold text-brand-600 hover:text-brand-700",
                focusRing,
              )}
            >
              Chat with us
            </button>
            <SettingsLink href={`${base}/contact`}>
              Create a support request
            </SettingsLink>
          </div>
        </SettingsCard>
      </div>

      <SettingsCard className="mt-3">
        <CardHeader
          title="Support requests"
          description="Recent requests you are authorised to view."
          action={
            <SettingsLink href={`${base}/requests`}>View all</SettingsLink>
          }
        />
        {!casesQuery.data ? (
          <QueryState query={casesQuery} />
        ) : !casesQuery.data.available ? (
          <p className="mt-4 rounded-lg bg-[#f2f4f7] px-4 py-6 text-center text-[13px] text-ink-muted">
            {casesQuery.data.message}
          </p>
        ) : requests.length ? (
          <RequestsTable requests={requests} />
        ) : (
          <p className="mt-4 rounded-lg bg-[#f2f4f7] px-4 py-6 text-center text-[13px] text-ink-muted">
            You have no open support requests.
          </p>
        )}
      </SettingsCard>

      <SettingsCard className="mt-3">
        <CardHeader
          title="Browse topics"
          description="Go to the relevant PMS module guidance."
          action={
            <SettingsLink href={`${base}/centre`}>
              View Help Centre
            </SettingsLink>
          }
        />
        {!categories ? (
          <QueryState query={categoriesQuery} />
        ) : !categories.available ? (
          <p className="mt-4 rounded-lg bg-[#f2f4f7] px-4 py-6 text-center text-[13px] text-ink-muted">
            {categories.message ?? "The Help Centre is unavailable."}
          </p>
        ) : categories.items.length ? (
          <ul className="mt-3 grid gap-2 md:grid-cols-2">
            {categories.items.slice(0, 4).map((topic) => (
              <li key={topic.key}>
                <LinkTile
                  href={`${base}/centre?topic=${encodeURIComponent(topic.key)}`}
                  icon={topicIcon(topic.key)}
                  title={topic.title}
                  description={topic.description}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 rounded-lg bg-[#f2f4f7] px-4 py-6 text-center text-[13px] text-ink-muted">
            No help topics have been published yet.
          </p>
        )}
      </SettingsCard>
    </HelpPage>
  );
}
