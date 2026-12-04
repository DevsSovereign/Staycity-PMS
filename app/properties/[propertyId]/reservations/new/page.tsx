import { Suspense } from "react";
import type { Metadata } from "next";
import { NewReservation } from "@/components/reservations/new/new-reservation";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getNextReference, getPropertyGuests } from "@/lib/data/reservations";
import { getRoomTypes } from "@/lib/data/room-types";

type Params = PageProps<"/properties/[propertyId]/reservations/new">["params"];

export const metadata: Metadata = {
  title: "New reservation",
};

export default function NewReservationPage({
  params,
}: PageProps<"/properties/[propertyId]/reservations/new">) {
  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      <Suspense fallback={<PageSpinner />}>
        <PropertyNewReservation params={params} />
      </Suspense>
    </div>
  );
}

async function PropertyNewReservation({ params }: { params: Params }) {
  const { propertyId } = await params;

  return (
    <NewReservation
      propertyId={propertyId}
      roomTypes={getRoomTypes(propertyId)}
      knownGuests={getPropertyGuests(propertyId)}
      nextReference={getNextReference(propertyId)}
    />
  );
}
