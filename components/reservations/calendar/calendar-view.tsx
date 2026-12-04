"use client";

import { useState } from "react";
import {
  Calendar as CalendarIcon,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Menu } from "@/components/ui/menu";
import type { Reservation } from "@/lib/data/reservations";
import type { RoomTypeAvailability } from "@/lib/data/room-types";
import { cn } from "@/lib/utils/cn";
import {
  addDays,
  formatDateRange,
  formatDayDate,
  isSameDay,
  parseDateKey,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from "@/lib/utils/dates";
import { toolbarButtonClasses } from "../toolbar-button";
import { DayAgenda } from "./day-agenda";
import { barTones, isOnCalendar } from "./stay-utils";
import { WeekGrid } from "./week-grid";

type CalendarMode = "week" | "day";

type CalendarViewProps = {
  reservations: Reservation[];
  roomTypes: RoomTypeAvailability[];
};

const iconButtonClasses =
  "flex size-10 items-center justify-center rounded-lg border border-line bg-surface text-ink-muted transition-colors hover:border-line-strong hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30";

const legend = [
  { status: "confirmed", label: "Confirmed" },
  { status: "checked-in", label: "Checked in" },
  { status: "checked-out", label: "Checked out" },
] as const;

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

export function CalendarView({ reservations, roomTypes }: CalendarViewProps) {
  const [today] = useState(() => startOfDay(new Date()));
  const [mode, setMode] = useState<CalendarMode>("week");
  const [anchor, setAnchor] = useState(today);
  const [roomTypeId, setRoomTypeId] = useState("all");

  const weekStart = startOfWeek(anchor);
  const periodStart = mode === "week" ? weekStart : anchor;
  const periodEnd =
    mode === "week" ? addDays(weekStart, 7) : addDays(anchor, 1);
  const visibleRoomTypes =
    roomTypeId === "all"
      ? roomTypes
      : roomTypes.filter((roomType) => roomType.id === roomTypeId);
  const stays = reservations.filter(
    (reservation) =>
      isOnCalendar(reservation) &&
      (roomTypeId === "all" || reservation.roomType === roomTypeId),
  );

  const inPeriod = (key: string) => {
    const date = parseDateKey(key);
    return date >= periodStart && date < periodEnd;
  };
  const arrivals = stays.filter((stay) => inPeriod(stay.checkIn)).length;
  const departures = stays.filter((stay) => inPeriod(stay.checkOut)).length;

  const step = (direction: 1 | -1) =>
    setAnchor(addDays(anchor, direction * (mode === "week" ? 7 : 1)));

  const openDay = (day: Date) => {
    setAnchor(day);
    setMode("day");
  };

  const periodLabel =
    mode === "week"
      ? formatDateRange(weekStart, addDays(weekStart, 6))
      : formatDayDate(anchor);
  const isCurrent =
    mode === "week"
      ? isSameDay(weekStart, startOfWeek(today))
      : isSameDay(anchor, today);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAnchor(today)}
            disabled={isCurrent}
            className={cn(
              toolbarButtonClasses(),
              "disabled:pointer-events-none disabled:text-ink-placeholder",
            )}
          >
            Today
          </button>
          <div className="flex gap-1">
            <button
              type="button"
              aria-label={mode === "week" ? "Previous week" : "Previous day"}
              onClick={() => step(-1)}
              className={iconButtonClasses}
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              aria-label={mode === "week" ? "Next week" : "Next day"}
              onClick={() => step(1)}
              className={iconButtonClasses}
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
          <Menu
            panelRole="dialog"
            className="max-sm:static"
            triggerLabel={`Jump to date, showing ${periodLabel}`}
            triggerClassName={(open) => toolbarButtonClasses(open)}
            panelClassName="w-[296px] p-4 max-sm:inset-x-0 max-sm:w-auto"
            trigger={(open) => (
              <>
                <CalendarIcon className="size-4" strokeWidth={1.75} />
                <span aria-live="polite">{periodLabel}</span>
                <ChevronDown
                  className={cn(
                    "size-4 text-ink-muted transition-transform",
                    open && "rotate-180",
                  )}
                />
              </>
            )}
          >
            {(close) => (
              <JumpToDate
                value={anchor}
                today={today}
                onSelect={(day) => {
                  setAnchor(day);
                  close();
                }}
              />
            )}
          </Menu>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <select
              aria-label="Room type"
              value={roomTypeId}
              onChange={(e) => setRoomTypeId(e.target.value)}
              className={cn(
                toolbarButtonClasses(roomTypeId !== "all"),
                "cursor-pointer appearance-none pr-9",
              )}
            >
              <option value="all">All room types</option>
              {roomTypes.map((roomType) => (
                <option key={roomType.id} value={roomType.id}>
                  {roomType.name}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-muted" />
          </div>
          <div
            role="group"
            aria-label="Calendar range"
            className="flex h-10 items-center gap-1 rounded-lg border border-line bg-surface p-1"
          >
            {(["week", "day"] as const).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={mode === item}
                onClick={() => setMode(item)}
                className={cn(
                  "h-full rounded-md px-3 text-[13px] font-semibold capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30",
                  mode === item
                    ? "bg-brand-50 text-brand-500"
                    : "text-ink hover:bg-canvas",
                )}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-5 mb-3 flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-lg font-bold text-ink">
          {mode === "week" ? "Stays by room type" : "Front desk day"}
        </h2>
        <p className="text-xs text-ink-muted">
          {plural(arrivals, "arrival", "arrivals")} ·{" "}
          {plural(departures, "departure", "departures")}{" "}
          {mode === "week" ? "this week" : "today"}
        </p>
      </div>

      {mode === "week" ? (
        <>
          <WeekGrid
            weekStart={weekStart}
            today={today}
            roomTypes={visibleRoomTypes}
            reservations={stays}
            onOpenDay={openDay}
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted">
            <ul className="flex flex-wrap gap-4" aria-label="Legend">
              {legend.map((item) => (
                <li key={item.status} className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      "h-3 w-4 rounded-sm border-l-[3px]",
                      barTones[item.status],
                    )}
                    aria-hidden="true"
                  />
                  {item.label}
                </li>
              ))}
            </ul>
            <p>Select a stay for details, or a day to open it.</p>
          </div>
        </>
      ) : (
        <DayAgenda
          day={anchor}
          roomTypes={visibleRoomTypes}
          reservations={stays}
        />
      )}
    </div>
  );
}

type JumpToDateProps = {
  value: Date;
  today: Date;
  onSelect: (day: Date) => void;
};

function JumpToDate({ value, today, onSelect }: JumpToDateProps) {
  const [month, setMonth] = useState(() => startOfMonth(value));

  return (
    <Calendar
      month={month}
      onMonthChange={setMonth}
      start={value}
      end={null}
      today={today}
      onSelect={onSelect}
    />
  );
}
