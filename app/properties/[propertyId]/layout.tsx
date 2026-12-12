import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PmsShell } from "@/components/pms/pms-shell";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getProperty, properties } from "@/lib/data/properties";

type PropertyLayoutProps = LayoutProps<"/properties/[propertyId]">;

export function generateStaticParams() {
  return properties.map((property) => ({ propertyId: property.id }));
}

const toSummary = ({
  id,
  name,
  isPublished,
  role,
}: (typeof properties)[number]) => ({
  id,
  name,
  isPublished,
  role,
});

export default function PropertyLayout({
  children,
  params,
}: PropertyLayoutProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh bg-canvas">
          <PageSpinner />
        </div>
      }
    >
      <PropertyShell params={params}>{children}</PropertyShell>
    </Suspense>
  );
}

async function PropertyShell({ children, params }: PropertyLayoutProps) {
  const { propertyId } = await params;
  const property = getProperty(propertyId);
  if (!property) notFound();

  return (
    <PmsShell
      property={toSummary(property)}
      properties={properties.map(toSummary)}
    >
      {children}
    </PmsShell>
  );
}
