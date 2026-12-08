import { Suspense } from "react";
import type { Metadata } from "next";
import { RoomsOverview } from "@/components/rooms/rooms-overview";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props = PageProps<"/properties/[propertyId]/rooms">;

export const metadata: Metadata = {
  title: "Rooms Overview",
};

export default function RoomsPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <PropertyRooms params={params} />
    </Suspense>
  );
}

async function PropertyRooms({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;
  return (
    <RoomsOverview
      key={propertyId}
      propertyId={propertyId}
      roomTypes={getApprovedRoomTypes(propertyId)}
    />
  );
}
