import { Suspense } from "react";
import type { Metadata } from "next";
import { TypeRoute } from "@/components/rooms/unit-routes";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = PageProps<"/properties/[propertyId]/rooms/types/[roomTypeId]">;

export const metadata: Metadata = {
  title: "Room type",
};

export default function RoomTypeDetailPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Props["params"] }) {
  const { propertyId, roomTypeId } = await params;
  return (
    <TypeRoute
      key={`${propertyId}-${roomTypeId}`}
      propertyId={propertyId}
      roomTypeId={roomTypeId}
      view="detail"
    />
  );
}
