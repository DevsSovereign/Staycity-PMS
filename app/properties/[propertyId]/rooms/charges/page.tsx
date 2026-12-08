import { Suspense } from "react";
import type { Metadata } from "next";
import { PropertyCharges } from "@/components/rooms/property-charges";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getApprovedCharges } from "@/lib/data/property-setup";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props = PageProps<"/properties/[propertyId]/rooms/charges">;

export const metadata: Metadata = {
  title: "Additional Property Charges",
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
    <PropertyCharges
      key={propertyId}
      propertyId={propertyId}
      roomTypes={getApprovedRoomTypes(propertyId)}
      charges={getApprovedCharges(propertyId)}
    />
  );
}
