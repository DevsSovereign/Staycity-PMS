import type { Metadata } from "next";
import { EditStaffAccess } from "@/components/staff/edit-staff-access";
import { properties } from "@/lib/data/properties";

const mockStaffIds = [
  "staff-amara-okafor",
  "staff-alexandra-johnson",
  "staff-chinedu-okeke",
  "staff-funke-adebayo",
  "staff-ibrahim-musa",
  "staff-nkechi-eze",
];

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

export default async function EditStaffAccessPage({
  params,
}: PageProps<"/properties/[propertyId]/staff/[staffId]/edit">) {
  const { propertyId, staffId } = await params;
  return <EditStaffAccess propertyId={propertyId} staffId={staffId} />;
}
