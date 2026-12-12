import { Suspense } from "react";
import type { Metadata } from "next";
import { PhysicalRooms } from "@/components/rooms/physical-rooms";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props = PageProps<"/properties/[propertyId]/rooms/physical">;

export const metadata: Metadata = {
  title: "Physical Rooms",
};

export default function PhysicalRoomsPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <PropertyPhysicalRooms params={params} />
    </Suspense>
  );
}

async function PropertyPhysicalRooms({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;
  return (
    <PhysicalRooms
      key={propertyId}
      propertyId={propertyId}
      roomTypes={getApprovedRoomTypes(propertyId)}
    />
  );
}
