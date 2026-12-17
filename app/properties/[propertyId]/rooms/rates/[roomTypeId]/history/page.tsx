import { Suspense } from "react";
import type { Metadata } from "next";
import { RateHistory } from "@/components/rooms/rate-history";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props =
  PageProps<"/properties/[propertyId]/rooms/rates/[roomTypeId]/history">;

export const metadata: Metadata = {
  title: "Rate schedules & history",
};

export default function RateHistoryPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({
  params,
  searchParams,
}: {
  params: Props["params"];
  searchParams: Props["searchParams"];
}) {
  const { propertyId, roomTypeId } = await params;
  const { kind } = await searchParams;
  const initialKind = kind === "standard" || kind === "special" ? kind : "all";
  return (
    <RateHistory
      key={`${propertyId}-${roomTypeId}-${initialKind}`}
      propertyId={propertyId}
      roomTypes={getApprovedRoomTypes(propertyId)}
      roomTypeId={roomTypeId}
      initialKind={initialKind}
    />
  );
}
