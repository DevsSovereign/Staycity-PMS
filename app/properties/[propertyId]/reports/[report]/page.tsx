import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { SectionReport } from "@/components/reports/section-report";
import { PageSpinner } from "@/components/ui/page-spinner";
import { humanize } from "@/lib/api/labels";

type Props = PageProps<"/properties/[propertyId]/reports/[report]">;

const reportKeys = new Set([
  "occupancy",
  "reservations",
  "rooms",
  "operations",
  "financial",
]);

const legacy: Record<string, string> = {
  overview: "",
  "occupancy-detail": "/occupancy",
  "booking-movement": "/occupancy?view=forecast",
  "booking-cohort": "/reservations",
  "arrivals-departures": "/reservations",
  "guest-insights": "/reservations",
  accommodation: "/rooms",
  "accommodation-detail": "/rooms",
  housekeeping: "/operations",
  maintenance: "/operations",
  "maintenance-downtime": "/operations",
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { report } = await params;
  return { title: reportKeys.has(report) ? humanize(report) : "Reports" };
}

export default function ReportPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Report params={params} />
    </Suspense>
  );
}

async function Report({ params }: { params: Props["params"] }) {
  const { propertyId, report } = await params;
  if (report in legacy) {
    redirect(`/properties/${propertyId}/reports${legacy[report]}`);
  }
  if (!reportKeys.has(report)) notFound();
  return <SectionReport key={report} reportKey={report} />;
}
