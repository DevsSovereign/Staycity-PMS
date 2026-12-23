"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { Menu, menuItemClasses } from "@/components/ui/menu";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "./detail-card";

export type ReservationAction = {
  id: string;
  label: string;
  danger?: boolean;
  href?: string;
};

export function ActionsMenu({
  actions,
  onAction,
}: {
  actions: ReservationAction[];
  onAction: (id: string) => void;
}) {
  return (
    <Menu
      align="end"
      triggerLabel="More"
      triggerClassName={(open) =>
        cn(
          "inline-flex h-11 items-center gap-2 rounded-lg border bg-surface px-5 text-[13px] font-semibold text-ink transition-colors hover:border-line-strong",
          open ? "border-line-strong" : "border-line",
          focusRing,
        )
      }
      panelClassName="w-52"
      trigger={(open) => (
        <>
          More
          <ChevronDown
            className={cn("size-4 transition-transform", open && "rotate-180")}
          />
        </>
      )}
    >
      {(close) =>
        actions.map((action) =>
          action.href ? (
            <Link
              key={action.id}
              href={action.href}
              role="menuitem"
              onClick={close}
              className={cn(menuItemClasses, "text-[13px]")}
            >
              {action.label}
            </Link>
          ) : (
            <button
              key={action.id}
              type="button"
              role="menuitem"
              onClick={() => {
                close();
                onAction(action.id);
              }}
              className={cn(
                menuItemClasses,
                "text-[13px]",
                action.danger && "text-danger",
              )}
            >
              {action.label}
            </button>
          ),
        )
      }
    </Menu>
  );
}
