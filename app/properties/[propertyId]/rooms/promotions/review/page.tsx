import { Suspense } from "react";
import type { Metadata } from "next";
import { PromotionReview } from "@/components/rooms/promotion-review";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = PageProps<"/properties/[propertyId]/rooms/promotions/review">;

export const metadata: Metadata = {
  title: "Review promotion",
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
    <PromotionReview key={`${propertyId}-${value ?? ""}`} promotionId={value} />
  );
}
