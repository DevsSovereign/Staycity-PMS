import { Suspense } from "react";
import type { Metadata } from "next";
import { PaymentsView } from "@/components/finance/payments-view";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = {
  params: Promise<{ propertyId: string }>;
  searchParams: Promise<{ correct?: string; payment?: string }>;
};

export const metadata: Metadata = {
  title: "Finance · Payments",
};

export default function FinancePaymentsPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: Props) {
  const { propertyId } = await params;
  const { correct, payment } = await searchParams;
  return (
    <PaymentsView
      propertyId={propertyId}
      initialCorrectId={correct ?? null}
      initialPaymentId={payment ?? null}
    />
  );
}
