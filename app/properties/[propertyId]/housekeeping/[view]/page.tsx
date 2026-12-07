import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CleaningQueue } from "@/components/housekeeping/cleaning-queue";
import { CleaningTeam } from "@/components/housekeeping/cleaning-team";
import { HousekeepingHistory } from "@/components/housekeeping/housekeeping-history";
import { RoomAssessmentList } from "@/components/housekeeping/room-assessment-list";
import { PageSpinner } from "@/components/ui/page-spinner";

const pageTitles: Record<string, string> = {
  "cleaning-queue": "Cleaning Queue",
  cleaners: "Cleaning Team",
  history: "Housekeeping History",
  assessment: "Rooms awaiting assessment",
};

type Props = PageProps<"/properties/[propertyId]/housekeeping/[view]">;

export function generateStaticParams() {
  return ["cleaning-queue", "cleaners", "history", "assessment"].map((view) => ({
    view,
  }));
}

export async function generateMetadata({
  params,
}: Props): Promise<Metadata> {
  const { view } = await params;
  if (!pageTitles[view]) notFound();
  return { title: pageTitles[view] };
}

export default function HousekeepingViewPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <HousekeepingViewContent params={params} />
    </Suspense>
  );
}

async function HousekeepingViewContent({
  params,
}: {
  params: Props["params"];
}) {
  const { propertyId, view } = await params;

  switch (view) {
    case "cleaning-queue":
      return <CleaningQueue propertyId={propertyId} />;
    case "cleaners":
      return <CleaningTeam propertyId={propertyId} />;
    case "history":
      return <HousekeepingHistory propertyId={propertyId} />;
    case "assessment":
      return <RoomAssessmentList propertyId={propertyId} />;
    default:
      notFound();
  }
}
