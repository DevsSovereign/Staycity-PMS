import { Suspense } from "react";
import type { Metadata } from "next";
import { RateCalendar } from "@/components/rooms/rate-calendar";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props = PageProps<"/properties/[propertyId]/rooms/rates/calendar">;

export const metadata: Metadata = {
  title: "Rate calendar",
};

export default function RateCalendarPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;
  return (
    <RateCalendar
      key={propertyId}
      propertyId={propertyId}
      roomTypes={getApprovedRoomTypes(propertyId)}
    />
  );
}
