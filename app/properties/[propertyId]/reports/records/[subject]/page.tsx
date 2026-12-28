import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RecordsView } from "@/components/reports/records-view";
import { PageSpinner } from "@/components/ui/page-spinner";
import { humanize } from "@/lib/api/labels";
import { recordSubjects, type RecordSubject } from "@/lib/api/reports";

type Props = {
  params: Promise<{ propertyId: string; subject: string }>;
};

function isSubject(value: string): value is RecordSubject {
  return (recordSubjects as string[]).includes(value);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { subject } = await params;
  return { title: isSubject(subject) ? humanize(subject) : "Reports" };
}

export default function RecordsPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Records params={params} />
    </Suspense>
  );
}

async function Records({ params }: { params: Props["params"] }) {
  const { subject } = await params;
  if (!isSubject(subject)) notFound();
  return <RecordsView key={subject} subject={subject} />;
}
