import { Suspense } from "react";
import type { Metadata } from "next";
import { TeamView } from "@/components/maintenance/team/team-view";
import { PageSpinner } from "@/components/ui/page-spinner";
import {
  getMaintenanceIssues,
  getTechnicians,
} from "@/lib/data/maintenance-issues";

type Props = PageProps<"/properties/[propertyId]/maintenance/team">;

export const metadata: Metadata = {
  title: "Maintenance team",
};

export default function MaintenanceTeamPage({ params }: Props) {
  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      <Suspense fallback={<PageSpinner />}>
        <PropertyTeam params={params} />
      </Suspense>
    </div>
  );
}

async function PropertyTeam({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;

  return (
    <TeamView
      propertyId={propertyId}
      technicians={getTechnicians(propertyId)}
      issues={getMaintenanceIssues(propertyId)}
    />
  );
}
