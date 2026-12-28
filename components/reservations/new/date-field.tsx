"use client";

import { useState } from "react";
import { Calendar as CalendarIcon, ChevronDown } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Menu } from "@/components/ui/menu";
import { cn } from "@/lib/utils/cn";
import { useToday } from "@/lib/hooks/use-today";
import {
  parseDateKey,
  formatDate,
  formatDayDate,
  formatWeekday,
  startOfDay,
  startOfMonth,
} from "@/lib/utils/dates";

type DateFieldProps = {
  label: string;
  value: Date | null;
  onChange: (value: Date) => void;
  rangeStart?: Date | null;
  minDate?: Date | null;
  floating?: boolean;
  required?: boolean;
  className?: string;
};

export function DateField({
  label,
  value,
  onChange,
  rangeStart,
  minDate,
  floating,
  required,
  className,
}: DateFieldProps) {
  return (
    <div>
      <p className="mb-1.5 text-[13px] font-semibold text-ink">
        {label}
        {required ? <span className="text-danger"> *</span> : null}
      </p>
      <Menu
        panelRole="dialog"
        floating={floating}
        className={floating ? undefined : "max-sm:static"}
        triggerLabel={value ? `${label}: ${formatDayDate(value)}` : label}
        triggerClassName={(open) =>
          cn(
            "flex h-10 w-full items-center gap-2 rounded-lg border bg-surface px-3 text-left text-[13px] whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 sm:w-[184px]",
            open ? "border-brand-500" : "border-line hover:border-line-strong",
            className,
          )
        }
        panelClassName={cn(
          "w-[296px] p-4",
          !floating && "max-sm:inset-x-0 max-sm:w-auto",
        )}
        trigger={(open) => (
          <>
            <CalendarIcon
              className="size-4 shrink-0 text-ink-muted"
              strokeWidth={1.75}
            />
            <span
              className={cn(
                "flex-1 truncate",
                value ? "font-semibold text-ink" : "text-ink-muted",
              )}
            >
              {value ? (
                <>
                  <span className="max-sm:hidden">
                    {formatWeekday(value)},{" "}
                  </span>
                  {formatDate(value)}
                </>
              ) : (
                "Select date"
              )}
            </span>
            <ChevronDown
              className={cn(
                "size-4 shrink-0 text-ink-muted transition-transform max-sm:hidden",
                open && "rotate-180",
              )}
            />
          </>
        )}
      >
        {(close) => (
          <DatePanel
            value={value}
            rangeStart={rangeStart ?? null}
            minDate={minDate ?? null}
            onSelect={(day) => {
              onChange(day);
              close();
            }}
          />
        )}
      </Menu>
    </div>
  );
}

type DatePanelProps = {
  value: Date | null;
  rangeStart: Date | null;
  minDate: Date | null;
  onSelect: (day: Date) => void;
};

function DatePanel({ value, rangeStart, minDate, onSelect }: DatePanelProps) {
  const propertyToday = useToday();
  const [browserToday] = useState(() => startOfDay(new Date()));
  const today = propertyToday ? parseDateKey(propertyToday) : browserToday;
  const earliest = minDate && minDate > today ? minDate : today;
  const [month, setMonth] = useState(() =>
    startOfMonth(value ?? rangeStart ?? earliest),
  );

  return (
    <Calendar
      month={month}
      onMonthChange={setMonth}
      start={rangeStart ?? value}
      end={rangeStart ? value : null}
      today={today}
      onSelect={onSelect}
      isDisabled={(day) => day < earliest}
    />
  );
}
