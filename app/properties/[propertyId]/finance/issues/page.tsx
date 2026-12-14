import { Suspense } from "react";
import type { Metadata } from "next";
import { IssuesView } from "@/components/finance/issues-view";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = {
  params: Promise<{ propertyId: string }>;
  searchParams: Promise<{ issue?: string }>;
};

export const metadata: Metadata = {
  title: "Finance · Financial issues",
};

export default function FinanceIssuesPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: Props) {
  const { propertyId } = await params;
  const { issue } = await searchParams;
  return <IssuesView propertyId={propertyId} initialIssueId={issue ?? null} />;
}
