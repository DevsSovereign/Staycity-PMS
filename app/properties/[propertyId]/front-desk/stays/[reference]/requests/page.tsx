import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GuestRequestsPage } from "@/components/front-desk/stay-records";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getProperty } from "@/lib/data/properties";

type Props =
  PageProps<"/properties/[propertyId]/front-desk/stays/[reference]/requests">;

export const metadata: Metadata = {
  title: "Guest requests",
};

export default function StayRequestsPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({
  params,
  searchParams,
}: {
  params: Props["params"];
  searchParams: Props["searchParams"];
}) {
  const { propertyId, reference } = await params;
  if (!getProperty(propertyId)) notFound();
  const query = await searchParams;
  const raw = query.date;
  const date = Array.isArray(raw) ? raw[0] : raw;
  return (
    <GuestRequestsPage
      key={`${reference}-${date ?? ""}`}
      propertyId={propertyId}
      reference={reference}
      date={date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined}
    />
  );
}
