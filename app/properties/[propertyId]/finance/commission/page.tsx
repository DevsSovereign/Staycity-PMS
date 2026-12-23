import { Suspense } from "react";
import type { Metadata } from "next";
import { CommissionView } from "@/components/finance/commission-view";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "Finance · Commission",
};

export default function FinanceCommissionPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <CommissionView />
    </Suspense>
  );
}
