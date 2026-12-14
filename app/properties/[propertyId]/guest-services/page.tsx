import { Suspense } from "react";
import type { Metadata } from "next";
import { GuestsOverview } from "@/components/guests/guests-overview";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = PageProps<"/properties/[propertyId]/guest-services">;

export const metadata: Metadata = {
  title: "Guest Services",
};

export default function GuestServicesPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <GuestServicesPageContent params={params} />
    </Suspense>
  );
}

async function GuestServicesPageContent({
  params,
}: {
  params: Props["params"];
}) {
  const { propertyId } = await params;
  return <GuestsOverview propertyId={propertyId} />;
}
