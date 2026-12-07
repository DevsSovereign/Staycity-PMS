import type { Metadata } from "next";
import { StaffManagement } from "@/components/staff/staff-management";

export const metadata: Metadata = {
  title: "Staff Management",
};

export default async function StaffPage({
  params,
}: PageProps<"/properties/[propertyId]/staff">) {
  const { propertyId } = await params;
  return <StaffManagement propertyId={propertyId} />;
}
