import { Suspense } from "react";
import type { Metadata } from "next";
import { PhysicalRoomsRoute } from "@/components/rooms/physical-list";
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
    <PhysicalRoomsRoute
      key={propertyId}
      propertyId={propertyId}
      roomTypes={getApprovedRoomTypes(propertyId)}
    />
  );
}
