import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContactSupport } from "@/components/help/contact-support";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getProperty } from "@/lib/data/properties";

type Props = PageProps<"/properties/[propertyId]/help/contact">;

export const metadata: Metadata = {
  title: "Contact Support",
};

export default function ContactSupportSectionPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <ContactSupportSection params={params} />
    </Suspense>
  );
}

async function ContactSupportSection({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;
  const property = getProperty(propertyId);
  if (!property) notFound();
  return <ContactSupport property={property} />;
}
