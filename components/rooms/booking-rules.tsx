"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { fieldError } from "@/lib/api/errors";
import type { OptionGroup } from "@/lib/api/options";
import { ratesApi, type BookingRules } from "@/lib/api/rates";
import { useOptionGroup } from "@/lib/api/use-options";
import { toast } from "@/lib/toast/toast-store";
import { Checkbox } from "../ui/checkbox";
import { FormAlert } from "../ui/form-alert";
import { ModalButton } from "../ui/modal";
import { SelectMenu } from "../ui/select-menu";
import { BookingRestrictions as SetupRestrictions } from "./booking-restrictions";
import {
  DetailsCard,
  Loading,
  PricingFrame,
  formatCutOff,
  nightsWord,
  useBookingRules,
  useRefreshPricing,
} from "./pricing-parts";
import { Note, Pill, cardClasses, fieldInput, fieldLabel } from "./type-parts";

export function RestrictionsRoute() {
  const { property } = useWorkspace();
  return property.dashboardStage === "OPERATIONS" ? (
    <BookingRulesPage />
  ) : (
    <SetupRestrictions />
  );
}

const cutOffs = Array.from(
  { length: 12 },
  (_, index) => `${String(index + 12).padStart(2, "0")}:00`,
);
const windows = [30, 60, 90, 180, 365];

function useServedValues(group: OptionGroup) {
  const { options, available } = useOptionGroup(group);
  if (!available) return null;
  return options
    .filter((option) => option.selectable !== false)
    .map((option) => option.value);
}

function withCurrent(values: string[], current: string) {
  return !current || values.includes(current) ? values : [...values, current];
}

export function useCutOffOptions(current: string, format = formatCutOff) {
  const served = useServedValues("bookingRules.sameDayCutOffTimes");
  const values = withCurrent(served ?? cutOffs, current);
  return [...values].sort().map((value) => ({ value, label: format(value) }));
}

export function useWindowOptions(
  current: number,
  format: (days: number) => string,
) {
  const served = useServedValues("bookingRules.advanceWindowDays");
  const values = withCurrent(
    served ?? windows.map(String),
    current ? String(current) : "",
  );
  return [...values]
    .sort((a, b) => Number(a) - Number(b))
    .map((value) => ({ value, label: format(Number(value)) }));
}

export function useMinimumStayOptions(current: number) {
  const served = useServedValues("bookingRules.minimumStayNights");
  if (!served) return null;
  return withCurrent(served, current ? String(current) : "")
    .sort((a, b) => Number(a) - Number(b))
    .map((value) => ({ value, label: nightsWord(Number(value)) }));
}

export function MinimumStayField({
  id,
  value,
  onChange,
  className,
  selectClassName,
}: {
  id: string;
  value: number;
  onChange: (nights: number) => void;
  className: string;
  selectClassName: string;
}) {
  const options = useMinimumStayOptions(value);
  if (options)
    return (
      <SelectMenu
        label="Minimum stay"
        value={value ? String(value) : ""}
        options={options}
        onChange={(next) => onChange(Number(next))}
        className={selectClassName}
      />
    );
  return (
    <input
      id={id}
      type="number"
      min={1}
      required
      value={value || ""}
      onChange={(event) => onChange(Number(event.target.value))}
      className={className}
    />
  );
}

export function useSaveBookingRules(onSaved: (rules: BookingRules) => void) {
  const { propertyId } = useWorkspace();
  const refresh = useRefreshPricing();
  return useMutation({
    mutationFn: (rules: BookingRules) =>
      ratesApi.updateBookingRules(propertyId, {
        sameDayBookingAllowed: rules.sameDayBookingAllowed,
        sameDayCutOffTime: rules.sameDayCutOffTime,
        minimumStayNights: rules.minimumStayNights,
        advanceWindowDays: rules.advanceWindowDays,
      }),
    onSuccess: async (saved, sent) => {
      await refresh();
      onSaved(saved ?? sent);
    },
  });
}

const selectClasses = "[&>button]:h-10";

function ErrorText({ message }: { message?: string }) {
  return message ? (
    <p role="alert" className="mt-1 text-xs text-danger">
      {message}
    </p>
  ) : null;
}

function BookingRulesPage() {
  const rules = useBookingRules();
  return (
    <Loading queries={[rules]}>
      {() => <BookingRulesForm initial={rules.data!} />}
    </Loading>
  );
}

function BookingRulesForm({ initial }: { initial: BookingRules }) {
  const router = useRouter();
  const { routeKey, can } = useWorkspace();
  const [values, setValues] = useState<BookingRules>(initial);
  const roomsHref = `/properties/${routeKey}/rooms`;
  const set = (patch: Partial<BookingRules>) =>
    setValues((current) => ({ ...current, ...patch }));
  const cutOffChoices = useCutOffOptions(
    values.sameDayCutOffTime,
    (value) => `${formatCutOff(value).toLowerCase()} (property local)`,
  );
  const windowChoices = useWindowOptions(
    values.advanceWindowDays,
    (days) => `${days} days`,
  );

  const save = useSaveBookingRules((saved) => {
    toast({
      title: "Booking restrictions saved",
      description: `${saved.sameDayBookingAllowed ? `Same-day before ${formatCutOff(saved.sameDayCutOffTime)}` : "No same-day arrivals"} · ${saved.advanceWindowDays} days ahead.`,
      tone: "success",
    });
    router.push(`${roomsHref}/rates`);
  });

  return (
    <PricingFrame
      crumbs={[
        { label: "Rooms & Inventory", href: roomsHref },
        { label: "Rates & restrictions", href: `${roomsHref}/rates` },
        { label: "Booking restrictions" },
      ]}
      title="Booking restrictions"
      description="Configure booking rules without changing existing bookings."
    >
      <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">Booking rules</h2>
          <label className="mt-4 flex w-fit cursor-pointer items-center gap-2.5 text-[13px] text-ink">
            <Checkbox
              checked={values.sameDayBookingAllowed}
              onChange={(event) =>
                set({ sameDayBookingAllowed: event.target.checked })
              }
            />
            Allow same-day bookings
          </label>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <p className={fieldLabel}>Same-day cut-off</p>
              {values.sameDayBookingAllowed ? (
                <SelectMenu
                  label="Same-day cut-off"
                  value={values.sameDayCutOffTime}
                  options={cutOffChoices}
                  onChange={(value) => set({ sameDayCutOffTime: value })}
                  className={selectClasses}
                />
              ) : (
                <p
                  aria-readonly="true"
                  className="flex h-10 items-center rounded-lg border border-line bg-field px-3 text-[13px] text-ink"
                >
                  Not applicable
                </p>
              )}
              <ErrorText
                message={fieldError(save.error, "sameDayCutOffTime")}
              />
            </div>
            <div>
              <p className={fieldLabel}>Advance booking window</p>
              <SelectMenu
                label="Advance booking window"
                value={String(values.advanceWindowDays)}
                options={windowChoices}
                onChange={(value) => set({ advanceWindowDays: Number(value) })}
                className={selectClasses}
              />
              <ErrorText
                message={fieldError(save.error, "advanceWindowDays")}
              />
            </div>
            <div>
              <label htmlFor="rules-min-stay" className={fieldLabel}>
                Minimum stay (nights)
              </label>
              <MinimumStayField
                id="rules-min-stay"
                value={values.minimumStayNights}
                onChange={(nights) => set({ minimumStayNights: nights })}
                className={fieldInput}
                selectClassName={selectClasses}
              />
              <ErrorText
                message={fieldError(save.error, "minimumStayNights")}
              />
            </div>
          </div>
          <p className="mt-3 text-xs text-ink-muted">
            Latest check-in date uses the property-local booking date. Before
            the cutoff only; same-day inventory must be vacant and Ready.
          </p>
          <Note tone="info" title="All booking sources" className="mt-5">
            These rules apply to direct, phone, walk-in and Marketplace
            reservations. Room type minimum stays are checked as well.
          </Note>
          <FormAlert error={save.error} className="mt-5" />
        </section>
        <DetailsCard
          title="Current effect"
          rows={[
            { label: "Scope", value: "All booking sources" },
            {
              label: "Same-day arrival",
              value: values.sameDayBookingAllowed ? (
                <Pill tone="green">Allowed</Pill>
              ) : (
                <Pill tone="amber">Not allowed</Pill>
              ),
            },
            {
              label: "Earliest check-in",
              value: values.sameDayBookingAllowed
                ? "Today before cutoff"
                : "Tomorrow",
            },
            {
              label: "Advance window",
              value: `${values.advanceWindowDays} days`,
            },
            {
              label: "Minimum stay",
              value: values.minimumStayNights
                ? nightsWord(values.minimumStayNights)
                : "—",
            },
            { label: "Time zone", value: values.timezone },
            { label: "Existing stays", value: "Unchanged" },
          ]}
        />
      </div>
      <div className="mt-5 flex flex-wrap justify-end gap-3">
        <ModalButton
          tone="secondary"
          disabled={save.isPending}
          onClick={() => router.push(`${roomsHref}/rates`)}
        >
          Cancel
        </ModalButton>
        {can("inventory.write") ? (
          <ModalButton
            pending={save.isPending}
            disabled={!values.minimumStayNights}
            onClick={() => save.mutate(values)}
            className="min-w-[150px]"
          >
            Save restrictions
          </ModalButton>
        ) : null}
      </div>
    </PricingFrame>
  );
}
