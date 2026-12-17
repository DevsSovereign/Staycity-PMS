import { Suspense } from "react";
import type { Metadata } from "next";
import { NewPromotionRoute } from "@/components/rooms/promotion-list";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props = PageProps<"/properties/[propertyId]/rooms/promotions/new">;

export const metadata: Metadata = {
  title: "Create promotion",
};

export default function Page({ params, searchParams }: Props) {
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
  const { propertyId } = await params;
  const { edit } = await searchParams;
  const value = typeof edit === "string" ? edit : undefined;
  return (
    <NewPromotionRoute
      key={`${propertyId}-${value ?? ""}`}
      propertyId={propertyId}
      roomTypes={getApprovedRoomTypes(propertyId)}
      editing={value}
    />
  );
}
