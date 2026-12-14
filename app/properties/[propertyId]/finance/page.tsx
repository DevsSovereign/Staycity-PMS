import { Suspense } from "react";
import type { Metadata } from "next";
import { FinanceOverview } from "@/components/finance/finance-overview";
import { PageSpinner } from "@/components/ui/page-spinner";
import { normalizeFinanceOverviewView } from "@/lib/data/finance";

type Props = {
  params: Promise<{ propertyId: string }>;
  searchParams: Promise<{ view?: string }>;
};

export const metadata: Metadata = {
  title: "Finance · Overview",
};

export default function FinancePage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <FinancePageContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function FinancePageContent({ params, searchParams }: Props) {
  const { propertyId } = await params;
  const { view } = await searchParams;

  return (
    <FinanceOverview
      propertyId={propertyId}
      view={normalizeFinanceOverviewView(view)}
    />
  );
}
