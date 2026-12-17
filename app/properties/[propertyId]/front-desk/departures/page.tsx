import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeparturesPage } from "@/components/front-desk/departures";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getProperty } from "@/lib/data/properties";

type Props = PageProps<"/properties/[propertyId]/front-desk/departures">;

export const metadata: Metadata = {
  title: "Departures",
};

export default function FrontDeskDeparturesPage({
  params,
  searchParams,
}: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <DeparturesContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function DeparturesContent({
  params,
  searchParams,
}: {
  params: Props["params"];
  searchParams: Props["searchParams"];
}) {
  const { propertyId } = await params;
  if (!getProperty(propertyId)) notFound();
  const query = await searchParams;
  const review = query.review === "overdue";
  return (
    <DeparturesPage
      key={`${propertyId}-${review ? "overdue" : "today"}`}
      propertyId={propertyId}
      review={review}
    />
  );
}
