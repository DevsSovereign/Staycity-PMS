import { Suspense } from "react";
import type { Metadata } from "next";
import { RateSchedule } from "@/components/rooms/rate-schedule";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props =
  PageProps<"/properties/[propertyId]/rooms/rates/[roomTypeId]/standard/[version]">;

export const metadata: Metadata = {
  title: "Standard rate",
};

export default function StandardRatePage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Props["params"] }) {
  const { propertyId, roomTypeId, version } = await params;
  return (
    <RateSchedule
      key={`${propertyId}-${roomTypeId}-${version}`}
      propertyId={propertyId}
      roomTypes={getApprovedRoomTypes(propertyId)}
      roomTypeId={roomTypeId}
      version={decodeURIComponent(version)}
    />
  );
}
