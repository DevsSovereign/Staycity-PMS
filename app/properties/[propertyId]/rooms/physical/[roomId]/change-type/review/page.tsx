import { Suspense } from "react";
import type { Metadata } from "next";
import { PhysicalRoomRoute } from "@/components/rooms/physical-route";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props =
  PageProps<"/properties/[propertyId]/rooms/physical/[roomId]/change-type/review">;

export const metadata: Metadata = {
  title: "Review room type change",
};

export default function ReviewRoomTypeChangePage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Props["params"] }) {
  const { propertyId, roomId } = await params;
  const id = decodeURIComponent(roomId);
  return (
    <PhysicalRoomRoute
      key={`${propertyId}-${id}`}
      propertyId={propertyId}
      roomId={id}
      roomTypes={getApprovedRoomTypes(propertyId)}
      view="review"
    />
  );
}
