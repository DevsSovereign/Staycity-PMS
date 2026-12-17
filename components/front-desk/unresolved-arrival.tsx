"use client";

import Link from "next/link";
import {
  BedDouble,
  CalendarDays,
  Clock,
  ExternalLink,
  TriangleAlert,
} from "lucide-react";
import {
  dayMonth,
  fullDay,
  shiftKey,
  stayRange,
  typeName,
  type Arrival,
  type DeskData,
} from "@/lib/data/front-desk";
import {
  markNoShow,
  recordLateArrival,
} from "@/lib/front-desk/front-desk-store";
import { cn } from "@/lib/utils/cn";
import {
  Callout,
  DeskDialog,
  Pill,
  deskHrefs,
  primaryAction,
  secondaryAction,
  textLink,
  warningAction,
} from "./front-desk-parts";

export function UnresolvedArrivalModal({
  propertyId,
  today,
  data,
  arrival,
  onClose,
  onCheckIn,
}: {
  propertyId: string;
  today: string;
  data: DeskData;
  arrival: Arrival;
  onClose: () => void;
  onCheckIn: () => void;
}) {
  const hrefs = deskHrefs(propertyId);
  const day = dayMonth(arrival.checkIn);
  const next = dayMonth(shiftKey(arrival.checkIn, 1));
  const adults = arrival.stays.reduce((sum, stay) => sum + stay.adults, 0);
  return (
    <DeskDialog
      title="Review unresolved arrivals"
      subtitle="1 arrival from a previous day needs an update."
      onClose={onClose}
      size="lg"
      footer={
        <button type="button" onClick={onClose} className={secondaryAction}>
          Close
        </button>
      }
    >
      <p className="flex items-center gap-2 rounded-lg bg-[#eef3f9] px-3.5 py-2.5 text-[13px] font-semibold text-ink">
        <CalendarDays
          className="size-4 text-brand-500"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        Expected arrival · {fullDay(arrival.checkIn)}
      </p>
      <section className="mt-3 rounded-xl border border-line px-4 py-3.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="text-lg font-bold text-ink">
            {arrival.guest} · {arrival.reference}
          </h3>
          <Pill tone="amber" icon={Clock}>
            Arrival overdue
          </Pill>
        </div>
        <p className="mt-1.5 flex items-center gap-2 text-[13px] text-ink-muted">
          <BedDouble className="size-4" strokeWidth={1.75} aria-hidden="true" />
          {typeName(data, arrival.stays[0].typeId)} · {adults} adults
        </p>
        <p className="mt-1 flex items-center gap-2 text-[13px] text-ink-muted">
          <CalendarDays
            className="size-4"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          Stay {stayRange(arrival.checkIn, arrival.checkOut)}
        </p>
        <div className="mt-3 grid grid-cols-3 border-t border-line pt-3">
          {[
            ["Scheduled arrival", `${day} 2 pm`],
            ["Check-in deadline", `${day} 10 pm`],
            ["Grace period ended", `${next} 12 am`],
          ].map(([label, value]) => (
            <div
              key={label}
              className="min-w-0 px-1 not-first:border-l not-first:border-line not-first:pl-4"
            >
              <p className="text-xs text-ink-muted">{label}</p>
              <p className="mt-1 text-[15px] font-bold text-ink">{value}</p>
            </div>
          ))}
        </div>
        <Callout tone="info" className="mt-3">
          <span className="text-xs text-ink">
            The reservation is still confirmed. Verify whether the guest has
            arrived before taking action.
          </span>
        </Callout>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Link
            href={hrefs.reservation(arrival.reference)}
            className={cn(textLink, "mr-auto underline")}
          >
            View reservation
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => {
              recordLateArrival(today, arrival.reference);
              onClose();
            }}
            className={secondaryAction}
          >
            Record late arrival
          </button>
          <button
            type="button"
            onClick={() => {
              markNoShow(today, arrival.reference);
              onClose();
            }}
            className={warningAction}
          >
            <TriangleAlert
              className="size-4"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            Mark as no-show
          </button>
          <button type="button" onClick={onCheckIn} className={primaryAction}>
            Check in
          </button>
        </div>
      </section>
    </DeskDialog>
  );
}
