import { Suspense } from "react";
import type { Metadata } from "next";
import { SupportRequests } from "@/components/help/support-requests";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "Support requests",
};

export default function SupportRequestsSectionPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <SupportRequests />
    </Suspense>
  );
}
