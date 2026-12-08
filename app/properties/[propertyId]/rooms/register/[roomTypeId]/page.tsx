import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { RegisterRooms } from "@/components/rooms/register-rooms";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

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
  const roomType = getApprovedRoomTypes(propertyId).find(
    (item) => item.id === roomTypeId,
  );

  if (!roomType) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <p className="text-xl font-bold text-ink">Room type not found</p>
        <p className="mt-1 text-sm text-ink-muted">
          This room type isn&apos;t approved for this property.
        </p>
        <Link
          href={`/properties/${propertyId}/rooms`}
          className="mt-4 rounded text-sm font-semibold text-brand-600 hover:text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500/30 focus-visible:outline-none"
        >
          Back to Rooms Overview
        </Link>
      </div>
    );
  }

  return (
    <RegisterRooms
      key={`${propertyId}-${roomTypeId}`}
      propertyId={propertyId}
      roomType={roomType}
    />
  );
}
