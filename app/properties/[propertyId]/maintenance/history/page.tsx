import { Suspense } from "react";
import type { Metadata } from "next";
import { HistoryView } from "@/components/maintenance/history/history-view";
import { PageSpinner } from "@/components/ui/page-spinner";
import { buildIssueDetail } from "@/lib/data/issue-details";
import { getTechnicianRecords } from "@/lib/data/maintenance-history";
import {
  getMaintenanceIssues,
  getTechnicians,
} from "@/lib/data/maintenance-issues";

type Props = PageProps<"/properties/[propertyId]/maintenance/history">;

export const metadata: Metadata = {
  title: "Maintenance History",
};

export default function MaintenanceHistoryPage({ params }: Props) {
  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      <Suspense fallback={<PageSpinner />}>
        <PropertyHistory params={params} />
      </Suspense>
    </div>
  );
}

async function PropertyHistory({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;

  return (
    <HistoryView
      propertyId={propertyId}
      details={getMaintenanceIssues(propertyId).map(buildIssueDetail)}
      technicians={getTechnicians(propertyId)}
      records={getTechnicianRecords(propertyId)}
    />
  );
}
