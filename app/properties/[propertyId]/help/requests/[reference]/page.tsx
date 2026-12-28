import { Suspense } from "react";
import type { Metadata } from "next";
import { SupportRequestDetail } from "@/components/help/support-requests";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = PageProps<"/properties/[propertyId]/help/requests/[reference]">;

export const metadata: Metadata = {
  title: "Support request details",
};

export default function SupportRequestSectionPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <SupportRequestSection params={params} />
    </Suspense>
  );
}

async function SupportRequestSection({ params }: { params: Props["params"] }) {
  const { reference } = await params;
  const caseId = decodeURIComponent(reference);
  return <SupportRequestDetail key={caseId} caseId={caseId} />;
}
