import { Suspense } from "react";
import type { Metadata } from "next";
import { PaymentHistoryPage } from "@/components/front-desk/stay-records";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props =
  PageProps<"/properties/[propertyId]/front-desk/stays/[reference]/payments">;

export const metadata: Metadata = {
  title: "Payment history",
};

export default function StayPaymentHistoryPageRoute({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Props["params"] }) {
  const { reference } = await params;
  return <PaymentHistoryPage key={reference} stayId={reference} />;
}
