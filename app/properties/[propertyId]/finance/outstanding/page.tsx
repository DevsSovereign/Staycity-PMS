import { Suspense } from "react";
import type { Metadata } from "next";
import { OutstandingBalances } from "@/components/finance/outstanding-balances";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = {
  params: Promise<{ propertyId: string }>;
};

export const metadata: Metadata = {
  title: "Finance · Outstanding balances",
};

export default function FinanceOutstandingPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: Props) {
  const { propertyId } = await params;
  return <OutstandingBalances propertyId={propertyId} />;
}
