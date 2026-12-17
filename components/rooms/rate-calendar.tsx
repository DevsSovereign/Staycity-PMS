"use client";

import { useState } from "react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import Link from "next/link";
import {
  datesBetween,
  nightlyRate,
  type NightSource,
} from "@/lib/data/pricing-records";
import {
  dayLabel,
  longDayLabel,
  parseKey,
  shiftDay,
  stayRange,
} from "@/lib/data/restriction-records";
import { formatNaira } from "@/lib/data/room-rates";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import { usePricing } from "@/lib/rooms/pricing-store";
import { useToday } from "@/lib/rooms/registration-store";
import { useRoomTypeList } from "@/lib/rooms/room-type-store";
import { cn } from "@/lib/utils/cn";
import { parseDateKey, startOfMonth, toDateKey } from "@/lib/utils/dates";
import { DateField } from "../reservations/new/date-field";
import { Calendar } from "../ui/calendar";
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
import { PricingFrame, pricingHrefs } from "./pricing-parts";
import { Note, cardClasses } from "./type-parts";

type Props = { propertyId: string; roomTypes: ApprovedRoomType[] };

const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short" });

const sourceLabels: Record<NightSource, string> = {
  base: "Base",
  special: "Special",
  scheduled: "Base · scheduled",
};

const navButton = cn(
  "flex size-10 shrink-0 items-center justify-center rounded-lg border border-brand-500/50 bg-surface text-brand-600 transition-colors hover:bg-brand-50 disabled:pointer-events-none disabled:opacity-40",
  focusRing,
);

function useRates(propertyId: string, roomTypes: ApprovedRoomType[]) {
  const today = useToday();
  const pricing = usePricing(propertyId);
  const typeList = useRoomTypeList(propertyId, roomTypes);
  const rateFor = (typeId: string, night: string) =>
    nightlyRate(
      pricing.standards.filter((item) => item.roomTypeId === typeId),
      pricing.specials.filter((item) => item.roomTypeId === typeId),
      night,
      today ?? night,
    );
  return { today, typeList, rateFor };
}

export function RateCalendar({ propertyId, roomTypes }: Props) {
  const { today, typeList, rateFor } = useRates(propertyId, roomTypes);
  const [start, setStart] = useState<string | null>(null);
  const [type, setType] = useState("all");
  const [preview, setPreview] = useState(false);
  if (!today) return <PageSpinner />;

  const hrefs = pricingHrefs(propertyId, "");
  const first = start ?? today;
  const nights = datesBetween(first, shiftDay(first, 7));
  const rows = typeList.filter((item) => type === "all" || item.id === type);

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
              ...typeList.map((item) => ({ value: item.id, label: item.name })),
            ]}
            onChange={setType}
            className="w-full sm:w-[200px] [&>button]:h-10"
          />
          <p className="text-xs text-ink-muted">
            As of {longDayLabel(today)} · WAT
          </p>
        </div>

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
              {rows.map((item) => (
                <tr key={item.id}>
                  <th
                    scope="row"
                    className="border-b border-line px-3 py-2 font-bold text-ink"
                  >
                    {item.name}
                  </th>
                  {nights.map((night) => {
                    const rate = rateFor(item.id, night);
                    const typeHrefs = pricingHrefs(propertyId, item.id);
                    const href = rate.special
                      ? typeHrefs.special(rate.special.reference)
                      : rate.standard
                        ? typeHrefs.standard(rate.standard.version)
                        : typeHrefs.type;
                    return (
                      <td key={night} className="border-b border-line py-1.5">
                        <Link
                          href={href}
                          aria-label={`${item.name} · ${dayLabel(night)} · ${formatNaira(rate.amount)} · ${sourceLabels[rate.source]}`}
                          className={cn(
                            "block rounded-lg px-1 py-2 text-center transition-colors",
                            rate.source === "special"
                              ? "bg-brand-50 text-brand-600 hover:ring-1 hover:ring-brand-500"
                              : "bg-canvas text-ink hover:ring-1 hover:ring-line-strong",
                            focusRing,
                          )}
                        >
                          <span className="block text-[13px] font-bold">
                            {formatNaira(rate.amount)}
                          </span>
                          <span
                            className={cn(
                              "block text-[11px]",
                              rate.source === "special"
                                ? "text-brand-600"
                                : "text-ink-muted",
                            )}
                          >
                            {sourceLabels[rate.source]}
                          </span>
                        </Link>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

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
          Blue: special rate. &ldquo;Base · scheduled&rdquo;: an approved new
          standard rate applies from that night. Select a rate to open its
          record. Prices exclude applicable discounts and separately disclosed
          charges.
        </Note>
      </section>

      {preview ? (
        <PricePreviewModal
          types={typeList}
          initialType={type === "all" ? (typeList[1] ?? typeList[0])?.id : type}
          initialFrom={first}
          today={today}
          rateFor={rateFor}
          onClose={() => setPreview(false)}
        />
      ) : null}
    </PricingFrame>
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
  rateFor,
  onClose,
}: {
  types: { id: string; name: string }[];
  initialType: string | undefined;
  initialFrom: string;
  today: string;
  rateFor: ReturnType<typeof useRates>["rateFor"];
  onClose: () => void;
}) {
  const [typeId, setTypeId] = useState(initialType ?? types[0]?.id ?? "");
  const [from, setFrom] = useState(initialFrom);
  const [until, setUntil] = useState(shiftDay(initialFrom, 4));
  const nights = until > from ? datesBetween(from, until) : [];
  const tooLong = nights.length > 30;
  const lines = tooLong
    ? []
    : nights.map((night) => ({ night, ...rateFor(typeId, night) }));
  const total = lines.reduce((sum, line) => sum + line.amount, 0);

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
              label: item.name,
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
        {tooLong ? (
          <p role="alert" className="text-xs text-danger">
            Preview up to 30 nights at a time.
          </p>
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
                  {lines.map((line) => (
                    <tr key={line.night} className="border-b border-line">
                      <td className="px-3 py-2.5 font-semibold text-ink">
                        {dayLabel(line.night)} ·{" "}
                        {weekday.format(parseKey(line.night))}
                      </td>
                      <td className="px-3 py-2.5 text-ink-muted">
                        {line.special
                          ? `Special · ${line.special.reference}`
                          : line.source === "scheduled"
                            ? "Approved new base"
                            : "Effective base"}
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold text-ink">
                        {formatNaira(line.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-brand-50 px-4 py-3">
              <p className="text-[13px] font-semibold text-brand-600">
                Accommodation subtotal · {nights.length}{" "}
                {nights.length === 1 ? "night" : "nights"}
              </p>
              <p className="text-xl font-bold text-brand-600">
                {formatNaira(total)}
              </p>
            </div>
          </>
        )}
        <p className="text-xs text-ink-muted">
          Excludes promotions, property charges, applicable taxes and platform
          fees. Availability and eligibility must be verified during booking.
        </p>
      </div>
      <ModalFooter>
        <ModalButton onClick={onClose}>Done</ModalButton>
      </ModalFooter>
    </Modal>
  );
}
