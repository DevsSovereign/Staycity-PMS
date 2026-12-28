import { Suspense } from "react";
import type { Metadata } from "next";
import { RefundsView } from "@/components/finance/refunds-view";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "Finance · Refunds",
};

export default function FinanceRefundsPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <RefundsView />
    </Suspense>
  );
}
