import type { Metadata } from "next";
import { HousekeepingRoomDetail } from "@/components/housekeeping/housekeeping-room-detail";
import { housekeepingMockRooms } from "@/lib/data/housekeeping";
import { getInitialRoomInventory } from "@/lib/data/room-inventory";

export function generateStaticParams() {
  const roomNumbers = new Set([
    ...housekeepingMockRooms.map((room) => room.number),
    ...getInitialRoomInventory("grand-palace-hotel").map((room) => room.number),
  ]);
  return [...roomNumbers].map((roomId) => ({ roomId }));
}

export async function generateMetadata({
  params,
}: PageProps<"/properties/[propertyId]/housekeeping/rooms/[roomId]">): Promise<Metadata> {
  const { roomId } = await params;
  return { title: `Room ${roomId}` };
}

export default async function HousekeepingRoomPage({
  params,
}: PageProps<"/properties/[propertyId]/housekeeping/rooms/[roomId]">) {
  const { propertyId, roomId } = await params;
  return <HousekeepingRoomDetail propertyId={propertyId} roomId={roomId} />;
}
