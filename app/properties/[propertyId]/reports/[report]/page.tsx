import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  AccommodationDetail,
  AccommodationPerformance,
} from "@/components/reports/accommodation-reports";
import { BookingMovement } from "@/components/reports/booking-movement";
import { FinancialReport } from "@/components/reports/financial-report";
import { OccupancyDetail } from "@/components/reports/occupancy-detail";
import { OccupancyReport } from "@/components/reports/occupancy-report";
import {
  HousekeepingPerformance,
  MaintenanceDowntime,
  MaintenancePerformance,
  OperationsPerformance,
} from "@/components/reports/operations-reports";
import {
  ArrivalsDepartures,
  BookingCohort,
  GuestInsights,
  ReservationPerformance,
} from "@/components/reports/reservation-reports";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = PageProps<"/properties/[propertyId]/reports/[report]">;

const reports = {
  occupancy: { title: "Occupancy & availability", Component: OccupancyReport },
  "occupancy-detail": { title: "Occupancy detail", Component: OccupancyDetail },
  "booking-movement": {
    title: "Upcoming booking movement",
    Component: BookingMovement,
  },
  reservations: {
    title: "Reservation performance",
    Component: ReservationPerformance,
  },
  "booking-cohort": {
    title: "Booking cohort outcomes",
    Component: BookingCohort,
  },
  "arrivals-departures": {
    title: "Arrivals & departures",
    Component: ArrivalsDepartures,
  },
  "guest-insights": { title: "Guest insights", Component: GuestInsights },
  accommodation: {
    title: "Accommodation performance",
    Component: AccommodationPerformance,
  },
  "accommodation-detail": {
    title: "Accommodation performance detail",
    Component: AccommodationDetail,
  },
  financial: { title: "Financial performance", Component: FinancialReport },
  operations: {
    title: "Operations performance",
    Component: OperationsPerformance,
  },
  housekeeping: {
    title: "Housekeeping performance",
    Component: HousekeepingPerformance,
  },
  maintenance: {
    title: "Maintenance performance",
    Component: MaintenancePerformance,
  },
  "maintenance-downtime": {
    title: "Maintenance downtime detail",
    Component: MaintenanceDowntime,
  },
};

function getReport(slug: string) {
  return slug in reports ? reports[slug as keyof typeof reports] : null;
}

export function generateStaticParams() {
  return Object.keys(reports).map((report) => ({ report }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { report } = await params;
  return { title: getReport(report)?.title };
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
  const match = getReport(report);
  if (!match) notFound();
  return <match.Component key={propertyId} propertyId={propertyId} />;
}
