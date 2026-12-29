"use client";

import { useState } from "react";
import { ArrowRight, Bell } from "lucide-react";
import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { FormAlert } from "@/components/ui/form-alert";
import { LoadError } from "@/components/ui/load-error";
import { PageSpinner } from "@/components/ui/page-spinner";
import { SelectMenu } from "@/components/ui/select-menu";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { humanize } from "@/lib/api/labels";
import {
  notificationKeys,
  notificationsApi,
  unreadOf,
  type NotificationQuery,
} from "@/lib/api/notifications";
import { settingsApi, settingsKeys } from "@/lib/api/settings";
import { cn } from "@/lib/utils/cn";
import { Pagination } from "../reservations/pagination";
import {
  KindIcon,
  TagPill,
  focusRing,
  groupByDay,
  notificationTabs,
  stampLabel,
  toNotificationView,
  useMarkNotificationsRead,
  type NotificationTabId,
  type NotificationView,
} from "./notification-parts";

const pageSize = 7;

function NotificationRow({
  item,
  onOpen,
}: {
  item: NotificationView;
  onOpen: () => void;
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
        <KindIcon category={item.category} />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink">
            {item.title}
            {!item.read ? <span className="sr-only"> (unread)</span> : null}
          </p>
          {item.message ? (
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              {item.message}
            </p>
          ) : null}
          <p className="mt-1 text-xs text-ink-muted">{stampLabel(item)}</p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-4 pl-[50px] sm:w-[300px] sm:shrink-0 sm:pl-0">
        {item.tag ? <TagPill tag={item.tag} /> : <span />}
        {item.link ? (
          <Link
            href={item.link.href}
            onClick={onOpen}
            className={cn(
              "flex items-center gap-1.5 rounded text-[13px] font-semibold whitespace-nowrap text-brand-600 hover:text-brand-700",
              focusRing,
            )}
          >
            {item.link.label}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        ) : null}
      </div>
    </li>
  );
}

export function NotificationsPage() {
  const { propertyId, routeKey, can } = useWorkspace();
  const [tab, setTab] = useState<NotificationTabId>("all");
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(1);
  const markRead = useMarkNotificationsRead();

  const query: NotificationQuery = {
    page,
    pageSize,
    unreadOnly: tab === "unread" ? true : undefined,
    category: category === "all" ? undefined : category,
  };
  const listQuery = useQuery({
    queryKey: notificationKeys.list(propertyId, query),
    queryFn: () => notificationsApi.list(propertyId, query),
    placeholderData: keepPreviousData,
  });
  const listUnread = unreadOf(listQuery.data);
  const unreadQuery = useQuery({
    queryKey: notificationKeys.unread(propertyId),
    queryFn: () =>
      notificationsApi.list(propertyId, { unreadOnly: true, pageSize: 1 }),
    enabled: listQuery.isSuccess && listUnread === undefined,
  });
  const preferencesQuery = useQuery({
    queryKey: settingsKeys.notifications(propertyId),
    queryFn: () => settingsApi.notificationPreferences(propertyId),
  });

  const categoryOptions = [
    { value: "all", label: "All categories" },
    ...[
      ...new Map(
        (preferencesQuery.data ?? []).map((row) => [
          row.category,
          row.label ?? humanize(row.category),
        ]),
      ),
    ].map(([value, label]) => ({ value, label })),
  ];

  const unread =
    listUnread ??
    unreadOf(unreadQuery.data) ??
    unreadQuery.data?.pagination.total ??
    0;
  const items = (listQuery.data?.items ?? []).map((item) =>
    toNotificationView(item, routeKey, can),
  );
  const total = listQuery.data?.pagination.total ?? items.length;
  const pageCount = Math.max(1, listQuery.data?.pagination.totalPages ?? 1);
  const currentPage = Math.min(page, pageCount);
  const start = (currentPage - 1) * pageSize;
  const groups = groupByDay(items);
  const filtered = category !== "all" || tab !== "all";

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
          onClick={() => markRead.mutate({ all: true })}
          disabled={unread === 0 || markRead.isPending}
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
          {categoryOptions.length > 1 ? (
            <SelectMenu
              label="Category"
              value={category}
              onChange={resetPage(setCategory)}
              options={categoryOptions}
              align="end"
              className="w-[170px] [&>button]:h-10"
            />
          ) : null}
        </div>
      </div>

      <FormAlert error={markRead.error} className="mt-4" />

      <section className="mt-4 rounded-xl border border-line bg-surface p-4 sm:p-5">
        {listQuery.isPending ? (
          <PageSpinner />
        ) : listQuery.isError ? (
          <LoadError
            error={listQuery.error}
            onRetry={() => listQuery.refetch()}
            retrying={listQuery.isFetching}
          />
        ) : groups.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-brand-50 text-brand-600">
              <Bell className="size-6" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <p className="mt-4 text-sm font-bold text-ink">
              {filtered ? "No matching notifications" : "You're all caught up"}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              {filtered ? (
                "Try a different tab or category."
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
                      onOpen={() => {
                        if (!item.read)
                          markRead.mutate({ notificationIds: [item.id] });
                      }}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}

        {listQuery.isSuccess && total > 0 ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <p className="text-xs text-ink-muted">
              Showing {start + 1} to {Math.min(start + items.length, total)} of{" "}
              {total} notifications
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
