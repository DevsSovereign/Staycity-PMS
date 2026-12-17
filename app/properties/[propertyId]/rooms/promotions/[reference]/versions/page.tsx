import { Suspense } from "react";
import type { Metadata } from "next";
import { PromotionVersions } from "@/components/rooms/promotion-versions";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props =
  PageProps<"/properties/[propertyId]/rooms/promotions/[reference]/versions">;

export const metadata: Metadata = {
  title: "Promotion version history",
};

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Props["params"] }) {
  const { propertyId, reference } = await params;
  return (
    <PromotionVersions
      key={`${propertyId}-${reference}`}
      propertyId={propertyId}
      roomTypes={getApprovedRoomTypes(propertyId)}
      reference={decodeURIComponent(reference)}
    />
  );
}
