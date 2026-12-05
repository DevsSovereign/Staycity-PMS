import { Suspense } from "react";
import type { Metadata } from "next";
import { RecordsView } from "@/components/reservations/records/records-view";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getEventRecords } from "@/lib/data/event-records";

type Params =
  PageProps<"/properties/[propertyId]/reservations/records">["params"];

export const metadata: Metadata = {
  title: "Cancellation & no-show records",
};

export default function RecordsPage({
  params,
}: PageProps<"/properties/[propertyId]/reservations/records">) {
  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      <Suspense fallback={<PageSpinner />}>
        <PropertyRecords params={params} />
      </Suspense>
    </div>
  );
}

async function PropertyRecords({ params }: { params: Params }) {
  const { propertyId } = await params;
  const { cancellations, noShows } = getEventRecords(propertyId);

  return (
    <RecordsView
      propertyId={propertyId}
      cancellations={cancellations}
      noShows={noShows}
    />
  );
}
