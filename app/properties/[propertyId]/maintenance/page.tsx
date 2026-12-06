import { Suspense } from "react";
import type { Metadata } from "next";
import { MaintenanceOverview } from "@/components/maintenance/maintenance-overview";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getMaintenance } from "@/lib/data/maintenance";

type Props = PageProps<"/properties/[propertyId]/maintenance">;

export const metadata: Metadata = {
  title: "Maintenance",
};

export default function MaintenancePage({ params }: Props) {
  return (
    <div className="flex flex-1 flex-col px-4 pt-7 pb-10 sm:px-6">
      <Suspense fallback={<PageSpinner />}>
        <PropertyMaintenance params={params} />
      </Suspense>
    </div>
  );
}

async function PropertyMaintenance({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;

  return (
    <MaintenanceOverview
      propertyId={propertyId}
      data={getMaintenance(propertyId)}
    />
  );
}
