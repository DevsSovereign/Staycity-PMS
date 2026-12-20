import type { ReactNode } from "react";
import { BedDouble, Calendar, Info, User, type LucideIcon } from "lucide-react";
import { SubmitButton } from "@/components/ui/submit-button";
import { cn } from "@/lib/utils/cn";

type SummaryRowProps = {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  placeholder?: string;
};

function SummaryRow({
  icon: Icon,
  label,
  value,
  placeholder,
}: SummaryRowProps) {
  return (
    <div className="flex gap-2.5">
      <Icon
        className="mt-0.5 size-4 shrink-0 text-brand-500"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <div className="min-w-0">
        <dt className="text-xs text-ink-muted">{label}</dt>
        <dd
          className={cn(
            "mt-0.5 text-[13px]",
            value ? "font-semibold text-ink" : "text-ink-muted",
          )}
        >
          {value || placeholder}
        </dd>
      </div>
    </div>
  );
}

type StaySummaryProps = {
  dates: string | null;
  guests: string;
  roomType: string | null;
  step: number;
  ready: boolean;
  pending?: boolean;
  alert?: ReactNode;
  onContinue: () => void;
  onEdit: () => void;
};

const continueLabels = [
  "Continue to guest details",
  "Continue to booking & payment",
];

export function StaySummary({
  dates,
  guests,
  roomType,
  step,
  ready,
  pending = false,
  alert,
  onContinue,
  onEdit,
}: StaySummaryProps) {
  const showNotes = step === 0 && ready;

  return (
    <aside className="rounded-xl border border-line bg-surface p-5 lg:sticky lg:top-20">
      <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
        <h2 className="text-lg font-bold text-ink">Stay summary</h2>
        {step > 0 ? (
          <button
            type="button"
            onClick={onEdit}
            className="rounded text-[13px] font-semibold text-brand-600 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
          >
            Edit stay
          </button>
        ) : null}
      </div>
      <dl className="mt-4 flex flex-col gap-4">
        <SummaryRow
          icon={Calendar}
          label="Dates"
          value={dates}
          placeholder="Select check-in and check-out"
        />
        <SummaryRow icon={User} label="Guests" value={guests} />
        <SummaryRow
          icon={BedDouble}
          label="Room type"
          value={roomType}
          placeholder="Select an available room type"
        />
      </dl>

      <div className="mt-5 border-t border-line pt-4">
        {showNotes ? (
          <p className="mb-4 flex gap-2 rounded-lg bg-brand-50 px-3 py-2.5 text-xs/5 text-ink-muted">
            <Info
              className="mt-0.5 size-3.5 shrink-0 text-brand-500"
              aria-hidden="true"
            />
            Availability is checked again when you confirm the reservation.
          </p>
        ) : null}
        {alert}
        <SubmitButton
          type="button"
          size="sm"
          pending={pending}
          disabled={!ready}
          onClick={onContinue}
          className="w-full text-sm font-semibold disabled:bg-line disabled:text-ink-subtle"
        >
          {continueLabels[step]}
        </SubmitButton>
        {showNotes ? (
          <p className="mt-3 text-xs text-ink-muted">
            Rooms are assigned at check-in.
          </p>
        ) : null}
      </div>
    </aside>
  );
}
