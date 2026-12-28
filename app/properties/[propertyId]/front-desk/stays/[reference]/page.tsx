import { Suspense } from "react";
import type { Metadata } from "next";
import { StayDetails } from "@/components/front-desk/stay-details";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = PageProps<"/properties/[propertyId]/front-desk/stays/[reference]">;

export const metadata: Metadata = {
  title: "Stay details",
};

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
  const { reference } = await params;
  const query = await searchParams;
  const raw = query.from;
  const from = Array.isArray(raw) ? raw[0] : raw;
  return (
    <StayDetails
      key={reference}
      stayId={reference}
      from={from === "departures" || from === "arrivals" ? from : undefined}
    />
  );
}
