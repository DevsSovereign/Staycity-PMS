"use client";

import { MoreVertical } from "lucide-react";
import Link from "next/link";
import { Menu, menuItemClasses } from "@/components/ui/menu";
import type { Reservation } from "@/lib/data/reservations";
import { useReservationHref } from "@/lib/hooks/use-reservation-href";
import { cn } from "@/lib/utils/cn";

const actionsByStatus: Record<Reservation["status"], string[]> = {
  confirmed: [
    "View reservation",
    "Edit reservation",
    "Check in",
    "Cancel reservation",
  ],
  "checked-in": ["View reservation", "Edit reservation", "Check out"],
  "checked-out": ["View reservation", "Print invoice"],
  cancelled: ["View reservation"],
  "no-show": ["View reservation"],
};

export function RowActions({ reservation }: { reservation: Reservation }) {
  const reservationHref = useReservationHref();

  return (
    <Menu
      floating
      align="end"
      triggerLabel={`Actions for ${reservation.reference}`}
      triggerClassName="flex size-8 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-line/50 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
      trigger={<MoreVertical className="size-4" />}
    >
      {(close) =>
        actionsByStatus[reservation.status].map((action) =>
          action === "View reservation" ? (
            <Link
              key={action}
              href={reservationHref(reservation.reference)}
              role="menuitem"
              onClick={close}
              className={cn(menuItemClasses, "text-[13px]")}
            >
              {action}
            </Link>
          ) : (
            <button
              key={action}
              type="button"
              role="menuitem"
              onClick={close}
              className={cn(
                menuItemClasses,
                "text-[13px]",
                action === "Cancel reservation" && "text-danger",
              )}
            >
              {action}
            </button>
          ),
        )
      }
    </Menu>
  );
}
