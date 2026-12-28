import { Suspense } from "react";
import type { Metadata } from "next";
import { NewReservation } from "@/components/reservations/new/new-reservation";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "New reservation",
};

export default function NewReservationPage() {
  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      <Suspense fallback={<PageSpinner />}>
        <NewReservation />
      </Suspense>
    </div>
  );
}
