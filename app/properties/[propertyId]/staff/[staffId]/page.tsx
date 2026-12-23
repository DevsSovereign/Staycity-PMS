import { Suspense } from "react";
import type { Metadata } from "next";
import { StaffDetails } from "@/components/staff/staff-details";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = PageProps<"/properties/[propertyId]/staff/[staffId]">;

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
  const { staffId } = await params;
  return <StaffDetails key={staffId} staffId={staffId} />;
}
