import type { Metadata } from "next";
import { StaffDetails } from "@/components/staff/staff-details";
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
  title: "Staff Details",
};

export default async function StaffDetailsPage({
  params,
}: PageProps<"/properties/[propertyId]/staff/[staffId]">) {
  const { propertyId, staffId } = await params;
  return <StaffDetails propertyId={propertyId} staffId={staffId} />;
}
