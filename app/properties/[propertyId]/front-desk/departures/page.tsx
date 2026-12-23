import { Suspense } from "react";
import type { Metadata } from "next";
import { DeparturesPage } from "@/components/front-desk/departures";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "Departures",
};

export default function FrontDeskDeparturesPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <DeparturesPage />
    </Suspense>
  );
}
