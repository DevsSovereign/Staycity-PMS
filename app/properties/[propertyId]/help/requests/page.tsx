import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SupportRequests } from "@/components/help/support-requests";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getProperty } from "@/lib/data/properties";

type Props = PageProps<"/properties/[propertyId]/help/requests">;

export const metadata: Metadata = {
  title: "Support requests",
};

export default function SupportRequestsSectionPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <SupportRequestsSection params={params} />
    </Suspense>
  );
}

async function SupportRequestsSection({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;
  const property = getProperty(propertyId);
  if (!property) notFound();
  return <SupportRequests property={property} />;
}
