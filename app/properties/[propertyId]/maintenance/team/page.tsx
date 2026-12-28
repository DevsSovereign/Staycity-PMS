import { Suspense } from "react";
import type { Metadata } from "next";
import { TeamView } from "@/components/maintenance/team/team-view";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "Maintenance team",
};

export default function MaintenanceTeamPage() {
  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      <Suspense fallback={<PageSpinner />}>
        <TeamView />
      </Suspense>
    </div>
  );
}
