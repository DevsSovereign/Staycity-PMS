import { Suspense } from "react";
import type { Metadata } from "next";
import { FrontDeskOverview } from "@/components/front-desk/front-desk-overview";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "Front Desk",
};

export default function FrontDeskPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <FrontDeskOverview />
    </Suspense>
  );
}
