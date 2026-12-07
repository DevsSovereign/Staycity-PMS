import { Suspense } from "react";
import type { Metadata } from "next";
import { InviteStaff } from "@/components/staff/invite-staff";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = PageProps<"/properties/[propertyId]/staff/invite">;

export const metadata: Metadata = {
  title: "Invite Staff",
};

export default function InviteStaffPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <InviteStaffContent params={params} />
    </Suspense>
  );
}

async function InviteStaffContent({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;
  return <InviteStaff propertyId={propertyId} />;
}
