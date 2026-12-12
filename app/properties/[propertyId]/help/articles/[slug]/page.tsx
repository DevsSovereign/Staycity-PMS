import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HelpArticleView } from "@/components/help/help-centre";
import { getArticle } from "@/lib/help/help-content";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getProperty } from "@/lib/data/properties";

type Props = PageProps<"/properties/[propertyId]/help/articles/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: getArticle(slug)?.title ?? "Help Centre" };
}

export default function HelpArticleSectionPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <HelpArticleSection params={params} />
    </Suspense>
  );
}

async function HelpArticleSection({ params }: { params: Props["params"] }) {
  const { propertyId, slug } = await params;
  const property = getProperty(propertyId);
  if (!property) notFound();
  if (!getArticle(slug)) notFound();
  return <HelpArticleView propertyId={propertyId} slug={slug} />;
}
