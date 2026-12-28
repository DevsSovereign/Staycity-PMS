import { Suspense } from "react";
import type { Metadata } from "next";
import { IssuesView } from "@/components/finance/issues-view";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "Finance · Financial issues",
};

export default function FinanceIssuesPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <IssuesView />
    </Suspense>
  );
}
