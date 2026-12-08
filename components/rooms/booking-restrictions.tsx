"use client";

import { useState, useTransition } from "react";
import { ArrowRight, CalendarDays, Clock } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ModalButton } from "@/components/ui/modal";
import { SelectMenu } from "@/components/ui/select-menu";
import {
  cutOffOptions,
  defaultRestrictions,
  earliestOptions,
  formatCutOff,
  formatDaysAhead,
  latestOptions,
  type BookingRestrictions as Restrictions,
} from "@/lib/data/property-setup";
import { emptyRate, formatNights } from "@/lib/data/room-rates";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import { useRoomTypeRates } from "@/lib/rooms/rates-store";
import {
  saveRestrictions,
  useSavedRestrictions,
} from "@/lib/rooms/setup-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import { focusRing } from "../maintenance/maintenance-parts";
import { rateStatus } from "./rates-restrictions";
import {
  BackLink,
  RoomTypePhoto,
  SuccessBanner,
  outlineButton,
} from "./room-parts";

const labelClasses = "mb-1.5 block text-xs font-semibold text-ink";
const hintClasses = "text-xs text-ink-muted";
const selectClasses = "[&>button]:h-10";
const sameDayEarliest = "Today if booked before the cut-off";

const effectiveFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "Africa/Lagos",
});

function SameDayOffNotice() {
  return (
    <p className="mt-4 flex items-center gap-2.5 rounded-lg bg-brand-50 px-4 py-4 text-xs font-semibold text-brand-700">
      <CalendarDays
        className="size-4 shrink-0"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      Same-day arrivals are unavailable on Marketplace.
    </p>
  );
}

function SectionHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="min-w-0">
      <h2 className="text-lg font-bold text-ink">{title}</h2>
      <p className="mt-0.5 text-xs text-ink-muted">{description}</p>
    </div>
  );
}

function MinimumStayCard({
  propertyId,
  roomTypes,
}: {
  propertyId: string;
  roomTypes: ApprovedRoomType[];
}) {
  const rates = useRoomTypeRates(propertyId);
  return (
    <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <h2 className="text-lg font-bold text-ink">Minimum stay by room type</h2>
      <p className="mt-0.5 text-xs text-ink-muted">
        Change each room type&apos;s rule in Room type pricing.
      </p>
      <ul className="mt-4 border-t border-line">
        {roomTypes.map((type) => {
          const rate = rates[type.id] ?? emptyRate;
          const status = rateStatus(rate);
          const proposal = rate.proposal;
          return (
            <li
              key={type.id}
              className="flex items-center gap-3 border-b border-line py-3"
            >
              <RoomTypePhoto
                name={type.name}
                sizes="48px"
                className="h-[30px] w-[42px] shrink-0 rounded-md"
              />
              <p className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ink">
                {type.name}
              </p>
              {status === "confirmed" && rate.confirmed ? (
                <p className="text-[13px] font-semibold text-ink">
                  {formatNights(rate.confirmed.minStay)}
                </p>
              ) : status === "approved" && proposal ? (
                <div className="text-right">
                  <p className="text-[13px] font-semibold text-ink">
                    {formatNights(proposal.minStay)}
                  </p>
                  {proposal.effectiveFrom ? (
                    <p className="text-[11px] text-ink-muted">
                      From{" "}
                      {effectiveFormat.format(new Date(proposal.effectiveFrom))}
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="text-[13px] font-semibold text-[#b25e09]">
                  To confirm
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <Link
        href={`/properties/${propertyId}/rooms/rates`}
        className={cn(
          "mt-6 ml-auto flex w-fit items-center gap-1.5 rounded text-xs font-semibold text-brand-600 hover:text-brand-700",
          focusRing,
        )}
      >
        Go to Room type pricing
        <ArrowRight className="size-3.5" aria-hidden="true" />
      </Link>
    </section>
  );
}

function SavedRestrictions({ restrictions }: { restrictions: Restrictions }) {
  return (
    <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex items-start justify-between gap-4">
        <SectionHeading
          title="Same-day bookings"
          description="Allow guests to book on the day they arrive."
        />
        <span
          className={cn(
            "inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-[11px] font-semibold",
            restrictions.sameDay
              ? "bg-success-50 text-success"
              : "bg-[#f2f4f7] text-ink-muted",
          )}
        >
          {restrictions.sameDay ? "Enabled" : "Disabled"}
        </span>
      </div>
      {restrictions.sameDay ? (
        <div className="mt-4">
          <p className="text-xs font-semibold text-ink">
            Same-day booking cut-off
          </p>
          <p className="mt-2 text-lg font-bold text-ink">
            {formatCutOff(restrictions.cutOff)} WAT
          </p>
          <p className={cn(hintClasses, "mt-4")}>
            Only eligible Ready rooms can be booked for arrival today.
          </p>
        </div>
      ) : (
        <SameDayOffNotice />
      )}

      <div className="mt-5 border-t border-line pt-5">
        <SectionHeading
          title="Advance booking window"
          description="Set how far ahead guests can book their check-in date."
        />
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold text-ink">
              Earliest check-in
            </dt>
            <dd className="mt-1.5 text-sm font-bold text-ink">
              {restrictions.sameDay
                ? sameDayEarliest
                : formatDaysAhead(restrictions.earliestDays)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-ink">Latest check-in</dt>
            <dd className="mt-1.5 text-sm font-bold text-ink">
              {formatDaysAhead(restrictions.latestDays)}
            </dd>
          </div>
        </dl>
        <p className={cn(hintClasses, "mt-4")}>
          These rules apply to new bookings. Existing reservations keep their
          agreed terms.
        </p>
      </div>
    </section>
  );
}

function RestrictionsForm({
  initial,
  onCancel,
  onSave,
}: {
  initial: Restrictions;
  onCancel: () => void;
  onSave: (restrictions: Restrictions) => Promise<void>;
}) {
  const [draft, setDraft] = useState(initial);
  const [pending, startTransition] = useTransition();
  const set = (change: Partial<Restrictions>) =>
    setDraft((current) => ({ ...current, ...change }));

  return (
    <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex items-start justify-between gap-4">
        <SectionHeading
          title="Same-day bookings"
          description="Allow guests to book on the day they arrive."
        />
        <div className="flex shrink-0 items-center gap-2.5">
          <span className="text-xs font-semibold text-ink">
            {draft.sameDay ? "On" : "Off"}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={draft.sameDay}
            aria-label="Same-day bookings"
            onClick={() => set({ sameDay: !draft.sameDay })}
            className={cn(
              "relative h-5 w-9 rounded-full transition-colors",
              draft.sameDay ? "bg-brand-500" : "bg-[#98a2b3]",
              focusRing,
            )}
          >
            <span
              className={cn(
                "absolute top-0.5 left-0.5 size-4 rounded-full bg-surface shadow-sm transition-transform",
                draft.sameDay && "translate-x-4",
              )}
            />
          </button>
        </div>
      </div>

      {draft.sameDay ? (
        <div className="mt-4">
          <p className={labelClasses}>Same-day booking cut-off</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <SelectMenu
              label="Same-day booking cut-off"
              value={draft.cutOff}
              onChange={(cutOff) => set({ cutOff })}
              options={cutOffOptions.map((value) => ({
                value,
                label: formatCutOff(value),
              }))}
              renderValue={(option) => (
                <span className="flex items-center gap-2">
                  <Clock
                    className="size-4 shrink-0 text-ink-muted"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  {option.label}
                </span>
              )}
              className={cn(selectClasses, "w-full sm:w-[184px]")}
            />
            <p className="text-xs font-semibold text-ink-muted">
              Lagos time (WAT)
            </p>
          </div>
          <p className={cn(hintClasses, "mt-3")}>
            Only eligible Ready rooms can be booked for arrival today.
          </p>
        </div>
      ) : (
        <SameDayOffNotice />
      )}

      <div className="mt-5 border-t border-line pt-5">
        <SectionHeading
          title="Advance booking window"
          description="Set how far ahead guests can book their check-in date."
        />
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <p className={labelClasses}>Earliest check-in</p>
            {draft.sameDay ? (
              <p className="flex h-10 items-center rounded-lg bg-[#f2f4f7] px-3 text-[13px] font-semibold text-ink">
                {sameDayEarliest}
              </p>
            ) : (
              <SelectMenu
                label="Earliest check-in"
                value={String(draft.earliestDays)}
                onChange={(value) => set({ earliestDays: Number(value) })}
                options={earliestOptions.map((days) => ({
                  value: String(days),
                  label: formatDaysAhead(days),
                }))}
                className={selectClasses}
              />
            )}
          </div>
          <div>
            <p className={labelClasses}>Latest check-in</p>
            <SelectMenu
              label="Latest check-in"
              value={String(draft.latestDays)}
              onChange={(value) => set({ latestDays: Number(value) })}
              options={latestOptions.map((days) => ({
                value: String(days),
                label: formatDaysAhead(days),
              }))}
              className={selectClasses}
            />
          </div>
        </div>
        <p className={cn(hintClasses, "mt-3")}>
          These rules apply to new bookings. Existing reservations keep their
          agreed terms.
        </p>
      </div>

      <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-line pt-5">
        <ModalButton tone="secondary" onClick={onCancel} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton
          pending={pending}
          onClick={() => startTransition(() => onSave(draft))}
        >
          Save restrictions
        </ModalButton>
      </div>
    </section>
  );
}

type BookingRestrictionsProps = {
  propertyId: string;
  roomTypes: ApprovedRoomType[];
};

export function BookingRestrictions({
  propertyId,
  roomTypes,
}: BookingRestrictionsProps) {
  const router = useRouter();
  const saved = useSavedRestrictions(propertyId);
  const [editing, setEditing] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const ratesHref = `/properties/${propertyId}/rooms/rates`;
  const showForm = editing || !saved;

  const save = async (restrictions: Restrictions) => {
    await wait(800);
    saveRestrictions(propertyId, restrictions);
    setEditing(false);
    setJustSaved(true);
    toast({
      title: "Booking restrictions saved",
      description: "Saved for new Marketplace bookings.",
    });
  };

  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      <BackLink href={ratesHref}>Back to Rates &amp; Restrictions</BackLink>
      <header className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">
            Booking Restrictions
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Set when guests can book your property on StayCity Marketplace.
          </p>
        </div>
        {!showForm ? (
          <button
            type="button"
            onClick={() => {
              setEditing(true);
              setJustSaved(false);
            }}
            className={cn(outlineButton, "h-10 px-4 text-[13px]")}
          >
            Edit restrictions
          </button>
        ) : null}
      </header>

      {justSaved && !showForm ? (
        <SuccessBanner
          title="Booking restrictions saved"
          description="Saved for new Marketplace bookings."
          className="mt-5"
        />
      ) : null}

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.52fr)]">
        {showForm || !saved ? (
          <RestrictionsForm
            initial={saved ?? defaultRestrictions}
            onCancel={() =>
              saved ? setEditing(false) : router.push(ratesHref)
            }
            onSave={save}
          />
        ) : (
          <SavedRestrictions restrictions={saved} />
        )}
        <MinimumStayCard propertyId={propertyId} roomTypes={roomTypes} />
      </div>
    </div>
  );
}
