import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SupportRequestDetail } from "@/components/help/support-requests";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getProperty } from "@/lib/data/properties";

type Props = PageProps<"/properties/[propertyId]/help/requests/[reference]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { reference } = await params;
  return { title: `Support request ${reference}` };
}

export default function SupportRequestSectionPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <SupportRequestSection params={params} />
    </Suspense>
  );
}

async function SupportRequestSection({ params }: { params: Props["params"] }) {
  const { propertyId, reference } = await params;
  const property = getProperty(propertyId);
  if (!property) notFound();
  return <SupportRequestDetail property={property} reference={reference} />;
}
