import { Suspense } from "react";
import type { Metadata } from "next";
import { RoomsRegistered } from "@/components/rooms/register-more-rooms";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props = PageProps<"/properties/[propertyId]/rooms/registered">;

export const metadata: Metadata = {
  title: "Rooms registered",
};

export default function RoomsRegisteredPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;
  return (
    <RoomsRegistered
      key={propertyId}
      propertyId={propertyId}
      roomTypes={getApprovedRoomTypes(propertyId)}
    />
  );
}
