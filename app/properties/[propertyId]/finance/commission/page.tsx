import { Suspense } from "react";
import type { Metadata } from "next";
import { CommissionView } from "@/components/finance/commission-view";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = {
  params: Promise<{ propertyId: string }>;
};

export const metadata: Metadata = {
  title: "Finance · Commission",
};

export default function FinanceCommissionPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: Props) {
  const { propertyId } = await params;
  return <CommissionView propertyId={propertyId} />;
}
