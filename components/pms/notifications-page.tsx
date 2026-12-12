"use client";

import { useState, useSyncExternalStore } from "react";
import { ArrowRight, Bell, Search } from "lucide-react";
import Link from "next/link";
import { SelectMenu } from "@/components/ui/select-menu";
import { PageSpinner } from "@/components/ui/page-spinner";
import {
  markAllNotificationsRead,
  markNotificationRead,
  notificationCategories,
  useNotifications,
  type PmsNotification,
} from "@/lib/notifications/notification-store";
import { cn } from "@/lib/utils/cn";
import { Pagination } from "../reservations/pagination";
import {
  KindIcon,
  TagPill,
  filterByTab,
  focusRing,
  groupByDay,
  notificationTabs,
  stampLabel,
  type NotificationTabId,
} from "./notification-parts";

const pageSize = 10;
const noop = () => () => {};

const categoryOptions = [
  { value: "all", label: "All categories" },
  ...notificationCategories.map((category) => ({
    value: category,
    label: category,
  })),
];

function NotificationRow({
  item,
  propertyId,
}: {
  item: PmsNotification;
  propertyId: string;
}) {
  return (
    <li
      className={cn(
        "flex flex-col gap-3 rounded-xl border px-4 py-4 sm:flex-row sm:items-center sm:gap-5 sm:px-5",
        item.read
          ? "border-line bg-canvas/70"
          : "border-brand-500/15 bg-brand-50/60",
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3.5">
        <KindIcon kind={item.kind} />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink">
            {item.title}
            {!item.read ? <span className="sr-only"> (unread)</span> : null}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">
            {item.message}
          </p>
          <p className="mt-1 text-xs text-ink-muted">{stampLabel(item)}</p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-4 pl-[50px] sm:w-[300px] sm:shrink-0 sm:pl-0">
        <TagPill tag={item.tag} />
        <Link
          href={`/properties/${propertyId}/${item.link.path}`}
          onClick={() => markNotificationRead(propertyId, item.id)}
          className={cn(
            "flex items-center gap-1.5 rounded text-[13px] font-semibold whitespace-nowrap text-brand-600 hover:text-brand-700",
            focusRing,
          )}
        >
          {item.link.label}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </li>
  );
}

export function NotificationsPage({ propertyId }: { propertyId: string }) {
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const notifications = useNotifications(propertyId);
  const [tab, setTab] = useState<NotificationTabId>("all");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(1);

  if (!mounted) return <PageSpinner />;

  const unread = notifications.filter((item) => !item.read).length;
  const term = search.trim().toLowerCase();
  const results = filterByTab(notifications, tab).filter(
    (item) =>
      (category === "all" || item.module === category) &&
      (!term ||
        item.title.toLowerCase().includes(term) ||
        item.message.toLowerCase().includes(term)),
  );
  const pageCount = Math.max(1, Math.ceil(results.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const start = (currentPage - 1) * pageSize;
  const groups = groupByDay(results.slice(start, start + pageSize));
  const filtered = term.length > 0 || category !== "all" || tab !== "all";

  const resetPage =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };

  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">Notifications</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Stay updated on important property activities and actions that need
            your attention.
          </p>
        </div>
        <button
          type="button"
          onClick={() => markAllNotificationsRead(propertyId)}
          disabled={unread === 0}
          className={cn(
            "mt-2 rounded text-[13px] font-semibold text-brand-600 hover:text-brand-700 disabled:pointer-events-none disabled:text-ink-muted",
            focusRing,
          )}
        >
          Mark all as read
        </button>
      </header>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
        <div
          role="tablist"
          aria-label="Notification filters"
          className="flex gap-1 border-b border-line"
        >
          {notificationTabs.map((item) => {
            const active = item.id === tab;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => resetPage(setTab)(item.id)}
                className={cn(
                  "-mb-px border-b-2 px-3 py-2.5 text-[13px] transition-colors",
                  active
                    ? "border-brand-500 font-semibold text-brand-600"
                    : "border-transparent text-ink-muted hover:text-ink",
                  focusRing,
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <div className="flex w-full flex-wrap gap-3 sm:w-auto">
          <label className="relative min-w-0 flex-1 sm:w-[260px] sm:flex-none">
            <span className="sr-only">Search notifications</span>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => resetPage(setSearch)(e.target.value)}
              placeholder="Search"
              className="h-10 w-full rounded-lg border border-line bg-surface pr-3 pl-9 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-placeholder hover:border-line-strong focus:border-brand-500"
            />
          </label>
          <SelectMenu
            label="Category"
            value={category}
            onChange={resetPage(setCategory)}
            options={categoryOptions}
            align="end"
            className="w-[170px] [&>button]:h-10"
          />
        </div>
      </div>

      <section className="mt-4 rounded-xl border border-line bg-surface p-4 sm:p-5">
        {groups.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-brand-50 text-brand-600">
              <Bell className="size-6" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <p className="mt-4 text-sm font-bold text-ink">
              {filtered ? "No matching notifications" : "You're all caught up"}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              {filtered ? (
                "Try a different search, tab or category."
              ) : (
                <>
                  There are no new notifications at the moment.
                  <br />
                  We&apos;ll let you know when something needs your attention.
                </>
              )}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {groups.map((group) => (
              <section key={group.label} aria-label={group.label}>
                <h2 className="border-b border-line pb-2 text-xs font-bold tracking-wide text-ink uppercase">
                  {group.label}
                </h2>
                <ul className="mt-3 flex flex-col gap-3">
                  {group.items.map((item) => (
                    <NotificationRow
                      key={item.id}
                      item={item}
                      propertyId={propertyId}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}

        {results.length > 0 ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <p className="text-xs text-ink-muted">
              Showing {start + 1} to{" "}
              {Math.min(start + pageSize, results.length)} of {results.length}{" "}
              notifications
            </p>
            <Pagination
              page={currentPage}
              pageCount={pageCount}
              onChange={setPage}
            />
          </div>
        ) : null}
      </section>
    </div>
  );
}
