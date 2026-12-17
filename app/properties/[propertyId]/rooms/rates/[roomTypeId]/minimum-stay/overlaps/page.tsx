import { Suspense } from "react";
import type { Metadata } from "next";
import { OverrideOverlaps } from "@/components/rooms/override-overlaps";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props =
  PageProps<"/properties/[propertyId]/rooms/rates/[roomTypeId]/minimum-stay/overlaps">;

export const metadata: Metadata = {
  title: "Minimum stay override overlaps",
};

export default function OverrideOverlapsPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Props["params"] }) {
  const { propertyId, roomTypeId } = await params;
  return (
    <OverrideOverlaps
      key={`${propertyId}-${roomTypeId}`}
      propertyId={propertyId}
      roomTypes={getApprovedRoomTypes(propertyId)}
      roomTypeId={roomTypeId}
    />
  );
}
