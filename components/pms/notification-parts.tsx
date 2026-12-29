"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  CalendarDays,
  CalendarX2,
  CircleCheck,
  LogOut,
  Tag,
  TriangleAlert,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { humanize } from "@/lib/api/labels";
import { requiredPermissions } from "@/lib/navigation/route-access";
import {
  notificationKeys,
  notificationsApi,
  type HmsNotification,
  type MarkRead,
} from "@/lib/api/notifications";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";

export const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30";

export const notificationTabs = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
] as const;

export type NotificationTabId = (typeof notificationTabs)[number]["id"];

export type NotificationView = {
  id: string;
  title: string;
  message: string | null;
  at: string | null;
  module: string | null;
  category: string;
  tag: string | null;
  read: boolean;
  link: { label: string; href: string } | null;
};

const kindIcons: { match: RegExp; icon: LucideIcon; tone: string }[] = [
  { match: /CANCEL/, icon: CalendarX2, tone: "bg-[#fdecec] text-danger" },
  {
    match: /RISK|ALERT|URGENT/,
    icon: TriangleAlert,
    tone: "bg-[#fdecec] text-danger",
  },
  {
    match: /CHECK_?OUT|DEPART/,
    icon: LogOut,
    tone: "bg-[#f1ebfd] text-[#7c3aed]",
  },
  {
    match: /RESERV|BOOK|ARRIV|FRONT/,
    icon: CalendarDays,
    tone: "bg-brand-50 text-brand-600",
  },
  {
    match: /HOUSEKEEP|CLEAN/,
    icon: CircleCheck,
    tone: "bg-success-50 text-success",
  },
  {
    match: /MAINT|ISSUE|BLOCK/,
    icon: Wrench,
    tone: "bg-[#eaf2fb] text-brand-600",
  },
  {
    match: /PAY|FINANCE|REFUND|PAYOUT|BILL/,
    icon: Wallet,
    tone: "bg-[#eaf2fb] text-brand-600",
  },
  {
    match: /RATE|PROMO|INVENT|ROOM/,
    icon: Tag,
    tone: "bg-[#f1ebfd] text-[#7c3aed]",
  },
];

const urgentTag = /URGENT|HIGH|CRITICAL|ACTION/;

const timeFormat = new Intl.DateTimeFormat("en-US", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
});

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function linkFor(
  item: HmsNotification,
  routeKey: string,
  can: (permission: string) => boolean,
) {
  const raw =
    item.link?.href ?? item.link?.path ?? item.href ?? item.actionUrl ?? null;
  if (!raw) return null;
  if (!/^https?:/.test(raw)) {
    const path = raw
      .replace(/^\/properties\/[^/]+\/?/, "")
      .replace(/^\//, "")
      .split(/[?#]/)[0];
    if (!requiredPermissions(path).every(can)) return null;
  }
  const href =
    raw.startsWith("/") || /^https?:/.test(raw)
      ? raw
      : `/properties/${routeKey}/${raw}`;
  return { label: item.link?.label ?? item.actionLabel ?? "View", href };
}

export function toNotificationView(
  item: HmsNotification,
  routeKey: string,
  can: (permission: string) => boolean,
): NotificationView {
  const tag =
    item.severity ??
    item.priority ??
    (item.actionRequired ? "ACTION_REQUIRED" : null);
  return {
    id: item.id,
    title: item.title,
    message: item.message ?? item.body ?? null,
    at: item.createdAt ?? item.at ?? null,
    module: item.module ?? (item.category ? humanize(item.category) : null),
    category: (item.category ?? "").toUpperCase(),
    tag,
    read: item.read ?? Boolean(item.readAt),
    link: linkFor(item, routeKey, can),
  };
}

function dayOffset(iso: string) {
  const date = new Date(iso);
  const today = new Date();
  date.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  return Math.round((today.getTime() - date.getTime()) / 86400000);
}

function groupLabel(iso: string | null) {
  if (!iso) return "Earlier";
  const offset = dayOffset(iso);
  if (offset === 0) return "Today";
  if (offset === 1) return "Yesterday";
  return dateFormat.format(new Date(iso));
}

export function stampLabel(item: NotificationView) {
  const suffix = item.module ? ` · ${item.module}` : "";
  if (!item.at) return item.module ?? "";
  const offset = dayOffset(item.at);
  const time = timeFormat.format(new Date(item.at));
  if (offset === 0) return `${time}${suffix}`;
  if (offset === 1) return `Yesterday, ${time.replace(/^0/, "")}${suffix}`;
  return `${dateFormat.format(new Date(item.at))}, ${time.replace(/^0/, "")}${suffix}`;
}

export function groupByDay(items: NotificationView[]) {
  const groups: { label: string; items: NotificationView[] }[] = [];
  for (const item of items) {
    const label = groupLabel(item.at);
    const group = groups.find((entry) => entry.label === label);
    if (group) group.items.push(item);
    else groups.push({ label, items: [item] });
  }
  return groups;
}

export function KindIcon({ category }: { category: string }) {
  const match = kindIcons.find((entry) => entry.match.test(category));
  const Icon = match?.icon ?? Bell;
  return (
    <span
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-lg",
        match?.tone ?? "bg-brand-50 text-brand-600",
      )}
    >
      <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
    </span>
  );
}

export function TagPill({ tag }: { tag: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 shrink-0 items-center rounded-full px-2 text-[10px] font-semibold",
        urgentTag.test(tag.toUpperCase())
          ? "bg-[#fdecec] text-danger"
          : "bg-brand-50 text-brand-600",
      )}
    >
      {humanize(tag)}
    </span>
  );
}

export function useMarkNotificationsRead() {
  const { propertyId } = useWorkspace();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: MarkRead) => notificationsApi.markRead(propertyId, body),
    onSuccess: (_, body) => {
      if ("all" in body && body.all)
        toast({ title: "All notifications marked as read" });
    },
    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: notificationKeys.all(propertyId),
      }),
  });
}
