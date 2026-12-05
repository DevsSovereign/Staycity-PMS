"use client";

import { useState } from "react";
import { Calendar as CalendarIcon, ChevronDown } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Menu } from "@/components/ui/menu";
import { cn } from "@/lib/utils/cn";
import {
  formatDate,
  formatDateRange,
  isSameDay,
  startOfDay,
  startOfMonth,
} from "@/lib/utils/dates";
import {
  PanelFooter,
  PanelHeader,
  mobilePanelClasses,
  mobileRootClasses,
} from "../panel";
import { toolbarButtonClasses } from "../toolbar-button";

export type DateRange = { start: Date; end: Date };

export function formatRange(range: DateRange | null) {
  if (!range) return "All dates";
  return isSameDay(range.start, range.end)
    ? formatDate(range.start)
    : formatDateRange(range.start, range.end);
}

type EventDatesMenuProps = {
  value: DateRange | null;
  onChange: (value: DateRange | null) => void;
};

export function EventDatesMenu({ value, onChange }: EventDatesMenuProps) {
  return (
    <Menu
      panelRole="dialog"
      className={mobileRootClasses}
      triggerLabel={`Event dates, ${formatRange(value)}`}
      triggerClassName={(open) =>
        cn(toolbarButtonClasses(open), "w-full sm:w-auto")
      }
      panelClassName={cn("w-[296px] p-4", mobilePanelClasses)}
      trigger={(open) => (
        <span className="flex w-full items-center gap-2">
          <CalendarIcon className="size-4 shrink-0" strokeWidth={1.75} />
          <span className="flex-1 text-left">{formatRange(value)}</span>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-ink-muted transition-transform",
              open && "rotate-180",
            )}
          />
        </span>
      )}
    >
      {(close) => (
        <EventDatesPanel
          value={value}
          onClose={close}
          onApply={(next) => {
            onChange(next);
            close();
          }}
        />
      )}
    </Menu>
  );
}

type EventDatesPanelProps = {
  value: DateRange | null;
  onClose: () => void;
  onApply: (value: DateRange | null) => void;
};

function EventDatesPanel({ value, onClose, onApply }: EventDatesPanelProps) {
  const [today] = useState(() => startOfDay(new Date()));
  const [start, setStart] = useState<Date | null>(value?.start ?? null);
  const [end, setEnd] = useState<Date | null>(value?.end ?? null);
  const [month, setMonth] = useState(() => startOfMonth(value?.end ?? today));

  const selectDay = (day: Date) => {
    if (!start || end) {
      setStart(day);
      setEnd(null);
    } else if (day < start) {
      setStart(day);
    } else {
      setEnd(day);
    }
  };

  return (
    <>
      <PanelHeader title="Event dates" onClose={onClose} />
      <div className="mt-3">
        <Calendar
          month={month}
          onMonthChange={setMonth}
          start={start}
          end={end}
          today={today}
          onSelect={selectDay}
        />
      </div>
      <PanelFooter
        secondaryLabel="Clear dates"
        onSecondary={() => {
          setStart(null);
          setEnd(null);
        }}
        primaryLabel="Apply dates"
        onPrimary={() => onApply(start ? { start, end: end ?? start } : null)}
      />
    </>
  );
}
