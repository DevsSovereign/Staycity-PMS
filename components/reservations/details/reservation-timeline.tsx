"use client";

import { useState } from "react";
import {
  Banknote,
  BedDouble,
  ChevronDown,
  Clock,
  FilePen,
  FilePlus,
  LogIn,
  LogOut,
  Mail,
  UserPen,
  UserX,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Card, textButton } from "./detail-card";

export type TimelineEvent = {
  id: string;
  type: string;
  title: string;
  detail: string;
};

const icons: [RegExp, LucideIcon][] = [
  [/CREATED|BOOKED/, FilePlus],
  [/PAYMENT|LEDGER|DEFERRAL|REFUND|CHARGE/, Banknote],
  [/CHECK_?IN|CHECKED_IN/, LogIn],
  [/CHECK_?OUT|CHECKED_OUT/, LogOut],
  [/CANCEL/, XCircle],
  [/NO_?SHOW/, UserX],
  [/AMEND|MODIF|PROPOSAL|EXTEN/, FilePen],
  [/CONTACT|GUEST/, UserPen],
  [/ROOM|ASSIGN/, BedDouble],
  [/EMAIL|CONFIRMATION/, Mail],
];

const iconFor = (type: string) =>
  icons.find(([pattern]) => pattern.test(type.toUpperCase()))?.[1] ?? Clock;

export function ReservationTimeline({ events }: { events: TimelineEvent[] }) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll || events.length <= 3 ? events : events.slice(0, 3);

  return (
    <Card
      title="Reservation Timeline"
      action={
        events.length > 3 ? (
          <button
            type="button"
            aria-expanded={showAll}
            onClick={() => setShowAll((current) => !current)}
            className={textButton}
          >
            {showAll ? "Show less" : "View all"}
            <ChevronDown
              className={cn(
                "size-4 transition-transform",
                showAll && "rotate-180",
              )}
            />
          </button>
        ) : null
      }
    >
      {events.length ? (
        <ol className="relative mt-4 flex flex-col gap-5 before:absolute before:top-5 before:bottom-5 before:left-[19px] before:w-px before:bg-line">
          {visible.map((event) => {
            const Icon = iconFor(event.type);
            return (
              <li key={event.id} className="relative flex items-center gap-3">
                <span className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                  <Icon className="size-4" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-ink">
                    {event.title}
                  </p>
                  <p className="mt-0.5 text-xs break-words text-ink-muted">
                    {event.detail}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="mt-4 rounded-lg bg-canvas px-3 py-2.5 text-xs text-ink-muted">
          Nothing recorded yet.
        </p>
      )}
    </Card>
  );
}
