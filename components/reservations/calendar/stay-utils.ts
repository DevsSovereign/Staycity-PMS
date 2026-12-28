import type { AvailabilityDay } from "@/lib/api/rates";
import type { CalendarStay } from "@/lib/api/reservations";
import { parseDateKey, toDateKey } from "@/lib/utils/dates";

export const barTones: Record<string, string> = {
  PENDING: "border-brand-500 bg-brand-50",
  CHECKED_IN: "border-success bg-success-50",
  CHECKED_OUT: "border-ink-placeholder bg-[#f2f4f7] text-ink-muted",
  NO_SHOW: "border-[#b45309] bg-[#fef6e7]",
};

export function barTone(stay: CalendarStay) {
  return barTones[stay.stayStatus] ?? barTones.PENDING;
}

export function stayStatusLabel(stay: CalendarStay) {
  return stay.stayStatus === "PENDING"
    ? stay.reservationStatus
    : stay.stayStatus;
}

export function occupiesNight(stay: CalendarStay, night: Date) {
  return parseDateKey(stay.from) <= night && parseDateKey(stay.until) > night;
}

export type AvailabilityIndex = Map<string, Map<string, AvailabilityDay>>;

export function freeOn(
  availability: AvailabilityIndex | null,
  offerId: string,
  day: Date,
) {
  return availability?.get(offerId)?.get(toDateKey(day)) ?? null;
}
