import { Suspense } from "react";
import type { Metadata } from "next";
import { ReservationDetailsView } from "@/components/reservations/details/reservation-details-view";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = PageProps<"/properties/[propertyId]/reservations/[reference]">;

export const metadata: Metadata = {
  title: "Reservation Details",
};

export default function ReservationPage({ params }: Props) {
  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      <Suspense fallback={<PageSpinner />}>
        <PropertyReservation params={params} />
      </Suspense>
    </div>
  );
}

async function PropertyReservation({ params }: { params: Props["params"] }) {
  const { reference } = await params;
  return (
    <ReservationDetailsView reservationId={decodeURIComponent(reference)} />
  );
}
