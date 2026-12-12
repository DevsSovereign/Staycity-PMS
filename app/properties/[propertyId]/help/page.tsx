import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HelpOverview } from "@/components/help/help-overview";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getProperty } from "@/lib/data/properties";

type Props = PageProps<"/properties/[propertyId]/help">;

export const metadata: Metadata = {
  title: "Help & Support",
};

export default function HelpSupportPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <HelpOverviewSection params={params} />
    </Suspense>
  );
}

async function HelpOverviewSection({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;
  const property = getProperty(propertyId);
  if (!property) notFound();
  return (
    <HelpOverview
      propertyId={propertyId}
      manager={property.role === "Property Manager"}
    />
  );
}
