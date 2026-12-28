import { Suspense } from "react";
import type { Metadata } from "next";
import { PromotionsRoute } from "@/components/rooms/promotion-list";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = PageProps<"/properties/[propertyId]/rooms/promotions">;

export const metadata: Metadata = {
  title: "Promotions & Discounts",
};

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;
  return <PromotionsRoute key={propertyId} />;
}
