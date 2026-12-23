import { Suspense } from "react";
import type { Metadata } from "next";
import { MaintenanceOverview } from "@/components/maintenance/maintenance-overview";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "Maintenance",
};

export default function MaintenancePage() {
  return (
    <div className="flex flex-1 flex-col px-4 pt-7 pb-10 sm:px-6">
      <Suspense fallback={<PageSpinner />}>
        <MaintenanceOverview />
      </Suspense>
    </div>
  );
}
