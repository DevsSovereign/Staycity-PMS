import { Suspense } from "react";
import type { Metadata } from "next";
import { RatesRoute } from "@/components/rooms/pricing-overview";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = PageProps<"/properties/[propertyId]/rooms/rates">;

export const metadata: Metadata = {
  title: "Rates & Restrictions",
};

export default function RatesPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;
  return <RatesRoute key={propertyId} />;
}
