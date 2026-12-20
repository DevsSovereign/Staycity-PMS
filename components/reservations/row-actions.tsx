"use client";

import { MoreVertical } from "lucide-react";
import Link from "next/link";
import { Menu, menuItemClasses } from "@/components/ui/menu";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import type { ReservationRecord } from "@/lib/api/reservations";
import { useReservationHref } from "@/lib/hooks/use-reservation-href";
import { cn } from "@/lib/utils/cn";

export function stayAction(
  reservation: Pick<ReservationRecord, "status" | "stays" | "noShow">,
) {
  if (reservation.status !== "CONFIRMED" || reservation.noShow) return null;
  const inHouse = reservation.stays.find(
    (stay) => stay.status === "CHECKED_IN" && stay.stayId,
  );
  if (inHouse) return { label: "Check out", stayId: inHouse.stayId };
  const arriving = reservation.stays.find(
    (stay) => stay.status === "PENDING" && stay.stayId,
  );
  if (arriving) return { label: "Check in", stayId: arriving.stayId };
  return null;
}

export function RowActions({
  reservation,
}: {
  reservation: ReservationRecord;
}) {
  const { routeKey, can } = useWorkspace();
  const reservationHref = useReservationHref();
  const stay = can("frontdesk.write") ? stayAction(reservation) : null;

  if (!reservation.id) return null;

  const actions = [
    { label: "View reservation", href: reservationHref(reservation.id) },
    ...(stay
      ? [
          {
            label: stay.label,
            href: `/properties/${routeKey}/front-desk/stays/${encodeURIComponent(stay.stayId)}`,
          },
        ]
      : []),
  ];

  return (
    <Menu
      floating
      align="end"
      triggerLabel={`Actions for ${reservation.reference}`}
      triggerClassName="flex size-8 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-line/50 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
      trigger={<MoreVertical className="size-4" />}
    >
      {(close) =>
        actions.map((action) => (
          <Link
            key={action.label}
            href={action.href}
            role="menuitem"
            onClick={close}
            className={cn(menuItemClasses, "text-[13px]")}
          >
            {action.label}
          </Link>
        ))
      }
    </Menu>
  );
}
