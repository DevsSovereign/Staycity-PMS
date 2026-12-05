const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const dayDateFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});

const weekdayFormat = new Intl.DateTimeFormat("en-GB", { weekday: "short" });

const dayHeaderFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
});

const monthFormat = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
});

export function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function addMonths(date: Date, months: number) {
  return new Date(date.getFullYear(), date.getMonth() + months, 1);
}

export function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function endOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

export function startOfWeek(date: Date) {
  return addDays(date, -((date.getDay() + 6) % 7));
}

export function isSameDay(a: Date | null, b: Date | null) {
  return Boolean(a && b && a.getTime() === b.getTime());
}

export function formatDate(date: Date) {
  return dateFormat.format(date);
}

export function formatMonth(date: Date) {
  return monthFormat.format(date);
}

export function getMonthGrid(month: Date) {
  const first = startOfWeek(startOfMonth(month));
  const last = addDays(startOfWeek(endOfMonth(month)), 6);
  const days: Date[] = [];
  for (let day = first; day <= last; day = addDays(day, 1)) days.push(day);
  return days;
}

export function toDateKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function parseDateKey(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function daysBetween(from: Date, to: Date) {
  return Math.round((to.getTime() - from.getTime()) / 86_400_000);
}

export function formatDayDate(date: Date) {
  return dayDateFormat.format(date);
}

export function formatDateRange(start: Date, end: Date) {
  const sameYear = start.getFullYear() === end.getFullYear();
  if (sameYear && start.getMonth() === end.getMonth()) {
    return `${start.getDate()}–${formatDate(end)}`;
  }
  const startText = sameYear
    ? formatDate(start).replace(` ${start.getFullYear()}`, "")
    : formatDate(start);
  return `${startText} – ${formatDate(end)}`;
}

export function formatWeekday(date: Date) {
  return weekdayFormat.format(date);
}

export function formatDayHeader(date: Date) {
  return dayHeaderFormat.format(date);
}

const longDateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

export function formatLongDate(date: Date) {
  return longDateFormat.format(date);
}
