"use client";

import { useId } from "react";
import { ChevronDown, Info } from "lucide-react";
import { humanize } from "@/lib/api/labels";
import { OptionSelect } from "@/components/ui/option-select";
import {
  entryMethodFor,
  type PaymentTerm,
  type ReservationSource,
} from "@/lib/api/reservations";
import { cn } from "@/lib/utils/cn";
import { formatMoney } from "../format";
import { useStaffSourceOptions } from "../use-sources";
import { radioClasses } from "./room-type-list";

export type BookingDetails = {
  source: ReservationSource;
  requests: string;
  arrivalTime: string;
  paymentTerm: PaymentTerm;
  amount: number;
  method: string;
  reference: string;
};

export const emptyBooking: BookingDetails = {
  source: "DIRECT",
  requests: "",
  arrivalTime: "",
  paymentTerm: "PAY_ON_ARRIVAL",
  amount: 0,
  method: "",
  reference: "",
};

export const paymentModes: {
  id: PaymentTerm;
  label: string;
  description: string;
}[] = [
  {
    id: "PAY_ON_ARRIVAL",
    label: "Pay on arrival",
    description: "Collect the balance at check-in.",
  },
  {
    id: "DEPOSIT",
    label: "Deposit received",
    description: "Record a part payment.",
  },
  {
    id: "FULL_PAYMENT",
    label: "Paid in full",
    description: "Record the full payment.",
  },
];

export function isBookingReady(booking: BookingDetails) {
  if (booking.paymentTerm === "PAY_ON_ARRIVAL") return true;
  if (!booking.method.trim()) return false;
  return booking.paymentTerm === "FULL_PAYMENT" || booking.amount > 0;
}

const cardClasses = "rounded-xl border border-line bg-surface p-5";

const labelClasses = "mb-1.5 block text-[13px] font-semibold text-ink";

const fieldClasses =
  "h-10 w-full rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-placeholder hover:border-line-strong focus:border-brand-500 disabled:pointer-events-none disabled:bg-canvas disabled:text-ink-muted";

type SelectFieldProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly { value: string; label: string }[];
};

function SelectField({ id, value, onChange, options }: SelectFieldProps) {
  return (
    <div className="relative">
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          fieldClasses,
          "cursor-pointer appearance-none pr-9 font-semibold",
        )}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-muted" />
    </div>
  );
}

type BookingStepProps = {
  booking: BookingDetails;
  onChange: (booking: BookingDetails) => void;
  total: number | null;
  currency: string;
};

export function BookingStep({
  booking,
  onChange,
  total,
  currency,
}: BookingStepProps) {
  const id = useId();
  const bookingSources = useStaffSourceOptions();
  const update = (patch: Partial<BookingDetails>) =>
    onChange({ ...booking, ...patch });

  const isFull = booking.paymentTerm === "FULL_PAYMENT";
  const amountValue = isFull ? (total ?? 0) : booking.amount;

  return (
    <div className="flex flex-col gap-4">
      <section className={cardClasses}>
        <h2 className="text-lg font-bold text-ink">Booking details</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${id}-source`} className={labelClasses}>
              Booking source <span aria-hidden="true">*</span>
            </label>
            <SelectField
              id={`${id}-source`}
              value={booking.source}
              onChange={(source) =>
                update({ source: source as ReservationSource })
              }
              options={bookingSources}
            />
          </div>
          <div>
            <p className={labelClasses}>Entry method</p>
            <p className="flex h-10 items-center text-[13px] font-semibold text-ink">
              {humanize(entryMethodFor(booking.source))}
            </p>
          </div>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${id}-requests`} className={labelClasses}>
              Special requests (optional)
            </label>
            <input
              id={`${id}-requests`}
              type="text"
              value={booking.requests}
              onChange={(e) => update({ requests: e.target.value })}
              placeholder="Add a request for this stay"
              className={fieldClasses}
            />
          </div>
          <div>
            <label htmlFor={`${id}-arrival`} className={labelClasses}>
              Expected arrival time (optional)
            </label>
            <input
              id={`${id}-arrival`}
              type="time"
              value={booking.arrivalTime}
              onChange={(e) => update({ arrivalTime: e.target.value })}
              className={fieldClasses}
            />
          </div>
        </div>
      </section>

      <section className={cardClasses}>
        <h2 className="text-lg font-bold text-ink">Payment</h2>
        <p className="mt-0.5 text-[13px] text-ink-muted">
          Choose how payment will be recorded for this booking.
        </p>

        <div
          role="radiogroup"
          aria-label="Payment"
          className="mt-4 grid gap-2 sm:grid-cols-3"
        >
          {paymentModes.map((mode) => {
            const selected = mode.id === booking.paymentTerm;
            return (
              <label
                key={mode.id}
                className={cn(
                  "flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2.5 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-brand-500/30",
                  selected
                    ? "border-brand-500 bg-brand-50"
                    : "border-line bg-surface hover:border-line-strong",
                )}
              >
                <input
                  type="radio"
                  name={`${id}-payment`}
                  value={mode.id}
                  checked={selected}
                  onChange={() => update({ paymentTerm: mode.id })}
                  className={cn(radioClasses, "mt-0.5")}
                />
                <span>
                  <span className="block text-[13px] font-semibold text-ink">
                    {mode.label}
                  </span>
                  <span className="block text-xs text-ink-muted">
                    {mode.description}
                  </span>
                </span>
              </label>
            );
          })}
        </div>

        {booking.paymentTerm === "PAY_ON_ARRIVAL" ? null : (
          <>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor={`${id}-amount`} className={labelClasses}>
                  Amount received <span aria-hidden="true">*</span>
                </label>
                <input
                  id={`${id}-amount`}
                  type="text"
                  inputMode="numeric"
                  disabled={isFull}
                  value={amountValue ? formatMoney(amountValue, currency) : ""}
                  onChange={(e) =>
                    update({
                      amount: Number(e.target.value.replace(/\D/g, "")),
                    })
                  }
                  placeholder={formatMoney(0, currency)}
                  className={fieldClasses}
                />
              </div>
              <div>
                <label htmlFor={`${id}-method`} className={labelClasses}>
                  Payment method <span aria-hidden="true">*</span>
                </label>
                <OptionSelect
                  group="reservation.paymentMethods"
                  id={`${id}-method`}
                  required
                  value={booking.method}
                  onChange={(method) => update({ method })}
                  placeholder="Select a method"
                  className={fieldClasses}
                />
              </div>
              <div>
                <label htmlFor={`${id}-reference`} className={labelClasses}>
                  Payment reference (optional)
                </label>
                <input
                  id={`${id}-reference`}
                  type="text"
                  value={booking.reference}
                  onChange={(e) => update({ reference: e.target.value })}
                  placeholder="Enter reference"
                  className={fieldClasses}
                />
              </div>
            </div>
            <p className="mt-4 flex items-center gap-2 rounded-lg bg-brand-50 px-3 py-2.5 text-xs text-ink-muted">
              <Info
                className="size-3.5 shrink-0 text-brand-500"
                aria-hidden="true"
              />
              {isFull
                ? "Record the full payment only after the property has received it."
                : "Record the deposit only after the property has received it."}
            </p>
          </>
        )}
      </section>
    </div>
  );
}
