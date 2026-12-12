import { getProperty } from "@/lib/data/properties";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";
import { addDays, parseDateKey, toDateKey } from "@/lib/utils/dates";
import {
  buildDays,
  random,
  sourceOutages,
  totalRoomsFor,
  type ReportDay,
} from "./report-data";

export type Terms = { unit: string; Unit: string; type: string; Type: string };

export function getTerms(propertyId: string): Terms {
  return getProperty(propertyId)?.type === "Hotel"
    ? { unit: "room", Unit: "Room", type: "room type", Type: "Room type" }
    : { unit: "unit", Unit: "Unit", type: "unit type", Type: "Unit type" };
}

export function getReportRole(propertyId: string) {
  return getProperty(propertyId)?.role ?? "Property Manager";
}

export type Capacity = {
  gross: number;
  removed: number;
  operating: number;
  sold: number;
};

export type ReportScope = {
  end: Date;
  length: number;
  typeId: string | null;
};

function capacityOf(days: ReportDay[]): Capacity {
  const supply = days.filter((day) => day.hasCapacity);
  const total = (pick: (day: ReportDay) => number) =>
    supply.reduce((acc, day) => acc + pick(day), 0);
  return {
    gross: total((day) => day.gross),
    removed: total((day) => day.removed),
    operating: total((day) => day.operating),
    sold: days
      .filter((day) => day.hasData)
      .reduce((acc, day) => acc + day.occupied, 0),
  };
}

export type ReportStatus =
  | { kind: "ready" }
  | { kind: "no-results" }
  | { kind: "unavailable"; key: string }
  | { kind: "no-activity"; rooms: number; dates: number; gross: number };

export function statusKey(propertyId: string, scope: ReportScope) {
  return `${propertyId}:${toDateKey(scope.end)}:${scope.length}:${scope.typeId ?? "all"}`;
}

export function getReportStatus(
  propertyId: string,
  scope: ReportScope,
  todayKey: string,
  verified: string[],
): ReportStatus {
  const days = buildDays(
    propertyId,
    scope.end,
    todayKey,
    scope.length,
    scope.typeId,
  );
  const key = statusKey(propertyId, scope);
  const outage = (sourceOutages[propertyId] ?? []).some((date) =>
    days.some((day) => day.key === date),
  );
  if (outage && !verified.includes(key)) return { kind: "unavailable", key };
  if (days.some((day) => day.hasData)) return { kind: "ready" };
  const supply = days.filter((day) => day.hasCapacity);
  if (!supply.length) return { kind: "no-results" };
  return {
    kind: "no-activity",
    rooms: totalRoomsFor(propertyId, scope.typeId),
    dates: supply.length,
    gross: supply.reduce((acc, day) => acc + day.gross, 0),
  };
}

export function occupancyOf(capacity: Capacity) {
  return capacity.operating ? (capacity.sold / capacity.operating) * 100 : 0;
}

export type Bucket = Capacity & {
  start: Date;
  end: Date;
  complete: boolean;
};

function bucketsOf(days: ReportDay[], size = 6): Bucket[] {
  const buckets: Bucket[] = [];
  for (let index = 0; index < days.length; index += size) {
    const slice = days.slice(index, index + size);
    buckets.push({
      ...capacityOf(slice),
      start: slice[0].date,
      end: slice.at(-1)!.date,
      complete: slice.every((day) => day.hasCapacity),
    });
  }
  return buckets;
}

export function split(total: number, weights: number[]) {
  const sum = weights.reduce((acc, weight) => acc + weight, 0) || 1;
  const raw = weights.map((weight) => (total * weight) / sum);
  const result = raw.map(Math.floor);
  let left = total - result.reduce((acc, value) => acc + value, 0);
  raw
    .map((value, index) => ({ index, rest: value - Math.floor(value) }))
    .sort((a, b) => b.rest - a.rest)
    .forEach(({ index }) => {
      if (left > 0) {
        result[index] += 1;
        left -= 1;
      }
    });
  return result;
}

export type TypePerformance = Capacity & {
  id: string;
  name: string;
  revenue: number;
  adr: number;
};

export function bucketSums(
  days: ReportDay[],
  pick: (day: ReportDay) => number,
  size = 6,
) {
  const result: { start: Date; end: Date; value: number }[] = [];
  for (let index = 0; index < days.length; index += size) {
    const slice = days.slice(index, index + size);
    result.push({
      start: slice[0].date,
      end: slice.at(-1)!.date,
      value: slice
        .filter((day) => day.hasData)
        .reduce((total, day) => total + pick(day), 0),
    });
  }
  return result;
}

export type HistoricalReport = {
  start: Date;
  end: Date;
  days: ReportDay[];
  capacity: Capacity;
  complete: boolean;
  buckets: Bucket[];
  previousBuckets: Bucket[] | null;
  revenue: number;
  adr: number;
  revpar: number;
  revenueBuckets: { start: Date; end: Date; value: number }[];
  reservations: {
    confirmed: number;
    cancelled: number;
    noShow: number;
    arrivals: number;
    departures: number;
  };
  issues: number;
  averageStay: number;
  types: TypePerformance[];
  housekeeping: {
    cleaned: number;
    ready: number;
    turnaround: number;
    dirtyToClean: number;
    cleanToReady: number;
    timedEpisodes: number;
    awaiting: number;
  };
};

const rateFactors = [0.82, 1.12, 1.35, 1.6];

export function getHistoricalReport(
  propertyId: string,
  scope: ReportScope,
  todayKey: string,
): HistoricalReport | null {
  const { end, length, typeId } = scope;
  const days = buildDays(propertyId, end, todayKey, length, typeId);
  const active = days.filter((day) => day.hasData);
  if (!active.length) return null;

  const sum = (pick: (day: ReportDay) => number) =>
    active.reduce((total, day) => total + pick(day), 0);
  const capacity = capacityOf(days);
  const complete = days.every((day) => day.hasCapacity);
  const previousDays = buildDays(
    propertyId,
    addDays(end, -length),
    todayKey,
    length,
    typeId,
  );
  const dayRevenue = sum((day) => day.revenue);
  const confirmed = sum((day) => day.confirmed);
  const next = random(`${statusKey(propertyId, scope)}:types`);

  const types = getApprovedRoomTypes(propertyId).filter(
    (type) => !typeId || type.id === typeId,
  );
  const supplyDays = days.filter((day) => day.hasCapacity).length;
  const gross = types.map((type) => type.approved * supplyDays);
  const removed = split(
    capacity.removed,
    types.map((type) => type.approved * (0.8 + next() * 0.4)),
  );
  const operating = gross.map((value, index) => value - removed[index]);
  const sold = split(
    capacity.sold,
    operating.map((value) => value * (0.85 + next() * 0.3)),
  ).map((value, index) => Math.min(value, operating[index]));
  const baseline = capacity.sold ? dayRevenue / capacity.sold : 0;
  const factors = types.map((_, index) => rateFactors[index] ?? 1);
  const weighted =
    sold.reduce((acc, value, index) => acc + value * factors[index], 0) /
    (capacity.sold || 1);
  const rates = factors.map(
    (factor) => Math.round((baseline * factor) / (weighted || 1) / 1000) * 1000,
  );
  const typeRevenue = sold.map((value, index) => value * rates[index]);
  const revenue = typeRevenue.reduce((acc, value) => acc + value, 0);
  const scale = dayRevenue ? revenue / dayRevenue : 0;
  const dirtyToClean = Math.round(
    sum((day) => day.dirtyToClean) / active.length,
  );
  const cleanToReady = Math.round(
    sum((day) => day.cleanToReady) / active.length,
  );

  const cleaned = sum((day) => day.cleaned);
  const turnaround = dirtyToClean + cleanToReady;

  return {
    start: days[0].date,
    end,
    days,
    capacity,
    complete,
    buckets: bucketsOf(days),
    previousBuckets: previousDays.every((day) => day.hasCapacity && day.hasData)
      ? bucketsOf(previousDays)
      : null,
    revenue,
    adr: capacity.sold ? Math.round(revenue / capacity.sold) : 0,
    revpar: capacity.operating ? Math.round(revenue / capacity.operating) : 0,
    revenueBuckets: bucketSums(days, (day) => day.revenue * scale),
    reservations: {
      confirmed,
      cancelled: sum((day) => day.cancelled),
      noShow: sum((day) => day.noShow),
      arrivals: sum((day) => day.arrivals),
      departures: sum((day) => day.departures),
    },
    issues: sum((day) => day.issues),
    averageStay: confirmed
      ? Math.round(Math.min(4.2, capacity.sold / confirmed / 2.1) * 10) / 10
      : 0,
    types: types.map((type, index) => ({
      id: type.id,
      name: type.name,
      gross: gross[index],
      removed: removed[index],
      operating: operating[index],
      sold: sold[index],
      revenue: typeRevenue[index],
      adr: rates[index],
    })),
    housekeeping: {
      cleaned,
      ready: cleaned - 4 - Math.floor(next() * 3),
      turnaround,
      dirtyToClean,
      cleanToReady,
      timedEpisodes: cleaned - 10 - Math.floor(next() * 5),
      awaiting: Math.floor(next() * 3) + 1,
    },
  };
}

export function getBucketDays(
  propertyId: string,
  from: Date,
  todayKey: string,
  typeId: string | null = null,
) {
  return buildDays(propertyId, addDays(from, 5), todayKey, 6, typeId);
}

export type DailySummary = {
  date: Date;
  capacity: Capacity;
  arrivals: number;
  departures: number;
  revenue: number;
  collections: { label: string; amount: number }[];
  refunds: number;
  operations: {
    cleaned: number;
    ready: number;
    reported: number;
    resolved: number;
  };
  attention: { overdue: number; owing: number; blocked: number };
};

export const roundTo = (value: number, step: number) =>
  Math.round(value / step) * step;

export function getDailySummary(
  propertyId: string,
  date: Date,
  todayKey: string,
): DailySummary | null {
  const [day] = buildDays(propertyId, date, todayKey, 1);
  if (!day.hasData) return null;
  const next = random(`${propertyId}:${day.key}:daily`);
  const collected = day.revenue * (0.78 + next() * 0.14);
  const weights = [0.21, 0.36, 0.15, 0.28].map(
    (weight) => weight * (0.85 + next() * 0.3),
  );
  const weightTotal = weights.reduce((sum, weight) => sum + weight, 0);
  const labels = [
    "Direct cash",
    "Direct bank transfer",
    "Direct POS",
    "Marketplace-collected",
  ];
  const reported = day.issues + Math.floor(next() * 2) + 1;
  const attention = random(`${propertyId}:${todayKey}:attention`);
  return {
    date: day.date,
    capacity: capacityOf([day]),
    arrivals: day.arrivals,
    departures: day.departures,
    revenue: day.revenue,
    collections: labels.map((label, index) => ({
      label,
      amount: roundTo((collected * weights[index]) / weightTotal, 10_000),
    })),
    refunds: roundTo(day.revenue * (0.02 + next() * 0.05), 10_000),
    operations: {
      cleaned: day.cleaned,
      ready: Math.max(0, day.cleaned - 1),
      reported,
      resolved: Math.max(0, reported - 1 - Math.floor(next() * 2)),
    },
    attention: {
      overdue: Math.floor(attention() * 3) + 1,
      owing: Math.floor(attention() * 4) + 1,
      blocked: Math.floor(attention() * 2) + 1,
    },
  };
}

export type UpcomingDay = {
  date: Date;
  key: string;
  gross: number;
  removed: number;
  operating: number;
  confirmed: number;
  uncommitted: number;
  shared: number;
};

function upcomingDay(
  propertyId: string,
  date: Date,
  distance: number,
): UpcomingDay {
  const key = toDateKey(date);
  const next = random(`${propertyId}:${key}:upcoming`);
  const gross = totalRoomsFor(propertyId);
  const removed = Math.round(gross * next() * 0.1);
  const operating = gross - removed;
  const weekend = date.getDay() === 5 || date.getDay() === 6 ? 0.06 : 0;
  const rate = Math.max(
    0.12,
    Math.min(0.92, 0.8 - distance * 0.025 + weekend + (next() - 0.5) * 0.12),
  );
  const confirmed = Math.round(operating * rate);
  const uncommitted = operating - confirmed;
  return {
    date,
    key,
    gross,
    removed,
    operating,
    confirmed,
    uncommitted,
    shared: Math.max(0, uncommitted - (next() < 0.45 ? 1 : 0)),
  };
}

export function getUpcoming(
  propertyId: string,
  todayKey: string,
  length: number,
) {
  const today = parseDateKey(todayKey);
  return Array.from({ length }, (_, index) =>
    upcomingDay(propertyId, addDays(today, index), index),
  );
}

export type BookingMovement = {
  stayDate: Date;
  operating: number;
  opening: number;
  added: number;
  cancelled: number;
  amendments: number;
  closing: number;
  snapshots: { date: Date; value: number }[];
};

export function getBookingMovement(
  propertyId: string,
  stayKey: string,
  todayKey: string,
): BookingMovement {
  const today = parseDateKey(todayKey);
  const stayDate = parseDateKey(stayKey);
  const distance = Math.max(
    0,
    Math.round((stayDate.getTime() - today.getTime()) / 86_400_000),
  );
  const day = upcomingDay(propertyId, stayDate, distance);
  const next = random(`${propertyId}:${stayKey}:${todayKey}:movement`);
  const closing = day.confirmed;
  const cancelled = Math.min(Math.floor(next() * 4), day.operating - closing);
  const added = Math.min(closing + cancelled, 3 + Math.floor(next() * 6));
  const opening = closing - added + cancelled;

  const offsets = [-7, -5, -3, 0];
  const addedSteps = split(added, [next() + 0.4, next() + 0.2, next() + 0.4]);
  const cancelledSteps = split(cancelled, [next(), next() + 0.3, next()]);
  let value = opening;
  const snapshots = offsets.map((offset, index) => {
    if (index > 0) {
      value += addedSteps[index - 1] - cancelledSteps[index - 1];
    }
    return { date: addDays(today, offset), value: Math.max(0, value) };
  });

  return {
    stayDate,
    operating: day.operating,
    opening,
    added,
    cancelled,
    amendments: 0,
    closing,
    snapshots,
  };
}

const monthShort = new Intl.DateTimeFormat("en-US", { month: "short" });
const time = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});
const grouped = new Intl.NumberFormat("en-US");

export function shortDate(date: Date) {
  return `${date.getDate()} ${monthShort.format(date)}`;
}

export function longDate(date: Date) {
  return `${shortDate(date)} ${date.getFullYear()}`;
}

export function timeLabel(date: Date) {
  return time.format(date).replace(/^(\d):/, "0$1:");
}

export function generatedLabel(date: Date) {
  return `${longDate(date)}, ${timeLabel(date)}`;
}

export function periodLabel(start: Date, end: Date) {
  if (start.getFullYear() !== end.getFullYear()) {
    return `${longDate(start)} - ${longDate(end)}`;
  }
  if (start.getMonth() === end.getMonth()) {
    return `${start.getDate()} - ${longDate(end)}`;
  }
  return `${shortDate(start)} - ${longDate(end)}`;
}

export function bucketLabel(start: Date, end: Date) {
  return start.getMonth() === end.getMonth()
    ? `${start.getDate()}–${shortDate(end)}`
    : `${shortDate(start)}–${shortDate(end)}`;
}

export function formatNaira(amount: number) {
  return `₦${grouped.format(Math.round(amount))}`;
}

export function formatCompactNaira(amount: number) {
  if (amount < 1_000_000) return formatNaira(amount);
  const millions = amount / 1_000_000;
  return `₦${Number(millions.toFixed(millions >= 10 ? 1 : 2))}m`;
}

export function formatCount(value: number) {
  return grouped.format(value);
}

export function formatPercent(value: number, digits = 0) {
  return `${value.toFixed(digits)}%`;
}

export function formatTurnaround(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest}m`;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

export function plural(count: number, one: string, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`;
}
