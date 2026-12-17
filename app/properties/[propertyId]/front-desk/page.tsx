import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FrontDeskOverview } from "@/components/front-desk/front-desk-overview";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getProperty } from "@/lib/data/properties";

type Props = PageProps<"/properties/[propertyId]/front-desk">;

export const metadata: Metadata = {
  title: "Front Desk",
};

export default function FrontDeskPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <FrontDeskContent params={params} />
    </Suspense>
  );
}

async function FrontDeskContent({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;
  if (!getProperty(propertyId)) notFound();
  return <FrontDeskOverview key={propertyId} propertyId={propertyId} />;
}
