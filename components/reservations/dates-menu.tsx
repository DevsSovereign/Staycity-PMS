"use client";

import { useState } from "react";
import { Calendar as CalendarIcon, ChevronDown } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Menu } from "@/components/ui/menu";
import {
  dateBases,
  type DateBasis,
  type DateFilter,
} from "@/lib/data/reservations";
import { cn } from "@/lib/utils/cn";
import {
  addDays,
  endOfMonth,
  formatDate,
  isSameDay,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from "@/lib/utils/dates";
import {
  PanelFooter,
  PanelHeader,
  mobilePanelClasses,
  mobileRootClasses,
  panelFieldClasses,
  panelLabelClasses,
} from "./panel";
import { toolbarButtonClasses } from "./toolbar-button";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30";

export function formatDateFilter({ basis, start, end }: DateFilter) {
  const label = dateBases.find((item) => item.value === basis)?.label;
  const range = isSameDay(start, end)
    ? formatDate(start)
    : `${formatDate(start)} – ${formatDate(end)}`;
  return `${label}: ${range}`;
}

type DatesMenuProps = {
  value: DateFilter | null;
  onChange: (value: DateFilter | null) => void;
};

export function DatesMenu({ value, onChange }: DatesMenuProps) {
  return (
    <Menu
      align="end"
      panelRole="dialog"
      className={mobileRootClasses}
      triggerLabel={value ? `Dates, ${formatDateFilter(value)}` : "Dates"}
      triggerClassName={(open) => toolbarButtonClasses(open || Boolean(value))}
      panelClassName={cn("w-[328px] p-4", mobilePanelClasses)}
      trigger={(open) => (
        <>
          <CalendarIcon className="size-4" strokeWidth={1.75} />
          Dates
          <ChevronDown
            className={cn("size-4 transition-transform", open && "rotate-180")}
          />
        </>
      )}
    >
      {(close) => (
        <DatesPanel
          value={value}
          onApply={(next) => {
            onChange(next);
            close();
          }}
          onClose={close}
        />
      )}
    </Menu>
  );
}

type DatesPanelProps = {
  value: DateFilter | null;
  onApply: (value: DateFilter | null) => void;
  onClose: () => void;
};

function DatesPanel({ value, onApply, onClose }: DatesPanelProps) {
  const [today] = useState(() => startOfDay(new Date()));
  const [basis, setBasis] = useState<DateBasis>(value?.basis ?? "check-in");
  const [start, setStart] = useState<Date | null>(value?.start ?? null);
  const [end, setEnd] = useState<Date | null>(value?.end ?? null);
  const [month, setMonth] = useState(() => startOfMonth(value?.start ?? today));

  const weekStart = startOfWeek(today);
  const presets = [
    { label: "Today", start: today, end: today },
    { label: "This week", start: weekStart, end: addDays(weekStart, 6) },
    { label: "This month", start: startOfMonth(today), end: endOfMonth(today) },
  ];

  const selectRange = (from: Date, to: Date) => {
    setStart(from);
    setEnd(to);
    setMonth(startOfMonth(from));
  };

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
      <PanelHeader title="Dates" onClose={onClose} />

      <p className={cn(panelLabelClasses, "mt-3")}>Filter by</p>
      <div
        role="radiogroup"
        aria-label="Filter by"
        className="flex gap-1 rounded-lg bg-[#f2f4f7] p-1"
      >
        {dateBases.map((item) => {
          const active = item.value === basis;
          return (
            <button
              key={item.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setBasis(item.value)}
              className={cn(
                "h-8 flex-1 rounded-md text-xs font-semibold transition-colors",
                focusRing,
                active
                  ? "bg-surface text-brand-500 shadow-sm shadow-ink/10"
                  : "text-ink-muted hover:text-ink",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {presets.map((preset) => {
          const active =
            isSameDay(start, preset.start) && isSameDay(end, preset.end);
          return (
            <button
              key={preset.label}
              type="button"
              aria-pressed={active}
              onClick={() => selectRange(preset.start, preset.end)}
              className={cn(
                "h-8 rounded-md border px-3 text-xs font-semibold text-brand-500 transition-colors",
                focusRing,
                active
                  ? "border-brand-500/40 bg-brand-50"
                  : "border-line hover:border-line-strong",
              )}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        {[
          { label: "Start date", date: start },
          { label: "End date", date: end },
        ].map((field) => (
          <div key={field.label}>
            <p className={panelLabelClasses}>{field.label}</p>
            <div className={panelFieldClasses}>
              <CalendarIcon
                className="size-4 shrink-0 text-ink-muted"
                strokeWidth={1.75}
              />
              <span
                className={cn(
                  "truncate",
                  !field.date && "font-normal text-ink-placeholder",
                )}
              >
                {field.date ? formatDate(field.date) : "Select date"}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4">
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
        onPrimary={() =>
          onApply(start ? { basis, start, end: end ?? start } : null)
        }
      />
    </>
  );
}
