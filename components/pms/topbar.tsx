"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Building2,
  Check,
  ChevronDown,
  Menu as MenuIcon,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Menu, menuItemClasses } from "@/components/ui/menu";
import {
  useDashboardComplete,
  useDashboardPersona,
} from "@/lib/dashboard/dashboard-preview-store";
import { usePublication } from "@/lib/dashboard/publication-store";
import { modelPropertyNames } from "@/lib/data/unit-records";
import { useDeskPreview } from "@/lib/front-desk/front-desk-store";
import { useNotifications } from "@/lib/notifications/notification-store";
import { useInventoryModel } from "@/lib/rooms/unit-store";
import { useAccount } from "@/lib/settings/settings-store";
import { cn } from "@/lib/utils/cn";
import { NotificationsPanel } from "./notifications-panel";

export type PropertySummary = {
  id: string;
  name: string;
  isPublished: boolean;
  role: string;
};

type TopbarProps = {
  property: PropertySummary;
  properties: PropertySummary[];
  onOpenNav: () => void;
};

export function Topbar({ property, properties, onOpenNav }: TopbarProps) {
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const unread = useNotifications(property.id).filter(
    (item) => !item.read,
  ).length;
  const { finalChecks } = usePublication(property.id);
  const account = useAccount();
  const persona = useDashboardPersona();
  const desk = useDeskPreview();
  const onDesk = usePathname().includes("/front-desk");
  const name = (onDesk ? null : persona?.name) ?? account.name;
  const roleLabel = onDesk
    ? desk.role === "manager"
      ? "Property Manager"
      : "Front Desk"
    : (persona?.role ?? property.role);
  const model = useInventoryModel();
  const previewName = onDesk
    ? desk.type === "shortlet"
      ? "Lekki Seaview Apartments"
      : null
    : model === "hotel"
      ? null
      : modelPropertyNames[model];
  const propertyName = previewName ?? property.name;
  const dashboardComplete = useDashboardComplete(
    property.id,
    property.isPublished,
  );
  const published =
    onDesk ||
    Boolean(previewName) ||
    dashboardComplete ||
    finalChecks === "passed";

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
          triggerLabel={`Current property: ${propertyName}`}
          triggerClassName="flex h-[42px] w-full min-w-0 items-center justify-between gap-3 sm:gap-6 rounded-lg border border-line bg-surface px-3 text-sm text-ink transition-colors hover:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 sm:min-w-[266px]"
          trigger={
            <>
              <span className="flex min-w-0 items-center gap-2">
                <Building2
                  className="size-4 shrink-0 text-ink-muted"
                  strokeWidth={1.75}
                />
                <span className="truncate font-semibold">{propertyName}</span>
              </span>
              <ChevronDown className="size-4 shrink-0 text-ink-muted" />
            </>
          }
          panelClassName="w-full min-w-64"
        >
          {(close) => (
            <>
              {properties.map((item) => (
                <Link
                  key={item.id}
                  href={`/properties/${item.id}/reservations`}
                  role="menuitem"
                  onClick={close}
                  className={menuItemClasses}
                >
                  <span className="flex-1 truncate">
                    {item.id === property.id ? propertyName : item.name}
                  </span>
                  {item.id === property.id ? (
                    <Check className="size-4 text-brand-500" />
                  ) : null}
                </Link>
              ))}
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
          <Avatar name={name} className="size-8 text-xs" />
          <div className="hidden sm:block">
            <p className="text-sm leading-tight font-semibold text-ink">
              {name}
            </p>
            <p className="text-xs leading-tight text-ink-subtle">{roleLabel}</p>
          </div>
        </div>
      </div>
      {notificationsOpen ? (
        <NotificationsPanel
          propertyId={property.id}
          onClose={() => setNotificationsOpen(false)}
        />
      ) : null}
    </header>
  );
}
