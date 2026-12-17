import { Suspense } from "react";
import type { Metadata } from "next";
import { TypePricingRoute } from "@/components/rooms/pricing-overview";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props = PageProps<"/properties/[propertyId]/rooms/rates/[roomTypeId]">;

export const metadata: Metadata = {
  title: "Room type pricing",
};

export default function RoomTypePricingPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Props["params"] }) {
  const { propertyId, roomTypeId } = await params;
  return (
    <TypePricingRoute
      key={`${propertyId}-${roomTypeId}`}
      propertyId={propertyId}
      roomTypes={getApprovedRoomTypes(propertyId)}
      roomTypeId={roomTypeId}
    />
  );
}
