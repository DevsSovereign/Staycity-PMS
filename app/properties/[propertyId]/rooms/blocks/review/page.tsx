import { Suspense } from "react";
import type { Metadata } from "next";
import { BlockReview } from "@/components/rooms/block-review";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props = PageProps<"/properties/[propertyId]/rooms/blocks/review">;

export const metadata: Metadata = {
  title: "Review block impact",
};

export default function BlockReviewPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;
  return (
    <BlockReview
      key={propertyId}
      propertyId={propertyId}
      roomTypes={getApprovedRoomTypes(propertyId)}
    />
  );
}
