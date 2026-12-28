import type { MetricDefinition } from "@/lib/api/reports";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

export function formatDateKey(key: string | null | undefined) {
  if (!key) return "";
  const [year, month, day] = key.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return key;
  return dateFormat.format(new Date(year, month - 1, day));
}

export function formatTimestamp(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : timeFormat.format(date);
}

export function formatCount(value: number) {
  return new Intl.NumberFormat("en-NG", { maximumFractionDigits: 2 }).format(
    value,
  );
}

export function formatMoney(value: number, currency: string) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(value: number) {
  return `${Number.isInteger(value) ? value : value.toFixed(1)}%`;
}

type Unit = "money" | "percent" | "minutes" | "hours" | "count";

function unitOf(key: string, definition?: MetricDefinition): Unit {
  const unit = definition?.unit?.toUpperCase() ?? "";
  if (/CURRENCY|MONEY|NGN|AMOUNT|NAIRA/.test(unit)) return "money";
  if (/PERCENT|RATE|RATIO/.test(unit)) return "percent";
  if (/MINUTE/.test(unit)) return "minutes";
  if (/HOUR/.test(unit)) return "hours";
  if (unit) return "count";
  if (
    /(amount|revenue|adr|revpar|collected|collections|paid|balance|refunds?|commission|payouts?)$/i.test(
      key,
    )
  )
    return "money";
  if (/(rate|percent|percentage|share|occupancy)$/i.test(key)) return "percent";
  if (/minutes$/i.test(key)) return "minutes";
  if (/hours$/i.test(key)) return "hours";
  return "count";
}

export function formatMetric(
  key: string,
  value: unknown,
  currency: string,
  definition?: MetricDefinition,
) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  const number = typeof value === "number" ? value : Number(value);
  if (
    typeof value === "string" &&
    (value.trim() === "" || Number.isNaN(number))
  )
    return value;
  switch (unitOf(key, definition)) {
    case "money":
      return formatMoney(number, currency);
    case "percent":
      return formatPercent(number);
    case "minutes":
      return `${formatCount(number)} min`;
    case "hours":
      return `${formatCount(number)} h`;
    default:
      return formatCount(number);
  }
}
