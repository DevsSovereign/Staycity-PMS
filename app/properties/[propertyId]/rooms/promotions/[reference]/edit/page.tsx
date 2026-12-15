import { Suspense } from "react";
import type { Metadata } from "next";
import { PromotionEdit } from "@/components/rooms/promotion-form";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props =
  PageProps<"/properties/[propertyId]/rooms/promotions/[reference]/edit">;

export const metadata: Metadata = {
  title: "Edit promotion",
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
    <PromotionEdit
      key={`${propertyId}-${reference}`}
      propertyId={propertyId}
      roomTypes={getApprovedRoomTypes(propertyId)}
      reference={decodeURIComponent(reference)}
    />
  );
}
