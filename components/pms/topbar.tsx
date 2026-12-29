"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  Building2,
  Check,
  ChevronDown,
  Menu as MenuIcon,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Menu, menuItemClasses } from "@/components/ui/menu";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import {
  notificationKeys,
  notificationsApi,
  type NotificationList,
} from "@/lib/api/notifications";
import { describeRoles, propertyHref } from "@/lib/api/workspace";
import { cn } from "@/lib/utils/cn";
import { NotificationsPanel } from "./notifications-panel";
import { ChatLauncher } from "@/components/support-chat/chat-launcher";

const UNREAD_POLL_MS = 60_000;

export function Topbar({ onOpenNav }: { onOpenNav: () => void }) {
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const { property, properties, propertyId, routeKey, roles, displayName } =
    useWorkspace();

  const unreadQuery = useQuery({
    queryKey: notificationKeys.unread(propertyId),
    queryFn: () =>
      notificationsApi.list(propertyId, { unreadOnly: true, pageSize: 1 }),
    refetchInterval: UNREAD_POLL_MS,
  });
  const unreadData = unreadQuery.data as
    (NotificationList & { unread?: number }) | undefined;
  const unread =
    unreadData?.unread ??
    unreadData?.unreadCount ??
    unreadData?.pagination?.total ??
    0;
  const published = property.publicationStatus === "PUBLISHED";

  return (
    <header className="sticky top-0 z-20 flex h-[56px] shrink-0 items-center justify-between gap-4 bg-surface px-4 shadow-[0_1px_0_#f2f2f2] sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenNav}
          aria-label="Open navigation"
          className="flex size-10 shrink-0 items-center justify-center rounded-lg text-ink hover:bg-canvas lg:hidden"
        >
          <MenuIcon className="size-5" />
        </button>

        <Menu
          className="min-w-0"
          triggerLabel={`Current property: ${property.name}`}
          triggerClassName="flex h-[42px] w-full min-w-0 items-center justify-between gap-3 sm:gap-6 rounded-lg border border-line bg-surface px-3 text-sm text-ink transition-colors hover:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 sm:min-w-[266px]"
          trigger={
            <>
              <span className="flex min-w-0 items-center gap-2">
                <Building2
                  className="size-4 shrink-0 text-ink-muted"
                  strokeWidth={1.75}
                />
                <span className="truncate font-semibold">{property.name}</span>
              </span>
              <ChevronDown className="size-4 shrink-0 text-ink-muted" />
            </>
          }
          panelClassName="w-full min-w-64"
        >
          {(close) => (
            <>
              {properties.map((item) => {
                const current = item.propertyId === propertyId;
                return (
                  <Link
                    key={item.propertyId}
                    href={propertyHref(item)}
                    role="menuitem"
                    onClick={close}
                    className={menuItemClasses}
                  >
                    <span className="flex-1 truncate">{item.propertyName}</span>
                    {current ? (
                      <Check className="size-4 text-brand-500" />
                    ) : null}
                  </Link>
                );
              })}
              <div className="my-1 h-px bg-line" />
              <Link
                href="/properties"
                role="menuitem"
                onClick={close}
                className={cn(menuItemClasses, "text-brand-500")}
              >
                View all properties
              </Link>
            </>
          )}
        </Menu>

        {published ? (
          <span className="hidden shrink-0 rounded-full bg-success-50 px-2.5 py-0.5 text-xs font-semibold text-success sm:inline">
            Published
          </span>
        ) : (
          <span className="hidden shrink-0 rounded-full bg-[#fef3e6] px-2.5 py-0.5 text-xs font-semibold text-[#b25e09] sm:inline">
            Marketplace unpublished
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-3 sm:gap-4">
        <ChatLauncher />
        <button
          type="button"
          aria-label={
            unread > 0 ? `Notifications, ${unread} unread` : "Notifications"
          }
          aria-haspopup="dialog"
          aria-expanded={notificationsOpen}
          onClick={() => setNotificationsOpen(true)}
          className="relative flex size-9 items-center justify-center rounded-full border border-line bg-canvas text-ink-muted transition-colors hover:bg-line/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
        >
          <Bell className="size-4" strokeWidth={1.75} />
          {unread > 0 ? (
            <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-notification px-1 text-[10px] font-semibold text-white">
              {unread}
            </span>
          ) : null}
        </button>

        <div className="flex items-center gap-2.5">
          <Avatar name={displayName} className="size-8 text-xs" />
          <div className="hidden sm:block">
            <p className="text-sm leading-tight font-semibold text-ink">
              {displayName}
            </p>
            <p className="text-xs leading-tight text-ink-subtle">
              {describeRoles(roles)}
            </p>
          </div>
        </div>
      </div>
      {notificationsOpen ? (
        <NotificationsPanel
          propertyId={routeKey}
          onClose={() => setNotificationsOpen(false)}
        />
      ) : null}
    </header>
  );
}
