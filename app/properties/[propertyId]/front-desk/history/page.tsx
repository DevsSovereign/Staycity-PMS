import { Suspense } from "react";
import type { Metadata } from "next";
import { HistoryPage } from "@/components/front-desk/history";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "Front Desk History",
};

export default function FrontDeskHistoryPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <HistoryPage />
    </Suspense>
  );
}
