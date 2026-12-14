import { addDays, toDateKey } from "@/lib/utils/dates";
import {
  bucketSums,
  getDailySummary,
  getHistoricalReport,
  getTerms,
  roundTo,
  split,
  type DailySummary,
  type HistoricalReport,
  type ReportScope,
} from "./performance";
import { random } from "./report-data";

const labelled = (labels: string[], values: number[]) =>
  labels.map((label, index) => ({ label, value: values[index] }));

export type ReservationReport = ReturnType<typeof buildReservationReport>;

function buildReservationReport(propertyId: string, report: HistoricalReport) {
  const next = random(`${propertyId}:${toDateKey(report.end)}:reservations`);
  const { confirmed, cancelled, noShow, arrivals, departures } =
    report.reservations;
  const unique = Math.round(arrivals * (1.1 + next() * 0.08));
  const returning = Math.round(unique * (0.32 + next() * 0.08));
  return {
    report,
    confirmed,
    bookedStays: Math.round(confirmed * (1.22 + next() * 0.12)),
    cancelled,
    noShow,
    arrivals,
    departures,
    byBucket: bucketSums(report.days, (day) => day.confirmed),
    arrivalBuckets: bucketSums(report.days, (day) => day.arrivals),
    departureBuckets: bucketSums(report.days, (day) => day.departures),
    sources: labelled(
      ["StayCity Marketplace", "Walk-in", "Telephone", "Other direct"],
      split(confirmed, [0.55, 0.23, 0.14, 0.08]),
    ),
    outcomes: labelled(
      [
        "Confirmed / pending",
        "Active / partial",
        "Completed",
        "Cancelled",
        "No-show",
        "Mixed terminal",
      ],
      split(confirmed, [0.3, 0.08, 0.5, 0.08, 0.02, 0.02]),
    ),
    exceptions: {
      overdueArrivals: 1 + Math.floor(next() * 2),
      overdueDepartures: 1 + Math.floor(next() * 3),
      unready: 1 + Math.floor(next() * 2),
    },
    mixed: {
      reference: `RES-${1030 + Math.floor(next() * 40)}`,
      booked: 3,
      arrivals: 2,
      noShow: 1,
    },
    guests: { unique, returning, firstTime: unique - returning },
    completedNights: Math.round(report.averageStay * departures),
    leadTime: Math.round((3.5 + next() * 4) * 10) / 10,
  };
}

export function getReservationReport(
  propertyId: string,
  scope: ReportScope,
  todayKey: string,
) {
  const report = getHistoricalReport(propertyId, scope, todayKey);
  return report ? buildReservationReport(propertyId, report) : null;
}

export type NightRecord = {
  id: string;
  date: Date;
  reference: string;
  stay: string;
  revenue: number;
};

export function getTypeRecords(
  propertyId: string,
  report: HistoricalReport,
  typeId: string,
) {
  const index = report.types.findIndex((type) => type.id === typeId);
  if (index < 0) return null;
  const type = report.types[index];
  const days = report.days.filter((day) => day.hasData);
  const perDay = split(
    type.sold,
    days.map((day) => day.occupied),
  );
  const next = random(`${propertyId}:${typeId}:${toDateKey(report.end)}`);
  let counter = 1000 + index * 400 + Math.floor(next() * 40);
  let previous: { reference: string; stay: string }[] = [];
  const records: NightRecord[] = [];
  days.forEach((day, dayIndex) => {
    const count = perDay[dayIndex];
    const continuing = previous.filter(() => next() < 0.55).slice(0, count);
    const fresh = Array.from({ length: count - continuing.length }, () => {
      counter += 1 + Math.floor(next() * 3);
      return {
        reference: `RES-${counter}`,
        stay: next() < 0.7 ? "01" : "02",
      };
    });
    previous = [...continuing, ...fresh];
    previous.forEach((stay) =>
      records.push({
        id: `${day.key}-${stay.reference}-${stay.stay}`,
        date: day.date,
        reference: stay.reference,
        stay: stay.stay,
        revenue: type.adr,
      }),
    );
  });
  return { type, records };
}

export type FinanceReport = NonNullable<ReturnType<typeof getFinanceReport>>;

export function getFinanceReport(
  propertyId: string,
  scope: ReportScope,
  todayKey: string,
) {
  const report = getHistoricalReport(propertyId, scope, todayKey);
  if (!report) return null;
  const summaries = report.days
    .filter((day) => day.hasData)
    .map((day) => getDailySummary(propertyId, day.date, todayKey))
    .filter((summary): summary is DailySummary => summary !== null);
  const collections = summaries[0].collections.map((item, index) => ({
    label: item.label,
    value: summaries.reduce(
      (sum, summary) => sum + summary.collections[index].amount,
      0,
    ),
  }));
  const collected = collections.reduce((sum, item) => sum + item.value, 0);
  const marketplace = collections.at(-1)!.value;
  const revenue = report.revenue;
  const next = random(`${propertyId}:${toDateKey(scope.end)}:finance`);

  const outstanding = roundTo(revenue * (0.03 + next() * 0.015), 10_000);
  const overdue = roundTo(outstanding * 0.5, 10_000);
  const dueToday = roundTo(outstanding * 0.15, 10_000);
  const ageing = split(overdue / 10_000, [0.58, 0.25, 0.17]).map(
    (value) => value * 10_000,
  );
  const commission = roundTo(marketplace * (0.13 + next() * 0.02), 10_000);
  const reversals = roundTo(commission * (0.015 + next() * 0.01), 10_000);

  return {
    revenue,
    grossBooking: roundTo(revenue * (1.15 + next() * 0.06), 100_000),
    collected,
    refunds: summaries.reduce((sum, summary) => sum + summary.refunds, 0),
    collections,
    components: labelled(
      [
        "Additional posted property charges",
        "Retained cancellation / no-show",
        "Recorded taxes / applicable fees",
        "Refundable deposits collected",
      ],
      [0.025, 0.0075, 0.062, 0.0093].map((share) =>
        roundTo(revenue * share, 10_000),
      ),
    ),
    balances: {
      outstanding,
      overdue,
      dueToday,
      notYetDue: outstanding - overdue - dueToday,
      ageing: labelled(["1–7 days", "8–30 days", "31+ days"], ageing),
      owing: roundTo(overdue * 0.5, 10_000),
      owingCount: 2 + Math.floor(next() * 3),
    },
    marketplace: {
      commission,
      reversals,
      net: commission - reversals,
      payouts: roundTo(marketplace * (0.7 + next() * 0.1), 100_000),
      now: labelled(
        ["Eligible, not yet paid", "Processing", "Held"],
        [0.085, 0.0225, 0.01].map((share) =>
          roundTo(marketplace * share, 10_000),
        ),
      ),
      exceptions: 1 + Math.floor(next() * 4),
      oldestDays: 2 + Math.floor(next() * 5),
      affected: roundTo(marketplace * (0.01 + next() * 0.01), 10_000),
    },
  };
}

export type BlockIssue = { id: string; start: Date; end: Date };

export type DowntimeInterval = {
  id: string;
  room: string;
  start: Date;
  end: Date;
  issues: BlockIssue[];
};

const at = (date: Date, hours: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate(), hours);

export function getDowntime(propertyId: string, report: HistoricalReport) {
  const { Unit } = getTerms(propertyId);
  const next = random(`${propertyId}:${toDateKey(report.end)}:downtime`);
  const start = report.start;
  let issue = 40 + Math.floor(next() * 30);
  const issueId = () => `MNT-0${(issue += 1)}`;
  const room = (floor: number) =>
    `${Unit} ${floor}0${1 + Math.floor(next() * 8)}`;
  const shapes: { day: number; issues: [number, number][] }[] = [
    { day: 0, issues: [[9, 33]] },
    {
      day: 4,
      issues: [
        [9, 11],
        [10, 12],
      ],
    },
    { day: 7, issues: [[0, 144]] },
  ];
  return shapes
    .map((shape, index): DowntimeInterval => {
      const day = addDays(start, shape.day);
      const issues = shape.issues.map(([from, to]) => ({
        id: issueId(),
        start: at(day, from),
        end: at(day, to),
      }));
      return {
        id: `block-${index + 1}`,
        room: room(2 + index),
        start: issues.reduce(
          (min, item) => (item.start < min ? item.start : min),
          issues[0].start,
        ),
        end: issues.reduce(
          (max, item) => (item.end > max ? item.end : max),
          issues[0].end,
        ),
        issues,
      };
    })
    .filter((interval) => interval.end <= addDays(report.end, 1));
}

export function intervalHours(interval: { start: Date; end: Date }) {
  return Math.round((interval.end.getTime() - interval.start.getTime()) / 36e5);
}

export function getOperationsReport(
  propertyId: string,
  scope: ReportScope,
  todayKey: string,
) {
  const report = getHistoricalReport(propertyId, scope, todayKey);
  if (!report) return null;
  const next = random(`${propertyId}:${toDateKey(scope.end)}:operations`);
  const total =
    report.capacity.gross /
    Math.max(1, report.days.filter((day) => day.hasCapacity).length);
  const awaiting = report.housekeeping.awaiting;
  const occupied = Math.round(total * (0.62 + next() * 0.12));
  const blocked = 1 + Math.floor(next() * 2);
  const reported = report.issues + Math.floor(next() * 4);
  const eligible = 6 + Math.floor(next() * 4);
  return {
    report,
    housekeeping: report.housekeeping,
    readiness: labelled(
      ["Occupied", "Vacant · Ready", "Vacant · Not ready", "Vacant · Blocked"],
      [occupied, total - occupied - awaiting - blocked, awaiting, blocked],
    ),
    maintenance: {
      reported,
      resolved: Math.max(0, reported - 2),
      openNow: 3 + Math.floor(next() * 3),
      blockedHours: Math.round(report.capacity.removed * 4.4),
      resolutionMinutes: 330 + Math.floor(next() * 8) * 15,
      highestSeverity: next() < 0.6 ? "High" : "Medium",
      handover: {
        eligible,
        returned: eligible - 1,
        waiting: 1,
        minutes: 90 + Math.floor(next() * 4) * 15,
      },
    },
    exceptions: {
      unready: 1 + Math.floor(next() * 2),
      overdueDepartures: 1 + Math.floor(next() * 3),
    },
    downtime: getDowntime(propertyId, report),
  };
}
