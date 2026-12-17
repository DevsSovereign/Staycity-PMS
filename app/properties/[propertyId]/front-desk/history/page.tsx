import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HistoryPage } from "@/components/front-desk/history";
import { PageSpinner } from "@/components/ui/page-spinner";
import { activityFilters } from "@/lib/data/front-desk-history";
import { getProperty } from "@/lib/data/properties";

type Props = PageProps<"/properties/[propertyId]/front-desk/history">;

export const metadata: Metadata = {
  title: "Front Desk History",
};

export default function FrontDeskHistoryPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <HistoryContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

async function HistoryContent({
  params,
  searchParams,
}: {
  params: Props["params"];
  searchParams: Props["searchParams"];
}) {
  const { propertyId } = await params;
  if (!getProperty(propertyId)) notFound();
  const query = await searchParams;
  const reservation = first(query.reservation);
  const activity = activityFilters.find(
    (item) => item.value === first(query.activity),
  )?.value;
  const from = first(query.from);
  return (
    <HistoryPage
      key={`${reservation ?? ""}-${activity ?? ""}`}
      propertyId={propertyId}
      reservation={
        reservation && /^RES-\d+$/.test(reservation) ? reservation : undefined
      }
      activity={activity}
      from={from === "stay" ? "stay" : undefined}
    />
  );
}
