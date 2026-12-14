import { Suspense } from "react";
import type { Metadata } from "next";
import { ReportsOverview } from "@/components/reports/reports-overview";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = PageProps<"/properties/[propertyId]/reports">;

export const metadata: Metadata = {
  title: "Reports",
};

export default function ReportsPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Reports params={params} />
    </Suspense>
  );
}

async function Reports({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;
  return <ReportsOverview key={propertyId} propertyId={propertyId} />;
}
