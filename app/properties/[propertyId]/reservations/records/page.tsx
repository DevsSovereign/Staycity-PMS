import { Suspense } from "react";
import type { Metadata } from "next";
import { RecordsView } from "@/components/reservations/records/records-view";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "Cancellation & no-show records",
};

export default function RecordsPage() {
  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      <Suspense fallback={<PageSpinner />}>
        <RecordsView />
      </Suspense>
    </div>
  );
}
