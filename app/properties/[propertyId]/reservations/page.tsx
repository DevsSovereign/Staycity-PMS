import { Suspense } from "react";
import type { Metadata } from "next";
import { ReservationsView } from "@/components/reservations/reservations-view";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getReservations } from "@/lib/data/reservations";
import { getRoomTypes } from "@/lib/data/room-types";

type Params = PageProps<"/properties/[propertyId]/reservations">["params"];

export const metadata: Metadata = {
  title: "Reservations",
};

export default function ReservationsPage({
  params,
}: PageProps<"/properties/[propertyId]/reservations">) {
  return (
    <div className="flex flex-1 flex-col px-4 pt-7 pb-10 sm:px-6">
      <Suspense fallback={<PageSpinner />}>
        <PropertyReservations params={params} />
      </Suspense>
    </div>
  );
}

async function PropertyReservations({ params }: { params: Params }) {
  const { propertyId } = await params;

  return (
    <ReservationsView
      propertyId={propertyId}
      reservations={getReservations(propertyId)}
      roomTypes={getRoomTypes(propertyId)}
    />
  );
}
