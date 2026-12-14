import { Suspense } from "react";
import type { Metadata } from "next";
import { RoomTypeRoute } from "@/components/rooms/room-type-route";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props =
  PageProps<"/properties/[propertyId]/rooms/types/[roomTypeId]/register">;

export const metadata: Metadata = {
  title: "Register additional rooms",
};

export default function RegisterAdditionalRoomsPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Props["params"] }) {
  const { propertyId, roomTypeId } = await params;
  return (
    <RoomTypeRoute
      key={`${propertyId}-${roomTypeId}`}
      propertyId={propertyId}
      roomTypeId={roomTypeId}
      roomTypes={getApprovedRoomTypes(propertyId)}
      view="register"
    />
  );
}
