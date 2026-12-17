import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InHousePage } from "@/components/front-desk/in-house";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getProperty } from "@/lib/data/properties";

type Props = PageProps<"/properties/[propertyId]/front-desk/in-house">;

export const metadata: Metadata = {
  title: "In-house guests",
};

export default function FrontDeskInHousePage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <InHouseContent params={params} />
    </Suspense>
  );
}

async function InHouseContent({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;
  if (!getProperty(propertyId)) notFound();
  return <InHousePage key={propertyId} propertyId={propertyId} />;
}
