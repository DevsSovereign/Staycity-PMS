import { Suspense } from "react";
import type { Metadata } from "next";
import { RestrictionsRoute } from "@/components/rooms/booking-rules";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = PageProps<"/properties/[propertyId]/rooms/restrictions">;

export const metadata: Metadata = {
  title: "Booking Restrictions",
};

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;
  return <RestrictionsRoute key={propertyId} />;
}
