import { Suspense } from "react";
import type { Metadata } from "next";
import { IssueDetailsView } from "@/components/maintenance/details/issue-details-view";
import { PageSpinner } from "@/components/ui/page-spinner";
import { buildIssueDetail } from "@/lib/data/issue-details";
import {
  getMaintenanceIssues,
  getTechnicians,
} from "@/lib/data/maintenance-issues";

type Props =
  PageProps<"/properties/[propertyId]/maintenance/issues/[reference]">;

export const metadata: Metadata = {
  title: "Issue details",
};

export default function IssueDetailsPage({ params }: Props) {
  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      <Suspense fallback={<PageSpinner />}>
        <PropertyIssueDetails params={params} />
      </Suspense>
    </div>
  );
}

async function PropertyIssueDetails({ params }: { params: Props["params"] }) {
  const { propertyId, reference } = await params;
  const issues = getMaintenanceIssues(propertyId);
  const issue = issues.find(
    (item) => item.reference.toLowerCase() === reference.toLowerCase(),
  );

  return (
    <IssueDetailsView
      key={reference}
      propertyId={propertyId}
      reference={reference}
      base={issue ? buildIssueDetail(issue) : null}
      technicians={getTechnicians(propertyId)}
      issues={issues}
    />
  );
}
