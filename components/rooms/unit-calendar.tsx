"use client";

import { useId, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Lock,
} from "lucide-react";
import Link from "next/link";
import {
  channelLabels,
  channelOptions,
  type SalesChannel,
} from "@/lib/data/availability-records";
import type { BlockReason } from "@/lib/data/room-registration";
import {
  blockOn,
  countWord,
  currentBlock,
  dayLabel,
  fullDayLabel,
  inHouseStay,
  nightCell,
  nightsBetweenKeys,
  spanLabel,
  stayCovers,
  unitReasonLabels,
  unitReasonNotes,
  unitReasonOptions,
  type PhysicalUnit,
  type UnitData,
  type UnitModel,
} from "@/lib/data/unit-records";
import { blockUnit } from "@/lib/rooms/unit-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import {
  addDays,
  parseDateKey,
  startOfMonth,
  toDateKey,
} from "@/lib/utils/dates";
import { wait } from "@/lib/utils/wait";
import { DateField } from "../reservations/new/date-field";
import { Calendar } from "../ui/calendar";
import { Menu } from "../ui/menu";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalFieldClasses,
  modalLabelClasses,
} from "../ui/modal";
import { PageSpinner } from "../ui/page-spinner";
import { SelectMenu } from "../ui/select-menu";
import { focusRing } from "../maintenance/maintenance-parts";
import { primaryButton } from "./room-parts";
import {
  Breadcrumb,
  Note,
  Pill,
  SummaryRows,
  cardClasses,
  linkClasses,
} from "./type-parts";
import {
  PageHeader,
  PageShell,
  UnitNotFound,
  offerWords,
  plural,
  unitHrefs,
  useUnitContext,
  type UnitContext,
} from "./unit-parts";

const weekdayShort = new Intl.DateTimeFormat("en-GB", { weekday: "short" });
const monthYear = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
});

function weekTitle(start: Date) {
  const end = addDays(start, 6);
  return start.getMonth() === end.getMonth()
    ? `${start.getDate()}–${end.getDate()} ${monthYear.format(end)}`
    : `${start.getDate()} ${monthYear.format(start).split(" ")[0]} – ${end.getDate()} ${monthYear.format(end)}`;
}

const navButton = cn(
  "flex size-9 items-center justify-center rounded-lg border border-brand-500/50 bg-surface text-brand-600 transition-colors hover:bg-brand-50",
  focusRing,
);

function WeekMenu({
  start,
  today,
  onSelect,
}: {
  start: Date;
  today: Date;
  onSelect: (day: Date) => void;
}) {
  return (
    <Menu
      panelRole="dialog"
      align="end"
      triggerLabel={`Choose week · ${weekTitle(start)}`}
      triggerClassName={(open) =>
        cn(
          "flex h-9 items-center gap-1.5 rounded-lg border bg-surface px-3.5 text-[13px] font-semibold text-brand-600 transition-colors hover:bg-brand-50",
          open ? "border-brand-500" : "border-brand-500/50",
          focusRing,
        )
      }
      panelClassName="w-[296px] p-4"
      trigger={(open) => (
        <>
          <ChevronDown
            className={cn("size-4 transition-transform", open && "rotate-180")}
            aria-hidden="true"
          />
          Week
        </>
      )}
    >
      {(close) => (
        <WeekPanel
          start={start}
          today={today}
          onSelect={(day) => {
            onSelect(day);
            close();
          }}
        />
      )}
    </Menu>
  );
}

function WeekPanel({
  start,
  today,
  onSelect,
}: {
  start: Date;
  today: Date;
  onSelect: (day: Date) => void;
}) {
  const [month, setMonth] = useState(() => startOfMonth(start));
  return (
    <Calendar
      month={month}
      onMonthChange={setMonth}
      start={start}
      end={addDays(start, 6)}
      today={today}
      onSelect={onSelect}
    />
  );
}

export function UnitCalendar({
  propertyId,
  model,
}: {
  propertyId: string;
  model: UnitModel;
}) {
  const context = useUnitContext(model);
  if (!context) return <PageSpinner />;
  return <CalendarView propertyId={propertyId} model={model} {...context} />;
}

function CalendarView({
  propertyId,
  model,
  data,
  today,
}: { propertyId: string; model: UnitModel } & UnitContext) {
  const [weekStart, setWeekStart] = useState(today);
  const [offerFilter, setOfferFilter] = useState("all");
  const [channel, setChannel] = useState<SalesChannel>("marketplace");
  const [blocking, setBlocking] = useState(false);
  const hrefs = unitHrefs(propertyId);
  const distinct = model === "distinct";
  const todayDate = parseDateKey(today);
  const start = parseDateKey(weekStart);
  const days = Array.from({ length: 7 }, (_, index) => addDays(start, index));
  const endKey = toDateKey(addDays(start, 7));

  const offers = data.offers.filter(
    (offer) =>
      data.units.some((unit) => unit.offerId === offer.id) &&
      (offerFilter === "all" || offer.id === offerFilter),
  );
  const offerIds = new Set(offers.map((offer) => offer.id));
  const offerName = (id: string) =>
    data.offers.find((offer) => offer.id === id)?.name ?? "";

  const reservations = data.stays
    .filter(
      (stay) =>
        offerIds.has(stay.offerId) &&
        stay.checkIn < endKey &&
        stay.checkOut > weekStart,
    )
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn));
  const restrictions = data.units
    .filter((unit) => offerIds.has(unit.offerId))
    .flatMap((unit) =>
      unit.blocks
        .filter((block) => block.from < endKey && block.until > weekStart)
        .map((block) => ({ unit, block })),
    )
    .sort((a, b) => a.block.from.localeCompare(b.block.from));
  const firstRestriction = restrictions[0];

  return (
    <PageShell>
      <Breadcrumb
        separator="slash"
        items={[
          { label: "Rooms & Inventory", href: hrefs.rooms },
          { label: "Availability calendar" },
        ]}
      />
      <PageHeader
        title="Availability calendar"
        description="Review eligible accommodation for each stay night, not current physical occupancy."
        action={
          <button
            type="button"
            onClick={() => setBlocking(true)}
            className={cn(primaryButton, "h-10 min-w-[160px] px-4 text-[13px]")}
          >
            <CalendarDays
              className="size-4"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            Block dates
          </button>
        }
      />

      <section className={cn(cardClasses, "mt-5")}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-ink">{weekTitle(start)}</h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Week view · property time (WAT)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-label="Previous week"
              onClick={() => setWeekStart(toDateKey(addDays(start, -7)))}
              className={navButton}
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next week"
              onClick={() => setWeekStart(toDateKey(addDays(start, 7)))}
              className={navButton}
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setWeekStart(today)}
              className={cn(
                "inline-flex h-9 items-center justify-center rounded-lg border border-brand-500/50 bg-surface px-4 text-[13px] font-semibold text-brand-600 transition-colors hover:bg-brand-50",
                focusRing,
              )}
            >
              Today
            </button>
            <WeekMenu
              start={start}
              today={todayDate}
              onSelect={(day) => setWeekStart(toDateKey(day))}
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <SelectMenu
              label="Unit offer"
              value={offerFilter}
              options={[
                { value: "all", label: "All unit offers" },
                ...data.offers.map((offer) => ({
                  value: offer.id,
                  label: offer.name,
                })),
              ]}
              onChange={setOfferFilter}
              className="w-full sm:w-[180px]"
            />
            <SelectMenu
              label="Sales channel"
              value={channel}
              options={channelOptions}
              onChange={(value) => setChannel(value as SalesChannel)}
              className="w-full sm:w-[180px]"
            />
          </div>
          <p className="text-xs font-semibold text-brand-600">
            Select a date to view breakdown
          </p>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[860px] table-fixed border-separate border-spacing-0 text-left text-[13px]">
            <colgroup>
              <col className="w-[200px]" />
              {days.map((day) => (
                <col key={day.getTime()} />
              ))}
            </colgroup>
            <thead>
              <tr className="bg-canvas text-xs text-ink-muted">
                <th
                  scope="col"
                  className="rounded-l-lg px-3 py-3 font-semibold"
                >
                  Accommodation offer
                </th>
                {days.map((day, index) => (
                  <th
                    key={day.getTime()}
                    scope="col"
                    className={cn(
                      "px-1 py-2.5 text-center font-normal",
                      index === days.length - 1 && "rounded-r-lg",
                    )}
                  >
                    <span className="block text-[11px]">
                      {weekdayShort.format(day)}
                    </span>
                    <span
                      className={cn(
                        "mt-0.5 block text-[13px] font-bold",
                        toDateKey(day) === today
                          ? "text-brand-600"
                          : "text-ink",
                      )}
                    >
                      {day.getDate()}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {offers.map((offer) => {
                const units = data.units.filter(
                  (unit) => unit.offerId === offer.id,
                );
                return (
                  <tr key={offer.id}>
                    <th
                      scope="row"
                      className="px-3 py-2 text-left align-middle font-normal"
                    >
                      <span className="block text-[13px] font-bold text-ink">
                        {offer.name}
                      </span>
                      <span className="mt-0.5 block text-xs text-ink-muted">
                        {distinct
                          ? `${units[0]?.id ?? offer.reference} · Distinct unit`
                          : `${units.length} identical units`}
                      </span>
                    </th>
                    {days.map((day) => {
                      const night = toDateKey(day);
                      const cell = nightCell(
                        data,
                        model,
                        offer.id,
                        night,
                        today,
                      );
                      const label = `${offer.name}, ${dayLabel(night)}: ${cell.kind === "past" ? "past night" : `${cell.available} available, ${cell.caption}`}`;
                      return (
                        <td key={night} className="px-[3px] py-2">
                          {cell.kind === "past" ? (
                            <span
                              aria-label={label}
                              className="flex h-[58px] items-center justify-center rounded-lg bg-canvas text-sm font-semibold text-ink-placeholder"
                            >
                              —
                            </span>
                          ) : (
                            <Link
                              href={hrefs.night(offer.id, night, channel)}
                              aria-label={label}
                              className={cn(
                                "flex h-[58px] flex-col items-center justify-center rounded-lg border transition-colors hover:border-brand-500 focus-visible:border-brand-500 focus-visible:outline-none",
                                cell.available > 0
                                  ? "border-success/15 bg-success-50 text-success"
                                  : "border-[#f5c77e]/50 bg-[#fef3e6] text-[#b25e09]",
                              )}
                            >
                              <span className="text-lg leading-none font-bold">
                                {cell.available}
                              </span>
                              <span className="mt-1.5 px-1 text-center text-[10px] leading-tight font-semibold">
                                {cell.caption}
                              </span>
                            </Link>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-3 space-y-1 text-xs text-ink-muted">
          <p>
            Today: vacant Ready units only. Future nights: eligible capacity
            after dated commitments and restrictions.
          </p>
          <p>
            1 = one available unit. 0 = no new-booking capacity for that night.
          </p>
        </div>
      </section>

      <div className="mt-4 grid items-stretch gap-4 lg:grid-cols-2">
        <section className={cn(cardClasses, "flex flex-col")}>
          <h2 className="text-base font-bold text-ink">Reservations in view</h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Reservation commitment is independent of physical occupancy.
          </p>
          {reservations.length ? (
            <ul className="mt-3 space-y-3">
              {reservations.map((stay) => (
                <li key={stay.reference}>
                  <p className="text-[13px] font-semibold text-ink">
                    {stay.guest} · {stay.reference}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {spanLabel(stay.checkIn, stay.checkOut)} ·{" "}
                    {distinct
                      ? `${offerName(stay.offerId)} · ${stay.unitId}`
                      : stay.status === "in-house"
                        ? `In-house · ${stay.unitId}`
                        : stay.unitId
                          ? `1 unit · ${stay.unitId}`
                          : "1 unit · Not allocated"}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 rounded-lg bg-canvas px-3.5 py-6 text-center text-[13px] text-ink-muted">
              No reservations in the selected dates.
            </p>
          )}
          <Link
            href={hrefs.reservations}
            className={cn(linkClasses, "mt-auto self-end pt-4")}
          >
            View reservations
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </section>

        <section className={cn(cardClasses, "flex flex-col")}>
          <h2 className="text-base font-bold text-ink">Restrictions in view</h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Planned dates are not proof of actual release.
          </p>
          {restrictions.length ? (
            <ul className="mt-3 space-y-3">
              {restrictions.slice(0, 3).map(({ unit, block }) => (
                <li key={`${unit.id}-${block.from}`} className="flex gap-3">
                  <Lock
                    className="mt-0.5 size-4 shrink-0 text-[#b25e09]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-[13px] font-semibold text-ink">
                      {unit.id} · {unitReasonLabels[block.reason]}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {spanLabel(block.from, block.until)} ·{" "}
                      {block.reason === "maintenance"
                        ? "Expected end"
                        : block.from <= today
                          ? "Active"
                          : "Scheduled"}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 rounded-lg bg-canvas px-3.5 py-6 text-center text-[13px] text-ink-muted">
              No restrictions in the selected dates.
            </p>
          )}
          {firstRestriction ? (
            <p className="mt-3 text-xs text-ink-muted">
              {firstRestriction.block.reason === "maintenance"
                ? "A planned maintenance release is not guaranteed. Revalidate affected dates before committing any new booking."
                : firstRestriction.block.reason === "owner-use"
                  ? "Confirm the end of private use before reopening the affected unit."
                  : "Confirm the restriction has ended before reopening the affected unit."}
            </p>
          ) : null}
          <Link
            href={hrefs.blocks}
            className={cn(linkClasses, "mt-auto self-end pt-4")}
          >
            View restriction
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </section>
      </div>

      {blocking ? (
        <UnitBlockModal
          model={model}
          data={data}
          today={today}
          onClose={() => setBlocking(false)}
        />
      ) : null}
    </PageShell>
  );
}

function Required({ children }: { children: string }) {
  return (
    <p className={modalLabelClasses}>
      {children} <span className="text-danger">*</span>
    </p>
  );
}

function FieldError({ message }: { message?: string }) {
  return message ? <p className="mt-1 text-xs text-danger">{message}</p> : null;
}

const selectClasses = "[&>button]:h-10";

const shiftKey = (key: string, days: number) =>
  toDateKey(addDays(parseDateKey(key), days));

function conflictsFor(
  data: UnitData,
  unit: PhysicalUnit,
  from: string,
  until: string,
) {
  const nights = Array.from(
    { length: nightsBetweenKeys(from, until) },
    (_, i) => shiftKey(from, i),
  );
  const stays = data.stays.filter(
    (stay) =>
      stay.unitId === unit.id && stay.checkIn < until && stay.checkOut > from,
  );
  const units = data.units.filter((item) => item.offerId === unit.offerId);
  const short = nights.filter((night) => {
    const booked = data.stays.filter(
      (stay) =>
        stay.offerId === unit.offerId &&
        stayCovers(stay, night) &&
        stay.unitId !== unit.id,
    ).length;
    const holds = data.holds
      .filter((hold) => hold.offerId === unit.offerId && hold.night === night)
      .reduce((total, hold) => total + hold.count, 0);
    const blocked = units.filter(
      (item) => item.id !== unit.id && blockOn(item, night),
    ).length;
    return units.length - 1 - blocked < booked + holds;
  });
  return { stays, short };
}

function UnitBlockModal({
  model,
  data,
  today,
  onClose,
}: {
  model: UnitModel;
  data: UnitData;
  today: string;
  onClose: () => void;
}) {
  const id = useId();
  const distinct = model === "distinct";
  const blockable = data.offers.filter((offer) =>
    data.units.some((unit) => unit.offerId === offer.id),
  );
  const [offerId, setOfferId] = useState(blockable[0]?.id ?? "");
  const offerUnits = data.units
    .filter((unit) => unit.offerId === offerId)
    .sort((a, b) => a.id.localeCompare(b.id));
  const [unitId, setUnitId] = useState(
    distinct ? (offerUnits[0]?.id ?? "") : "",
  );
  const [from, setFrom] = useState<Date | null>(
    parseDateKey(shiftKey(today, 6)),
  );
  const [until, setUntil] = useState<Date | null>(
    parseDateKey(shiftKey(today, 8)),
  );
  const [reason, setReason] = useState<BlockReason>("owner-use");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [step, setStep] = useState<"details" | "impact">("details");
  const [pending, setPending] = useState(false);

  const unit = offerUnits.find((item) => item.id === unitId);
  const offer = data.offers.find((item) => item.id === offerId);
  const fromKey = from ? toDateKey(from) : null;
  const untilKey = until ? toDateKey(until) : null;
  const nights =
    fromKey && untilKey && untilKey > fromKey
      ? nightsBetweenKeys(fromKey, untilKey)
      : 0;
  const impact =
    unit && fromKey && untilKey && nights
      ? conflictsFor(data, unit, fromKey, untilKey)
      : null;
  const overlapping =
    unit && fromKey && untilKey
      ? unit.blocks.find(
          (block) => block.from < untilKey && block.until > fromKey,
        )
      : undefined;

  const unitLabel = (item: PhysicalUnit) => {
    const occupied = inHouseStay(data, item.id);
    const blocked = currentBlock(item, today);
    return `${item.id} · ${occupied ? "Occupied" : "Vacant"}${blocked ? " · Blocked" : ""}`;
  };

  const review = async () => {
    const found: Record<string, string> = {};
    if (!offer) found.offer = "Select an accommodation offer.";
    if (!unit) found.unit = "Select a physical unit.";
    if (!fromKey) found.from = "Select the first blocked night.";
    else if (fromKey < today)
      found.from = "The first blocked night can't be in the past.";
    if (!untilKey) found.until = "Select the first night after the block.";
    else if (fromKey && untilKey <= fromKey)
      found.until = "Choose a date after the first blocked night.";
    if (overlapping && unit)
      found.unit = `${unit.id} is already blocked ${spanLabel(overlapping.from, overlapping.until)}. Choose other dates.`;
    setErrors(found);
    if (Object.keys(found).length) return;
    setPending(true);
    await wait(500);
    setPending(false);
    setStep("impact");
  };

  const confirm = async () => {
    if (!unit || !fromKey || !untilKey) return;
    setPending(true);
    await wait(700);
    blockUnit(model, today, unit.id, {
      from: fromKey,
      until: untilKey,
      reason,
      note: note.trim(),
    });
    toast({
      title: "Dates blocked",
      description: `${unit.id} is restricted for ${plural(nights, "night")} (${spanLabel(fromKey, untilKey)}).`,
    });
    onClose();
  };

  if (step === "impact" && unit && fromKey && untilKey && impact) {
    const blocked = impact.stays.length > 0 || impact.short.length > 0;
    return (
      <Modal
        onClose={onClose}
        busy={pending}
        size="lg"
        title="Review impact"
        description={`${unit.id} · ${offer?.name ?? ""}`}
      >
        <div className="border-t border-line pt-2">
          <SummaryRows
            rows={[
              {
                label: "Physical unit",
                value: distinct ? `${unit.id} · Fixed identity` : unit.id,
              },
              {
                label: "Blocked nights",
                value: `${spanLabel(fromKey, untilKey, true)} · ${plural(nights, "night")}`,
              },
              { label: "Reason", value: unitReasonLabels[reason] },
              { label: "Note", value: note.trim() || "—" },
              {
                label: "New-booking capacity",
                value: distinct
                  ? "0 units on blocked nights"
                  : "Reduced by 1 unit per night",
              },
            ]}
          />
        </div>
        {impact.stays.length ? (
          <Note tone="danger" title="Reservation conflict" className="mt-3">
            {impact.stays
              .map(
                (stay) =>
                  `${stay.reference} (${stay.guest}) is ${stay.status === "in-house" ? "in-house" : "confirmed"} for ${unit.id} on ${spanLabel(stay.checkIn, stay.checkOut)}.`,
              )
              .join(" ")}{" "}
            Resolve the reservation before blocking these nights.
          </Note>
        ) : impact.short.length ? (
          <Note tone="danger" title="Not enough pool capacity" className="mt-3">
            Existing commitments need every remaining unit on{" "}
            {impact.short.map((night) => dayLabel(night)).join(", ")}. Choose
            another unit or other dates.
          </Note>
        ) : (
          <Note
            tone="success"
            title="No reservation or hold conflicts"
            className="mt-3"
          >
            Availability updates for {plural(nights, "night")} once confirmed.
          </Note>
        )}
        <ModalFooter>
          <ModalButton
            tone="secondary"
            onClick={() => setStep("details")}
            disabled={pending}
          >
            Back
          </ModalButton>
          <ModalButton onClick={confirm} pending={pending} disabled={blocked}>
            Confirm block
          </ModalButton>
        </ModalFooter>
      </Modal>
    );
  }

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      size="lg"
      title="Block dates"
      description="Create a non-booking restriction for a specific physical unit."
    >
      <div className="flex flex-col gap-4 border-t border-line pt-4">
        <div>
          <Required>Accommodation offer</Required>
          <SelectMenu
            floating
            label="Accommodation offer"
            value={offerId}
            placeholder="Select an accommodation offer"
            onChange={(value) => {
              setOfferId(value);
              const first = data.units
                .filter((item) => item.offerId === value)
                .sort((a, b) => a.id.localeCompare(b.id))[0];
              setUnitId(distinct ? (first?.id ?? "") : "");
              setErrors({});
            }}
            options={blockable.map((item) => ({
              value: item.id,
              label: distinct
                ? `${item.name} · Distinct unit`
                : `${item.name} · ${plural(
                    data.units.filter((u) => u.offerId === item.id).length,
                    "unit",
                  )}`,
            }))}
            className={selectClasses}
          />
          <FieldError message={errors.offer} />
        </div>

        {distinct ? (
          <div>
            <label htmlFor={`${id}-unit`} className={modalLabelClasses}>
              Physical unit
            </label>
            <input
              id={`${id}-unit`}
              value={unit ? `${unit.id} · Fixed identity` : "—"}
              disabled
              className={cn(modalFieldClasses, "bg-field text-ink-muted")}
            />
            <FieldError message={errors.unit} />
          </div>
        ) : (
          <div>
            <Required>Physical unit</Required>
            <SelectMenu
              floating
              label="Physical unit"
              value={unitId}
              placeholder="Select a unit"
              onChange={(value) => {
                setUnitId(value);
                setErrors((current) => ({ ...current, unit: "" }));
              }}
              options={offerUnits.map((item) => ({
                value: item.id,
                label: unitLabel(item),
              }))}
              className={selectClasses}
            />
            <FieldError message={errors.unit} />
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <DateField
              label="First blocked night"
              required
              value={from}
              floating
              onChange={(value) => {
                setFrom(value);
                setErrors((current) => ({ ...current, from: "", unit: "" }));
              }}
              className="sm:w-full"
            />
            <FieldError message={errors.from} />
          </div>
          <div>
            <DateField
              label="First night after block"
              required
              value={until}
              rangeStart={from}
              minDate={from}
              floating
              onChange={(value) => {
                setUntil(value);
                setErrors((current) => ({ ...current, until: "", unit: "" }));
              }}
              className="sm:w-full"
            />
            <FieldError message={errors.until} />
          </div>
        </div>

        <div>
          <Required>Reason</Required>
          <SelectMenu
            floating
            label="Reason"
            value={reason}
            onChange={(value) => setReason(value as BlockReason)}
            options={unitReasonOptions}
            className={selectClasses}
          />
        </div>

        <div>
          <label htmlFor={`${id}-note`} className={modalLabelClasses}>
            Note (optional)
          </label>
          <textarea
            id={`${id}-note`}
            rows={2}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            className="w-full resize-none rounded-lg border border-line bg-surface px-3 py-2.5 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-placeholder hover:border-line-strong focus:border-brand-500"
          />
        </div>

        {nights ? (
          <Note
            tone="info"
            title={`${countWord(nights)} ${nights === 1 ? "night" : "nights"} will be restricted`}
          >
            {unitReasonNotes[reason]}
          </Note>
        ) : null}
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton onClick={review} pending={pending}>
          Review impact
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

export function UnitBreakdown({
  propertyId,
  model,
  offerId,
  night,
  channel,
}: {
  propertyId: string;
  model: UnitModel;
  offerId: string;
  night: string;
  channel: SalesChannel;
}) {
  const context = useUnitContext(model);
  if (!context) return <PageSpinner />;
  const offer = context.data.offers.find((item) => item.id === offerId);
  if (!offer || !/^\d{4}-\d{2}-\d{2}$/.test(night))
    return (
      <UnitNotFound
        propertyId={propertyId}
        title="Breakdown not available"
        description={`This ${offerWords[model].lower} or night isn't available.`}
      />
    );
  const { data, today } = context;
  const hrefs = unitHrefs(propertyId);
  const cell = nightCell(data, model, offer.id, night, today);
  const units = data.units.filter((unit) => unit.offerId === offer.id);
  const signed = (value: number) => (value ? `−${value}` : "0");
  const unitsWord = (value: number) =>
    `${value} ${value === 1 ? "unit" : "units"}`;
  const title = `${offer.name} · ${dayLabel(night)}`;

  const header = (
    <>
      <Breadcrumb
        separator="slash"
        items={[
          { label: "Rooms & Inventory", href: hrefs.calendar },
          { label: title },
        ]}
      />
      <PageHeader
        title={title}
        description={`Nightly availability breakdown · ${channelLabels[channel]}`}
      />
    </>
  );

  if (cell.kind === "past")
    return (
      <PageShell>
        {header}
        <Note tone="info" title="Past night" className="mt-5">
          Availability is only calculated for tonight and future stay nights.
        </Note>
      </PageShell>
    );

  if (model === "pool") {
    const occupied = units.filter((unit) => inHouseStay(data, unit.id)).length;
    const rows =
      cell.kind === "today"
        ? [
            { label: "Eligible registered units", value: String(units.length) },
            { label: "Occupied tonight", value: signed(occupied) },
            {
              label: "Vacant · Not Ready",
              value: signed(
                units.length - occupied - cell.blocked - cell.available,
              ),
            },
            { label: "Distinct physical blocks", value: signed(cell.blocked) },
            { label: "Ready now", value: unitsWord(cell.available) },
          ]
        : [
            { label: "Eligible registered units", value: String(units.length) },
            { label: "Confirmed commitments", value: signed(cell.confirmed) },
            { label: "Active checkout holds", value: signed(cell.holds) },
            { label: "Distinct physical blocks", value: signed(cell.blocked) },
            {
              label: "Available for new bookings",
              value: unitsWord(cell.available),
            },
          ];
    return (
      <PageShell>
        {header}
        <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.75fr)]">
          <section className={cn(cardClasses, "min-h-[260px]")}>
            <h2 className="text-lg font-bold text-ink">Shared pool capacity</h2>
            <SummaryRows className="mt-2" rows={rows} />
          </section>
          <div className="flex flex-col gap-4">
            <section className={cardClasses}>
              <h2 className="text-lg font-bold text-ink">Capacity context</h2>
              <SummaryRows
                className="mt-2"
                rows={[
                  { label: "Selected date", value: fullDayLabel(night) },
                  { label: "Channel", value: channelLabels[channel] },
                  { label: "Booking model", value: "Pooled quantity" },
                  { label: "Physical allocation", value: "At check-in" },
                ]}
              />
            </section>
            {cell.kind === "today" ? (
              <Note tone="info" title="Same-day availability">
                Only vacant Ready units can be sold for arrivals tonight.
                Allocate the unit at check-in.
              </Note>
            ) : (
              <Note tone="info" title="Future availability is conditional">
                Example assumes planned maintenance release is reliable.
                Revalidate actual blocks and full-stay capacity before
                commitment.
              </Note>
            )}
          </div>
        </div>
      </PageShell>
    );
  }

  const unit = units[0];
  const stay = unit
    ? data.stays.find(
        (item) => item.unitId === unit.id && stayCovers(item, night),
      )
    : undefined;
  const block = unit ? blockOn(unit, night) : null;
  const occupiedNow = unit ? inHouseStay(data, unit.id) : null;

  return (
    <PageShell>
      {header}
      <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.75fr)]">
        <section className={cn(cardClasses, "min-h-[260px]")}>
          <h2 className="text-lg font-bold text-ink">
            Exact physical identity
          </h2>
          <SummaryRows
            className="mt-2"
            rows={[
              { label: "Physical unit", value: unit?.id ?? offer.reference },
              {
                label: "Registered eligible capacity",
                value: String(units.length),
              },
              { label: "Confirmed commitment", value: signed(cell.confirmed) },
              {
                label: "Active hold / blocks",
                value: signed(cell.holds + cell.blocked),
              },
              {
                label: "Available for new bookings",
                value: unitsWord(cell.available),
              },
            ]}
          />
        </section>
        <div className="flex flex-col gap-4">
          <section className={cardClasses}>
            <h2 className="text-lg font-bold text-ink">
              {block && !stay ? "Source restriction" : "Source commitment"}
            </h2>
            {stay ? (
              <SummaryRows
                className="mt-2"
                rows={[
                  { label: "Reservation", value: stay.reference },
                  { label: "Guest", value: stay.guest },
                  { label: "Booked unit", value: `${stay.unitId} · Fixed` },
                  {
                    label: "Current occupancy",
                    value: (
                      <Pill tone={occupiedNow ? "blue" : "gray"}>
                        {occupiedNow ? "Occupied" : "Vacant"}
                      </Pill>
                    ),
                  },
                ]}
              />
            ) : block ? (
              <SummaryRows
                className="mt-2"
                rows={[
                  { label: "Reason", value: unitReasonLabels[block.reason] },
                  {
                    label: "Blocked nights",
                    value: spanLabel(block.from, block.until),
                  },
                  {
                    label: "Status",
                    value: block.from <= today ? "Active" : "Scheduled",
                  },
                  { label: "Note", value: block.note || "—" },
                ]}
              />
            ) : (
              <p className="mt-3 rounded-lg bg-canvas px-3.5 py-6 text-center text-[13px] text-ink-muted">
                No commitment or restriction on this night.
              </p>
            )}
          </section>
          {stay ? (
            <Note tone="info" title="Specific unit booked">
              {stay.unitId} is reserved for {stay.reference}. A future
              reservation does not make the unit currently occupied. Revalidate
              all stay nights before commitment.
            </Note>
          ) : block ? (
            <Note tone="info" title="Unit restricted">
              {unit?.id} can&apos;t take new bookings on this night. Confirm the
              actual release before reopening the unit.
            </Note>
          ) : (
            <Note tone="info" title="Exact unit available">
              A booking for this night reserves {unit?.id ?? offer.reference}{" "}
              itself. Revalidate all stay nights before commitment.
            </Note>
          )}
        </div>
      </div>
    </PageShell>
  );
}
