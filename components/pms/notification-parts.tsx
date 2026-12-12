import {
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
import type {
  NotificationKind,
  NotificationTag,
  PmsNotification,
} from "@/lib/notifications/notification-store";
import { cn } from "@/lib/utils/cn";

export const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30";

export const notificationTabs = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "action", label: "Action Required" },
] as const;

export type NotificationTabId = (typeof notificationTabs)[number]["id"];

const kindIcons: Record<NotificationKind, { icon: LucideIcon; tone: string }> =
  {
    reservation: { icon: CalendarDays, tone: "bg-brand-50 text-brand-600" },
    "arrival-risk": { icon: TriangleAlert, tone: "bg-[#fdecec] text-danger" },
    "housekeeping-done": {
      icon: CircleCheck,
      tone: "bg-success-50 text-success",
    },
    maintenance: { icon: Wrench, tone: "bg-[#eaf2fb] text-brand-600" },
    payment: { icon: Wallet, tone: "bg-[#eaf2fb] text-brand-600" },
    cancellation: { icon: CalendarX2, tone: "bg-[#fdecec] text-danger" },
    checkout: { icon: LogOut, tone: "bg-[#f1ebfd] text-[#7c3aed]" },
    rate: { icon: Tag, tone: "bg-[#f1ebfd] text-[#7c3aed]" },
  };

const tagStyles: Record<NotificationTag, { label: string; tone: string }> = {
  new: { label: "New", tone: "bg-brand-50 text-brand-600" },
  urgent: { label: "Urgent", tone: "bg-[#fdecec] text-danger" },
  done: { label: "Done", tone: "bg-success-50 text-success" },
  due: { label: "Due", tone: "bg-[#fef3e6] text-[#b25e09]" },
};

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

function dayOffset(iso: string) {
  const date = new Date(iso);
  const today = new Date();
  date.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  return Math.round((today.getTime() - date.getTime()) / 86400000);
}

function groupLabel(iso: string) {
  const offset = dayOffset(iso);
  if (offset === 0) return "Today";
  if (offset === 1) return "Yesterday";
  return dateFormat.format(new Date(iso));
}

export function stampLabel(item: PmsNotification) {
  const offset = dayOffset(item.at);
  const time = timeFormat.format(new Date(item.at));
  if (offset === 0) return `${time} · ${item.module}`;
  if (offset === 1)
    return `Yesterday, ${time.replace(/^0/, "")} · ${item.module}`;
  return `${dateFormat.format(new Date(item.at))}, ${time.replace(/^0/, "")} · ${item.module}`;
}

export function filterByTab(items: PmsNotification[], tab: NotificationTabId) {
  return items.filter((item) =>
    tab === "unread"
      ? !item.read
      : tab === "action"
        ? item.actionRequired
        : true,
  );
}

export function groupByDay(items: PmsNotification[]) {
  const groups: { label: string; items: PmsNotification[] }[] = [];
  for (const item of items) {
    const label = groupLabel(item.at);
    const group = groups.find((entry) => entry.label === label);
    if (group) group.items.push(item);
    else groups.push({ label, items: [item] });
  }
  return groups;
}

export function KindIcon({ kind }: { kind: NotificationKind }) {
  const { icon: Icon, tone } = kindIcons[kind];
  return (
    <span
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-lg",
        tone,
      )}
    >
      <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
    </span>
  );
}

export function TagPill({ tag }: { tag: NotificationTag }) {
  const style = tagStyles[tag];
  return (
    <span
      className={cn(
        "inline-flex h-5 shrink-0 items-center rounded-full px-2 text-[10px] font-semibold",
        style.tone,
      )}
    >
      {style.label}
    </span>
  );
}
