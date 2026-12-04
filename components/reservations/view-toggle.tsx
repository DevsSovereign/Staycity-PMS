"use client";

import { Calendar, List, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type ReservationView = "list" | "calendar";

const views: { id: ReservationView; label: string; icon: LucideIcon }[] = [
  { id: "list", label: "List", icon: List },
  { id: "calendar", label: "Calendar", icon: Calendar },
];

type ViewToggleProps = {
  value: ReservationView;
  onChange: (value: ReservationView) => void;
};

export function ViewToggle({ value, onChange }: ViewToggleProps) {
  return (
    <div
      role="group"
      aria-label="Reservation view"
      className="flex h-11 items-center gap-1 rounded-lg border border-line bg-surface p-1"
    >
      {views.map(({ id, label, icon: Icon }) => {
        const active = id === value;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(id)}
            className={cn(
              "flex h-full items-center gap-1.5 rounded-md px-3 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30",
              active
                ? "bg-brand-50 text-brand-500"
                : "text-ink hover:bg-canvas",
            )}
          >
            <Icon className="size-4" strokeWidth={1.75} />
            {label}
          </button>
        );
      })}
    </div>
  );
}
