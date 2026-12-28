import { Suspense } from "react";
import type { Metadata } from "next";
import { FinanceOverview } from "@/components/finance/finance-overview";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "Finance · Overview",
};

export default function FinancePage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <FinanceOverview />
    </Suspense>
  );
}
