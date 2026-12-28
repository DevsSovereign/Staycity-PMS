import { Suspense } from "react";
import type { Metadata } from "next";
import { EditStaffAccess } from "@/components/staff/edit-staff-access";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = PageProps<"/properties/[propertyId]/staff/[staffId]/edit">;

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

async function EditStaffAccessContent({ params }: { params: Props["params"] }) {
  const { staffId } = await params;
  return <EditStaffAccess key={staffId} staffId={staffId} />;
}
