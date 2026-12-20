"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { humanize } from "@/lib/api/labels";
import type { Ledger } from "@/lib/api/reservations";
import { cn } from "@/lib/utils/cn";
import { formatKey, formatMoney, formatStamp } from "../format";
import { Card, Pill, textButton } from "./detail-card";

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
  ledger: Ledger;
  badge: { label: string; className: string } | null;
};

export function PaymentSummary({ ledger, badge }: PaymentSummaryProps) {
  const [open, setOpen] = useState(false);
  const money = (value: unknown) =>
    formatMoney(
      value === null || value === undefined ? null : Number(value),
      ledger.currency,
    );
  const charges = ledger.entries.filter((entry) => entry.type === "CHARGE");
  const history = ledger.entries.filter((entry) => entry.type !== "CHARGE");

  return (
    <Card title="Payment summary">
      {charges.length ? (
        <dl className="mt-4 flex flex-col gap-2.5 border-t border-line pt-4">
          {charges.map((entry) => (
            <Row
              key={entry.id}
              label={entry.description ?? humanize(entry.type)}
              value={money(entry.amount)}
            />
          ))}
        </dl>
      ) : null}
      <dl
        className={cn(
          "flex flex-col gap-2.5 border-t border-line",
          charges.length ? "mt-3 pt-3" : "mt-4 pt-4",
        )}
      >
        <Row label="Amount received" value={money(ledger.paidAmount)} />
        <Row label="Balance due" value={money(ledger.balance)} strong />
        {ledger.paymentDueDate ? (
          <Row label="Payment due" value={formatKey(ledger.paymentDueDate)} />
        ) : null}
      </dl>
      <div className="mt-3 border-t border-line pt-3">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[13px] text-ink-muted">Total Amount</p>
          {badge ? (
            <Pill className={badge.className}>{badge.label}</Pill>
          ) : null}
        </div>
        <p className="mt-1 text-2xl font-bold text-ink">
          {money(ledger.totalAmount)}
        </p>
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
        history.length ? (
          <ul className="mt-3 flex flex-col gap-2">
            {history.map((entry) => {
              const stamp = formatStamp(entry.recordedAt);
              return (
                <li
                  key={entry.id}
                  className="flex items-start justify-between gap-3 rounded-lg bg-canvas px-3 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-ink">
                      {entry.description ?? humanize(entry.type)}
                    </p>
                    <p className="mt-0.5 text-ink-muted">
                      {[stamp.date, stamp.time, entry.method]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <p className="font-semibold text-ink">
                    {money(entry.amount)}
                  </p>
                </li>
              );
            })}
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
