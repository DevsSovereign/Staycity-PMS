import { Suspense } from "react";
import type { Metadata } from "next";
import { StaffManagement } from "@/components/staff/staff-management";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "Staff Management",
};

export default function StaffPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <StaffManagement />
    </Suspense>
  );
}
