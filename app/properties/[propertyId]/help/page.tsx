import { Suspense } from "react";
import type { Metadata } from "next";
import { HelpOverview } from "@/components/help/help-overview";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "Help & Support",
};

export default function HelpSupportPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <HelpOverview />
    </Suspense>
  );
}
