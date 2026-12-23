import { Suspense } from "react";
import type { Metadata } from "next";
import { ArrivalsPage } from "@/components/front-desk/arrivals";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = PageProps<"/properties/[propertyId]/front-desk/arrivals">;

export const metadata: Metadata = {
  title: "Arrivals",
};

export default function FrontDeskArrivalsPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <ArrivalsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ArrivalsContent({
  searchParams,
}: {
  searchParams: Props["searchParams"];
}) {
  const query = await searchParams;
  const value = (key: string) => {
    const raw = query[key];
    return Array.isArray(raw) ? raw[0] : raw;
  };
  return (
    <ArrivalsPage
      key={`${value("offer") ?? ""}-${value("review") ?? ""}-${value("readiness") ?? ""}`}
      intent={{
        offer: value("offer"),
        pending: value("pending") === "1",
        review: value("review") === "overdue",
        readiness: value("readiness") === "1",
      }}
    />
  );
}
