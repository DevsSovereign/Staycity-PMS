import { Suspense } from "react";
import type { Metadata } from "next";
import { GuestRequestsPage } from "@/components/front-desk/stay-records";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props =
  PageProps<"/properties/[propertyId]/front-desk/stays/[reference]/requests">;

export const metadata: Metadata = {
  title: "Guest requests",
};

export default function StayGuestRequestsPageRoute({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Props["params"] }) {
  const { reference } = await params;
  return <GuestRequestsPage key={reference} stayId={reference} />;
}
