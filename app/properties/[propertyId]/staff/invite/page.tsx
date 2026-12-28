import { Suspense } from "react";
import type { Metadata } from "next";
import { InviteStaff } from "@/components/staff/invite-staff";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "Invite Staff",
};

export default function InviteStaffPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <InviteStaff />
    </Suspense>
  );
}
