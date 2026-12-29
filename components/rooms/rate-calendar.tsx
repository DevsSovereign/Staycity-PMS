"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import Link from "next/link";
import { Paged } from "@/components/ui/paged";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import type { Offer } from "@/lib/api/inventory";
import {
  rateKeys,
  ratesApi,
  type RateCalendarDay,
  type RateSource,
} from "@/lib/api/rates";
import { cn } from "@/lib/utils/cn";
import { parseDateKey, startOfMonth, toDateKey } from "@/lib/utils/dates";
import { DateField } from "../reservations/new/date-field";
import { Calendar } from "../ui/calendar";
import { FormAlert } from "../ui/form-alert";
import { LoadError } from "../ui/load-error";
import { Menu } from "../ui/menu";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalLabelClasses,
} from "../ui/modal";
import { PageSpinner } from "../ui/page-spinner";
import { SelectMenu } from "../ui/select-menu";
import { focusRing } from "../maintenance/maintenance-parts";
import { outlineButton } from "./room-parts";
import {
  Loading,
  PricingFrame,
  datesBetween,
  dayLabel,
  formatMoney,
  longDayLabel,
  offerName,
  parseKey,
  pricingHrefs,
  shiftDay,
  stayRange,
  useBookingRules,
  useOffers,
  useToday,
} from "./pricing-parts";
import { Note, cardClasses } from "./type-parts";

const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short" });

const sourceLabels: Record<RateSource["kind"], string> = {
  STANDARD_RATE: "Base",
  SPECIAL_RATE: "Special",
  SCHEDULED_RATE: "Base · scheduled",
};

const navButton = cn(
  "flex size-10 shrink-0 items-center justify-center rounded-lg border border-brand-500/50 bg-surface text-brand-600 transition-colors hover:bg-brand-50 disabled:pointer-events-none disabled:opacity-40",
  focusRing,
);

function dayHref(routeKey: string, offerId: string, day: RateCalendarDay) {
  const hrefs = pricingHrefs(routeKey, offerId);
  if (day.source.id && day.source.kind === "SPECIAL_RATE")
    return hrefs.special(day.source.id);
  if (day.source.id && day.source.kind === "SCHEDULED_RATE")
    return hrefs.standard(day.source.id);
  return hrefs.type;
}

export function RateCalendar() {
  const { propertyId, routeKey } = useWorkspace();
  const today = useToday();
  const offers = useOffers();
  const rules = useBookingRules();
  const [start, setStart] = useState<string | null>(null);
  const [type, setType] = useState("all");
  const [preview, setPreview] = useState(false);
  const first = start ?? today ?? "";
  const last = first ? shiftDay(first, 7) : "";
  const offerId = type === "all" ? undefined : type;
  const calendar = useQuery({
    queryKey: rateKeys.calendar(propertyId, first, last, offerId),
    queryFn: () => ratesApi.calendar(propertyId, first, last, offerId),
    enabled: Boolean(first),
  });

  return (
    <Loading queries={[offers]}>
      {() => {
        if (!today) return null;
        const hrefs = pricingHrefs(routeKey, "");
        const typeList = offers.data ?? [];
        const nights = datesBetween(first, last);

        return (
          <PricingFrame
            crumbs={[
              { label: "Rooms & Inventory", href: hrefs.rooms },
              { label: "Rates & restrictions", href: hrefs.rates },
              { label: "Rate calendar" },
            ]}
            title="Rate calendar"
            description="Inspect the approved rate applicable to each stay night, before promotions and charges."
            action={
              <button
                type="button"
                onClick={() => setPreview(true)}
                disabled={!typeList.length}
                className={cn(
                  outlineButton,
                  "h-10 min-w-[170px] border-brand-500/50 px-4 text-[13px]",
                )}
              >
                Preview stay price
              </button>
            }
          >
            <section className={cn(cardClasses, "mt-5")}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-ink">
                    Nightly accommodation rates
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Preview approved scheduled prices by stay night. Not an
                    availability calendar.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Previous week"
                    disabled={first <= today}
                    onClick={() => {
                      const previous = shiftDay(first, -7);
                      setStart(previous < today ? today : previous);
                    }}
                    className={navButton}
                  >
                    <ChevronLeft className="size-4" aria-hidden="true" />
                  </button>
                  <Menu
                    panelRole="dialog"
                    floating
                    align="end"
                    triggerLabel={`Week of ${longDayLabel(first)}`}
                    triggerClassName={(open) =>
                      cn(
                        "flex h-10 w-[200px] items-center gap-2 rounded-lg border bg-surface px-3 text-left text-[13px] font-semibold text-ink transition-colors",
                        open
                          ? "border-brand-500"
                          : "border-line hover:border-line-strong",
                        focusRing,
                      )
                    }
                    panelClassName="w-[296px] p-4"
                    trigger={
                      <>
                        <CalendarIcon
                          className="size-4 shrink-0 text-ink-muted"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        {stayRange(first, shiftDay(first, 6))}
                      </>
                    }
                  >
                    {(close) => (
                      <WeekPicker
                        value={first}
                        today={today}
                        onSelect={(key) => {
                          setStart(key);
                          close();
                        }}
                      />
                    )}
                  </Menu>
                  <button
                    type="button"
                    aria-label="Next week"
                    onClick={() => setStart(shiftDay(first, 7))}
                    className={navButton}
                  >
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <SelectMenu
                  label="Room type"
                  value={type}
                  options={[
                    { value: "all", label: "All room types" },
                    ...typeList.map((item) => ({
                      value: item.id,
                      label: offerName(item),
                    })),
                  ]}
                  onChange={setType}
                  className="w-full sm:w-[200px] [&>button]:h-10"
                />
                <p className="text-xs text-ink-muted">
                  As of {longDayLabel(today)}
                  {rules.data?.timezone ? ` · ${rules.data.timezone}` : ""}
                </p>
              </div>

              {calendar.error ? (
                <LoadError
                  error={calendar.error}
                  onRetry={() => calendar.refetch()}
                  retrying={calendar.isFetching}
                  className="py-12"
                />
              ) : calendar.isPending ? (
                <PageSpinner />
              ) : (
                <Paged rows={calendar.data}>
                  {(pageRows) => (
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full min-w-[900px] table-fixed border-separate border-spacing-1 text-left text-[13px]">
                        <thead>
                          <tr className="text-xs text-ink-muted">
                            <th
                              scope="col"
                              className="w-[150px] rounded-l-lg bg-canvas px-3 py-2.5 font-semibold"
                            >
                              Room type
                            </th>
                            {nights.map((night, index) => (
                              <th
                                key={night}
                                scope="col"
                                className={cn(
                                  "bg-canvas px-2 py-2 text-center font-semibold",
                                  index === nights.length - 1 && "rounded-r-lg",
                                )}
                              >
                                <span className="block text-[11px] font-normal">
                                  {weekday.format(parseKey(night))}
                                </span>
                                <span className="block text-[15px] font-bold text-ink">
                                  {parseKey(night).getDate()}
                                </span>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {pageRows.map((row) => {
                            const days = new Map(
                              row.days.map((day) => [day.date, day]),
                            );
                            return (
                              <tr key={row.offerId}>
                                <th
                                  scope="row"
                                  className="border-b border-line px-3 py-2 font-bold text-ink"
                                >
                                  {row.offerName}
                                </th>
                                {nights.map((night) => {
                                  const day = days.get(night);
                                  if (!day)
                                    return (
                                      <td
                                        key={night}
                                        className="border-b border-line py-1.5 text-center text-ink-muted"
                                      >
                                        —
                                      </td>
                                    );
                                  const special =
                                    day.source.kind === "SPECIAL_RATE";
                                  return (
                                    <td
                                      key={night}
                                      className="border-b border-line py-1.5"
                                    >
                                      <Link
                                        href={dayHref(
                                          routeKey,
                                          row.offerId,
                                          day,
                                        )}
                                        aria-label={`${row.offerName} · ${dayLabel(night)} · ${formatMoney(day.baseAmount, row.currency)} · ${sourceLabels[day.source.kind]}`}
                                        className={cn(
                                          "block rounded-lg px-1 py-2 text-center transition-colors",
                                          special
                                            ? "bg-brand-50 text-brand-600 hover:ring-1 hover:ring-brand-500"
                                            : "bg-canvas text-ink hover:ring-1 hover:ring-line-strong",
                                          focusRing,
                                        )}
                                      >
                                        <span className="block text-[13px] font-bold">
                                          {formatMoney(
                                            day.baseAmount,
                                            row.currency,
                                          )}
                                        </span>
                                        <span
                                          className={cn(
                                            "block text-[11px]",
                                            special
                                              ? "text-brand-600"
                                              : "text-ink-muted",
                                          )}
                                        >
                                          {sourceLabels[day.source.kind]}
                                        </span>
                                        {day.promotion ? (
                                          <span className="block text-[11px] font-semibold text-success">
                                            {day.promotion.discountPercent}% ·{" "}
                                            {formatMoney(
                                              day.amount,
                                              row.currency,
                                            )}
                                          </span>
                                        ) : null}
                                      </Link>
                                    </td>
                                  );
                                })}
                              </tr>
                            );
                          })}
                          {calendar.data.length === 0 ? (
                            <tr>
                              <td
                                colSpan={nights.length + 1}
                                className="px-3 py-6 text-center text-[13px] text-ink-muted"
                              >
                                No room types to show.
                              </td>
                            </tr>
                          ) : null}
                        </tbody>
                      </table>
                    </div>
                  )}
                </Paged>
              )}

              <div className="mt-3 flex flex-wrap gap-5 text-xs text-ink-muted">
                <span className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="size-3 rounded-sm bg-brand-50 ring-1 ring-brand-500/30"
                  />
                  Approved special
                </span>
                <span className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="size-3 rounded-sm bg-canvas ring-1 ring-line"
                  />
                  Approved base
                </span>
              </div>

              <Note tone="info" title="Stay-night rates" className="mt-4">
                Blue: special rate. &ldquo;Base · scheduled&rdquo;: an approved
                new standard rate applies from that night. Green: the campaign
                discount that would apply. Select a rate to open its record.
                Prices exclude separately disclosed charges.
              </Note>
            </section>

            {preview ? (
              <PricePreviewModal
                types={typeList}
                initialType={type === "all" ? typeList[0]?.id : type}
                initialFrom={first}
                today={today}
                onClose={() => setPreview(false)}
              />
            ) : null}
          </PricingFrame>
        );
      }}
    </Loading>
  );
}

function WeekPicker({
  value,
  today,
  onSelect,
}: {
  value: string;
  today: string;
  onSelect: (key: string) => void;
}) {
  const [month, setMonth] = useState(() => startOfMonth(parseDateKey(value)));
  const start = parseDateKey(value);
  return (
    <Calendar
      month={month}
      onMonthChange={setMonth}
      start={start}
      end={parseDateKey(shiftDay(value, 6))}
      today={parseDateKey(today)}
      onSelect={(day) => onSelect(toDateKey(day))}
      isDisabled={(day) => toDateKey(day) < today}
    />
  );
}

function PricePreviewModal({
  types,
  initialType,
  initialFrom,
  today,
  onClose,
}: {
  types: Offer[];
  initialType: string | undefined;
  initialFrom: string;
  today: string;
  onClose: () => void;
}) {
  const { propertyId } = useWorkspace();
  const [typeId, setTypeId] = useState(initialType ?? types[0]?.id ?? "");
  const [from, setFrom] = useState(initialFrom);
  const [until, setUntil] = useState(shiftDay(initialFrom, 4));
  const input = {
    offerId: typeId,
    checkInDate: from,
    checkOutDate: until,
    quantity: 1,
    bookedAt: null,
  };
  const quote = useQuery({
    queryKey: rateKeys.quote(propertyId, input),
    queryFn: () => ratesApi.quote(propertyId, input),
    enabled: Boolean(typeId) && until > from,
    retry: false,
  });
  const currency =
    quote.data?.currency ??
    types.find((item) => item.id === typeId)?.currency ??
    "NGN";
  const nights = until > from ? datesBetween(from, until).length : 0;

  return (
    <Modal
      onClose={onClose}
      size="lg"
      title="Accommodation price preview"
      description="Illustrative rate calculation · not a confirmed reservation"
    >
      <div className="flex flex-col gap-4 border-t border-line pt-4">
        <div>
          <p className={modalLabelClasses}>Room type</p>
          <SelectMenu
            floating
            label="Room type"
            value={typeId}
            options={types.map((item) => ({
              value: item.id,
              label: offerName(item),
            }))}
            onChange={setTypeId}
            className="[&>button]:h-10"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <DateField
            label="Check-in"
            floating
            value={parseDateKey(from)}
            minDate={parseDateKey(today)}
            onChange={(value) => {
              const key = toDateKey(value);
              setFrom(key);
              if (until <= key) setUntil(shiftDay(key, 1));
            }}
            className="sm:w-full"
          />
          <DateField
            label="Check-out"
            floating
            value={parseDateKey(until)}
            rangeStart={parseDateKey(from)}
            minDate={parseDateKey(shiftDay(from, 1))}
            onChange={(value) => setUntil(toDateKey(value))}
            className="sm:w-full"
          />
        </div>
        {quote.error ? (
          <FormAlert error={quote.error} />
        ) : quote.isPending ? (
          <PageSpinner />
        ) : (
          <>
            <div className="max-h-[260px] overflow-y-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="sticky top-0">
                  <tr className="bg-canvas text-xs text-ink-muted">
                    <th
                      scope="col"
                      className="rounded-l-lg px-3 py-2.5 font-semibold"
                    >
                      Stay night
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">
                      Source
                    </th>
                    <th
                      scope="col"
                      className="rounded-r-lg px-3 py-2.5 text-right font-semibold"
                    >
                      Nightly accommodation
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {quote.data.nights.map((line) => (
                    <tr key={line.date} className="border-b border-line">
                      <td className="px-3 py-2.5 font-semibold text-ink">
                        {dayLabel(line.date)} ·{" "}
                        {weekday.format(parseKey(line.date))}
                      </td>
                      <td className="px-3 py-2.5 text-ink-muted">
                        {line.source
                          ? `${sourceLabels[line.source.kind] ?? line.source.kind}${line.source.name ? ` · ${line.source.name}` : ""}`
                          : "—"}
                        {line.promotion
                          ? ` · ${line.promotion.name} ${line.promotion.discountPercent}%`
                          : ""}
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold text-ink">
                        {formatMoney(line.amount, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {quote.data.rules
              .filter((rule) => !rule.passed)
              .map((rule) => (
                <Note key={rule.key} tone="warning" title={rule.label}>
                  {rule.message}
                </Note>
              ))}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-brand-50 px-4 py-3">
              <p className="text-[13px] font-semibold text-brand-600">
                Accommodation subtotal · {nights}{" "}
                {nights === 1 ? "night" : "nights"}
              </p>
              <p className="text-xl font-bold text-brand-600">
                {formatMoney(quote.data.total, currency)}
              </p>
            </div>
          </>
        )}
        <p className="text-xs text-ink-muted">
          Excludes property charges, applicable taxes and platform fees.
          Availability must be verified during booking.
        </p>
      </div>
      <ModalFooter>
        <ModalButton onClick={onClose}>Done</ModalButton>
      </ModalFooter>
    </Modal>
  );
}
