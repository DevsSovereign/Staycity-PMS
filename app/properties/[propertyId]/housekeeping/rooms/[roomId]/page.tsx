import { Suspense } from "react";
import type { Metadata } from "next";
import { HousekeepingRoomDetail } from "@/components/housekeeping/housekeeping-room-detail";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = PageProps<"/properties/[propertyId]/housekeeping/rooms/[roomId]">;

export const metadata: Metadata = {
  title: "Room details",
};

export default function HousekeepingRoomPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <HousekeepingRoomContent params={params} />
    </Suspense>
  );
}

async function HousekeepingRoomContent({
  params,
}: {
  params: Props["params"];
}) {
  const { roomId } = await params;
  return <HousekeepingRoomDetail key={roomId} roomId={roomId} />;
}
