import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SetupDashboard } from "@/components/dashboard/setup-dashboard";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getProperty } from "@/lib/data/properties";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";

type Props = PageProps<"/properties/[propertyId]/dashboard">;

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Dashboard params={params} />
    </Suspense>
  );
}

async function Dashboard({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;
  const property = getProperty(propertyId);
  if (!property) notFound();

  if (property.isPublished) {
    return (
      <div className="flex flex-1 flex-col px-4 pt-7 pb-10 sm:px-6">
        <h1 className="text-heading font-bold text-ink">Dashboard</h1>
        <p className="mt-1 text-sm text-ink-muted">Coming soon.</p>
      </div>
    );
  }

  return (
    <SetupDashboard
      key={propertyId}
      propertyId={propertyId}
      propertyName={property.name}
      roomTypes={getApprovedRoomTypes(propertyId)}
    />
  );
}
