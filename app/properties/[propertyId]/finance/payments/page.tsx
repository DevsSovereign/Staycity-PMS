import { Suspense } from "react";
import type { Metadata } from "next";
import { PaymentsView } from "@/components/finance/payments-view";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "Finance · Payments",
};

export default function FinancePaymentsPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <PaymentsView />
    </Suspense>
  );
}
