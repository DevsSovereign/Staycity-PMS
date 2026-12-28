"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronUp, LogOut } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { useSignOut } from "@/lib/api/use-session";
import {
  navFooterItems,
  navSections,
  type NavItem,
} from "@/lib/navigation/pms-nav";
import { cn } from "@/lib/utils/cn";
import { GlobalSearch } from "./global-search";

type SidebarProps = {
  propertyId: string;
  open: boolean;
  onNavigate: () => void;
};

export function Sidebar({ propertyId, open, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const { can } = useWorkspace();
  const signOut = useSignOut();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const toggleSection = (title: string) =>
    setCollapsed((current) => ({ ...current, [title]: !current[title] }));

  const itemClasses =
    "flex h-10 items-center gap-3 rounded-lg px-5 text-sm text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60";

  const visible = (item: NavItem) => !item.permission || can(item.permission);

  const renderItem = ({ label, slug, icon: Icon }: NavItem) => {
    const href = `/properties/${propertyId}/${slug}`;
    const active = pathname === href || pathname.startsWith(`${href}/`);

    return (
      <li key={slug}>
        <Link
          href={href}
          onClick={onNavigate}
          aria-current={active ? "page" : undefined}
          className={cn(
            itemClasses,
            active ? "bg-brand-500 font-medium" : "hover:bg-white/10",
          )}
        >
          <Icon className="size-[18px] shrink-0" strokeWidth={1.75} />
          {label}
        </Link>
      </li>
    );
  };

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-40 flex w-60 shrink-0 flex-col bg-sidebar text-white transition-transform duration-200",
        "lg:static lg:h-dvh lg:translate-x-0",
        open ? "translate-x-0" : "-translate-x-full",
      )}
    >
      <div className="px-4 pt-3.5">
        <Link
          href="/properties"
          onClick={onNavigate}
          className="inline-block rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          <Logo className="h-[30px]" />
        </Link>
      </div>

      <div className="mt-5 px-4">
        <GlobalSearch onNavigate={onNavigate} />
      </div>

      <nav
        aria-label="Property navigation"
        className="scrollbar-none mt-8 flex-1 overflow-y-auto px-4 pb-2"
      >
        {navSections.map((section) => {
          const isCollapsed = collapsed[section.title];
          const items = section.items.filter(visible);
          if (items.length === 0) return null;

          return (
            <div key={section.title} className="mt-5 first:mt-0">
              <button
                type="button"
                onClick={() => toggleSection(section.title)}
                aria-expanded={!isCollapsed}
                className="flex h-8 w-full items-center justify-between rounded px-5 text-[11px] font-semibold tracking-wide uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                {section.title}
                <ChevronUp
                  className={cn(
                    "size-4 transition-transform",
                    isCollapsed && "rotate-180",
                  )}
                  strokeWidth={2}
                />
              </button>
              {isCollapsed ? null : (
                <ul className="mt-1 flex flex-col gap-1">
                  {items.map(renderItem)}
                </ul>
              )}
            </div>
          );
        })}

        <hr className="my-4 border-white/40" />

        <ul className="flex flex-col gap-1">
          {navFooterItems.filter(visible).map(renderItem)}
        </ul>
      </nav>

      <div className="px-4 pt-2 pb-4">
        <button
          type="button"
          onClick={() => signOut.mutate()}
          disabled={signOut.isPending}
          className={cn(itemClasses, "w-full hover:bg-white/10")}
        >
          <LogOut className="size-[18px] shrink-0" strokeWidth={1.75} />
          Sign out
        </button>
      </div>
    </aside>
  );
}
