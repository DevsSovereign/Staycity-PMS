"use client";

import {
  featuredTopicIds,
  getTopic,
  type HelpTopic,
} from "@/lib/help/help-content";
import { sortByUpdate, useSupportRequests } from "@/lib/help/support-store";
import { useAccount } from "@/lib/settings/settings-store";
import { SettingsCard, SettingsLink } from "../settings/settings-parts";
import {
  CardHeader,
  HelpPage,
  HelpSearch,
  LinkTile,
  RequestsTable,
  helpBase,
  topicIcons,
} from "./help-parts";

export function HelpOverview({
  propertyId,
  manager,
}: {
  propertyId: string;
  manager: boolean;
}) {
  const base = helpBase(propertyId);
  const { name } = useAccount();
  const requests = sortByUpdate(useSupportRequests())
    .filter(
      (request) =>
        request.scope === "Property" &&
        request.propertyId === propertyId &&
        (manager || request.submittedBy === name) &&
        request.status !== "Resolved" &&
        request.status !== "Closed",
    )
    .slice(0, 2);
  const topics = featuredTopicIds
    .map((id) => getTopic(id))
    .filter((topic): topic is HelpTopic => topic !== null);

  return (
    <HelpPage
      propertyId={propertyId}
      title="Help & Support"
      description="Find guidance, contact StayCity and follow your open requests."
      tab="overview"
    >
      <HelpSearch propertyId={propertyId} hero />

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
            description="Get help with a StayCity platform or booking issue."
          />
          <SettingsLink href={`${base}/contact`} className="mt-auto pt-5">
            Create a support request
          </SettingsLink>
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
        {requests.length ? (
          <RequestsTable propertyId={propertyId} requests={requests} />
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
        <ul className="mt-3 grid gap-2 md:grid-cols-2">
          {topics.map((topic) => (
            <li key={topic.id}>
              <LinkTile
                href={`${base}/centre?topic=${topic.id}`}
                icon={topicIcons[topic.id]}
                title={topic.label}
                description={topic.description}
              />
            </li>
          ))}
        </ul>
      </SettingsCard>
    </HelpPage>
  );
}
