import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageSpinner } from "@/components/ui/page-spinner";
import { allNavItems, getNavItem } from "@/lib/navigation/pms-nav";

type Params = PageProps<"/properties/[propertyId]/[section]">["params"];

export function generateStaticParams() {
  return allNavItems
    .filter((item) => !["reservations", "maintenance"].includes(item.slug))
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
    <div className="flex flex-1 flex-col px-4 pt-7 pb-10 sm:px-6">
      <Suspense fallback={<PageSpinner />}>
        <SectionPlaceholder params={params} />
      </Suspense>
    </div>
  );
}

async function SectionPlaceholder({ params }: { params: Params }) {
  const { section } = await params;
  const item = getNavItem(section);
  if (!item) notFound();

  return (
    <>
      <h1 className="text-heading font-bold text-ink">{item.label}</h1>
      <p className="mt-1 text-sm text-ink-muted">Coming soon.</p>
    </>
  );
}
