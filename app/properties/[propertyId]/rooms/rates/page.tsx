import { Suspense } from "react";
import type { Metadata } from "next";
import { RatesRestrictions } from "@/components/rooms/rates-restrictions";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props = PageProps<"/properties/[propertyId]/rooms/rates">;

export const metadata: Metadata = {
  title: "Rates & Restrictions",
};

export default function RatesPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <PropertyRates params={params} />
    </Suspense>
  );
}

async function PropertyRates({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;
  return (
    <RatesRestrictions
      key={propertyId}
      propertyId={propertyId}
      roomTypes={getApprovedRoomTypes(propertyId)}
    />
  );
}
