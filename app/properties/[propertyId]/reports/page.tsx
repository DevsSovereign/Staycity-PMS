import { Suspense } from "react";
import type { Metadata } from "next";
import { ReportsOverview } from "@/components/reports/reports-overview";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "Reports",
};

export default function ReportsPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <ReportsOverview />
    </Suspense>
  );
}
