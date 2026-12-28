import { Suspense } from "react";
import type { Metadata } from "next";
import { OutstandingBalances } from "@/components/finance/outstanding-balances";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "Finance · Outstanding balances",
};

export default function FinanceOutstandingPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <OutstandingBalances />
    </Suspense>
  );
}
