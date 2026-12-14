import { Suspense } from "react";
import type { Metadata } from "next";
import { AvailabilityBreakdown } from "@/components/rooms/nightly-availability";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props =
  PageProps<"/properties/[propertyId]/rooms/calendar/[roomTypeId]/[night]">;

export const metadata: Metadata = {
  title: "Availability breakdown",
};

export default function AvailabilityBreakdownPage({
  params,
  searchParams,
}: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({
  params,
  searchParams,
}: {
  params: Props["params"];
  searchParams: Props["searchParams"];
}) {
  const { propertyId, roomTypeId, night } = await params;
  const { channel } = await searchParams;
  return (
    <AvailabilityBreakdown
      key={`${propertyId}-${roomTypeId}-${night}`}
      propertyId={propertyId}
      roomTypes={getApprovedRoomTypes(propertyId)}
      roomTypeId={roomTypeId}
      night={night}
      channel={channel === "marketplace" ? "marketplace" : "direct"}
    />
  );
}
