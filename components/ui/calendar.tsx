import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import {
  addMonths,
  formatDate,
  formatMonth,
  getMonthGrid,
  isSameDay,
} from "@/lib/utils/dates";

const weekdays = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30";

const navButtonClasses = cn(
  "flex size-7 items-center justify-center rounded-md border border-line text-ink-muted transition-colors hover:bg-canvas hover:text-ink",
  focusRing,
);

type CalendarProps = {
  month: Date;
  onMonthChange: (month: Date) => void;
  start: Date | null;
  end: Date | null;
  today: Date;
  onSelect: (day: Date) => void;
  isDisabled?: (day: Date) => boolean;
};

export function Calendar({
  month,
  onMonthChange,
  start,
  end,
  today,
  onSelect,
  isDisabled,
}: CalendarProps) {
  const hasRange = Boolean(start && end && !isSameDay(start, end));

  return (
    <div>
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => onMonthChange(addMonths(month, -1))}
          className={navButtonClasses}
        >
          <ChevronLeft className="size-4" />
        </button>
        <p aria-live="polite" className="text-[13px] font-semibold text-ink">
          {formatMonth(month)}
        </p>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => onMonthChange(addMonths(month, 1))}
          className={navButtonClasses}
        >
          <ChevronRight className="size-4" />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-y-1 text-center">
        {weekdays.map((day) => (
          <span key={day} className="pb-1 text-xs text-ink-muted">
            {day}
          </span>
        ))}
        {getMonthGrid(month).map((day) => {
          const inMonth = day.getMonth() === month.getMonth();
          const isStart = isSameDay(day, start);
          const isEnd = isSameDay(day, end);
          const selected = isStart || isEnd;
          const between = Boolean(start && end && day > start && day < end);
          const disabled = isDisabled?.(day) ?? false;

          return (
            <div
              key={day.getTime()}
              className={cn(
                "flex h-8 items-center justify-center",
                between && "bg-brand-50",
                hasRange &&
                  isStart &&
                  "bg-[linear-gradient(to_right,transparent_50%,var(--color-brand-50)_50%)]",
                hasRange &&
                  isEnd &&
                  "bg-[linear-gradient(to_left,transparent_50%,var(--color-brand-50)_50%)]",
              )}
            >
              {inMonth ? (
                <button
                  type="button"
                  aria-label={formatDate(day)}
                  aria-pressed={selected}
                  disabled={disabled}
                  onClick={() => onSelect(day)}
                  className={cn(
                    "size-8 rounded-full text-xs transition-colors disabled:pointer-events-none disabled:text-ink-placeholder",
                    focusRing,
                    selected
                      ? "bg-brand-500 font-semibold text-white"
                      : "text-ink hover:bg-brand-100",
                    !selected &&
                      isSameDay(day, today) &&
                      "font-semibold text-brand-500",
                  )}
                >
                  {day.getDate()}
                </button>
              ) : (
                <span className="text-xs text-ink-placeholder">
                  {day.getDate()}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
