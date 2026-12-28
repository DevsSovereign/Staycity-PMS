"use client";

import { useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  Calendar as CalendarIcon,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Menu } from "@/components/ui/menu";
import { LoadError } from "@/components/ui/load-error";
import { PageSpinner } from "@/components/ui/page-spinner";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { availabilityApi, availabilityKeys } from "@/lib/api/rates";
import { reservationKeys, reservationsApi } from "@/lib/api/reservations";
import { useToday } from "@/lib/hooks/use-today";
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
  toDateKey,
} from "@/lib/utils/dates";
import { toolbarButtonClasses } from "../toolbar-button";
import { useOffers } from "../use-offers";
import { DayAgenda } from "./day-agenda";
import { barTones, type AvailabilityIndex } from "./stay-utils";
import { WeekGrid } from "./week-grid";

type CalendarMode = "week" | "day";

const iconButtonClasses =
  "flex size-10 items-center justify-center rounded-lg border border-line bg-surface text-ink-muted transition-colors hover:border-line-strong hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30";

const legend = [
  { status: "PENDING", label: "Confirmed" },
  { status: "CHECKED_IN", label: "Checked in" },
  { status: "CHECKED_OUT", label: "Checked out" },
] as const;

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

export function CalendarView() {
  const { propertyId } = useWorkspace();
  const propertyToday = useToday();
  const [browserToday] = useState(() => startOfDay(new Date()));
  const today = propertyToday ? parseDateKey(propertyToday) : browserToday;
  const [mode, setMode] = useState<CalendarMode>("week");
  const [picked, setAnchor] = useState<Date | null>(null);
  const anchor = picked ?? today;
  const [roomTypeId, setRoomTypeId] = useState("all");
  const offers = useOffers();
  const roomTypes = offers.data ?? [];

  const weekStart = startOfWeek(anchor);
  const periodStart = mode === "week" ? weekStart : anchor;
  const periodEnd =
    mode === "week" ? addDays(weekStart, 7) : addDays(anchor, 1);
  const offerId = roomTypeId === "all" ? undefined : roomTypeId;
  const from = toDateKey(addDays(periodStart, -1));
  const to = toDateKey(periodEnd);
  const nightsFrom = toDateKey(periodStart);

  const calendar = useQuery({
    queryKey: reservationKeys.calendar(propertyId, from, to, offerId),
    queryFn: () => reservationsApi.calendar(propertyId, from, to, offerId),
    placeholderData: keepPreviousData,
  });
  const availabilityQuery = useQuery({
    queryKey: availabilityKeys.range(propertyId, nightsFrom, to, offerId),
    queryFn: () => availabilityApi.range(propertyId, nightsFrom, to, offerId),
    placeholderData: keepPreviousData,
  });
  const availability = useMemo<AvailabilityIndex | null>(
    () =>
      availabilityQuery.data
        ? new Map(
            availabilityQuery.data.map((row) => [
              row.offerId,
              new Map(row.days.map((day) => [day.date.slice(0, 10), day])),
            ]),
          )
        : null,
    [availabilityQuery.data],
  );

  const rows = calendar.data?.rows ?? [];
  const stays = rows.flatMap((row) => row.stays);
  const inPeriod = (key: string) => {
    const date = parseDateKey(key);
    return date >= periodStart && date < periodEnd;
  };
  const arrivals = stays.filter((stay) => inPeriod(stay.from)).length;
  const departures = stays.filter((stay) => inPeriod(stay.until)).length;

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
        {calendar.data ? (
          <p className="text-xs text-ink-muted">
            {plural(arrivals, "arrival", "arrivals")} ·{" "}
            {plural(departures, "departure", "departures")}{" "}
            {mode === "week" ? "this week" : "today"}
          </p>
        ) : null}
      </div>

      {calendar.isPending ? (
        <PageSpinner />
      ) : calendar.isError && !calendar.data ? (
        <LoadError
          error={calendar.error}
          onRetry={() => calendar.refetch()}
          retrying={calendar.isFetching}
        />
      ) : mode === "week" ? (
        <>
          <WeekGrid
            weekStart={weekStart}
            today={today}
            rows={rows}
            availability={availability}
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
        <DayAgenda day={anchor} rows={rows} availability={availability} />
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
