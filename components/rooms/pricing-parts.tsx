"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { dashboardApi, dashboardKeys } from "@/lib/api/dashboard";
import { inventoryApi, inventoryKeys, type Offer } from "@/lib/api/inventory";
import {
  ratesApi,
  rateKeys,
  type Money,
  type RecordStatus,
} from "@/lib/api/rates";
import { cn } from "@/lib/utils/cn";
import { LoadError } from "../ui/load-error";
import { PageSpinner } from "../ui/page-spinner";
import {
  Breadcrumb,
  Pill,
  SummaryRows,
  cardClasses,
  linkClasses,
} from "./type-parts";

const recordStatusLabels: Record<RecordStatus, string> = {
  scheduled: "Scheduled",
  effective: "Effective",
  ended: "Ended",
  replaced: "Replaced",
};

const recordStatusTones = {
  scheduled: "blue",
  effective: "green",
  ended: "gray",
  replaced: "gray",
} as const;

export const recordStatusOptions = (
  ["effective", "scheduled", "ended", "replaced"] as RecordStatus[]
).map((value) => ({ value, label: recordStatusLabels[value] }));

export function RecordPill({ status }: { status: RecordStatus }) {
  return (
    <Pill tone={recordStatusTones[status]}>{recordStatusLabels[status]}</Pill>
  );
}

export function formatMoney(
  amount: Money | null | undefined,
  currency = "NGN",
) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number(amount ?? 0));
}

export function shiftDay(key: string, offset: number) {
  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(year, month - 1, day + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function parseKey(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function nightCount(from: string, until: string) {
  return Math.round(
    (parseKey(until).getTime() - parseKey(from).getTime()) / 86_400_000,
  );
}

const dayMonth = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});
const longDay = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
const dayMonthLong = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
});
const monthLong = new Intl.DateTimeFormat("en-GB", { month: "long" });
const clock = new Intl.DateTimeFormat("en-GB", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

export function dayLabel(key: string) {
  return dayMonth.format(parseKey(key));
}

export function longDayLabel(key: string) {
  return longDay.format(parseKey(key));
}

export function longDate(key: string) {
  return dayMonthLong.format(parseKey(key));
}

export function longStamp(iso: string) {
  return `${longDay.format(new Date(iso))} · ${clock.format(new Date(iso)).toLowerCase()}`;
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

export function datesBetween(from: string, until: string) {
  const keys: string[] = [];
  for (let key = from; key < until; key = shiftDay(key, 1)) keys.push(key);
  return keys;
}

export function nightsWord(nights: number) {
  return `${nights} ${nights === 1 ? "night" : "nights"}`;
}

export function windowLabel(from: string, to: string) {
  if (from === to) return `${dayLabel(from)} ${from.slice(0, 4)}`;
  if (from.slice(0, 4) !== to.slice(0, 4))
    return `${longDayLabel(from)} – ${longDayLabel(to)}`;
  return stayRange(from, to);
}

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

export function rangesLabel(keys: string[]) {
  if (!keys.length) return "—";
  return groups(keys)
    .map((group) => {
      const first = group[0];
      const last = group.at(-1)!;
      if (first === last) return dayLabel(first);
      const a = parseKey(first);
      const b = parseKey(last);
      return a.getMonth() === b.getMonth()
        ? `${a.getDate()}–${dayLabel(last)}`
        : `${dayLabel(first)} – ${dayLabel(last)}`;
    })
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
    : sorted.map((key) => (long ? longDate(key) : dayLabel(key)));
  const joined =
    parts.length <= 1
      ? parts.join("")
      : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
  return sameMonth ? `${joined} ${month}` : joined;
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

export function weekdaysLabel(
  weekdays: number[] | null | undefined,
  long = false,
) {
  if (!weekdays?.length) return "Every night";
  return [1, 2, 3, 4, 5, 6, 0]
    .filter((day) => weekdays.includes(day))
    .map((day) => (long ? weekdayLong : weekdayShort)[day])
    .join(", ");
}

export function scheduleNights(
  schedule: {
    startDate: string;
    endDate: string | null;
    weekdays?: number[] | null;
  },
  limit = 366,
) {
  const last = schedule.endDate ?? shiftDay(schedule.startDate, limit - 1);
  return datesBetween(schedule.startDate, shiftDay(last, 1)).filter(
    (key) =>
      !schedule.weekdays?.length ||
      schedule.weekdays.includes(parseKey(key).getDay()),
  );
}

export function offerName(
  offer: Pick<Offer, "displayName" | "approvedName" | "internalName">,
) {
  return offer.displayName ?? offer.approvedName ?? offer.internalName ?? "";
}

function localToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export function useToday() {
  const { propertyId } = useWorkspace();
  const dashboard = useQuery({
    queryKey: dashboardKeys.get(propertyId),
    queryFn: () => dashboardApi.get(propertyId),
    staleTime: 5 * 60_000,
  });
  if (dashboard.isPending) return null;
  return dashboard.data?.date ?? localToday();
}

export function useOffers() {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: inventoryKeys.offers(propertyId),
    queryFn: () => inventoryApi.offers(propertyId),
  });
}

export function useOpeningRates() {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: rateKeys.openingRates(propertyId),
    queryFn: () => ratesApi.openingRates(propertyId),
  });
}

export function useSchedules(offerId?: string) {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: rateKeys.schedules(propertyId, offerId),
    queryFn: () => ratesApi.schedules(propertyId, offerId),
  });
}

export function useBookingRules() {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: rateKeys.bookingRules(propertyId),
    queryFn: () => ratesApi.bookingRules(propertyId),
  });
}

export function useRefreshPricing() {
  const queryClient = useQueryClient();
  const { propertyId } = useWorkspace();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: rateKeys.all(propertyId) }),
      queryClient.invalidateQueries({
        queryKey: inventoryKeys.all(propertyId),
      }),
    ]);
}

export function TableHead({
  columns,
  alignLast = false,
}: {
  columns: string[];
  alignLast?: boolean;
}) {
  return (
    <thead>
      <tr className="bg-canvas text-xs text-ink-muted">
        {columns.map((column, index) => (
          <th
            key={column}
            scope="col"
            className={cn(
              "px-3 py-2.5 font-semibold",
              index === 0 && "rounded-l-lg",
              index === columns.length - 1 && "rounded-r-lg",
              alignLast && index === columns.length - 1 && "text-right",
            )}
          >
            {column}
          </th>
        ))}
      </tr>
    </thead>
  );
}

export const cellClasses = "px-3 py-3.5";

export function EmptyRow({
  colSpan,
  children,
}: {
  colSpan: number;
  children: ReactNode;
}) {
  return (
    <tr>
      <td
        colSpan={colSpan}
        className="border-b border-line px-3 py-6 text-center text-[13px] text-ink-muted"
      >
        {children}
      </td>
    </tr>
  );
}

export function PricingFrame({
  crumbs,
  title,
  description,
  action,
  children,
}: {
  crumbs: { label: string; href?: string }[];
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb separator="slash" items={crumbs} />
      <header className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-heading font-bold text-ink">{title}</h1>
          <p className="mt-1 text-sm text-ink-muted">{description}</p>
        </div>
        {action}
      </header>
      {children}
    </div>
  );
}

export function DetailsCard({
  title,
  rows,
  className,
}: {
  title: string;
  rows: { label: string; value: ReactNode }[];
  className?: string;
}) {
  return (
    <section className={cn(cardClasses, className)}>
      <h2 className="text-lg font-bold text-ink">{title}</h2>
      <SummaryRows rows={rows} className="mt-2" />
    </section>
  );
}

export function NotFound({
  title,
  text,
  href,
  label,
}: {
  title: string;
  text: string;
  href: string;
  label: string;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <p className="text-xl font-bold text-ink">{title}</p>
      <p className="mt-1 text-sm text-ink-muted">{text}</p>
      <Link href={href} className={cn(linkClasses, "mt-4")}>
        {label}
      </Link>
    </div>
  );
}

export function pricingHrefs(routeKey: string, offerId: string) {
  const rooms = `/properties/${routeKey}/rooms`;
  const rates = `${rooms}/rates`;
  const type = `${rates}/${offerId}`;
  return {
    rooms,
    rates,
    type,
    calendar: `${rates}/calendar`,
    history: `${type}/history`,
    standard: (scheduleId: string) => `${type}/standard/${scheduleId}`,
    special: (scheduleId: string) => `${type}/specials/${scheduleId}`,
    override: (restrictionId: string) =>
      `${type}/minimum-stay/${restrictionId}`,
    restrictions: `${rooms}/restrictions`,
  };
}

export function Loading({
  queries,
  children,
}: {
  queries: {
    isPending: boolean;
    error: unknown;
    refetch: () => unknown;
    isFetching: boolean;
  }[];
  children: () => ReactNode;
}) {
  const failed = queries.find((query) => query.error);
  if (failed)
    return (
      <LoadError
        error={failed.error}
        onRetry={() =>
          queries.forEach((query) => query.error && query.refetch())
        }
        retrying={queries.some((query) => query.isFetching)}
      />
    );
  if (queries.some((query) => query.isPending)) return <PageSpinner />;
  return <>{children()}</>;
}

export function useTypeContext(offerId: string) {
  const { routeKey } = useWorkspace();
  const today = useToday();
  const offers = useOffers();
  const offer = offers.data?.find((item) => item.id === offerId);
  const hrefs = pricingHrefs(routeKey, offerId);
  const notFound = (
    <NotFound
      title="Room type not found"
      text="This room type isn't approved for this property."
      href={hrefs.rates}
      label="Back to Rates & restrictions"
    />
  );
  return { today, offers, offer, hrefs, routeKey, notFound };
}

export function formatCutOff(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  const period = hours >= 12 ? "PM" : "AM";
  const hour = hours % 12 || 12;
  return `${hour}:${String(minutes || 0).padStart(2, "0")} ${period}`;
}

export function useMinStayRestrictions(offerId?: string, activeOnly = true) {
  const { propertyId } = useWorkspace();
  const query = {
    kind: "MIN_STAY" as const,
    offerId,
    activeOnly,
    pageSize: 100,
  };
  return useQuery({
    queryKey: inventoryKeys.restrictions(propertyId, query),
    queryFn: () => inventoryApi.restrictions(propertyId, query),
  });
}

export function ErrorRow({
  colSpan,
  query,
}: {
  colSpan: number;
  query: { error: unknown; refetch: () => unknown; isFetching: boolean };
}) {
  return (
    <tr>
      <td colSpan={colSpan} className="border-b border-line">
        <LoadError
          error={query.error}
          onRetry={() => query.refetch()}
          retrying={query.isFetching}
          className="py-6"
        />
      </td>
    </tr>
  );
}
