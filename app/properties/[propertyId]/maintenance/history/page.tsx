import { Suspense } from "react";
import type { Metadata } from "next";
import { HistoryView } from "@/components/maintenance/history/history-view";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "Maintenance History",
};

export default function MaintenanceHistoryPage() {
  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      <Suspense fallback={<PageSpinner />}>
        <HistoryView />
      </Suspense>
    </div>
  );
}
