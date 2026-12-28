import { Suspense } from "react";
import type { Metadata } from "next";
import { PayoutsView } from "@/components/finance/payouts-view";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "Finance · Payouts",
};

export default function FinancePayoutsPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <PayoutsView />
    </Suspense>
  );
}
