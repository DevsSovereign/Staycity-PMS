import { Suspense } from "react";
import type { Metadata } from "next";
import { StaffManagement } from "@/components/staff/staff-management";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = PageProps<"/properties/[propertyId]/staff">;

export const metadata: Metadata = {
  title: "Staff Management",
};

export default function StaffPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <StaffPageContent params={params} />
    </Suspense>
  );
}

async function StaffPageContent({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;
  return <StaffManagement propertyId={propertyId} />;
}
