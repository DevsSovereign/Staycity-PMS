import { Suspense } from "react";
import type { Metadata } from "next";
import { IssueDetailsView } from "@/components/maintenance/details/issue-details-view";
import { PageSpinner } from "@/components/ui/page-spinner";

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
  const { reference } = await params;
  return <IssueDetailsView key={reference} issueId={reference} />;
}
