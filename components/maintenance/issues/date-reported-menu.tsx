"use client";

import { useState } from "react";
import {
  Calendar as CalendarIcon,
  Check,
  ChevronDown,
  ChevronLeft,
} from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Menu } from "@/components/ui/menu";
import { datePresets, type DateReported } from "@/lib/data/maintenance-issues";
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
  mobilePanelClasses,
  mobileRootClasses,
} from "../../reservations/panel";
import { toolbarButtonClasses } from "../../reservations/toolbar-button";

export function formatDateReported(value: DateReported) {
  if (value.preset === "custom" && value.start) {
    const end = value.end ?? value.start;
    return isSameDay(value.start, end)
      ? formatDate(value.start)
      : formatDateRange(value.start, end);
  }
  return datePresets.find((item) => item.value === value.preset)?.label ?? "";
}

type DateReportedMenuProps = {
  value: DateReported;
  onChange: (value: DateReported) => void;
  label?: string;
  idleLabel?: string;
};

export function DateReportedMenu({
  value,
  onChange,
  label = "Date reported",
  idleLabel = "Date reported",
}: DateReportedMenuProps) {
  const active = value.preset !== "all";

  return (
    <Menu
      align="end"
      panelRole="dialog"
      className={mobileRootClasses}
      triggerLabel={`${label}: ${formatDateReported(value)}`}
      triggerClassName={(open) =>
        cn(
          toolbarButtonClasses(open || active),
          "min-w-[150px] justify-between",
        )
      }
      panelClassName={cn("w-[296px] overflow-hidden p-0", mobilePanelClasses)}
      trigger={(open) => (
        <>
          <span className="flex items-center gap-2">
            <CalendarIcon className="size-4" strokeWidth={1.75} />
            {active ? formatDateReported(value) : idleLabel}
          </span>
          <ChevronDown
            className={cn("size-4 transition-transform", open && "rotate-180")}
          />
        </>
      )}
    >
      {(close) => (
        <DateReportedPanel
          value={value}
          onSelect={(next) => {
            onChange(next);
            close();
          }}
        />
      )}
    </Menu>
  );
}

function DateReportedPanel({
  value,
  onSelect,
}: {
  value: DateReported;
  onSelect: (value: DateReported) => void;
}) {
  const [custom, setCustom] = useState(value.preset === "custom");
  const [today] = useState(() => startOfDay(new Date()));
  const [start, setStart] = useState<Date | null>(value.start ?? null);
  const [end, setEnd] = useState<Date | null>(value.end ?? null);
  const [month, setMonth] = useState(() => startOfMonth(value.start ?? today));

  if (custom) {
    return (
      <div className="p-4">
        <button
          type="button"
          onClick={() => setCustom(false)}
          className="-ml-1 flex items-center gap-1 rounded text-[13px] font-semibold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
        >
          <ChevronLeft className="size-4" />
          Custom date range
        </button>
        <div className="mt-3">
          <Calendar
            month={month}
            onMonthChange={setMonth}
            start={start}
            end={end}
            today={today}
            onSelect={(day) => {
              if (!start || end) {
                setStart(day);
                setEnd(null);
              } else if (day < start) {
                setStart(day);
              } else {
                setEnd(day);
              }
            }}
          />
        </div>
        <PanelFooter
          secondaryLabel="Clear dates"
          onSecondary={() => {
            setStart(null);
            setEnd(null);
          }}
          primaryLabel="Apply dates"
          primaryDisabled={!start}
          onPrimary={() =>
            start && onSelect({ preset: "custom", start, end: end ?? start })
          }
        />
      </div>
    );
  }

  return (
    <ul className="divide-y divide-line">
      {datePresets.map((preset) => {
        const selected = preset.value === value.preset;
        return (
          <li key={preset.value}>
            <button
              type="button"
              role="menuitemradio"
              aria-checked={selected}
              onClick={() =>
                preset.value === "custom"
                  ? setCustom(true)
                  : onSelect({ preset: preset.value })
              }
              className={cn(
                "flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-[13px] text-ink transition-colors focus-visible:bg-canvas focus-visible:outline-none",
                selected ? "bg-brand-50" : "hover:bg-canvas",
              )}
            >
              {preset.label}
              {selected ? <Check className="size-4 text-brand-500" /> : null}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
