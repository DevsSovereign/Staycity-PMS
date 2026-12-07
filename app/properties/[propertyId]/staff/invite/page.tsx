import type { Metadata } from "next";
import { InviteStaff } from "@/components/staff/invite-staff";

export const metadata: Metadata = {
  title: "Invite Staff",
};

export default async function InviteStaffPage({
  params,
}: PageProps<"/properties/[propertyId]/staff/invite">) {
  const { propertyId } = await params;
  return <InviteStaff propertyId={propertyId} />;
}
