import { getVerifiedRate } from "./room-rates";
import { dayLabel, parseKey, shiftDay } from "./restriction-records";

export type Channel = "direct" | "marketplace";
export type RuleScope = "both" | Channel;

export const scopeLabels: Record<RuleScope, string> = {
  both: "Direct + Marketplace",
  direct: "Direct only",
  marketplace: "Marketplace only",
};

export const scopeShort: Record<RuleScope, string> = {
  both: "Both",
  direct: "Direct",
  marketplace: "Marketplace",
};

export const scopeOptions = (["both", "direct", "marketplace"] as const).map(
  (value) => ({ value, label: scopeLabels[value] }),
);

export const overrideScopeOptions = (
  ["marketplace", "direct", "both"] as const
).map((value) => ({
  value,
  label: value === "both" ? scopeLabels.both : scopeShort[value],
}));

export const channelTitles: Record<Channel, string> = {
  direct: "Direct",
  marketplace: "Marketplace",
};

export function scopeChannels(scope: RuleScope): Channel[] {
  return scope === "both" ? ["direct", "marketplace"] : [scope];
}

export type StandardRate = {
  roomTypeId: string;
  version: number;
  amount: number;
  from: string;
  reason?: string;
  createdBy: string;
  createdAt: string;
  replaced?: boolean;
};

export type SpecialRate = {
  reference: string;
  version: number;
  roomTypeId: string;
  name: string;
  from: string;
  until: string;
  weekdays: number[] | null;
  amount: number;
  excluded: string[];
  replacedBy?: string;
  createdBy: string;
  createdAt: string;
};

export type MinimumStay = {
  roomTypeId: string;
  scope: RuleScope;
  nights: number;
  from: string;
  createdBy: string;
  createdAt: string;
};

export type OverrideActivity = { label: string; at: string; by: string };

export type MinimumOverride = {
  reference: string;
  roomTypeId: string;
  name: string;
  scope: RuleScope;
  from: string;
  to: string;
  nights: number;
  excluded: { date: string; channel: Channel }[];
  ended?: { at: string; by: string };
  activity: OverrideActivity[];
  createdBy: string;
  createdAt: string;
};

export type RecordStatus = "scheduled" | "effective" | "ended" | "replaced";

export const recordStatusLabels: Record<RecordStatus, string> = {
  scheduled: "Scheduled",
  effective: "Effective",
  ended: "Ended",
  replaced: "Replaced",
};

export const recordStatusTones = {
  scheduled: "blue",
  effective: "green",
  ended: "gray",
  replaced: "gray",
} as const;

const recordNumbers: Record<string, number> = {
  "standard-room": 31,
  "deluxe-room": 32,
  "executive-suite": 33,
};

export function rateRecord(roomTypeId: string) {
  const number =
    recordNumbers[roomTypeId] ??
    40 +
      ([...roomTypeId].reduce((total, char) => total + char.charCodeAt(0), 0) %
        50);
  return `RATE-${String(number).padStart(4, "0")}`;
}

export function versionLabel(roomTypeId: string, version: number) {
  return `${rateRecord(roomTypeId)} · v${version}`;
}

export const seedAuthor = "Tolu Adeyemi";

function stamp(today: string, offset: number, time: string) {
  const [year, month, day] = shiftDay(today, offset).split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(year, month - 1, day, hours, minutes).toISOString();
}

export function seasonAnchor(today: string) {
  const weekday = parseKey(today).getDay();
  let offset = (5 - weekday + 7) % 7;
  if (offset < 2) offset += 7;
  return shiftDay(today, offset);
}

const seededTypes = ["standard-room", "deluxe-room", "executive-suite"];
const seededMinimums: Record<string, number> = {
  "standard-room": 1,
  "deluxe-room": 1,
  "executive-suite": 2,
};

export type PricingRecords = {
  standards: StandardRate[];
  specials: SpecialRate[];
  minimums: MinimumStay[];
  overrides: MinimumOverride[];
};

export function getPricingSeeds(today: string): PricingRecords {
  const friday = seasonAnchor(today);
  const opened = shiftDay(today, -60);
  const openedAt = stamp(today, -60, "10:20");
  return {
    standards: [
      ...seededTypes.map((roomTypeId) => ({
        roomTypeId,
        version: 1,
        amount: getVerifiedRate(roomTypeId),
        from: opened,
        createdBy: seedAuthor,
        createdAt: openedAt,
      })),
      {
        roomTypeId: "deluxe-room",
        version: 2,
        amount: 95000,
        from: shiftDay(friday, 2),
        reason: "Seasonal operating costs",
        createdBy: seedAuthor,
        createdAt: stamp(today, -5, "11:05"),
      },
    ],
    specials: [
      {
        reference: "SP-003",
        version: 1,
        roomTypeId: "deluxe-room",
        name: "Weekend special",
        from: friday,
        until: shiftDay(friday, 2),
        weekdays: [5, 6],
        amount: 105000,
        excluded: [],
        createdBy: seedAuthor,
        createdAt: stamp(today, -4, "09:40"),
      },
    ],
    minimums: seededTypes.map((roomTypeId) => ({
      roomTypeId,
      scope: "both" as const,
      nights: seededMinimums[roomTypeId],
      from: opened,
      createdBy: seedAuthor,
      createdAt: openedAt,
    })),
    overrides: [
      {
        reference: "MIN-004",
        roomTypeId: "deluxe-room",
        name: "Festive minimum",
        scope: "marketplace",
        from: friday,
        to: shiftDay(friday, 2),
        nights: 3,
        excluded: [],
        activity: [
          {
            label: "Override created",
            at: stamp(today, -3, "14:10"),
            by: seedAuthor,
          },
        ],
        createdBy: seedAuthor,
        createdAt: stamp(today, -3, "14:10"),
      },
    ],
  };
}

export function datesBetween(from: string, until: string) {
  const keys: string[] = [];
  for (let key = from; key < until; key = shiftDay(key, 1)) keys.push(key);
  return keys;
}

export function standardStatus(
  rate: StandardRate,
  all: StandardRate[],
  asOf: string,
): RecordStatus {
  if (rate.replaced) return "replaced";
  if (rate.from > asOf) return "scheduled";
  const current = currentStandard(
    all.filter((item) => item.roomTypeId === rate.roomTypeId),
    asOf,
  );
  return current?.version === rate.version ? "effective" : "ended";
}

export function currentStandard(rates: StandardRate[], night: string) {
  return rates
    .filter((rate) => !rate.replaced && rate.from <= night)
    .sort((a, b) => b.from.localeCompare(a.from) || b.version - a.version)[0];
}

export function nextStandard(rates: StandardRate[], after: string) {
  return rates
    .filter((rate) => !rate.replaced && rate.from > after)
    .sort((a, b) => a.from.localeCompare(b.from) || b.version - a.version)[0];
}

export function specialNights(special: SpecialRate) {
  return datesBetween(special.from, special.until).filter(
    (key) =>
      (!special.weekdays ||
        special.weekdays.includes(parseKey(key).getDay())) &&
      !special.excluded.includes(key),
  );
}

export function specialStatus(
  special: SpecialRate,
  asOf: string,
): RecordStatus {
  const nights = specialNights(special);
  if (!nights.length) return "replaced";
  if (asOf < nights[0]) return "scheduled";
  if (asOf <= nights.at(-1)!) return "effective";
  return "ended";
}

export function specialOn(specials: SpecialRate[], night: string) {
  return specials.find((special) => specialNights(special).includes(night));
}

export function overrideCovers(
  override: MinimumOverride,
  date: string,
  channel: Channel,
) {
  return (
    !override.ended &&
    date >= override.from &&
    date <= override.to &&
    scopeChannels(override.scope).includes(channel) &&
    !override.excluded.some(
      (item) => item.date === date && item.channel === channel,
    )
  );
}

export function overrideDates(override: MinimumOverride) {
  return datesBetween(override.from, shiftDay(override.to, 1)).filter((date) =>
    scopeChannels(override.scope).some(
      (channel) =>
        !override.excluded.some(
          (item) => item.date === date && item.channel === channel,
        ),
    ),
  );
}

export function overrideStatus(
  override: MinimumOverride,
  asOf: string,
): RecordStatus {
  if (override.ended) return "ended";
  const dates = overrideDates(override);
  if (!dates.length) return "replaced";
  if (asOf < dates[0]) return "scheduled";
  if (asOf <= dates.at(-1)!) return "effective";
  return "ended";
}

export function standardMinimum(
  minimums: MinimumStay[],
  date: string,
  channel: Channel,
) {
  return minimums
    .filter(
      (item) =>
        item.from <= date && scopeChannels(item.scope).includes(channel),
    )
    .sort((a, b) => b.from.localeCompare(a.from))
    .at(0);
}

export function effectiveMinimum(
  minimums: MinimumStay[],
  overrides: MinimumOverride[],
  date: string,
  channel: Channel,
) {
  const override = overrides.find((item) =>
    overrideCovers(item, date, channel),
  );
  if (override) return { nights: override.nights, override };
  return {
    nights: standardMinimum(minimums, date, channel)?.nights ?? 1,
    override: undefined,
  };
}

const weekdayShort = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const weekdayLong = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export const weekdayChips = [1, 2, 3, 4, 5, 6, 0].map((day) => ({
  day,
  label: weekdayShort[day],
}));

export function weekdaysLabel(weekdays: number[] | null, long = false) {
  if (!weekdays) return "Every night";
  const ordered = [1, 2, 3, 4, 5, 6, 0].filter((day) => weekdays.includes(day));
  return ordered
    .map((day) => (long ? weekdayLong : weekdayShort)[day])
    .join(", ");
}

const monthLong = new Intl.DateTimeFormat("en-GB", { month: "long" });
const dayMonthLong = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
});

function groups(keys: string[]) {
  const sorted = [...keys].sort();
  const result: string[][] = [];
  for (const key of sorted) {
    const last = result.at(-1);
    if (last && shiftDay(last.at(-1)!, 1) === key) last.push(key);
    else result.push([key]);
  }
  return result;
}

function spanLabel(first: string, last: string) {
  if (first === last) return dayLabel(first);
  const a = parseKey(first);
  const b = parseKey(last);
  return a.getMonth() === b.getMonth()
    ? `${a.getDate()}–${dayLabel(last)}`
    : `${dayLabel(first)} – ${dayLabel(last)}`;
}

export function rangesLabel(keys: string[]) {
  if (!keys.length) return "—";
  return groups(keys)
    .map((group) => spanLabel(group[0], group.at(-1)!))
    .join(", ");
}

export function nightsList(keys: string[], long = false) {
  const sorted = [...keys].sort();
  if (!sorted.length) return "";
  const dates = sorted.map(parseKey);
  const sameMonth = dates.every(
    (date) =>
      date.getMonth() === dates[0].getMonth() &&
      date.getFullYear() === dates[0].getFullYear(),
  );
  const month = long
    ? monthLong.format(dates[0])
    : dayLabel(sorted[0]).split(" ")[1];
  const parts = sameMonth
    ? dates.map((date) => String(date.getDate()))
    : sorted.map((key) =>
        long ? dayMonthLong.format(parseKey(key)) : dayLabel(key),
      );
  const joined =
    parts.length <= 1
      ? parts.join("")
      : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
  return sameMonth ? `${joined} ${month}` : joined;
}

export function longDate(key: string) {
  return dayMonthLong.format(parseKey(key));
}

export function nightsWord(nights: number) {
  return `${nights} ${nights === 1 ? "night" : "nights"}`;
}

export function specialConflicts(
  nights: string[],
  specials: SpecialRate[],
  editing?: string,
) {
  return specials
    .filter((special) => special.reference !== editing)
    .map((special) => ({
      special,
      nights: specialNights(special).filter((night) => nights.includes(night)),
    }))
    .filter((item) => item.nights.length > 0);
}

export function overrideConflicts(
  draft: { scope: RuleScope; from: string; to: string },
  overrides: MinimumOverride[],
  editing?: string,
) {
  const dates = datesBetween(draft.from, shiftDay(draft.to, 1));
  return overrides
    .filter((override) => override.reference !== editing)
    .map((override) => ({
      override,
      dates: dates.flatMap((date) =>
        scopeChannels(draft.scope)
          .filter((channel) => overrideCovers(override, date, channel))
          .map((channel) => ({ date, channel })),
      ),
    }))
    .filter((item) => item.dates.length > 0);
}

export type NightSource = "special" | "base" | "scheduled";

export function nightlyRate(
  standards: StandardRate[],
  specials: SpecialRate[],
  night: string,
  today: string,
) {
  const special = specialOn(specials, night);
  const standard = currentStandard(standards, night);
  const effective = currentStandard(standards, today);
  if (special)
    return {
      amount: special.amount,
      source: "special" as const,
      special,
      standard,
    };
  return {
    amount: standard?.amount ?? 0,
    source:
      standard && effective && standard.version !== effective.version
        ? ("scheduled" as const)
        : ("base" as const),
    special: undefined,
    standard,
  };
}

export const advanceOptions = [30, 60, 90, 180, 365];
