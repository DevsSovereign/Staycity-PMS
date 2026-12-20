import { Suspense } from "react";
import type { Metadata } from "next";
import { StayActivityPage } from "@/components/front-desk/stay-records";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props =
  PageProps<"/properties/[propertyId]/front-desk/stays/[reference]/activity">;

export const metadata: Metadata = {
  title: "Reservation activity",
};

export default function StayStayActivityPageRoute({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Props["params"] }) {
  const { reference } = await params;
  return <StayActivityPage key={reference} stayId={reference} />;
}
