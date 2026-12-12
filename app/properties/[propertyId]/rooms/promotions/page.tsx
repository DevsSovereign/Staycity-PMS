import { Suspense } from "react";
import type { Metadata } from "next";
import { Promotions } from "@/components/rooms/promotions";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props = PageProps<"/properties/[propertyId]/rooms/promotions">;

export const metadata: Metadata = {
  title: "Promotions & Discounts",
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
    <Promotions
      key={propertyId}
      propertyId={propertyId}
      roomTypes={getApprovedRoomTypes(propertyId)}
    />
  );
}
