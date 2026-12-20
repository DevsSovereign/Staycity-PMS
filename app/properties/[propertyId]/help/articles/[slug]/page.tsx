import { Suspense } from "react";
import type { Metadata } from "next";
import { HelpArticleView } from "@/components/help/help-centre";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = PageProps<"/properties/[propertyId]/help/articles/[slug]">;

export const metadata: Metadata = {
  title: "Help Centre",
};

export default function HelpArticleSectionPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <HelpArticleSection params={params} />
    </Suspense>
  );
}

async function HelpArticleSection({ params }: { params: Props["params"] }) {
  const { slug } = await params;
  const articleId = decodeURIComponent(slug);
  return <HelpArticleView key={articleId} articleId={articleId} />;
}
