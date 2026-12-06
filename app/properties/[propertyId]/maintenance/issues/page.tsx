import { Suspense } from "react";
import type { Metadata } from "next";
import { IssuesView } from "@/components/maintenance/issues/issues-view";
import { PageSpinner } from "@/components/ui/page-spinner";
import {
  emptyIssueFilters,
  getMaintenanceIssues,
  issueFilterGroups,
  type IssueFilters,
} from "@/lib/data/maintenance-issues";

type Props = PageProps<"/properties/[propertyId]/maintenance/issues">;

export const metadata: Metadata = {
  title: "All Issues",
};

export default function MaintenanceIssuesPage({ params, searchParams }: Props) {
  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      <Suspense fallback={<PageSpinner />}>
        <PropertyIssues params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function PropertyIssues({
  params,
  searchParams,
}: Pick<Props, "params" | "searchParams">) {
  const [{ propertyId }, query] = await Promise.all([params, searchParams]);
  const filters: IssueFilters = { ...emptyIssueFilters };
  for (const group of issueFilterGroups) {
    const value = query[group.key];
    if (
      typeof value === "string" &&
      group.options.some((option) => option.value === value)
    ) {
      filters[group.key] = value;
    }
  }

  return (
    <IssuesView
      key={JSON.stringify(filters)}
      propertyId={propertyId}
      issues={getMaintenanceIssues(propertyId)}
      initialFilters={filters}
    />
  );
}
