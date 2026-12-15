"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  cutOffOptions,
  defaultRestrictions,
  formatCutOff,
  type BookingRestrictions,
} from "@/lib/data/property-setup";
import {
  advanceOptions,
  scopeChannels,
  scopeLabels,
  overrideScopeOptions,
  scopeShort,
  type RuleScope,
} from "@/lib/data/pricing-records";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import {
  setBookingRules,
  useStoredBookingRules,
  type BookingRules,
} from "@/lib/rooms/pricing-store";
import {
  completeRegistration,
  resetRegistration,
  useSetupComplete,
} from "@/lib/rooms/registration-store";
import { useSavedRestrictions } from "@/lib/rooms/setup-store";
import { toast } from "@/lib/toast/toast-store";
import { wait } from "@/lib/utils/wait";
import { Checkbox } from "../ui/checkbox";
import { ModalButton } from "../ui/modal";
import { SelectMenu } from "../ui/select-menu";
import { BookingRestrictions as SetupRestrictions } from "./booking-restrictions";
import { DetailsCard, PricingFrame } from "./pricing-parts";
import { SetupToggle } from "./rooms-overview";
import { Note, Pill, cardClasses, fieldLabel } from "./type-parts";

type Props = { propertyId: string; roomTypes: ApprovedRoomType[] };

export function RestrictionsRoute({ propertyId, roomTypes }: Props) {
  const done = useSetupComplete(propertyId, roomTypes);
  return (
    <>
      {done ? (
        <BookingRulesPage propertyId={propertyId} />
      ) : (
        <SetupRestrictions propertyId={propertyId} roomTypes={roomTypes} />
      )}
      <SetupToggle
        complete={done}
        onSetup={() => resetRegistration(propertyId)}
        onComplete={() => completeRegistration(propertyId, roomTypes)}
      />
    </>
  );
}

export function useBookingRules(propertyId: string): BookingRules {
  const stored = useStoredBookingRules(propertyId);
  const setup = useSavedRestrictions(propertyId);
  return useMemo(() => {
    if (stored) return stored;
    const direct = setup ?? defaultRestrictions;
    return { direct, marketplace: { ...direct, latestDays: 90 } };
  }, [stored, setup]);
}

const selectClasses = "[&>button]:h-10";

const scopeNotes: Record<RuleScope, { title: string; text: string }> = {
  marketplace: {
    title: "Direct booking rules",
    text: "Marketplace-only restrictions do not automatically apply to direct, phone or walk-in reservations. Choose scope explicitly.",
  },
  direct: {
    title: "Marketplace booking rules",
    text: "Direct-only restrictions do not apply to Marketplace bookings. Choose scope explicitly.",
  },
  both: {
    title: "All booking sources",
    text: "These rules apply to direct, phone, walk-in and Marketplace reservations.",
  },
};

function same(a: BookingRestrictions, b: BookingRestrictions) {
  return (
    a.sameDay === b.sameDay &&
    a.cutOff === b.cutOff &&
    a.latestDays === b.latestDays
  );
}

function BookingRulesPage({ propertyId }: { propertyId: string }) {
  const router = useRouter();
  const saved = useBookingRules(propertyId);
  const [rules, setRules] = useState<BookingRules>(saved);
  const [scope, setScope] = useState<RuleScope>("marketplace");
  const [pending, setPending] = useState(false);
  const roomsHref = `/properties/${propertyId}/rooms`;
  const channels = scopeChannels(scope);
  const values = rules[scope === "direct" ? "direct" : "marketplace"];
  const differs = scope === "both" && !same(rules.direct, rules.marketplace);

  const set = (patch: Partial<BookingRestrictions>) =>
    setRules((current) => {
      const next = { ...current };
      for (const channel of channels) next[channel] = { ...values, ...patch };
      return next;
    });

  const save = async () => {
    setPending(true);
    await wait(900);
    const next = { ...saved };
    for (const channel of channels) next[channel] = { ...values };
    setBookingRules(propertyId, next);
    toast({
      title: "Booking restrictions saved",
      description: `${scopeLabels[scope]} · ${values.sameDay ? `same-day before ${formatCutOff(values.cutOff)}` : "no same-day arrivals"} · ${values.latestDays} days ahead.`,
      tone: "success",
    });
    router.push(`${roomsHref}/rates`);
    setPending(false);
    setRules(next);
  };

  return (
    <PricingFrame
      crumbs={[
        { label: "Rooms & Inventory", href: roomsHref },
        { label: "Rates & restrictions", href: `${roomsHref}/rates` },
        { label: "Booking restrictions" },
      ]}
      title="Booking restrictions"
      description="Configure rules for the intended channel without changing existing bookings."
    >
      <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">Sales channel rules</h2>
          <div className="mt-4">
            <p className={fieldLabel}>Scope</p>
            <SelectMenu
              label="Scope"
              value={scope}
              options={overrideScopeOptions}
              onChange={(value) => setScope(value as RuleScope)}
              className={selectClasses}
            />
          </div>
          <label className="mt-4 flex w-fit cursor-pointer items-center gap-2.5 text-[13px] text-ink">
            <Checkbox
              checked={values.sameDay}
              onChange={(event) => set({ sameDay: event.target.checked })}
            />
            Allow same-day bookings
          </label>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <p className={fieldLabel}>Same-day cut-off</p>
              {values.sameDay ? (
                <SelectMenu
                  label="Same-day cut-off"
                  value={values.cutOff}
                  options={cutOffOptions.map((value) => ({
                    value,
                    label: `${formatCutOff(value).toLowerCase()} (property local)`,
                  }))}
                  onChange={(value) => set({ cutOff: value })}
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
            </div>
            <div>
              <p className={fieldLabel}>Advance booking window</p>
              <SelectMenu
                label="Advance booking window"
                value={String(values.latestDays)}
                options={advanceOptions.map((days) => ({
                  value: String(days),
                  label: `${days} days`,
                }))}
                onChange={(value) => set({ latestDays: Number(value) })}
                className={selectClasses}
              />
            </div>
          </div>
          <p className="mt-3 text-xs text-ink-muted">
            Latest check-in date uses the property-local booking date. Before
            the cutoff only; same-day inventory must be vacant and Ready.
          </p>
          {differs ? (
            <Note
              tone="warning"
              title="Channels currently differ"
              className="mt-5"
            >
              Direct allows {rules.direct.latestDays} days ahead
              {rules.direct.sameDay
                ? " with same-day bookings"
                : " without same-day bookings"}
              . Saving applies the values shown to both channels.
            </Note>
          ) : null}
          <Note tone="info" title={scopeNotes[scope].title} className="mt-5">
            {scopeNotes[scope].text}
          </Note>
        </section>
        <DetailsCard
          title="Current effect"
          rows={[
            { label: "Scope", value: scopeShort[scope] },
            {
              label: "Same-day arrival",
              value: values.sameDay ? (
                <Pill tone="green">Allowed</Pill>
              ) : (
                <Pill tone="amber">Not allowed</Pill>
              ),
            },
            {
              label: "Earliest check-in",
              value: values.sameDay ? "Today before cutoff" : "Tomorrow",
            },
            { label: "Advance window", value: `${values.latestDays} days` },
            { label: "Existing stays", value: "Unchanged" },
          ]}
        />
      </div>
      <div className="mt-5 flex flex-wrap justify-end gap-3">
        <ModalButton
          tone="secondary"
          disabled={pending}
          onClick={() => router.push(`${roomsHref}/rates`)}
        >
          Cancel
        </ModalButton>
        <ModalButton pending={pending} onClick={save} className="min-w-[150px]">
          Save restrictions
        </ModalButton>
      </div>
    </PricingFrame>
  );
}
