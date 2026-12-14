import {
  addDays,
  addMonths,
  daysBetween,
  endOfMonth,
  startOfMonth,
} from "@/lib/utils/dates";
import type { PeriodPreset } from "./report-filters";

export const maxRangeDays = 92;

export const presetLabels: Record<PeriodPreset, string> = {
  yesterday: "Yesterday",
  "last-7": "Last 7 days",
  "last-30": "Last 30 days",
  "last-90": "Last 90 days",
  "this-month": "This month",
  "last-month": "Last month",
  custom: "Custom date range",
};

export function presetRange(preset: PeriodPreset, yesterday: Date) {
  switch (preset) {
    case "yesterday":
      return { start: yesterday, end: yesterday };
    case "last-7":
      return { start: addDays(yesterday, -6), end: yesterday };
    case "last-90":
      return { start: addDays(yesterday, -89), end: yesterday };
    case "this-month":
      return { start: startOfMonth(yesterday), end: yesterday };
    case "last-month": {
      const month = addMonths(startOfMonth(yesterday), -1);
      return { start: month, end: endOfMonth(month) };
    }
    default:
      return { start: addDays(yesterday, -29), end: yesterday };
  }
}

export function rangeLength(start: Date, end: Date) {
  return daysBetween(start, end) + 1;
}

export function rangeError(start: Date, end: Date, yesterday: Date) {
  if (start > end) return "Start date must be on or before the end date.";
  if (end > yesterday) return "Choose completed dates up to yesterday.";
  if (rangeLength(start, end) > maxRangeDays) {
    return `Choose a date range of ${maxRangeDays} days or fewer.`;
  }
  return null;
}
