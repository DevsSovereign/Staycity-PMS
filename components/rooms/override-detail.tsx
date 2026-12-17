"use client";

import { useState } from "react";
import { ArrowRight, CalendarDays } from "lucide-react";
import {
  effectiveMinimum,
  longDate,
  nightsWord,
  overrideDates,
  overrideStatus,
  rangesLabel,
  scopeChannels,
  scopeShort,
  standardMinimum,
  channelTitles,
  type MinimumOverride,
} from "@/lib/data/pricing-records";
import {
  dayLabel,
  longStamp,
  parseKey,
  shiftDay,
} from "@/lib/data/restriction-records";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import { endOverride } from "@/lib/rooms/pricing-store";
import { useAccount } from "@/lib/settings/settings-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import { Modal, ModalButton, ModalFooter } from "../ui/modal";
import { outlineButton, primaryButton } from "./room-parts";
import { OverrideModal } from "./pricing-modals";
import {
  NotFound,
  PricingFrame,
  RecordPill,
  TableHead,
  TypeLoader,
  cellClasses,
  pricingHrefs,
  useTypeContext,
} from "./pricing-parts";
import { Note, Pill, cardClasses, linkClasses } from "./type-parts";

type Props = {
  propertyId: string;
  roomTypes: ApprovedRoomType[];
  roomTypeId: string;
  reference: string;
};

const buttonSize = "h-10 min-w-[150px] px-4 text-[13px]";

function arrivalList(dates: string[]) {
  if (dates.length > 4) return `from ${rangesLabel(dates)}`;
  const days = dates.map((date) => String(parseKey(date).getDate()));
  const month = dayLabel(dates[0]).split(" ")[1];
  const joined =
    days.length <= 1
      ? days.join("")
      : `${days.slice(0, -1).join(", ")} or ${days.at(-1)}`;
  return `on ${joined} ${month}`;
}

function scopeSentence(scope: MinimumOverride["scope"]) {
  return scope === "both" ? "Direct and Marketplace" : scopeShort[scope];
}

export function OverrideDetail({
  propertyId,
  roomTypes,
  roomTypeId,
  reference,
}: Props) {
  const { today, type, records } = useTypeContext(
    propertyId,
    roomTypes,
    roomTypeId,
  );
  const account = useAccount();
  const [modal, setModal] = useState<"edit" | "end" | "activity" | null>(null);
  const [pending, setPending] = useState(false);
  const hrefs = pricingHrefs(propertyId, roomTypeId);
  const override = records.overrides.find(
    (item) => item.reference.toLowerCase() === reference.toLowerCase(),
  );

  if (!today || !type)
    return (
      <TypeLoader
        propertyId={propertyId}
        ready={Boolean(today)}
        found={Boolean(type)}
      >
        {null}
      </TypeLoader>
    );
  if (!override)
    return (
      <NotFound
        title="Override not found"
        text="This minimum-stay override isn't recorded for this room type."
        href={hrefs.type}
        label={`Back to ${type.name} pricing`}
      />
    );

  const status = overrideStatus(override, today);
  const open = status === "scheduled" || status === "effective";
  const dates = overrideDates(override);
  const shown = dates.length ? dates : [override.from, override.to];
  const first = shown[0];
  const last = shown.at(-1)!;
  const channels = scopeChannels(override.scope);
  const channel = channels[0];
  const defaultNights =
    standardMinimum(records.minimums, first, channel)?.nights ?? 1;
  const other =
    override.scope === "both"
      ? null
      : override.scope === "direct"
        ? "marketplace"
        : "direct";
  const otherNights = other
    ? (standardMinimum(records.minimums, first, other)?.nights ?? 1)
    : 0;
  const year = last.slice(0, 4);

  const minimumAt = (date: string) =>
    effectiveMinimum(records.minimums, records.overrides, date, channel).nights;
  const before = shiftDay(first, -1);
  const after = shiftDay(last, 1);
  const examples = [
    { arrival: before, nights: Math.max(2, minimumAt(before)) },
    ...(override.nights > 1
      ? [{ arrival: first, nights: override.nights - 1 }]
      : []),
    { arrival: first, nights: override.nights },
    { arrival: after, nights: Math.max(1, minimumAt(after)) },
  ].map((item) => {
    const minimum = minimumAt(item.arrival);
    return { ...item, minimum, meets: item.nights >= minimum };
  });

  const end = async () => {
    setPending(true);
    await wait(900);
    endOverride(propertyId, today, override.reference, account.name);
    setPending(false);
    setModal(null);
    toast({
      title: "Override ended",
      description: `${scopeSentence(override.scope)} arrivals ${rangesLabel(dates)} use the standard minimum.`,
      tone: "success",
    });
  };

  return (
    <PricingFrame
      crumbs={[
        { label: "Rooms & Inventory", href: hrefs.rooms },
        { label: "Rates & restrictions", href: hrefs.rates },
        { label: type.name, href: hrefs.type },
        { label: "Minimum-stay override" },
      ]}
      title="Minimum-stay override"
      description={`${scopeSentence(override.scope)} override for ${type.name} arrivals ${first === last ? `on ${longDate(first)}` : `from ${first.slice(0, 7) === last.slice(0, 7) ? parseKey(first).getDate() : longDate(first)} to ${longDate(last)} inclusive`}.`}
    >
      <section
        className={cn(
          cardClasses,
          "mt-5 grid items-center gap-4 sm:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]",
        )}
      >
        <div className="flex items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <CalendarDays
              className="size-5"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </span>
          <div className="min-w-0">
            <p className="text-lg font-bold text-ink">
              {type.name} · {override.name}
            </p>
            <p className="mt-0.5 text-xs text-ink-muted">
              Rule {override.reference}
            </p>
            <div className="mt-2">
              <RecordPill status={status} />
            </div>
          </div>
        </div>
        <div>
          <p className="text-xs text-ink-muted">Arrival dates</p>
          <p className="mt-1 text-lg font-bold text-ink">
            {rangesLabel(shown)} {year}
          </p>
        </div>
        <div>
          <p className="text-xs text-ink-muted">Minimum stay</p>
          <p className="mt-1 text-lg font-bold text-ink">
            {nightsWord(override.nights)}
          </p>
          <p className="text-xs text-ink-muted">
            Default {nightsWord(defaultNights)}
          </p>
        </div>
        <div>
          <p className="text-xs text-ink-muted">Booking scope</p>
          <p className="mt-1 text-lg font-bold text-ink">
            {scopeShort[override.scope]}
          </p>
          {other ? (
            <p className="text-xs text-ink-muted">
              {channelTitles[other]} unchanged · {nightsWord(otherNights)}
            </p>
          ) : null}
        </div>
      </section>

      {open ? (
        <>
          <Note
            tone="info"
            title="Arrival date determines the minimum"
            className="mt-4"
          >
            The override applies to arrivals {arrivalList(dates)}. Guests
            arriving outside this window retain the applicable standard or other
            non-overlapping rule.
          </Note>

          <section className={cn(cardClasses, "mt-4")}>
            <h2 className="text-lg font-bold text-ink">
              Example booking eligibility
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              {channels.length === 1
                ? `${channelTitles[channel]} bookings. `
                : ""}
              Availability and all other booking checks still apply.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-[13px]">
                <TableHead
                  columns={[
                    "Check-in",
                    "Check-out",
                    "Length of stay",
                    "Effective minimum",
                    "Result",
                  ]}
                />
                <tbody>
                  {examples.map((row) => (
                    <tr
                      key={`${row.arrival}-${row.nights}`}
                      className="border-b border-line"
                    >
                      <td className={cn(cellClasses, "font-bold text-ink")}>
                        {dayLabel(row.arrival)}
                      </td>
                      <td className={cn(cellClasses, "text-ink")}>
                        {dayLabel(shiftDay(row.arrival, row.nights))}
                      </td>
                      <td className={cn(cellClasses, "text-ink")}>
                        {nightsWord(row.nights)}
                      </td>
                      <td className={cn(cellClasses, "text-ink")}>
                        {nightsWord(row.minimum)}
                      </td>
                      <td className={cellClasses}>
                        <Pill tone={row.meets ? "green" : "amber"}>
                          {row.meets ? "Meets minimum" : "Minimum not met"}
                        </Pill>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-ink-muted">
              A stay that crosses the override window does not inherit another
              arrival-date minimum.
            </p>
          </section>
        </>
      ) : (
        <Note
          tone="info"
          title={status === "replaced" ? "Override replaced" : "Override ended"}
          className="mt-4"
        >
          {scopeSentence(override.scope)} arrivals now use the standard minimum
          of {nightsWord(defaultNights)} or another non-overlapping rule.
          Existing bookings keep their terms.
        </Note>
      )}

      <section className={cn(cardClasses, "mt-4")}>
        <h2 className="text-lg font-bold text-ink">Manage rule</h2>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setModal("activity")}
            className={linkClasses}
          >
            View activity history
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </button>
          {open ? (
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setModal("end")}
                className={cn(outlineButton, buttonSize, "border-brand-500/50")}
              >
                End override
              </button>
              <button
                type="button"
                onClick={() => setModal("edit")}
                className={cn(primaryButton, buttonSize)}
              >
                Edit override
              </button>
            </div>
          ) : null}
        </div>
      </section>

      {modal === "edit" ? (
        <OverrideModal
          propertyId={propertyId}
          type={type}
          minimums={records.minimums}
          overrides={records.overrides}
          initial={{
            roomTypeId: type.id,
            name: override.name,
            scope: override.scope,
            from: override.from < today ? today : override.from,
            to: override.to,
            nights: override.nights,
            editing: override.reference,
          }}
          onClose={() => setModal(null)}
        />
      ) : modal === "end" ? (
        <Modal
          onClose={() => setModal(null)}
          busy={pending}
          size="sm"
          title="End override?"
          description={`${override.name} · ${override.reference}`}
        >
          <p className="border-t border-line pt-4 text-[13px] text-ink">
            New {scopeSentence(override.scope)} arrivals {rangesLabel(dates)}{" "}
            will use the standard minimum of {nightsWord(defaultNights)}.
            Confirmed bookings and valid holds keep their terms.
          </p>
          <ModalFooter>
            <ModalButton
              tone="secondary"
              onClick={() => setModal(null)}
              disabled={pending}
            >
              Cancel
            </ModalButton>
            <ModalButton tone="danger" pending={pending} onClick={end}>
              End override
            </ModalButton>
          </ModalFooter>
        </Modal>
      ) : modal === "activity" ? (
        <Modal
          onClose={() => setModal(null)}
          size="md"
          title="Activity history"
          description={`${override.name} · ${override.reference}`}
        >
          <ol className="divide-y divide-line border-t border-line">
            {override.activity.map((item) => (
              <li key={`${item.label}-${item.at}`} className="py-3">
                <p className="text-[13px] font-semibold text-ink">
                  {item.label}
                </p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {item.by} · {longStamp(item.at)}
                </p>
              </li>
            ))}
          </ol>
          <ModalFooter>
            <ModalButton tone="secondary" onClick={() => setModal(null)}>
              Close
            </ModalButton>
          </ModalFooter>
        </Modal>
      ) : null}
    </PricingFrame>
  );
}
