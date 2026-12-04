"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { Menu } from "@/components/ui/menu";
import type { Reservation } from "@/lib/data/reservations";
import type { RoomTypeAvailability } from "@/lib/data/room-types";
import { cn } from "@/lib/utils/cn";
import {
  addDays,
  daysBetween,
  formatDayHeader,
  isSameDay,
  parseDateKey,
} from "@/lib/utils/dates";
import { StayDetails, stayRange } from "./stay-details";
import { barTones, occupiesNight } from "./stay-utils";

type WeekGridProps = {
  weekStart: Date;
  today: Date;
  roomTypes: RoomTypeAvailability[];
  reservations: Reservation[];
  onOpenDay: (day: Date) => void;
};

const columns =
  "grid grid-cols-[124px_repeat(7,minmax(96px,1fr))] sm:grid-cols-[minmax(160px,200px)_repeat(7,minmax(96px,1fr))]";

const labelCell =
  "sticky left-0 z-10 flex min-w-0 items-center border-r border-line bg-surface px-3 sm:px-4";

export function WeekGrid({
  weekStart,
  today,
  roomTypes,
  reservations,
  onOpenDay,
}: WeekGridProps) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const days = Array.from({ length: 7 }, (_, index) =>
    addDays(weekStart, index),
  );
  const weekEnd = addDays(weekStart, 7);
  const todayIndex = days.findIndex((day) => isSameDay(day, today));

  const dayCells = (render: (day: Date, index: number) => ReactNode) =>
    days.map((day, index) => (
      <div
        key={day.getTime()}
        className={cn(
          "flex items-center justify-center border-r border-line last:border-r-0",
          index === todayIndex && "bg-brand-50/60",
        )}
      >
        {render(day, index)}
      </div>
    ));

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="overflow-x-auto">
        <div
          className="min-w-[800px] sm:min-w-[860px]"
          role="table"
          aria-label="Week calendar"
        >
          <div
            role="row"
            className={cn(columns, "h-12 border-b border-line bg-[#f2f4f7]")}
          >
            <div
              role="columnheader"
              className={cn(
                labelCell,
                "bg-[#f2f4f7] text-xs font-semibold text-ink",
              )}
            >
              Room type / stay
            </div>
            {days.map((day, index) => (
              <div
                key={day.getTime()}
                role="columnheader"
                className={cn(
                  "flex items-center justify-center border-r border-line last:border-r-0",
                  index === todayIndex && "bg-brand-50",
                )}
              >
                <button
                  type="button"
                  onClick={() => onOpenDay(day)}
                  aria-label={`Open ${formatDayHeader(day)} in day view`}
                  className={cn(
                    "rounded-md px-2 py-1 text-xs font-semibold transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30",
                    index === todayIndex ? "text-brand-600" : "text-ink",
                  )}
                >
                  {formatDayHeader(day)}
                </button>
              </div>
            ))}
          </div>

          {roomTypes.map((roomType) => {
            const isCollapsed = collapsed[roomType.id];
            const stays = reservations
              .filter(
                (reservation) =>
                  reservation.roomType === roomType.id &&
                  parseDateKey(reservation.checkIn) < weekEnd &&
                  parseDateKey(reservation.checkOut) > weekStart,
              )
              .sort((a, b) => a.checkIn.localeCompare(b.checkIn));

            return (
              <div key={roomType.id} role="rowgroup">
                <div
                  role="row"
                  className={cn(columns, "h-10 border-b border-line bg-canvas")}
                >
                  <div
                    role="rowheader"
                    className={cn(labelCell, "bg-canvas px-2")}
                  >
                    <button
                      type="button"
                      aria-expanded={!isCollapsed}
                      onClick={() =>
                        setCollapsed((current) => ({
                          ...current,
                          [roomType.id]: !current[roomType.id],
                        }))
                      }
                      className="flex min-w-0 items-center gap-1.5 rounded px-2 py-1 text-[13px] font-bold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
                    >
                      <ChevronDown
                        className={cn(
                          "size-4 shrink-0 text-ink-muted transition-transform",
                          isCollapsed && "-rotate-90",
                        )}
                      />
                      <span className="truncate">{roomType.name}</span>
                    </button>
                  </div>
                  {dayCells((day) => {
                    const booked = reservations
                      .filter(
                        (reservation) =>
                          reservation.roomType === roomType.id &&
                          occupiesNight(reservation, day),
                      )
                      .reduce((sum, reservation) => sum + reservation.rooms, 0);
                    const free = Math.max(roomType.totalRooms - booked, 0);
                    return (
                      <span
                        role="cell"
                        className={cn(
                          "text-xs font-semibold",
                          free > 0 ? "text-success" : "text-ink-subtle",
                        )}
                      >
                        {free > 0 ? `${free} free` : "Full"}
                      </span>
                    );
                  })}
                </div>

                {isCollapsed ? null : stays.length ? (
                  stays.map((reservation) => (
                    <StayRow
                      key={reservation.reference}
                      reservation={reservation}
                      weekStart={weekStart}
                      todayIndex={todayIndex}
                    />
                  ))
                ) : (
                  <div
                    role="row"
                    className={cn(columns, "h-11 border-b border-line")}
                  >
                    <div
                      role="cell"
                      className={cn(
                        labelCell,
                        "col-span-full border-r-0 text-xs text-ink-muted",
                      )}
                    >
                      No stays this week
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

type StayRowProps = {
  reservation: Reservation;
  weekStart: Date;
  todayIndex: number;
};

function StayRow({ reservation, weekStart, todayIndex }: StayRowProps) {
  const startOffset = daysBetween(weekStart, parseDateKey(reservation.checkIn));
  const endOffset = daysBetween(weekStart, parseDateKey(reservation.checkOut));
  const start = Math.max(startOffset, 0);
  const end = Math.min(endOffset, 7);
  const continuesBefore = startOffset < 0;
  const continuesAfter = endOffset > 7;

  return (
    <div
      role="row"
      className={cn(columns, "relative h-11 border-b border-line")}
    >
      <div role="rowheader" className={cn(labelCell, "justify-between gap-2")}>
        <span className="truncate text-xs font-semibold text-brand-600">
          {reservation.reference}
        </span>
        <span className="shrink-0 text-[11px] text-ink-subtle max-sm:hidden">
          {reservation.rooms} {reservation.rooms === 1 ? "room" : "rooms"}
        </span>
      </div>
      {Array.from({ length: 7 }, (_, index) => (
        <div
          key={index}
          style={{ gridColumn: index + 2, gridRow: 1 }}
          className={cn(
            "border-r border-line last:border-r-0",
            index === todayIndex && "bg-brand-50/60",
          )}
        />
      ))}
      <div
        role="cell"
        style={{ gridColumn: `${start + 2} / ${end + 2}`, gridRow: 1 }}
        className={cn(
          "z-[1] flex min-w-0 items-center py-1.5",
          continuesBefore ? "pl-0" : "pl-1",
          continuesAfter ? "pr-0" : "pr-1",
        )}
      >
        <Menu
          floating
          panelRole="dialog"
          className="w-full min-w-0"
          panelClassName="w-72 p-0"
          triggerLabel={`${reservation.guest}, ${reservation.reference}, ${stayRange(reservation)}`}
          triggerClassName={cn(
            "flex h-8 w-full min-w-0 items-center gap-1 rounded-md border-l-[3px] px-2 text-left text-xs font-semibold text-ink transition-[filter] hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40",
            barTones[reservation.status],
            continuesBefore && "rounded-l-none border-l-0",
            continuesAfter && "rounded-r-none",
          )}
          trigger={
            <>
              {continuesBefore ? (
                <ChevronLeft className="size-3.5 shrink-0 text-ink-muted" />
              ) : null}
              <span className="flex-1 truncate">{reservation.guest}</span>
              {continuesAfter ? (
                <ChevronRight className="size-3.5 shrink-0 text-ink-muted" />
              ) : null}
            </>
          }
        >
          {() => <StayDetails reservation={reservation} />}
        </Menu>
      </div>
    </div>
  );
}
