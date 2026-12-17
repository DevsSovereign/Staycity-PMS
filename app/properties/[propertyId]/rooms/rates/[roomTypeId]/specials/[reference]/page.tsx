import { Suspense } from "react";
import type { Metadata } from "next";
import { SpecialRateDetail } from "@/components/rooms/special-rate-detail";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props =
  PageProps<"/properties/[propertyId]/rooms/rates/[roomTypeId]/specials/[reference]">;

export const metadata: Metadata = {
  title: "Special rate",
};

export default function SpecialRatePage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Props["params"] }) {
  const { propertyId, roomTypeId, reference } = await params;
  return (
    <SpecialRateDetail
      key={`${propertyId}-${roomTypeId}-${reference}`}
      propertyId={propertyId}
      roomTypes={getApprovedRoomTypes(propertyId)}
      roomTypeId={roomTypeId}
      reference={decodeURIComponent(reference)}
    />
  );
}
