"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronRight, Search } from "lucide-react";
import {
  articlesForTopic,
  getArticle,
  getTopic,
  helpTopics,
  searchArticles,
  type HelpArticle,
} from "@/lib/help/help-content";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";
import {
  Notice,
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
  helpBase,
  topicIcons,
} from "./help-parts";

function ArticleList({
  propertyId,
  articles,
  query,
}: {
  propertyId: string;
  articles: HelpArticle[];
  query: string;
}) {
  return (
    <ul className="mt-3">
      {articles.map((article) => (
        <li key={article.slug} className="border-b border-line">
          <Link
            href={`${helpBase(propertyId)}/articles/${article.slug}${query ? `?q=${encodeURIComponent(query)}` : ""}`}
            className={cn(
              "flex items-center gap-4 rounded py-2.5 transition-colors hover:bg-brand-50/50",
              focusRing,
            )}
          >
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-ink">
                {article.title}
              </span>
              <span className="mt-0.5 block text-xs text-ink-muted">
                {article.summary}
              </span>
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
  );
}

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

export function HelpCentre({ propertyId }: { propertyId: string }) {
  const params = useSearchParams();
  const query = (params.get("q") ?? "").trim();
  const topic = getTopic(params.get("topic") ?? "");
  const base = helpBase(propertyId);

  if (query) {
    const results = searchArticles(query);
    const topics = new Set(results.map((article) => article.topic));
    const single = topics.size === 1 ? getTopic([...topics][0]) : null;
    return (
      <HelpPage
        propertyId={propertyId}
        crumb="Help Centre"
        title="Help Centre"
        description={
          single
            ? `Find guidance for ${single.label}.`
            : "Find guidance and answers for StayCity PMS."
        }
        tab="centre"
      >
        <HelpSearch key={query} propertyId={propertyId} initial={query} />
        {results.length ? (
          <SettingsCard className="mt-3 min-h-[280px]">
            <CardHeader
              title="Search results"
              description={`${plural(results.length, "matching article")}${single ? ` · ${single.label}` : ""}`}
            />
            <ArticleList
              propertyId={propertyId}
              articles={results}
              query={query}
            />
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
        <StillNeedHelp propertyId={propertyId} />
      </HelpPage>
    );
  }

  if (topic) {
    const articles = articlesForTopic(topic.id);
    return (
      <HelpPage
        propertyId={propertyId}
        crumb="Help Centre"
        title="Help Centre"
        description={`Find guidance for ${topic.label}.`}
        tab="centre"
      >
        <HelpSearch propertyId={propertyId} />
        <SettingsCard className="mt-3 min-h-[280px]">
          <CardHeader
            title={topic.label}
            description={`${plural(articles.length, "article")} · ${topic.description}`}
            action={
              <SettingsLink href={`${base}/centre`}>All topics</SettingsLink>
            }
          />
          <ArticleList propertyId={propertyId} articles={articles} query="" />
        </SettingsCard>
        <StillNeedHelp propertyId={propertyId} />
      </HelpPage>
    );
  }

  return (
    <HelpPage
      propertyId={propertyId}
      crumb="Help Centre"
      title="Help Centre"
      description="Use approved StayCity PMS guidance."
      tab="centre"
    >
      <HelpSearch propertyId={propertyId} hero />
      <SettingsCard className="mt-3">
        <CardHeader
          title="Browse topics"
          description="Articles published for PMS and relevant to your role."
        />
        <ul className="mt-3 mb-4 grid gap-2 md:grid-cols-2">
          {helpTopics.map((item) => (
            <li key={item.id}>
              <LinkTile
                href={`${base}/centre?topic=${item.id}`}
                icon={topicIcons[item.id]}
                title={item.label}
                description={item.description}
              />
            </li>
          ))}
        </ul>
      </SettingsCard>
      <StillNeedHelp propertyId={propertyId} />
    </HelpPage>
  );
}

export function HelpArticleView({
  propertyId,
  slug,
}: {
  propertyId: string;
  slug: string;
}) {
  const query = (useSearchParams().get("q") ?? "").trim();
  const article = getArticle(slug);
  const base = helpBase(propertyId);
  if (!article) return null;
  const topic = getTopic(article.topic);
  const related = article.related
    .map((item) => getArticle(item))
    .filter((item): item is HelpArticle => item !== null);

  return (
    <HelpPage
      propertyId={propertyId}
      crumb="Help Centre"
      title="Help Centre"
      description={`${topic?.label} · Article`}
      tab="centre"
    >
      <div className="mt-4 grid items-start gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <SettingsCard className="flex min-h-[420px] flex-col">
          <article className="flex flex-1 flex-col">
            <h2 className="text-lg font-bold text-ink">{article.title}</h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Illustrative PMS guidance · Updated {article.updated}
            </p>
            <h3 className="mt-5 text-base font-bold text-ink">
              {article.lead}
            </h3>
            <p className="mt-2 text-[13px] text-ink">{article.intro}</p>
            <ol className="mt-5 flex flex-col gap-6">
              {article.steps.map((step, index) => (
                <li key={step.title}>
                  <h4 className="text-[13px] font-bold text-ink">
                    {index + 1}. {step.title}
                  </h4>
                  <p className="mt-1.5 text-xs text-ink-muted">{step.text}</p>
                </li>
              ))}
            </ol>
            <SettingsLink
              href={
                query
                  ? `${base}/centre?q=${encodeURIComponent(query)}`
                  : `${base}/centre?topic=${article.topic}`
              }
              className="mt-auto pt-10"
            >
              {query ? "Back to search results" : `Back to ${topic?.label}`}
            </SettingsLink>
          </article>
        </SettingsCard>
        <div className="flex flex-col gap-3">
          <SettingsCard>
            <CardHeader title="Related articles" />
            <ul className="mt-4 flex flex-col gap-2">
              {related.map((item) => (
                <li key={item.slug}>
                  <LinkTile
                    href={`${base}/articles/${item.slug}${query ? `?q=${encodeURIComponent(query)}` : ""}`}
                    icon={topicIcons[item.topic]}
                    title={item.short}
                    description={item.blurb}
                  />
                </li>
              ))}
            </ul>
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
