"use client";

import { useState } from "react";
import { ArrowRight, CalendarDays, Clock } from "lucide-react";
import Link from "next/link";
import { Paged } from "@/components/ui/paged";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { fieldError } from "@/lib/api/errors";
import type { BookingRules } from "@/lib/api/rates";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { FormAlert } from "../ui/form-alert";
import { LoadError } from "../ui/load-error";
import { ModalButton, modalFieldClasses } from "../ui/modal";
import { PageSpinner } from "../ui/page-spinner";
import { SelectMenu } from "../ui/select-menu";
import { focusRing } from "../maintenance/maintenance-parts";
import {
  MinimumStayField,
  useCutOffOptions,
  useSaveBookingRules,
  useWindowOptions,
} from "./booking-rules";
import {
  Loading,
  formatCutOff,
  nightsWord,
  useBookingRules,
  useOpeningRates,
} from "./pricing-parts";
import { openingName, rateStatus } from "./rates-restrictions";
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

function daysAhead(days: number) {
  return `${days} ${days === 1 ? "day" : "days"} ahead`;
}

function ErrorText({ message }: { message?: string }) {
  return message ? (
    <p role="alert" className="mt-1 text-xs text-danger">
      {message}
    </p>
  ) : null;
}

function SameDayOffNotice() {
  return (
    <p className="mt-4 flex items-center gap-2.5 rounded-lg bg-brand-50 px-4 py-4 text-xs font-semibold text-brand-700">
      <CalendarDays
        className="size-4 shrink-0"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      Same-day arrivals are unavailable.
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

function MinimumStayCard() {
  const { routeKey } = useWorkspace();
  const opening = useOpeningRates();
  return (
    <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <h2 className="text-lg font-bold text-ink">Minimum stay by room type</h2>
      <p className="mt-0.5 text-xs text-ink-muted">
        Change each room type&apos;s rule in Room type pricing.
      </p>
      {opening.error ? (
        <LoadError
          error={opening.error}
          onRetry={() => opening.refetch()}
          retrying={opening.isFetching}
          className="py-8"
        />
      ) : opening.isPending ? (
        <PageSpinner />
      ) : (
        <Paged rows={opening.data.rates}>
          {(pageRows) => (
            <ul className="mt-4 border-t border-line">
              {pageRows.map((rate) => {
                const status = rateStatus(rate, opening.data);
                const minStay = rate.bookingRules?.minStayNights;
                return (
                  <li
                    key={rate.offerId}
                    className="flex items-center gap-3 border-b border-line py-3"
                  >
                    <RoomTypePhoto
                      name={openingName(rate)}
                      sizes="48px"
                      className="h-[30px] w-[42px] shrink-0 rounded-md"
                    />
                    <p className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ink">
                      {openingName(rate)}
                    </p>
                    {minStay && status !== "needs" ? (
                      <p className="text-[13px] font-semibold text-ink">
                        {nightsWord(minStay)}
                      </p>
                    ) : (
                      <p className="text-[13px] font-semibold text-[#b25e09]">
                        To confirm
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Paged>
      )}
      <Link
        href={`/properties/${routeKey}/rooms/rates`}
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

function SavedRestrictions({ rules }: { rules: BookingRules }) {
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
            rules.sameDayBookingAllowed
              ? "bg-success-50 text-success"
              : "bg-[#f2f4f7] text-ink-muted",
          )}
        >
          {rules.sameDayBookingAllowed ? "Enabled" : "Disabled"}
        </span>
      </div>
      {rules.sameDayBookingAllowed ? (
        <div className="mt-4">
          <p className="text-xs font-semibold text-ink">
            Same-day booking cut-off
          </p>
          <p className="mt-2 text-lg font-bold text-ink">
            {formatCutOff(rules.sameDayCutOffTime)}
          </p>
          <p className={cn(hintClasses, "mt-1")}>{rules.timezone}</p>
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
              {rules.sameDayBookingAllowed ? sameDayEarliest : "Tomorrow"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-ink">Latest check-in</dt>
            <dd className="mt-1.5 text-sm font-bold text-ink">
              {daysAhead(rules.advanceWindowDays)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-ink">Minimum stay</dt>
            <dd className="mt-1.5 text-sm font-bold text-ink">
              {nightsWord(rules.minimumStayNights)}
            </dd>
          </div>
        </dl>
        <p className={cn(hintClasses, "mt-4")}>
          These rules apply to new bookings from every source. Existing
          reservations keep their agreed terms.
        </p>
      </div>
    </section>
  );
}

function RestrictionsForm({
  initial,
  error,
  pending,
  onCancel,
  onSave,
}: {
  initial: BookingRules;
  error: unknown;
  pending: boolean;
  onCancel: () => void;
  onSave: (rules: BookingRules) => void;
}) {
  const [draft, setDraft] = useState(initial);
  const set = (change: Partial<BookingRules>) =>
    setDraft((current) => ({ ...current, ...change }));
  const cutOffChoices = useCutOffOptions(draft.sameDayCutOffTime);
  const windowChoices = useWindowOptions(draft.advanceWindowDays, daysAhead);

  return (
    <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex items-start justify-between gap-4">
        <SectionHeading
          title="Same-day bookings"
          description="Allow guests to book on the day they arrive."
        />
        <div className="flex shrink-0 items-center gap-2.5">
          <span className="text-xs font-semibold text-ink">
            {draft.sameDayBookingAllowed ? "On" : "Off"}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={draft.sameDayBookingAllowed}
            aria-label="Same-day bookings"
            onClick={() =>
              set({ sameDayBookingAllowed: !draft.sameDayBookingAllowed })
            }
            className={cn(
              "relative h-5 w-9 rounded-full transition-colors",
              draft.sameDayBookingAllowed ? "bg-brand-500" : "bg-[#98a2b3]",
              focusRing,
            )}
          >
            <span
              className={cn(
                "absolute top-0.5 left-0.5 size-4 rounded-full bg-surface shadow-sm transition-transform",
                draft.sameDayBookingAllowed && "translate-x-4",
              )}
            />
          </button>
        </div>
      </div>

      {draft.sameDayBookingAllowed ? (
        <div className="mt-4">
          <p className={labelClasses}>Same-day booking cut-off</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <SelectMenu
              label="Same-day booking cut-off"
              value={draft.sameDayCutOffTime}
              onChange={(value) => set({ sameDayCutOffTime: value })}
              options={cutOffChoices}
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
              {draft.timezone}
            </p>
          </div>
          <ErrorText message={fieldError(error, "sameDayCutOffTime")} />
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
            <p className="flex h-10 items-center rounded-lg bg-[#f2f4f7] px-3 text-[13px] font-semibold text-ink">
              {draft.sameDayBookingAllowed ? sameDayEarliest : "Tomorrow"}
            </p>
          </div>
          <div>
            <p className={labelClasses}>Latest check-in</p>
            <SelectMenu
              label="Latest check-in"
              value={String(draft.advanceWindowDays)}
              onChange={(value) => set({ advanceWindowDays: Number(value) })}
              options={windowChoices}
              className={selectClasses}
            />
            <ErrorText message={fieldError(error, "advanceWindowDays")} />
          </div>
          <div>
            <label htmlFor="setup-min-stay" className={labelClasses}>
              Minimum stay (nights)
            </label>
            <MinimumStayField
              id="setup-min-stay"
              value={draft.minimumStayNights}
              onChange={(nights) => set({ minimumStayNights: nights })}
              className={modalFieldClasses}
              selectClassName={selectClasses}
            />
            <ErrorText message={fieldError(error, "minimumStayNights")} />
          </div>
        </div>
        <p className={cn(hintClasses, "mt-3")}>
          These rules apply to new bookings from every source. Existing
          reservations keep their agreed terms.
        </p>
      </div>

      <FormAlert error={error} className="mt-5" />

      <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-line pt-5">
        <ModalButton tone="secondary" onClick={onCancel} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton
          pending={pending}
          disabled={!draft.minimumStayNights}
          onClick={() => onSave(draft)}
        >
          Save restrictions
        </ModalButton>
      </div>
    </section>
  );
}

export function BookingRestrictions() {
  const { routeKey, can } = useWorkspace();
  const rules = useBookingRules();
  const [editing, setEditing] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const ratesHref = `/properties/${routeKey}/rooms/rates`;
  const save = useSaveBookingRules(() => {
    setEditing(false);
    setJustSaved(true);
    toast({
      title: "Booking restrictions saved",
      description: "Saved for new bookings.",
    });
  });

  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      <BackLink href={ratesHref}>Back to Rates &amp; Restrictions</BackLink>
      <header className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">
            Booking Restrictions
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Set when guests can book your property.
          </p>
        </div>
        {!editing && rules.data && can("inventory.write") ? (
          <button
            type="button"
            onClick={() => {
              save.reset();
              setEditing(true);
              setJustSaved(false);
            }}
            className={cn(outlineButton, "h-10 px-4 text-[13px]")}
          >
            Edit restrictions
          </button>
        ) : null}
      </header>

      {justSaved && !editing ? (
        <SuccessBanner
          title="Booking restrictions saved"
          description="Saved for new bookings."
          className="mt-5"
        />
      ) : null}

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.52fr)]">
        <Loading queries={[rules]}>
          {() =>
            editing ? (
              <RestrictionsForm
                initial={rules.data!}
                error={save.error}
                pending={save.isPending}
                onCancel={() => setEditing(false)}
                onSave={(values) => save.mutate(values)}
              />
            ) : (
              <SavedRestrictions rules={rules.data!} />
            )
          }
        </Loading>
        <MinimumStayCard />
      </div>
    </div>
  );
}
