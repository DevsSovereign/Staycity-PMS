import { Suspense } from "react";
import type { Metadata } from "next";
import { ReservationsView } from "@/components/reservations/reservations-view";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "Reservations",
};

export default function ReservationsPage() {
  return (
    <div className="flex flex-1 flex-col px-4 pt-7 pb-10 sm:px-6">
      <Suspense fallback={<PageSpinner />}>
        <ReservationsView />
      </Suspense>
    </div>
  );
}
