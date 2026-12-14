import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HelpCentre } from "@/components/help/help-centre";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getProperty } from "@/lib/data/properties";

type Props = PageProps<"/properties/[propertyId]/help/centre">;

export const metadata: Metadata = {
  title: "Help Centre",
};

export default function HelpCentreSectionPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <HelpCentreSection params={params} />
    </Suspense>
  );
}

async function HelpCentreSection({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;
  const property = getProperty(propertyId);
  if (!property) notFound();
  return <HelpCentre propertyId={propertyId} />;
}
