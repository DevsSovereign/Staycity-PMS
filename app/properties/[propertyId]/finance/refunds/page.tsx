import { Suspense } from "react";
import type { Metadata } from "next";
import { RefundsView } from "@/components/finance/refunds-view";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = {
  params: Promise<{ propertyId: string }>;
};

export const metadata: Metadata = {
  title: "Finance · Refunds",
};

export default function FinanceRefundsPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: Props) {
  const { propertyId } = await params;
  return <RefundsView propertyId={propertyId} />;
}
