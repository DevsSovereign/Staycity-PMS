"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Bell, X } from "lucide-react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { FormAlert } from "@/components/ui/form-alert";
import { LoadError } from "@/components/ui/load-error";
import { PageSpinner } from "@/components/ui/page-spinner";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import {
  notificationKeys,
  notificationsApi,
  unreadOf,
  type NotificationQuery,
} from "@/lib/api/notifications";
import { cn } from "@/lib/utils/cn";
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

function NotificationItem({
  item,
  onOpen,
}: {
  item: NotificationView;
  onOpen: () => void;
}) {
  return (
    <li
      className={cn(
        "border-b border-line px-5 py-4 last:border-b-0",
        !item.read && "bg-brand-50/60",
      )}
    >
      <div className="flex items-start gap-3">
        <KindIcon category={item.category} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[13px] font-semibold text-ink">
              {item.title}
              {!item.read ? <span className="sr-only"> (unread)</span> : null}
            </p>
            {item.tag ? <TagPill tag={item.tag} /> : null}
          </div>
          {item.message ? (
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              {item.message}
            </p>
          ) : null}
          <p className="mt-1 text-[11px] text-ink-muted">{stampLabel(item)}</p>
        </div>
      </div>
      {item.link ? (
        <Link
          href={item.link.href}
          onClick={onOpen}
          className={cn(
            "mt-3 flex w-fit items-center gap-1.5 rounded text-xs font-semibold text-brand-600 hover:text-brand-700",
            focusRing,
          )}
        >
          {item.link.label}
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      ) : null}
    </li>
  );
}

const panelLimit = 6;

type NotificationsPanelProps = {
  propertyId?: string;
  onClose: () => void;
};

export function NotificationsPanel({ onClose }: NotificationsPanelProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState(false);
  const titleId = useId();
  const { propertyId, routeKey, can } = useWorkspace();
  const [tab, setTab] = useState<NotificationTabId>("all");
  const query: NotificationQuery = {
    page: 1,
    pageSize: panelLimit,
    unreadOnly: tab === "unread" ? true : undefined,
  };
  const listQuery = useQuery({
    queryKey: notificationKeys.list(propertyId, query),
    queryFn: () => notificationsApi.list(propertyId, query),
  });
  const listUnread = unreadOf(listQuery.data);
  const unreadQuery = useQuery({
    queryKey: notificationKeys.unread(propertyId),
    queryFn: () =>
      notificationsApi.list(propertyId, { unreadOnly: true, pageSize: 1 }),
    enabled: listQuery.isSuccess && listUnread === undefined,
  });
  const markRead = useMarkNotificationsRead();
  const unread =
    listUnread ??
    unreadOf(unreadQuery.data) ??
    unreadQuery.data?.pagination.total ??
    0;
  const items = (listQuery.data?.items ?? []).map((item) =>
    toNotificationView(item, routeKey, can),
  );

  const requestClose = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onClose();
      return;
    }
    setClosing(true);
  };

  const closeRef = useRef(requestClose);
  useEffect(() => {
    closeRef.current = requestClose;
  });

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      previous?.focus();
    };
  }, []);

  const groups = groupByDay(items);
  const verifiedEmpty =
    tab === "all" && listQuery.isSuccess && items.length === 0;

  return createPortal(
    <>
      <div
        aria-hidden="true"
        onClick={requestClose}
        className={cn(
          "fixed inset-0 z-40 bg-ink/25 backdrop-blur-[3px] motion-reduce:animate-none",
          closing ? "animate-fade-out" : "animate-fade-in",
        )}
      />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onAnimationEnd={(e) => {
          if (closing && e.target === e.currentTarget) onClose();
        }}
        className={cn(
          "fixed top-[68px] right-3 bottom-3 z-40 flex w-[calc(100%-1.5rem)] max-w-[400px] flex-col overflow-hidden rounded-2xl bg-surface shadow-[0_16px_48px_-12px_rgba(16,25,40,0.28)] outline-none motion-reduce:animate-none",
          closing ? "animate-panel-out" : "animate-panel-in",
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 pt-5 pb-4">
          <div className="min-w-0">
            <h2 id={titleId} className="text-xl font-bold text-ink">
              Notification
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              Stay updated on important property activities and actions that
              need your attention.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {unread > 0 ? (
              <span className="inline-flex h-6 items-center rounded-full bg-brand-50 px-2.5 text-[11px] font-semibold text-brand-600">
                {unread} unread
              </span>
            ) : null}
            <button
              type="button"
              aria-label="Close"
              onClick={requestClose}
              className={cn(
                "flex size-8 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-canvas hover:text-ink",
                focusRing,
              )}
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {listQuery.isPending ? (
          <PageSpinner />
        ) : listQuery.isError ? (
          <LoadError
            error={listQuery.error}
            onRetry={() => listQuery.refetch()}
            retrying={listQuery.isFetching}
          />
        ) : verifiedEmpty ? (
          <EmptyState />
        ) : (
          <>
            <div className="flex items-center justify-between gap-3 border-b border-line px-5">
              <div
                role="tablist"
                aria-label="Notification filters"
                className="flex gap-1"
              >
                {notificationTabs.map((item) => {
                  const active = item.id === tab;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setTab(item.id)}
                      className={cn(
                        "-mb-px border-b-2 px-2.5 py-3 text-xs transition-colors",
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
              <button
                type="button"
                onClick={() => markRead.mutate({ all: true })}
                disabled={unread === 0 || markRead.isPending}
                className={cn(
                  "rounded text-xs font-semibold text-brand-600 hover:text-brand-700 disabled:pointer-events-none disabled:text-ink-muted",
                  focusRing,
                )}
              >
                Mark all as read
              </button>
            </div>

            <FormAlert error={markRead.error} className="mx-5 mt-3" />
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
              {groups.length === 0 ? (
                <EmptyState />
              ) : (
                groups.map((group) => (
                  <section key={group.label} aria-label={group.label}>
                    <h3 className="border-b border-line bg-surface px-5 pt-4 pb-2 text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
                      {group.label}
                    </h3>
                    <ul>
                      {group.items.map((item) => (
                        <NotificationItem
                          key={item.id}
                          item={item}
                          onOpen={() => {
                            if (!item.read)
                              markRead.mutate({ notificationIds: [item.id] });
                            requestClose();
                          }}
                        />
                      ))}
                    </ul>
                  </section>
                ))
              )}
            </div>

            <div className="border-t border-line p-4">
              <Link
                href={`/properties/${routeKey}/notifications`}
                onClick={requestClose}
                className={cn(
                  "flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-brand-500/50 text-[13px] font-semibold text-brand-600 transition-colors hover:bg-brand-50",
                  focusRing,
                )}
              >
                View all notifications
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </>
        )}
      </div>
    </>,
    document.body,
  );
}

function EmptyState() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-brand-50 text-brand-600">
        <Bell className="size-6" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <p className="mt-4 text-sm font-bold text-ink">
        You&apos;re all caught up
      </p>
      <p className="mt-2 text-xs leading-relaxed text-ink-muted">
        There are no new notifications at the moment.
        <br />
        We&apos;ll let you know when something needs your attention.
      </p>
    </div>
  );
}
