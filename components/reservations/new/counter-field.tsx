"use client";

import { useId } from "react";
import { Minus, Plus } from "lucide-react";

type CounterFieldProps = {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
};

const stepButtonClasses =
  "flex h-full w-9 items-center justify-center text-ink-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 disabled:pointer-events-none disabled:text-ink-placeholder";

export function CounterField({
  label,
  value,
  onChange,
  min,
  max,
}: CounterFieldProps) {
  const labelId = useId();

  return (
    <div>
      <p id={labelId} className="mb-1.5 text-[13px] font-semibold text-ink">
        {label}
      </p>
      <div
        role="group"
        aria-labelledby={labelId}
        className="flex h-10 w-fit items-center divide-x divide-line overflow-hidden rounded-lg border border-line bg-surface"
      >
        <button
          type="button"
          aria-label={`Decrease ${label.toLowerCase()}`}
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
          className={stepButtonClasses}
        >
          <Minus className="size-3.5" />
        </button>
        <output
          aria-live="polite"
          className="flex h-full w-9 items-center justify-center text-[13px] font-semibold text-ink"
        >
          {value}
        </output>
        <button
          type="button"
          aria-label={`Increase ${label.toLowerCase()}`}
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
          className={stepButtonClasses}
        >
          <Plus className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
