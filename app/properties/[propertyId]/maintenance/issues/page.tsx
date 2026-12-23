import { Suspense } from "react";
import type { Metadata } from "next";
import { IssuesView } from "@/components/maintenance/issues/issues-view";
import { PageSpinner } from "@/components/ui/page-spinner";
import {
  emptyIssueFilters,
  issueFilterGroups,
  type IssueFilters,
} from "@/lib/maintenance/model";

type Props = PageProps<"/properties/[propertyId]/maintenance/issues">;

export const metadata: Metadata = {
  title: "All Issues",
};

export default function MaintenanceIssuesPage({ searchParams }: Props) {
  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      <Suspense fallback={<PageSpinner />}>
        <PropertyIssues searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function PropertyIssues({ searchParams }: Pick<Props, "searchParams">) {
  const query = await searchParams;
  const filters: IssueFilters = { ...emptyIssueFilters };
  for (const group of issueFilterGroups([])) {
    const value = query[group.key];
    if (
      typeof value === "string" &&
      (group.key === "technician" ||
        group.options.some((option) => option.value === value))
    ) {
      filters[group.key] = value;
    }
  }
  if (typeof query.blockId === "string" && query.blockId) {
    filters.blockId = query.blockId;
  }

  return <IssuesView key={JSON.stringify(filters)} initialFilters={filters} />;
}
