import { Suspense } from "react";
import type { Metadata } from "next";
import { BookingRestrictions } from "@/components/rooms/booking-restrictions";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props = PageProps<"/properties/[propertyId]/rooms/restrictions">;

export const metadata: Metadata = {
  title: "Booking Restrictions",
};

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <PropertyPage params={params} />
    </Suspense>
  );
}

async function PropertyPage({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;
  return (
    <BookingRestrictions
      key={propertyId}
      propertyId={propertyId}
      roomTypes={getApprovedRoomTypes(propertyId)}
    />
  );
}
