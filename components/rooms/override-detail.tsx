"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarDays } from "lucide-react";
import { Paged } from "@/components/ui/paged";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import type { Restriction } from "@/lib/api/inventory";
import { humanize } from "@/lib/api/labels";
import { rateKeys, ratesApi } from "@/lib/api/rates";
import { inventoryApi } from "@/lib/api/inventory";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { FormAlert } from "../ui/form-alert";
import { LoadError } from "../ui/load-error";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalFieldClasses,
  modalLabelClasses,
} from "../ui/modal";
import { PageSpinner } from "../ui/page-spinner";
import { outlineButton } from "./room-parts";
import {
  Loading,
  NotFound,
  PricingFrame,
  RecordPill,
  TableHead,
  cellClasses,
  dayLabel,
  longDate,
  longStamp,
  nightsWord,
  offerName,
  parseKey,
  rangesLabel,
  shiftDay,
  useBookingRules,
  useMinStayRestrictions,
  useOpeningRates,
  useRefreshPricing,
  useTypeContext,
} from "./pricing-parts";
import {
  channelLabel,
  restrictionDates,
  restrictionStatus,
} from "./type-pricing";
import { Note, Pill, cardClasses, linkClasses } from "./type-parts";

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

function ActivityList({ restriction }: { restriction: Restriction }) {
  const { propertyId } = useWorkspace();
  const query = { relatedRecordId: restriction.id, pageSize: 50 };
  const activity = useQuery({
    queryKey: rateKeys.activities(propertyId, query),
    queryFn: () => ratesApi.activities(propertyId, query),
  });
  if (activity.error)
    return (
      <LoadError
        error={activity.error}
        onRetry={() => activity.refetch()}
        retrying={activity.isFetching}
        className="py-6"
      />
    );
  if (activity.isPending) return <PageSpinner />;
  if (!activity.data.items.length)
    return (
      <p className="border-t border-line py-4 text-[13px] text-ink-muted">
        No activity recorded yet.
      </p>
    );
  return (
    <Paged rows={activity.data.items}>
      {(pageRows) => (
        <ol className="divide-y divide-line border-t border-line">
          {pageRows.map((item) => (
            <li key={item.id} className="py-3">
              <p className="text-[13px] font-semibold text-ink">{item.title}</p>
              <p className="mt-0.5 text-xs text-ink-muted">
                {item.actorName ? `${item.actorName} · ` : ""}
                {longStamp(item.occurredAt)}
              </p>
            </li>
          ))}
        </ol>
      )}
    </Paged>
  );
}

export function OverrideDetail({
  roomTypeId,
  restrictionId,
}: {
  roomTypeId: string;
  restrictionId: string;
}) {
  const { propertyId, can } = useWorkspace();
  const { today, offers, offer, hrefs, notFound } = useTypeContext(roomTypeId);
  const restrictions = useMinStayRestrictions(roomTypeId, false);
  const opening = useOpeningRates();
  const rules = useBookingRules();
  const refresh = useRefreshPricing();
  const [modal, setModal] = useState<"end" | "activity" | null>(null);
  const [note, setNote] = useState("");

  const lift = useMutation({
    mutationFn: () =>
      inventoryApi.liftRestriction(
        propertyId,
        restrictionId,
        note.trim() || undefined,
      ),
    onSuccess: async () => {
      await refresh();
      setModal(null);
      toast({ title: "Override ended", tone: "success" });
    },
  });

  return (
    <Loading queries={[offers, restrictions]}>
      {() => {
        if (!today) return null;
        if (!offer) return notFound;
        const name = offerName(offer);
        const override = restrictions.data?.items.find(
          (item) => item.id === restrictionId,
        );
        if (!override)
          return (
            <NotFound
              title="Override not found"
              text="This minimum-stay override isn't recorded for this room type."
              href={hrefs.type}
              label={`Back to ${name} pricing`}
            />
          );

        const status = restrictionStatus(override, today);
        const open = status === "scheduled" || status === "effective";
        const dates = restrictionDates(override);
        const first = override.startDate;
        const last = shiftDay(override.endDate, -1);
        const year = last.slice(0, 4);
        const nights = override.nights ?? 1;
        const defaultNights =
          opening.data?.rates.find((rate) => rate.offerId === offer.id)
            ?.bookingRules?.minStayNights ??
          rules.data?.minimumStayNights ??
          1;
        const canLift =
          open && override.source === "PROPERTY" && can("inventory.write");
        const scope = channelLabel(override.channel);

        const minimumAt = (date: string) =>
          date >= first && date <= last ? nights : defaultNights;
        const before = shiftDay(first, -1);
        const after = shiftDay(last, 1);
        const examples = [
          { arrival: before, nights: Math.max(2, minimumAt(before)) },
          ...(nights > 1 ? [{ arrival: first, nights: nights - 1 }] : []),
          { arrival: first, nights },
          { arrival: after, nights: Math.max(1, minimumAt(after)) },
        ].map((item) => {
          const minimum = minimumAt(item.arrival);
          return { ...item, minimum, meets: item.nights >= minimum };
        });

        return (
          <PricingFrame
            crumbs={[
              { label: "Rooms & Inventory", href: hrefs.rooms },
              { label: "Rates & restrictions", href: hrefs.rates },
              { label: name, href: hrefs.type },
              { label: "Minimum-stay override" },
            ]}
            title="Minimum-stay override"
            description={`${scope} override for ${name} arrivals ${first === last ? `on ${longDate(first)}` : `from ${first.slice(0, 7) === last.slice(0, 7) ? parseKey(first).getDate() : longDate(first)} to ${longDate(last)} inclusive`}.`}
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
                    {name} · {override.reason}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Set by {humanize(override.source)}
                  </p>
                  <div className="mt-2">
                    <RecordPill status={status} />
                  </div>
                </div>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Arrival dates</p>
                <p className="mt-1 text-lg font-bold text-ink">
                  {rangesLabel(dates)} {year}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Minimum stay</p>
                <p className="mt-1 text-lg font-bold text-ink">
                  {nightsWord(nights)}
                </p>
                <p className="text-xs text-ink-muted">
                  Default {nightsWord(defaultNights)}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Booking scope</p>
                <p className="mt-1 text-lg font-bold text-ink">{scope}</p>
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
                  arriving outside this window retain the applicable standard or
                  other non-overlapping rule.
                </Note>

                <section className={cn(cardClasses, "mt-4")}>
                  <h2 className="text-lg font-bold text-ink">
                    Example booking eligibility
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-muted">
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
                            <td
                              className={cn(cellClasses, "font-bold text-ink")}
                            >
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
                                {row.meets
                                  ? "Meets minimum"
                                  : "Minimum not met"}
                              </Pill>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="mt-3 text-xs text-ink-muted">
                    A stay that crosses the override window does not inherit
                    another arrival-date minimum.
                  </p>
                </section>
              </>
            ) : (
              <Note tone="info" title="Override ended" className="mt-4">
                Arrivals now use the standard minimum of{" "}
                {nightsWord(defaultNights)} or another non-overlapping rule.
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
                {canLift ? (
                  <button
                    type="button"
                    onClick={() => {
                      setNote("");
                      lift.reset();
                      setModal("end");
                    }}
                    className={cn(
                      outlineButton,
                      buttonSize,
                      "border-brand-500/50",
                    )}
                  >
                    End override
                  </button>
                ) : null}
              </div>
            </section>

            {modal === "end" ? (
              <Modal
                onClose={() => setModal(null)}
                busy={lift.isPending}
                size="sm"
                title="End override?"
                description={override.reason}
              >
                <div className="flex flex-col gap-4 border-t border-line pt-4">
                  <p className="text-[13px] text-ink">
                    New arrivals {rangesLabel(dates)} will use the standard
                    minimum of {nightsWord(defaultNights)}. Confirmed bookings
                    and valid holds keep their terms.
                  </p>
                  <div>
                    <label htmlFor="lift-note" className={modalLabelClasses}>
                      Note (optional)
                    </label>
                    <input
                      id="lift-note"
                      type="text"
                      maxLength={120}
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                      className={modalFieldClasses}
                    />
                  </div>
                  <FormAlert error={lift.error} />
                </div>
                <ModalFooter>
                  <ModalButton
                    tone="secondary"
                    onClick={() => setModal(null)}
                    disabled={lift.isPending}
                  >
                    Cancel
                  </ModalButton>
                  <ModalButton
                    tone="danger"
                    pending={lift.isPending}
                    onClick={() => lift.mutate()}
                  >
                    End override
                  </ModalButton>
                </ModalFooter>
              </Modal>
            ) : modal === "activity" ? (
              <Modal
                onClose={() => setModal(null)}
                size="md"
                title="Activity history"
                description={override.reason}
              >
                <ActivityList restriction={override} />
                <ModalFooter>
                  <ModalButton tone="secondary" onClick={() => setModal(null)}>
                    Close
                  </ModalButton>
                </ModalFooter>
              </Modal>
            ) : null}
          </PricingFrame>
        );
      }}
    </Loading>
  );
}
