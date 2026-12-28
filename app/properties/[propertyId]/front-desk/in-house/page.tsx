import { Suspense } from "react";
import type { Metadata } from "next";
import { InHousePage } from "@/components/front-desk/in-house";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "In-house guests",
};

export default function FrontDeskInHousePage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <InHousePage />
    </Suspense>
  );
}
