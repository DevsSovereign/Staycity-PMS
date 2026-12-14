import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SettingsOverview } from "@/components/settings/settings-overview";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getProperty } from "@/lib/data/properties";

type Props = PageProps<"/properties/[propertyId]/settings">;

export const metadata: Metadata = {
  title: "Settings",
};

export default function SettingsPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Settings params={params} />
    </Suspense>
  );
}

async function Settings({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;
  const property = getProperty(propertyId);
  if (!property) notFound();
  return <SettingsOverview property={property} />;
}
