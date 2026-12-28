import { Suspense } from "react";
import type { Metadata } from "next";
import { TypeRoute } from "@/components/rooms/unit-routes";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props =
  PageProps<"/properties/[propertyId]/rooms/types/[roomTypeId]/register">;

export const metadata: Metadata = {
  title: "Register additional rooms",
};

export default function RegisterAdditionalRoomsPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Props["params"] }) {
  const { propertyId, roomTypeId } = await params;
  return (
    <TypeRoute
      key={`${propertyId}-${roomTypeId}`}
      propertyId={propertyId}
      roomTypeId={roomTypeId}
      view="register"
    />
  );
}
