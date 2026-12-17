import { Suspense } from "react";
import type { Metadata } from "next";
import { OverrideDetail } from "@/components/rooms/override-detail";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props =
  PageProps<"/properties/[propertyId]/rooms/rates/[roomTypeId]/minimum-stay/[reference]">;

export const metadata: Metadata = {
  title: "Minimum-stay override",
};

export default function MinimumStayOverridePage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Props["params"] }) {
  const { propertyId, roomTypeId, reference } = await params;
  return (
    <OverrideDetail
      key={`${propertyId}-${roomTypeId}-${reference}`}
      propertyId={propertyId}
      roomTypes={getApprovedRoomTypes(propertyId)}
      roomTypeId={roomTypeId}
      reference={decodeURIComponent(reference)}
    />
  );
}
