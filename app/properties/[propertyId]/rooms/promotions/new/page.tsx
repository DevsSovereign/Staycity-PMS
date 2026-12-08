import { Suspense } from "react";
import type { Metadata } from "next";
import { CreatePromotion } from "@/components/rooms/create-promotion";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props = PageProps<"/properties/[propertyId]/rooms/promotions/new">;

export const metadata: Metadata = {
  title: "Create promotion",
};

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <PropertyPage params={params} />
    </Suspense>
  );
}

async function PropertyPage({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;
  return (
    <CreatePromotion
      key={propertyId}
      propertyId={propertyId}
      roomTypes={getApprovedRoomTypes(propertyId)}
    />
  );
}
