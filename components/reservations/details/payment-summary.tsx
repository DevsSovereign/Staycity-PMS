"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import type { Payment } from "@/lib/data/reservation-details";
import { nairaFormat } from "@/lib/data/room-types";
import { cn } from "@/lib/utils/cn";
import { formatDate, parseDateKey } from "@/lib/utils/dates";
import { Card, Pill, textButton } from "./detail-card";

const money = (amount: number) => nairaFormat.format(amount);

function Row({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex justify-between gap-4 text-[13px]">
      <dt className={strong ? "font-semibold text-ink" : "text-ink-muted"}>
        {label}
      </dt>
      <dd className="font-semibold text-ink">{value}</dd>
    </div>
  );
}

type PaymentSummaryProps = {
  nights: number;
  roomCharges: number;
  taxes: number;
  total: number;
  received: number;
  due: number;
  badge: { label: string; className: string };
  payments: Payment[];
};

export function PaymentSummary({
  nights,
  roomCharges,
  taxes,
  total,
  received,
  due,
  badge,
  payments,
}: PaymentSummaryProps) {
  const [open, setOpen] = useState(false);

  return (
    <Card title="Payment summary">
      <dl className="mt-4 flex flex-col gap-2.5 border-t border-line pt-4">
        <Row
          label={`Room charges · ${nights} ${nights === 1 ? "night" : "nights"}`}
          value={money(roomCharges)}
        />
        <Row label="Taxes and fees" value={money(taxes)} />
      </dl>
      <dl className="mt-3 flex flex-col gap-2.5 border-t border-line pt-3">
        <Row label="Amount received" value={money(received)} />
        <Row label="Due on arrival" value={money(due)} strong />
      </dl>
      <div className="mt-3 border-t border-line pt-3">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[13px] text-ink-muted">Total Amount</p>
          <Pill className={badge.className}>{badge.label}</Pill>
        </div>
        <p className="mt-1 text-2xl font-bold text-ink">{money(total)}</p>
      </div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={cn(textButton, "mt-3")}
      >
        View Payment History
        <ChevronRight
          className={cn("size-4 transition-transform", open && "rotate-90")}
        />
      </button>
      {open ? (
        payments.length ? (
          <ul className="mt-3 flex flex-col gap-2">
            {payments.map((payment) => (
              <li
                key={payment.label}
                className="flex items-start justify-between gap-3 rounded-lg bg-canvas px-3 py-2.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-ink">{payment.label}</p>
                  <p className="mt-0.5 text-ink-muted">
                    {formatDate(parseDateKey(payment.date))} · {payment.time} ·{" "}
                    {payment.method}
                  </p>
                </div>
                <p className="font-semibold text-ink">
                  {money(payment.amount)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 rounded-lg bg-canvas px-3 py-2.5 text-xs text-ink-muted">
            No payments recorded yet.
          </p>
        )
      ) : null}
    </Card>
  );
}
