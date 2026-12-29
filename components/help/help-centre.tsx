"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, CircleAlert, Search } from "lucide-react";
import { Paged } from "@/components/ui/paged";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { helpApi, helpKeys, type HelpArticleSummary } from "@/lib/api/settings";
import { dayLabel } from "@/lib/settings/format";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";
import {
  Notice,
  QueryState,
  SettingsCard,
  SettingsLink,
  StateCard,
  stateAction,
} from "../settings/settings-parts";
import {
  CardHeader,
  HelpPage,
  HelpSearch,
  LinkTile,
  StillNeedHelp,
  topicIcon,
  useHelpBase,
} from "./help-parts";

function articleHref(base: string, id: string, query: string) {
  return `${base}/articles/${encodeURIComponent(id)}${query ? `?q=${encodeURIComponent(query)}` : ""}`;
}

function ArticleList({
  articles,
  query,
}: {
  articles: HelpArticleSummary[];
  query: string;
}) {
  const base = useHelpBase();
  return (
    <Paged rows={articles} resetKey={query}>
      {(pageRows) => (
        <ul className="mt-3">
          {pageRows.map((article) => (
            <li key={article.id} className="border-b border-line">
              <Link
                href={articleHref(base, article.id, query)}
                className={cn(
                  "flex items-center gap-4 rounded py-2.5 transition-colors hover:bg-brand-50/50",
                  focusRing,
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-ink">
                    {article.title}
                  </span>
                  {article.summary ? (
                    <span className="mt-0.5 block text-xs text-ink-muted">
                      {article.summary}
                    </span>
                  ) : null}
                </span>
                <ChevronRight
                  className="size-4 shrink-0 text-brand-600"
                  strokeWidth={2.25}
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Paged>
  );
}

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function Unavailable({ message }: { message: string | null }) {
  const base = useHelpBase();
  return (
    <StateCard
      icon={CircleAlert}
      title="Help Centre unavailable"
      text={message ?? ""}
      action={
        <Link href={`${base}/contact`} className={stateAction}>
          Contact Support
        </Link>
      }
    />
  );
}

function useCategories() {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: helpKeys.categories(propertyId),
    queryFn: () => helpApi.categories(propertyId),
  });
}

function useArticles(query: { search?: string; categoryKey?: string }) {
  const { propertyId } = useWorkspace();
  const params = { ...query, pageSize: 50 };
  return useQuery({
    queryKey: helpKeys.articles(propertyId, params),
    queryFn: () => helpApi.articles(propertyId, params),
    enabled: Boolean(query.search || query.categoryKey),
  });
}

export function HelpCentre() {
  const params = useSearchParams();
  const query = (params.get("q") ?? "").trim();
  const topicKey = params.get("topic") ?? "";
  if (query) return <SearchResults key={query} query={query} />;
  if (topicKey) return <TopicArticles key={topicKey} topicKey={topicKey} />;
  return <BrowseTopics />;
}

function SearchResults({ query }: { query: string }) {
  const base = useHelpBase();
  const articlesQuery = useArticles({ search: query });
  const results = articlesQuery.data;
  const categoryTitles = new Set(
    (results?.items ?? []).map(
      (article) => article.categoryTitle ?? article.categoryKey,
    ),
  );
  const single =
    categoryTitles.size === 1 ? ([...categoryTitles][0] ?? null) : null;

  return (
    <HelpPage
      crumb="Help Centre"
      title="Help Centre"
      description={
        single
          ? `Find guidance for ${single}.`
          : "Find guidance and answers for StayCity PMS."
      }
      tab="centre"
    >
      <HelpSearch initial={query} />
      {!results ? (
        <QueryState query={articlesQuery} />
      ) : !results.available ? (
        <Unavailable message={results.message} />
      ) : results.items.length ? (
        <SettingsCard className="mt-3 min-h-[280px]">
          <CardHeader
            title="Search results"
            description={`${plural(results.pagination.total, "matching article")}${single ? ` · ${single}` : ""}`}
          />
          <ArticleList articles={results.items} query={query} />
        </SettingsCard>
      ) : (
        <StateCard
          icon={Search}
          title="No matching articles"
          text="Try different search terms or browse the Help Centre. You can also contact Support if you still need help."
          action={
            <Link href={`${base}/centre`} className={stateAction}>
              Browse Help Centre
            </Link>
          }
        />
      )}
      <StillNeedHelp />
    </HelpPage>
  );
}

function TopicArticles({ topicKey }: { topicKey: string }) {
  const base = useHelpBase();
  const categoriesQuery = useCategories();
  const articlesQuery = useArticles({ categoryKey: topicKey });
  const topic = categoriesQuery.data?.items.find(
    (item) => item.key === topicKey,
  );
  const articles = articlesQuery.data;
  const title = topic?.title ?? articles?.items[0]?.categoryTitle ?? null;

  return (
    <HelpPage
      crumb="Help Centre"
      title="Help Centre"
      description={
        title
          ? `Find guidance for ${title}.`
          : "Find guidance and answers for StayCity PMS."
      }
      tab="centre"
    >
      <HelpSearch />
      {!articles ? (
        <QueryState query={articlesQuery} />
      ) : !articles.available ? (
        <Unavailable message={articles.message} />
      ) : (
        <SettingsCard className="mt-3 min-h-[280px]">
          <CardHeader
            title={title ?? "Articles"}
            description={[
              plural(articles.pagination.total, "article"),
              topic?.description,
            ]
              .filter(Boolean)
              .join(" · ")}
            action={
              <SettingsLink href={`${base}/centre`}>All topics</SettingsLink>
            }
          />
          {articles.items.length ? (
            <ArticleList articles={articles.items} query="" />
          ) : (
            <p className="mt-4 rounded-lg bg-[#f2f4f7] px-4 py-6 text-center text-[13px] text-ink-muted">
              No articles have been published for this topic yet.
            </p>
          )}
        </SettingsCard>
      )}
      <StillNeedHelp />
    </HelpPage>
  );
}

function BrowseTopics() {
  const base = useHelpBase();
  const categoriesQuery = useCategories();
  const categories = categoriesQuery.data;

  return (
    <HelpPage
      crumb="Help Centre"
      title="Help Centre"
      description="Use approved StayCity PMS guidance."
      tab="centre"
    >
      <HelpSearch hero />
      {!categories ? (
        <QueryState query={categoriesQuery} />
      ) : !categories.available ? (
        <Unavailable message={categories.message} />
      ) : (
        <SettingsCard className="mt-3">
          <CardHeader
            title="Browse topics"
            description="Articles published for PMS and relevant to your role."
          />
          {categories.items.length ? (
            <ul className="mt-3 mb-4 grid gap-2 md:grid-cols-2">
              {categories.items.map((item) => (
                <li key={item.key}>
                  <LinkTile
                    href={`${base}/centre?topic=${encodeURIComponent(item.key)}`}
                    icon={topicIcon(item.key)}
                    title={item.title}
                    description={item.description}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 mb-4 rounded-lg bg-[#f2f4f7] px-4 py-6 text-center text-[13px] text-ink-muted">
              No help topics have been published yet.
            </p>
          )}
        </SettingsCard>
      )}
      <StillNeedHelp />
    </HelpPage>
  );
}

export function HelpArticleView({ articleId }: { articleId: string }) {
  const { propertyId } = useWorkspace();
  const query = (useSearchParams().get("q") ?? "").trim();
  const base = useHelpBase();
  const articleQuery = useQuery({
    queryKey: helpKeys.article(propertyId, articleId),
    queryFn: () => helpApi.article(propertyId, articleId),
  });
  const article = articleQuery.data;

  if (!article) {
    return (
      <HelpPage
        crumb="Help Centre"
        title="Help Centre"
        description="Article"
        tab="centre"
      >
        <QueryState query={articleQuery} />
      </HelpPage>
    );
  }

  if (!article.available) {
    return (
      <HelpPage
        crumb="Help Centre"
        title="Help Centre"
        description="Article"
        tab="centre"
      >
        <Unavailable message={article.message} />
      </HelpPage>
    );
  }

  const topicLabel = article.categoryTitle ?? null;
  const paragraphs = (article.body ?? "")
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const backHref = query
    ? `${base}/centre?q=${encodeURIComponent(query)}`
    : article.categoryKey
      ? `${base}/centre?topic=${encodeURIComponent(article.categoryKey)}`
      : `${base}/centre`;

  return (
    <HelpPage
      crumb="Help Centre"
      title="Help Centre"
      description={topicLabel ? `${topicLabel} · Article` : "Article"}
      tab="centre"
    >
      <div className="mt-4 grid items-start gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <SettingsCard className="flex min-h-[420px] flex-col">
          <article className="flex flex-1 flex-col">
            <h2 className="text-lg font-bold text-ink">{article.title}</h2>
            {article.updatedAt ? (
              <p className="mt-0.5 text-xs text-ink-muted">
                Updated {dayLabel(article.updatedAt)}
              </p>
            ) : null}
            {article.lead ? (
              <h3 className="mt-5 text-base font-bold text-ink">
                {article.lead}
              </h3>
            ) : null}
            {article.summary ? (
              <p className="mt-2 text-[13px] text-ink">{article.summary}</p>
            ) : null}
            {paragraphs.map((paragraph, index) => (
              <p
                key={index}
                className="mt-3 text-[13px] whitespace-pre-line text-ink"
              >
                {paragraph}
              </p>
            ))}
            {article.steps.length ? (
              <ol className="mt-5 flex flex-col gap-6">
                {article.steps.map((step, index) => (
                  <li key={`${step.title}-${index}`}>
                    <h4 className="text-[13px] font-bold text-ink">
                      {index + 1}. {step.title}
                    </h4>
                    <p className="mt-1.5 text-xs text-ink-muted">{step.text}</p>
                  </li>
                ))}
              </ol>
            ) : null}
            <SettingsLink href={backHref} className="mt-auto pt-10">
              {query
                ? "Back to search results"
                : topicLabel
                  ? `Back to ${topicLabel}`
                  : "Back to Help Centre"}
            </SettingsLink>
          </article>
        </SettingsCard>
        <div className="flex flex-col gap-3">
          <SettingsCard>
            <CardHeader title="Related articles" />
            {article.related.length ? (
              <ul className="mt-4 flex flex-col gap-2">
                {article.related.map((item) => (
                  <li key={item.id}>
                    <LinkTile
                      href={articleHref(base, item.id, query)}
                      icon={topicIcon(item.categoryKey)}
                      title={item.title}
                      description={item.summary}
                    />
                  </li>
                ))}
              </ul>
            ) : null}
            <SettingsLink href={`${base}/contact`} className="mt-6">
              Contact Support
            </SettingsLink>
          </SettingsCard>
          <Notice title="Need help with a real booking?" className="pb-8">
            Use the existing reservation or check-in record if you have access.
            Never bypass availability checks.
          </Notice>
        </div>
      </div>
    </HelpPage>
  );
}
