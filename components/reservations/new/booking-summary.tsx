import type { ReactNode } from "react";
import { Info } from "lucide-react";
import { SubmitButton } from "@/components/ui/submit-button";
import { nairaFormat } from "@/lib/data/room-types";
import { cn } from "@/lib/utils/cn";

type BookingSummaryProps = {
  heading: string;
  details?: ReactNode;
  nightsLabel: string;
  roomCharges: number;
  taxes: number;
  amountReceived: number;
  note?: string;
  actionLabel: string;
  ready?: boolean;
  pending?: boolean;
  onContinue: () => void;
  backLabel?: string;
  onBack?: () => void;
};

function Line({
  label,
  amount,
  strong = false,
}: {
  label: string;
  amount: number;
  strong?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 text-[13px]",
        strong ? "font-bold text-ink" : "text-ink-muted",
      )}
    >
      <dt>{label}</dt>
      <dd className={strong ? undefined : "text-ink"}>
        {nairaFormat.format(amount)}
      </dd>
    </div>
  );
}

export function BookingSummary({
  heading,
  details,
  nightsLabel,
  roomCharges,
  taxes,
  amountReceived,
  note,
  actionLabel,
  ready = true,
  pending = false,
  onContinue,
  backLabel,
  onBack,
}: BookingSummaryProps) {
  const total = roomCharges + taxes;

  return (
    <aside className="rounded-xl border border-line bg-surface p-5 lg:sticky lg:top-20">
      <div className="border-b border-line pb-3">
        <h2 className="text-lg font-bold text-ink">{heading}</h2>
        {details}
      </div>

      <dl className="flex flex-col gap-2 border-b border-line py-3">
        <Line label={`Room charges · ${nightsLabel}`} amount={roomCharges} />
        <Line label="Taxes & fees" amount={taxes} />
      </dl>
      <dl className="border-b border-line py-3">
        <Line label="Total stay" amount={total} strong />
      </dl>
      <dl className="flex flex-col gap-3 py-3">
        <Line label="Amount received" amount={amountReceived} />
        <Line
          label="Due on arrival"
          amount={Math.max(total - amountReceived, 0)}
          strong
        />
      </dl>

      {note ? (
        <p className="mt-1 mb-3 flex gap-2 rounded-lg bg-brand-50 px-3 py-2.5 text-xs/5 text-ink-muted">
          <Info
            className="mt-0.5 size-3.5 shrink-0 text-brand-500"
            aria-hidden="true"
          />
          {note}
        </p>
      ) : null}

      <SubmitButton
        type="button"
        size="sm"
        pending={pending}
        disabled={!ready}
        onClick={onContinue}
        className={cn(
          "mt-2 text-sm font-semibold",
          !ready && "disabled:bg-line disabled:text-ink-subtle",
        )}
      >
        {actionLabel}
      </SubmitButton>
      {backLabel && onBack ? (
        <button
          type="button"
          onClick={onBack}
          className="mx-auto mt-3 block rounded text-[13px] font-semibold text-brand-600 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
        >
          {backLabel}
        </button>
      ) : null}
    </aside>
  );
}
