import { Suspense } from "react";
import type { Metadata } from "next";
import { RegisterRooms } from "@/components/rooms/register-rooms";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = PageProps<"/properties/[propertyId]/rooms/register/[roomTypeId]">;

export const metadata: Metadata = {
  title: "Register Rooms",
};

export default function RegisterRoomsPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <PropertyRegisterRooms params={params} />
    </Suspense>
  );
}

async function PropertyRegisterRooms({ params }: { params: Props["params"] }) {
  const { propertyId, roomTypeId } = await params;
  return (
    <RegisterRooms
      key={`${propertyId}-${roomTypeId}`}
      propertyId={propertyId}
      roomTypeId={roomTypeId}
    />
  );
}
