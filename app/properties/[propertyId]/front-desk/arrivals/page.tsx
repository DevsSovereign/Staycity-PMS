import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrivalsPage } from "@/components/front-desk/arrivals";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getProperty } from "@/lib/data/properties";

type Props = PageProps<"/properties/[propertyId]/front-desk/arrivals">;

export const metadata: Metadata = {
  title: "Arrivals",
};

export default function FrontDeskArrivalsPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <ArrivalsContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function ArrivalsContent({
  params,
  searchParams,
}: {
  params: Props["params"];
  searchParams: Props["searchParams"];
}) {
  const { propertyId } = await params;
  if (!getProperty(propertyId)) notFound();
  const query = await searchParams;
  const value = (key: string) => {
    const raw = query[key];
    return Array.isArray(raw) ? raw[0] : raw;
  };
  return (
    <ArrivalsPage
      key={`${propertyId}-${value("type") ?? ""}-${value("review") ?? ""}-${value("readiness") ?? ""}`}
      propertyId={propertyId}
      intent={{
        typeId: value("type"),
        pending: value("pending") === "1",
        review: value("review") === "overdue",
        readiness: value("readiness") === "1",
      }}
    />
  );
}
