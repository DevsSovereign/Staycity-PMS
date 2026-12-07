import { Suspense } from "react";
import type { Metadata } from "next";
import { HousekeepingRoomDetail } from "@/components/housekeeping/housekeeping-room-detail";
import { PageSpinner } from "@/components/ui/page-spinner";
import { housekeepingMockRooms } from "@/lib/data/housekeeping";
import { getInitialRoomInventory } from "@/lib/data/room-inventory";

type Props = PageProps<"/properties/[propertyId]/housekeeping/rooms/[roomId]">;

export function generateStaticParams() {
  const roomNumbers = new Set([
    ...housekeepingMockRooms.map((room) => room.number),
    ...getInitialRoomInventory("grand-palace-hotel").map((room) => room.number),
  ]);
  return [...roomNumbers].map((roomId) => ({ roomId }));
}

export async function generateMetadata({
  params,
}: Props): Promise<Metadata> {
  const { roomId } = await params;
  return { title: `Room ${roomId}` };
}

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
  const { propertyId, roomId } = await params;
  return <HousekeepingRoomDetail propertyId={propertyId} roomId={roomId} />;
}
