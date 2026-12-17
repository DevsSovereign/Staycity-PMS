import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StayDetails } from "@/components/front-desk/stay-details";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getProperty } from "@/lib/data/properties";

type Props = PageProps<"/properties/[propertyId]/front-desk/stays/[reference]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { reference } = await params;
  return { title: `Stay ${reference}` };
}

export default function FrontDeskStayPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <StayContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function StayContent({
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
  const rawFrom = query.from;
  const from = Array.isArray(rawFrom) ? rawFrom[0] : rawFrom;
  return (
    <StayDetails
      key={`${reference}-${date ?? ""}`}
      propertyId={propertyId}
      reference={reference}
      date={date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined}
      from={from === "departures" ? "departures" : undefined}
    />
  );
}
