const dayMonth = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});
const longDay = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
const clock = new Intl.DateTimeFormat("en-GB", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});
const shortMonth = new Intl.DateTimeFormat("en-GB", { month: "short" });
const longMonth = new Intl.DateTimeFormat("en-GB", { month: "long" });

export function toKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function dateKey(value: string | null | undefined) {
  if (!value) return null;
  return value.slice(0, 10);
}

export function parseKey(key: string) {
  const [year, month, day] = key.slice(0, 10).split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function shiftDay(key: string, offset: number) {
  const date = parseKey(key);
  date.setDate(date.getDate() + offset);
  return toKey(date);
}

export function nightCount(from: string, until: string) {
  return Math.max(
    Math.round(
      (parseKey(until).getTime() - parseKey(from).getTime()) / 86_400_000,
    ),
    0,
  );
}

export function dayLabel(key: string) {
  return dayMonth.format(parseKey(key));
}

export function longDayLabel(key: string) {
  return longDay.format(parseKey(key));
}

export function formatDayKey(key: string, month: "short" | "long" = "long") {
  const date = parseKey(key);
  return `${date.getDate()} ${(month === "short" ? shortMonth : longMonth).format(date)}`;
}

export function nightSpan(from: string, until: string) {
  const first = parseKey(from);
  const last = parseKey(shiftDay(until, -1));
  if (first.getTime() >= last.getTime()) return dayMonth.format(first);
  return first.getMonth() === last.getMonth()
    ? `${first.getDate()}–${dayMonth.format(last)}`
    : `${dayMonth.format(first)} – ${dayMonth.format(last)}`;
}

export function stayRange(from: string, until: string) {
  const first = parseKey(from);
  const last = parseKey(until);
  const range =
    first.getMonth() === last.getMonth()
      ? `${first.getDate()}–${dayMonth.format(last)}`
      : `${dayMonth.format(first)} – ${dayMonth.format(last)}`;
  return `${range} ${last.getFullYear()}`;
}

export function timeLabel(iso: string) {
  return clock.format(new Date(iso)).toLowerCase();
}

export function shortStamp(iso: string) {
  return `${dayMonth.format(new Date(iso))} · ${timeLabel(iso)}`;
}

export function longStamp(iso: string) {
  return `${longDay.format(new Date(iso))} · ${timeLabel(iso)}`;
}

export function stampDate(iso: string) {
  return longDay.format(new Date(iso));
}

const numberWords = [
  "No",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
];

export function countWord(count: number) {
  return numberWords[count] ?? String(count);
}

export function joinAnd(items: string[]) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

export function plural(count: number, word: string, many = `${word}s`) {
  return `${count} ${count === 1 ? word : many}`;
}

export function compareRoomNames(a: string, b: string) {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

export function formatRoomRanges(names: string[]) {
  const sorted = [...names].sort(compareRoomNames);
  const parts: string[] = [];
  let start: string | null = null;
  let previous: string | null = null;
  const flush = () => {
    if (start === null || previous === null) return;
    parts.push(start === previous ? start : `${start}–${previous}`);
  };
  for (const name of sorted) {
    const follows =
      previous !== null &&
      /^\d+$/.test(name) &&
      /^\d+$/.test(previous) &&
      name.length === previous.length &&
      Number(name) === Number(previous) + 1;
    if (!follows) {
      flush();
      start = name;
    }
    previous = name;
  }
  flush();
  return parts.join(", ");
}

export function parseRoomList(text: string) {
  return [
    ...new Set(
      text
        .split(/[\n,]+/)
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  ];
}

export function nextRoomNumber(names: string[]) {
  const numbers = names.filter((name) => /^\d+$/.test(name));
  if (!numbers.length) return "";
  const highest = numbers.sort(compareRoomNames).at(-1) as string;
  return String(Number(highest) + 1).padStart(highest.length, "0");
}

export function floorLabel(floor: string | null | undefined) {
  if (!floor) return "—";
  return /^\d+$/.test(floor) ? `Floor ${floor}` : floor;
}
