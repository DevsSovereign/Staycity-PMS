import { Suspense } from "react";
import type { Metadata } from "next";
import { PromotionPreview } from "@/components/rooms/promotion-preview";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props = PageProps<"/properties/[propertyId]/rooms/promotions/preview">;

export const metadata: Metadata = {
  title: "Promotion eligibility preview",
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
  const { promotion } = await searchParams;
  const value = typeof promotion === "string" ? promotion : undefined;
  return (
    <PromotionPreview
      key={`${propertyId}-${value ?? ""}`}
      propertyId={propertyId}
      roomTypes={getApprovedRoomTypes(propertyId)}
      promotionRef={value}
    />
  );
}
