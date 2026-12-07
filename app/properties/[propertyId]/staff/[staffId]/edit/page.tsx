import { Suspense } from "react";
import type { Metadata } from "next";
import { EditStaffAccess } from "@/components/staff/edit-staff-access";
import { PageSpinner } from "@/components/ui/page-spinner";
import { properties } from "@/lib/data/properties";

const mockStaffIds = [
  "staff-amara-okafor",
  "staff-alexandra-johnson",
  "staff-chinedu-okeke",
  "staff-funke-adebayo",
  "staff-ibrahim-musa",
  "staff-nkechi-eze",
];

type Props = PageProps<"/properties/[propertyId]/staff/[staffId]/edit">;

export function generateStaticParams() {
  return properties.flatMap((property) =>
    mockStaffIds.map((staffId) => ({
      propertyId: property.id,
      staffId,
    })),
  );
}

export const metadata: Metadata = {
  title: "Edit Staff Access",
};

export default function EditStaffAccessPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <EditStaffAccessContent params={params} />
    </Suspense>
  );
}

async function EditStaffAccessContent({
  params,
}: {
  params: Props["params"];
}) {
  const { propertyId, staffId } = await params;
  return <EditStaffAccess propertyId={propertyId} staffId={staffId} />;
}
