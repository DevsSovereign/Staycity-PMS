"use client";

import { Check, ChevronDown } from "lucide-react";
import { Menu, menuItemClasses } from "@/components/ui/menu";
import { cn } from "@/lib/utils/cn";
import { focusRing, outlineButton } from "./detail-card";

export type ReservationAction = {
  id: string;
  label: string;
  danger?: boolean;
};

export function RoomMenu({
  rooms,
  value,
  onChange,
}: {
  rooms: string[];
  value: string | null;
  onChange: (room: string) => void;
}) {
  const label = value ? "Change room" : "Assign room";

  return (
    <Menu
      floating
      align="end"
      triggerLabel={label}
      triggerClassName={outlineButton}
      panelClassName="max-h-64 w-48 overflow-y-auto"
      trigger={label}
    >
      {(close) =>
        rooms.map((room) => (
          <button
            key={room}
            type="button"
            role="menuitemradio"
            aria-checked={room === value}
            onClick={() => {
              close();
              if (room !== value) onChange(room);
            }}
            className={cn(menuItemClasses, "justify-between text-[13px]")}
          >
            {room}
            {room === value ? (
              <Check className="size-4 text-brand-500" />
            ) : null}
          </button>
        ))
      }
    </Menu>
  );
}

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
        actions.map((action) => (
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
        ))
      }
    </Menu>
  );
}
