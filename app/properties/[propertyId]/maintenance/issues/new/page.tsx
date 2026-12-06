import { Suspense } from "react";
import type { Metadata } from "next";
import { ReportIssue } from "@/components/maintenance/report/report-issue";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getMaintenanceIssues } from "@/lib/data/maintenance-issues";
import { getRoomTypes } from "@/lib/data/room-types";

type Props = PageProps<"/properties/[propertyId]/maintenance/issues/new">;

export const metadata: Metadata = {
  title: "Report an issue",
};

export default function ReportIssuePage({ params }: Props) {
  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      <Suspense fallback={<PageSpinner />}>
        <PropertyReportIssue params={params} />
      </Suspense>
    </div>
  );
}

async function PropertyReportIssue({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;

  return (
    <ReportIssue
      propertyId={propertyId}
      roomTypes={getRoomTypes(propertyId)}
      issues={getMaintenanceIssues(propertyId)}
    />
  );
}
