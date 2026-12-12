import { getApprovedRoomTypes } from "@/lib/data/room-registration";
import { addDays, toDateKey } from "@/lib/utils/dates";

export type ReportDay = {
  key: string;
  date: Date;
  hasData: boolean;
  hasCapacity: boolean;
  occupancy: number;
  gross: number;
  removed: number;
  operating: number;
  revenue: number;
  occupied: number;
  vacant: number;
  unavailable: number;
  confirmed: number;
  cancelled: number;
  noShow: number;
  arrivals: number;
  departures: number;
  cleaned: number;
  dirtyToClean: number;
  cleanToReady: number;
  downtime: number;
  issues: number;
};

export const periodLength = 30;

const dataStart: Record<string, string> = {
  "oceanview-apartments": "2026-08-01",
  "grand-palace-hotel": "2026-01-01",
};

const inventoryStart: Record<string, string> = {
  "oceanview-apartments": "2026-07-01",
  "grand-palace-hotel": "2026-01-01",
};

const inventoryGaps: Record<string, [string, string][]> = {
  "oceanview-apartments": [["2026-09-01", "2026-09-14"]],
};

export const sourceOutages: Record<string, string[]> = {
  "oceanview-apartments": ["2026-08-20"],
};

const averageRate: Record<string, number> = {
  "oceanview-apartments": 95_000,
  "grand-palace-hotel": 80_000,
};

export function hash(text: string) {
  let value = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.charCodeAt(index);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

export function random(seed: string) {
  let state = hash(seed);
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let next = state;
    next = Math.imul(next ^ (next >>> 15), next | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

const round1 = (value: number) => Math.round(value * 10) / 10;

export function totalRoomsFor(propertyId: string, typeId?: string | null) {
  return getApprovedRoomTypes(propertyId)
    .filter((type) => !typeId || type.id === typeId)
    .reduce((sum, type) => sum + type.approved, 0);
}

export function buildDays(
  propertyId: string,
  end: Date,
  todayKey: string,
  length = periodLength,
  typeId: string | null = null,
) {
  const totalRooms = totalRoomsFor(propertyId, typeId);
  const scope = typeId ? `${propertyId}:${typeId}` : propertyId;
  const gaps = inventoryGaps[propertyId] ?? [];
  const start = dataStart[propertyId] ?? "2026-01-01";
  const capacityStart = inventoryStart[propertyId] ?? start;
  const rateBase = averageRate[propertyId] ?? 80_000;
  const profile = random(scope);
  const base = 0.6 + profile() * 0.08;
  const phase = profile() * 10;

  return Array.from({ length }, (_, index): ReportDay => {
    const date = addDays(end, index - length + 1);
    const key = toDateKey(date);
    const next = random(`${scope}:${key}`);
    const epochDay = Math.round(date.getTime() / 86_400_000);
    const weekend = date.getDay() === 5 || date.getDay() === 6 ? 0.06 : 0;
    const rate = Math.max(
      0.35,
      Math.min(
        0.96,
        base +
          0.08 * Math.sin(epochDay / 9 + phase) +
          0.04 * Math.sin(epochDay / 3.7) +
          weekend +
          (next() - 0.5) * 0.05,
      ),
    );
    const occupied = Math.round(totalRooms * rate);
    const unavailable = Math.min(
      totalRooms - occupied,
      Math.round(totalRooms * (0.08 + next() * 0.07)),
    );
    const confirmed = Math.max(1, Math.round(occupied * (0.16 + next() * 0.1)));
    const hasData = key >= start && key <= todayKey;
    const nightly = rateBase * (0.92 + next() * 0.16);
    return {
      key,
      date,
      hasData,
      hasCapacity:
        key >= capacityStart &&
        key <= todayKey &&
        !gaps.some(([from, to]) => key >= from && key <= to),
      gross: totalRooms,
      removed: unavailable,
      operating: totalRooms - unavailable,
      revenue: Math.round((occupied * nightly) / 500) * 500,
      occupancy: Math.round((occupied / totalRooms) * 100),
      occupied,
      vacant: totalRooms - occupied - unavailable,
      unavailable,
      confirmed,
      cancelled: next() < 0.3 ? 1 : 0,
      noShow: next() < 0.12 ? 1 : 0,
      arrivals: Math.max(1, Math.round(confirmed * (0.8 + next() * 0.5))),
      departures: Math.max(1, Math.round(confirmed * (0.7 + next() * 0.6))),
      cleaned: Math.max(2, Math.round(occupied * (0.22 + next() * 0.12))),
      dirtyToClean: Math.round(46 + next() * 16),
      cleanToReady: Math.round(28 + next() * 14),
      downtime: round1(
        0.25 + 0.3 * (1 + Math.sin(epochDay / 4.5 + phase)) + next() * 0.15,
      ),
      issues: next() < 0.6 ? 1 : 0,
    };
  });
}
