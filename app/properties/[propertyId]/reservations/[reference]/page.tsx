import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReservationDetailsView } from "@/components/reservations/details/reservation-details-view";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getReservationDetails } from "@/lib/data/reservation-details";
import { getReservations } from "@/lib/data/reservations";
import { getRoomTypes } from "@/lib/data/room-types";

type Props = PageProps<"/properties/[propertyId]/reservations/[reference]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { reference } = await params;
  return { title: `Reservation ${reference}` };
}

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
  const { propertyId, reference } = await params;
  const details = getReservationDetails(propertyId, reference);
  if (!details) notFound();

  return (
    <ReservationDetailsView
      propertyId={propertyId}
      details={details}
      roomTypes={getRoomTypes(propertyId)}
      otherReservations={getReservations(propertyId).filter(
        (item) => item.reference !== details.reference,
      )}
    />
  );
}
