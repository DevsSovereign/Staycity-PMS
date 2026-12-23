import { request } from "./client";
import type { PageQuery, Pagination, Timestamp } from "./types";

export type NotificationQuery = PageQuery & {
  unreadOnly?: boolean;
  category?: string;
};

export type MarkRead = { notificationIds: string[] } | { all: true };

export type HmsNotification = {
  id: string;
  category?: string | null;
  title: string;
  message?: string | null;
  body?: string | null;
  createdAt?: Timestamp;
  at?: Timestamp;
  read?: boolean;
  readAt?: Timestamp | null;
  mandatory?: boolean;
  actionRequired?: boolean;
  severity?: string | null;
  priority?: string | null;
  module?: string | null;
  link?: {
    label?: string | null;
    path?: string | null;
    href?: string | null;
  } | null;
  href?: string | null;
  actionUrl?: string | null;
  actionLabel?: string | null;
};

export type NotificationList = {
  items: HmsNotification[];
  pagination: Pagination & { limit?: number };
  unread?: number;
  unreadCount?: number;
  mandatoryCategories?: string[];
};

export function unreadOf(list: NotificationList | undefined) {
  if (!list) return undefined;
  if (typeof list.unread === "number") return list.unread;
  if (typeof list.unreadCount === "number") return list.unreadCount;
  return undefined;
}

export const notificationsApi = {
  list: (propertyId: string, query: NotificationQuery = {}) =>
    request<NotificationList>("hms/notifications", {
      propertyId,
      query,
    }),

  markRead: (propertyId: string, body: MarkRead) =>
    request<unknown>("hms/notifications/read", {
      method: "POST",
      propertyId,
      body,
    }),
};

export const notificationKeys = {
  all: (propertyId: string) => ["notifications", propertyId] as const,
  list: (propertyId: string, query: NotificationQuery) =>
    ["notifications", propertyId, "list", query] as const,
  unread: (propertyId: string) =>
    ["notifications", propertyId, "unread"] as const,
};
