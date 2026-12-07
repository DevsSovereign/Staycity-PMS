import { Suspense } from "react";
import type { Metadata } from "next";
import { StaffDetails } from "@/components/staff/staff-details";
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

type Props = PageProps<"/properties/[propertyId]/staff/[staffId]">;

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

export default function StaffDetailsPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <StaffDetailsContent params={params} />
    </Suspense>
  );
}

async function StaffDetailsContent({ params }: { params: Props["params"] }) {
  const { propertyId, staffId } = await params;
  return <StaffDetails propertyId={propertyId} staffId={staffId} />;
}
