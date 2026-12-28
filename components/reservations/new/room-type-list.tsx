"use client";

import type { OfferOption } from "@/lib/api/reservations";
import { cn } from "@/lib/utils/cn";
import { formatMoney } from "../format";

export type RoomOption = OfferOption & {
  available: number | null;
  selectable: boolean;
  status: string;
};

type RoomTypeListProps = {
  options: RoomOption[];
  value: string | null;
  onChange: (id: string) => void;
};

export const radioClasses =
  "size-4 shrink-0 cursor-pointer appearance-none rounded-full border-[1.5px] border-line-strong bg-surface outline-none checked:border-brand-500 checked:bg-brand-500 checked:shadow-[inset_0_0_0_2.5px_white] disabled:cursor-not-allowed disabled:bg-canvas";

const statusTone = (option: RoomOption) =>
  option.selectable
    ? "text-success"
    : option.available === 0
      ? "text-ink-muted"
      : "text-[#b45309]";

export function RoomTypeList({ options, value, onChange }: RoomTypeListProps) {
  return (
    <div>
      <div className="mb-2 hidden grid-cols-[1fr_120px_100px] px-4 text-xs font-semibold text-ink-muted sm:grid">
        <span className="sr-only">Room type</span>
        <span className="text-right">Availability</span>
        <span className="text-right">From / night</span>
      </div>
      <div
        role="radiogroup"
        aria-label="Room type"
        className="flex flex-col gap-2"
      >
        {options.map((option) => {
          const selected = option.id === value;
          return (
            <label
              key={option.id}
              className={cn(
                "flex items-center gap-3 rounded-lg border px-4 py-3 transition-colors",
                selected
                  ? "border-brand-500 bg-brand-50"
                  : "border-line bg-surface",
                option.selectable
                  ? "cursor-pointer hover:border-line-strong has-focus-visible:ring-2 has-focus-visible:ring-brand-500/30"
                  : "cursor-not-allowed bg-canvas",
                selected && "hover:border-brand-500",
              )}
            >
              <input
                type="radio"
                name="room-type"
                value={option.id}
                checked={selected}
                disabled={!option.selectable}
                onChange={() => onChange(option.id)}
                className={radioClasses}
              />
              <span className="min-w-0 flex-1">
                <span
                  className={cn(
                    "block text-[13px] font-semibold",
                    option.selectable ? "text-ink" : "text-ink-muted",
                  )}
                >
                  {option.name}
                </span>
                {option.maxGuests ? (
                  <span className="block text-xs text-ink-subtle">
                    Up to {option.maxGuests} guests per room
                  </span>
                ) : null}
              </span>
              <span className="flex flex-col items-end gap-0.5 text-right text-[13px] font-semibold sm:grid sm:grid-cols-[120px_100px] sm:items-center">
                <span
                  className={cn("text-xs sm:text-[13px]", statusTone(option))}
                >
                  {option.status}
                </span>
                <span
                  className={option.available ? "text-ink" : "text-ink-muted"}
                >
                  {option.available
                    ? formatMoney(option.nightlyRate, option.currency)
                    : "—"}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
