import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DashboardRoute } from "@/components/dashboard/dashboard-route";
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

  return (
    <DashboardRoute propertyId={propertyId} published={property.isPublished}>
      <SetupDashboard
        key={propertyId}
        propertyId={propertyId}
        propertyName={property.name}
        roomTypes={getApprovedRoomTypes(propertyId)}
      />
    </DashboardRoute>
  );
}
