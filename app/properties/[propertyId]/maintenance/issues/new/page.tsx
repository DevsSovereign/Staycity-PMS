import { Suspense } from "react";
import type { Metadata } from "next";
import { ReportIssue } from "@/components/maintenance/report/report-issue";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "Report an issue",
};

export default function ReportIssuePage() {
  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      <Suspense fallback={<PageSpinner />}>
        <ReportIssue />
      </Suspense>
    </div>
  );
}
