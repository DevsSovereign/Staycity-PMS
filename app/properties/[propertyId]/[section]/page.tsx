import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GuestsOverview } from "@/components/guests/guests-overview";
import { HousekeepingOverview } from "@/components/housekeeping/housekeeping-overview";
import { StaffManagement } from "@/components/staff/staff-management";
import { PageSpinner } from "@/components/ui/page-spinner";
import { allNavItems, getNavItem } from "@/lib/navigation/pms-nav";

type Params = PageProps<"/properties/[propertyId]/[section]">["params"];

export function generateStaticParams() {
  return allNavItems
    .filter(
      (item) =>
        ![
          "reservations",
          "front-desk",
          "maintenance",
          "staff",
          "rooms",
          "dashboard",
          "guest-services",
          "finance",
          "reports",
          "settings",
          "help",
        ].includes(item.slug),
    )
    .map((item) => ({ section: item.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/properties/[propertyId]/[section]">): Promise<Metadata> {
  const { section } = await params;
  return { title: getNavItem(section)?.label };
}

export default function SectionPage({
  params,
}: PageProps<"/properties/[propertyId]/[section]">) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <SectionContent params={params} />
    </Suspense>
  );
}

async function SectionContent({ params }: { params: Params }) {
  const { propertyId, section } = await params;
  const item = getNavItem(section);
  if (!item) notFound();

  if (section === "housekeeping") {
    return <HousekeepingOverview key={propertyId} propertyId={propertyId} />;
  }

  if (section === "staff") {
    return <StaffManagement key={propertyId} propertyId={propertyId} />;
  }

  if (section === "guest-services") {
    return <GuestsOverview key={propertyId} propertyId={propertyId} />;
  }

  return (
    <div className="flex flex-1 flex-col px-4 pt-7 pb-10 sm:px-6">
      <h1 className="text-heading font-bold text-ink">{item.label}</h1>
      <p className="mt-1 text-sm text-ink-muted">Coming soon.</p>
    </div>
  );
}
