import { Suspense } from "react";
import type { Metadata } from "next";
import { RoomBlocks } from "@/components/rooms/room-blocks";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props = PageProps<"/properties/[propertyId]/rooms/blocks">;

export const metadata: Metadata = {
  title: "Room status & blocks",
};

export default function RoomBlocksPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;
  return (
    <RoomBlocks
      key={propertyId}
      propertyId={propertyId}
      roomTypes={getApprovedRoomTypes(propertyId)}
    />
  );
}
