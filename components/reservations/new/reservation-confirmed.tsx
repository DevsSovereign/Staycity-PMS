"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Copy, Info } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { useReservationHref } from "@/lib/hooks/use-reservation-href";
import { cn } from "@/lib/utils/cn";
import { formatMoney } from "../format";

type ReservationConfirmedProps = {
  routeKey: string;
  reservationId: string;
  reference: string;
  title: string;
  guest: string;
  roomType: string;
  stayDates: string;
  currency: string;
  total: number | null;
  receivedLabel: string;
  received: number | null;
  balance: number | null;
  emailNote: string | null;
};

const outlineButtonClasses =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-line-strong bg-surface text-[13px] font-semibold text-brand-600 transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30";

export function ReservationConfirmed({
  routeKey,
  reservationId,
  reference,
  title,
  guest,
  roomType,
  stayDates,
  currency,
  total,
  receivedLabel,
  received,
  balance,
  emailNote,
}: ReservationConfirmedProps) {
  const cardRef = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);
  const reservationHref = useReservationHref();
  const reservationsHref = `/properties/${routeKey}/reservations`;

  useEffect(() => {
    cardRef.current?.scrollIntoView({ block: "start" });
  }, []);

  useEffect(() => {
    if (!copied) return;
    const timeout = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timeout);
  }, [copied]);

  const copyReference = async () => {
    await navigator.clipboard.writeText(reference);
    setCopied(true);
  };

  const details = [
    { label: "Lead guest", value: guest },
    { label: "Room type", value: roomType },
    { label: "Stay dates", value: stayDates },
    { label: "Room assignment", value: "Assigned at check-in" },
  ];

  const totals = [
    { label: "Total stay", value: total },
    { label: receivedLabel, value: received },
    { label: "Due on arrival", value: balance },
  ];

  return (
    <section
      ref={cardRef}
      aria-labelledby="reservation-confirmed-title"
      className="mx-auto mt-4 w-full max-w-[620px] scroll-mt-24 rounded-2xl border border-line bg-surface p-6 sm:p-8"
    >
      <div className="flex flex-col items-center text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-success-50">
          <Check className="size-6 text-success" strokeWidth={2.25} />
        </span>
        <h1
          id="reservation-confirmed-title"
          className="mt-4 text-heading font-bold text-ink"
        >
          {title}
        </h1>
        <p className="mt-1 text-[13px] text-ink-muted">
          The booking is saved and the room type is reserved for this stay.
        </p>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-100 bg-brand-50 px-4 py-3">
        <div>
          <p className="text-xs font-semibold text-ink-muted">
            Reservation reference
          </p>
          <p className="text-xl font-bold text-brand-600">{reference}</p>
        </div>
        <button
          type="button"
          onClick={copyReference}
          className={cn(outlineButtonClasses, "h-9 px-3")}
        >
          {copied ? (
            <Check className="size-4" aria-hidden="true" />
          ) : (
            <Copy className="size-4" aria-hidden="true" />
          )}
          {copied ? "Copied" : "Copy reference"}
        </button>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4">
        {details.map((item) => (
          <div key={item.label}>
            <dt className="text-xs text-ink-muted">{item.label}</dt>
            <dd className="mt-0.5 text-[13px] font-semibold text-ink">
              {item.value}
            </dd>
          </div>
        ))}
      </dl>

      <dl className="mt-5 grid grid-cols-3 divide-x divide-line rounded-xl bg-field py-3">
        {totals.map((item) => (
          <div key={item.label} className="px-3 sm:px-4">
            <dt className="text-xs text-ink-muted">{item.label}</dt>
            <dd className="mt-0.5 text-sm font-bold text-ink sm:text-base">
              {formatMoney(item.value, currency)}
            </dd>
          </div>
        ))}
      </dl>

      {emailNote ? (
        <p className="mt-4 flex items-center gap-1.5 text-xs text-ink-muted">
          <Info className="size-3.5 shrink-0" aria-hidden="true" />
          {emailNote}
        </p>
      ) : null}

      <div className="mt-5 grid gap-3 border-t border-line pt-5 sm:grid-cols-2">
        <Link
          href={reservationsHref}
          className={cn(outlineButtonClasses, "h-11")}
        >
          Back to reservations
        </Link>
        <Link
          href={
            reservationId ? reservationHref(reservationId) : reservationsHref
          }
          className={buttonClasses({
            size: "sm",
            className: "rounded-lg text-[13px] font-semibold",
          })}
        >
          View reservation
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
