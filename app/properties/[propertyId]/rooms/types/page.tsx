import { Suspense } from "react";
import type { Metadata } from "next";
import { TypesRoute } from "@/components/rooms/unit-routes";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props = PageProps<"/properties/[propertyId]/rooms/types">;

export const metadata: Metadata = {
  title: "Room types",
};

export default function RoomTypesPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <PropertyRoomTypes params={params} />
    </Suspense>
  );
}

async function PropertyRoomTypes({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;
  return (
    <TypesRoute
      key={propertyId}
      propertyId={propertyId}
      roomTypes={getApprovedRoomTypes(propertyId)}
    />
  );
}
