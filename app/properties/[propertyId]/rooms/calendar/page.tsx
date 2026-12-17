import { Suspense } from "react";
import type { Metadata } from "next";
import { CalendarRoute } from "@/components/rooms/nightly-availability";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getProperty } from "@/lib/data/properties";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props = PageProps<"/properties/[propertyId]/rooms/calendar">;

export const metadata: Metadata = {
  title: "Availability calendar",
};

export default function CalendarPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <PropertyCalendar params={params} />
    </Suspense>
  );
}

async function PropertyCalendar({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;
  return (
    <CalendarRoute
      key={propertyId}
      propertyId={propertyId}
      propertyName={getProperty(propertyId)?.name ?? "this property"}
      roomTypes={getApprovedRoomTypes(propertyId)}
    />
  );
}
