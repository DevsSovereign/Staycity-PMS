import { Suspense } from "react";
import type { Metadata } from "next";
import { PayoutsView } from "@/components/finance/payouts-view";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = {
  params: Promise<{ propertyId: string }>;
};

export const metadata: Metadata = {
  title: "Finance · Payouts",
};

export default function FinancePayoutsPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: Props) {
  const { propertyId } = await params;
  return <PayoutsView propertyId={propertyId} />;
}
