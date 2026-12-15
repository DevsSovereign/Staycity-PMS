import { Suspense } from "react";
import type { Metadata } from "next";
import { RestrictionRoute } from "@/components/rooms/restriction-detail";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props = PageProps<"/properties/[propertyId]/rooms/blocks/[reference]">;

export const metadata: Metadata = {
  title: "Restriction",
};

export default function RestrictionPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Props["params"] }) {
  const { propertyId, reference } = await params;
  return (
    <RestrictionRoute
      key={`${propertyId}-${reference}`}
      propertyId={propertyId}
      roomTypes={getApprovedRoomTypes(propertyId)}
      reference={decodeURIComponent(reference)}
    />
  );
}
