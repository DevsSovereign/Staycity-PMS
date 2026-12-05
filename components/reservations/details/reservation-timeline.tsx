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
import type { TimelineEvent } from "@/lib/data/reservation-details";
import { cn } from "@/lib/utils/cn";
import { Card, textButton } from "./detail-card";

const icons: [RegExp, LucideIcon][] = [
  [/created/, FilePlus],
  [/received/, Banknote],
  [/^Checked in/, LogIn],
  [/^Checked out/, LogOut],
  [/cancel/i, XCircle],
  [/no-show/i, UserX],
  [/modified/, FilePen],
  [/Guest details/, UserPen],
  [/assigned/, BedDouble],
  [/email/, Mail],
];

const iconFor = (title: string) =>
  icons.find(([pattern]) => pattern.test(title))?.[1] ?? Clock;

export function ReservationTimeline({ events }: { events: TimelineEvent[] }) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll || events.length <= 3 ? events : events.slice(-3);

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
      <ol className="relative mt-4 flex flex-col gap-5 before:absolute before:top-5 before:bottom-5 before:left-[19px] before:w-px before:bg-line">
        {visible.map((event, index) => {
          const Icon = event.upcoming ? Clock : iconFor(event.title);
          return (
            <li
              key={`${event.title}-${index}`}
              className="relative flex items-center gap-3"
            >
              <span
                className={cn(
                  "relative flex size-10 shrink-0 items-center justify-center rounded-full",
                  event.upcoming
                    ? "border border-dashed border-line-strong bg-surface text-ink-muted"
                    : "bg-brand-50 text-brand-600",
                )}
              >
                <Icon className="size-4" strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                <p
                  className={cn(
                    "text-[13px] font-semibold",
                    event.upcoming ? "text-ink-muted" : "text-ink",
                  )}
                >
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
    </Card>
  );
}
