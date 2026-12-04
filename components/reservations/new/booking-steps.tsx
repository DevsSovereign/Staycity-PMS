import { Check, ChevronRight } from "lucide-react";
import { Fragment } from "react";
import { cn } from "@/lib/utils/cn";

export const bookingSteps = [
  "Check availability",
  "Guest details",
  "Booking & payment",
  "Review & confirm",
];

export function BookingSteps({ current }: { current: number }) {
  return (
    <ol className="flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3">
      {bookingSteps.map((step, index) => {
        const active = index === current;
        const done = index < current;

        return (
          <Fragment key={step}>
            {index > 0 ? (
              <ChevronRight
                className="size-4 shrink-0 text-ink-placeholder"
                aria-hidden="true"
              />
            ) : null}
            <li
              aria-current={active ? "step" : undefined}
              className={cn(
                "flex min-w-0 items-center gap-2",
                index < bookingSteps.length - 1 &&
                  (active ? "flex-1" : "md:flex-1"),
              )}
            >
              <span
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                  active
                    ? "bg-brand-500 text-white"
                    : done
                      ? "bg-brand-50 text-brand-500"
                      : "bg-[#f2f4f7] text-ink-muted",
                )}
              >
                {done ? <Check className="size-3.5" /> : index + 1}
              </span>
              <span
                className={cn(
                  "truncate text-[13px] font-semibold",
                  active || done ? "text-brand-600" : "text-ink-muted",
                  !active && "max-md:sr-only",
                )}
              >
                {step}
              </span>
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}
