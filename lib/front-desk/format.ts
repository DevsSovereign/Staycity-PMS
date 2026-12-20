import { isApiError } from "@/lib/api/errors";
import type { DeskStayRow } from "@/lib/api/front-desk";
import { humanize } from "@/lib/api/labels";
import { addDays, parseDateKey, toDateKey } from "@/lib/utils/dates";

const months = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function money(value: unknown, currency = "NGN") {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number(value ?? 0) || 0);
}

export function amount(value: unknown) {
  return Number(value ?? 0) || 0;
}

export function shiftKey(key: string, days: number) {
  return toDateKey(addDays(parseDateKey(key), days));
}

export function dayMonth(key: string) {
  const date = parseDateKey(key.slice(0, 10));
  return `${date.getDate()} ${months[date.getMonth()]}`;
}

export function fullDay(key: string) {
  return `${dayMonth(key)} ${parseDateKey(key.slice(0, 10)).getFullYear()}`;
}

export function stayRange(start: string, end: string, withYear = true) {
  const a = parseDateKey(start.slice(0, 10));
  const b = parseDateKey(end.slice(0, 10));
  const tail = withYear ? ` ${b.getFullYear()}` : "";
  if (a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()) {
    return `${a.getDate()}–${b.getDate()} ${months[b.getMonth()]}${tail}`;
  }
  return `${dayMonth(start)} – ${dayMonth(end)}${tail}`;
}

export function nightsBetween(start: string, end: string) {
  return Math.round(
    (parseDateKey(end.slice(0, 10)).getTime() -
      parseDateKey(start.slice(0, 10)).getTime()) /
      86400000,
  );
}

export function nightsText(count: number) {
  return `${count} night${count === 1 ? "" : "s"}`;
}

export function clock(time: string | null | undefined) {
  if (!time) return "—";
  const [h, m] = time.split(":").map(Number);
  if (Number.isNaN(h)) return time;
  const date = new Date(2000, 0, 1, h, m || 0);
  return date
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    .toLowerCase();
}

function local(stamp: string) {
  const date = new Date(stamp);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function stamp(value: string | null | undefined) {
  if (!value) return "—";
  const date = local(value);
  if (!date) return value;
  return `${date.getDate()} ${months[date.getMonth()]} · ${date
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    .toLowerCase()}`;
}

export function stampFull(value: string | null | undefined) {
  if (!value) return "—";
  const date = local(value);
  if (!date) return value;
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}, ${date
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    .toLowerCase()}`;
}

export function departureLabel(
  checkOutDate: string,
  time: string | null | undefined,
) {
  return `${fullDay(checkOutDate)} · ${clock(time)}`;
}

export type StayTone = "green" | "amber" | "blue" | "gray" | "red";

export function stayTone(status: string | null | undefined): StayTone {
  switch (status) {
    case "CHECKED_IN":
      return "green";
    case "CHECKED_OUT":
    case "COMPLETED":
      return "gray";
    case "PENDING":
    case "CONFIRMED":
      return "amber";
    case "NO_SHOW":
    case "CANCELLED":
      return "red";
    default:
      return "blue";
  }
}

export function stayStatusLabel(status: string | null | undefined) {
  return humanize(status) || "—";
}

export function isUncertain(error: unknown) {
  if (!isApiError(error)) return true;
  return error.status >= 500 && error.status !== 503;
}

export type ReservationGroup = {
  reservationId: string;
  reference: string;
  guestName: string;
  rows: DeskStayRow[];
};

export function groupByReservation(rows: DeskStayRow[]) {
  const groups = new Map<string, ReservationGroup>();
  for (const row of rows) {
    const group = groups.get(row.reservationId);
    if (group) group.rows.push(row);
    else
      groups.set(row.reservationId, {
        reservationId: row.reservationId,
        reference: row.reservationReference,
        guestName: row.guestName,
        rows: [row],
      });
  }
  return [...groups.values()];
}

export function offerLabel(rows: DeskStayRow[]) {
  const names = [...new Set(rows.map((row) => row.offerName))];
  if (rows.length === 1) return names[0] ?? "";
  return names.length > 1
    ? `${rows.length} rooms · Mixed types`
    : `${names[0]} × ${rows.length}`;
}

export function roomsOf(rows: DeskStayRow[]) {
  return rows
    .map((row) => row.assignedRoom?.identifier)
    .filter((value): value is string => Boolean(value));
}

export function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}

export function text(value: unknown) {
  return typeof value === "string" || typeof value === "number"
    ? String(value)
    : "";
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
