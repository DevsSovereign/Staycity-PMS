import { Suspense } from "react";
import type { Metadata } from "next";
import { HelpCentre } from "@/components/help/help-centre";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "Help Centre",
};

export default function HelpCentreSectionPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <HelpCentre />
    </Suspense>
  );
}
