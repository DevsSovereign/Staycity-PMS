"use client";

import { useId, useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { SelectGuestModal } from "@/components/guests/select-guest-modal";
import { useGuests } from "@/components/guests/use-guests";
import { Checkbox } from "@/components/ui/checkbox";
import { relationshipLabel } from "@/lib/data/guests";
import { getProperty } from "@/lib/data/properties";
import type { KnownGuest } from "@/lib/data/reservations";
import { cn } from "@/lib/utils/cn";

export type LeadGuest = {
  name: string;
  countryCode: string;
  phone: string;
  email: string;
  confirmedOutside: boolean;
  guestId?: string | null;
  guestReference?: string | null;
  relationshipLabel?: string | null;
};

export const emptyGuest: LeadGuest = {
  name: "",
  countryCode: "+234",
  phone: "",
  email: "",
  confirmedOutside: false,
  guestId: null,
  guestReference: null,
  relationshipLabel: null,
};

const countryCodes = ["+234", "+233", "+254", "+27", "+44", "+1"];

const labelClasses = "mb-1.5 block text-[13px] font-semibold text-ink";

const fieldClasses =
  "h-10 w-full rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-placeholder hover:border-line-strong focus:border-brand-500";

type GuestStepProps = {
  propertyId: string;
  guest: LeadGuest;
  onChange: (guest: LeadGuest) => void;
  knownGuests: KnownGuest[];
};

export function GuestStep({
  propertyId,
  guest,
  onChange,
  knownGuests,
}: GuestStepProps) {
  const id = useId();
  const propertyGuests = useGuests(propertyId);
  const propertyName = getProperty(propertyId)?.name ?? "this property";
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const update = (patch: Partial<LeadGuest>) =>
    onChange({ ...guest, ...patch });

  const guestsForLookup = useMemo(() => {
    if (propertyGuests.length > 0) return propertyGuests;
    return knownGuests.map((item, index) => ({
      id: `known-${index}`,
      reference: `GST-${String(index + 1).padStart(5, "0")}`,
      fullName: item.name,
      email: item.email,
      phone: item.phone ? `+234 ${item.phone}` : null,
      guestSince: "2026-01-01",
      relationship: "first-time" as const,
      stayStatus: "no-active-stay" as const,
      visits: 0,
      associatedReservations: 0,
      completedStays: 0,
      lastArrival: null,
      latestArrival: null,
      contactOrigin: "local" as const,
      historyAvailable: true,
      currentStay: null,
      lastDeparture: null,
      reservations: [],
      notes: [],
    }));
  }, [knownGuests, propertyGuests]);

  const term = query.trim().toLowerCase();
  const matches = term
    ? guestsForLookup
        .filter((item) =>
          [item.fullName, item.email ?? "", item.phone ?? ""].some((value) =>
            value.toLowerCase().includes(term),
          ),
        )
        .slice(0, 5)
    : [];

  const pickGuest = (item: (typeof guestsForLookup)[number]) => {
    const phone = item.phone?.replace(/^\+234\s?/, "") ?? "";
    update({
      name: item.fullName,
      email: item.email ?? "",
      phone,
      countryCode: "+234",
      guestId: item.id,
      guestReference: item.reference,
      relationshipLabel: relationshipLabel(item.relationship),
    });
    setQuery("");
    setSearchOpen(false);
  };

  const clearSelectedGuest = () => {
    update({
      guestId: null,
      guestReference: null,
      relationshipLabel: null,
    });
  };

  const selectedExisting = Boolean(guest.guestId && guest.guestReference);

  return (
    <section className="rounded-xl border border-line bg-surface p-5">
      <h2 className="text-lg font-bold text-ink">Guest information</h2>
      <p className="mt-0.5 text-[13px] text-ink-muted">
        Enter the person the property should contact about this stay.
      </p>

      {selectedExisting ? (
        <div className="mt-4 flex flex-wrap items-start justify-between gap-2 rounded-xl border border-brand-100 bg-brand-50 px-3 py-3">
          <p className="text-[13px] leading-5 text-brand-900">
            <span className="font-semibold">Existing guest selected:</span>{" "}
            {guest.name} · {guest.guestReference}
            {guest.relationshipLabel ? ` · ${guest.relationshipLabel}` : ""}
          </p>
          <button
            type="button"
            onClick={clearSelectedGuest}
            className="text-[12px] font-semibold text-brand-700 hover:text-brand-800"
          >
            Change guest
          </button>
        </div>
      ) : (
        <div
          className="relative mt-4"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setSearchOpen(false);
          }}
        >
          <label htmlFor={`${id}-search`} className={labelClasses}>
            Find existing guest
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
              strokeWidth={1.75}
            />
            <input
              id={`${id}-search`}
              type="search"
              autoComplete="off"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
              placeholder="Search by name, email or phone"
              className={cn(fieldClasses, "pl-9")}
            />
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="mt-2 text-[12px] font-semibold text-brand-600 hover:text-brand-700"
          >
            Search guest records
          </button>
          {searchOpen && term ? (
            <div className="absolute inset-x-0 top-full z-20 mt-1 rounded-lg border border-line bg-surface p-1 shadow-lg shadow-ink/5">
              {matches.length ? (
                <ul aria-label="Matching guests">
                  {matches.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => pickGuest(item)}
                        className="flex w-full flex-col items-start rounded-md px-3 py-2 text-left transition-colors hover:bg-canvas focus-visible:bg-canvas focus-visible:outline-none"
                      >
                        <span className="text-[13px] font-semibold text-ink">
                          {item.fullName} · {item.reference}
                        </span>
                        <span className="text-xs text-ink-muted">
                          {item.email ?? "No email"} · {item.phone ?? "No phone"}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-3 py-2 text-[13px] text-ink-muted">
                  No matching guests. Enter their details below.
                </p>
              )}
            </div>
          ) : null}
        </div>
      )}

      <hr className="my-5 border-line" />

      <div>
        <label htmlFor={`${id}-name`} className={labelClasses}>
          Full name <span aria-hidden="true">*</span>
        </label>
        <input
          id={`${id}-name`}
          type="text"
          required
          autoComplete="name"
          value={guest.name}
          onChange={(e) =>
            update({
              name: e.target.value,
              guestId: null,
              guestReference: null,
              relationshipLabel: null,
            })
          }
          placeholder="Enter full name"
          className={fieldClasses}
        />
      </div>

      <div className="mt-4">
        <h3 className="text-[13px] font-semibold text-ink">Contact details</h3>
        <p className="mt-0.5 text-xs text-ink-muted">
          Guest lookup is scoped to {propertyName}.
        </p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${id}-email`} className={labelClasses}>
              Email address
            </label>
            <input
              id={`${id}-email`}
              type="email"
              autoComplete="email"
              value={guest.email}
              onChange={(e) => update({ email: e.target.value })}
              placeholder="Enter email address"
              className={fieldClasses}
            />
          </div>
          <div>
            <label htmlFor={`${id}-phone`} className={labelClasses}>
              Phone number
            </label>
            <div className="flex h-10 overflow-hidden rounded-lg border border-line bg-surface transition-colors focus-within:border-brand-500 hover:border-line-strong">
              <div className="relative shrink-0 border-r border-line">
                <select
                  aria-label="Country code"
                  value={guest.countryCode}
                  onChange={(e) => update({ countryCode: e.target.value })}
                  className="h-full cursor-pointer appearance-none bg-transparent pr-7 pl-3 text-[13px] font-semibold text-ink outline-none"
                >
                  {countryCodes.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 text-ink-muted" />
              </div>
              <input
                id={`${id}-phone`}
                type="text"
                inputMode="tel"
                autoComplete="tel-national"
                value={guest.phone}
                onChange={(e) => update({ phone: e.target.value })}
                placeholder="Enter phone number"
                className="w-full min-w-0 bg-transparent px-3 text-[13px] text-ink outline-none placeholder:text-ink-placeholder"
              />
            </div>
          </div>
        </div>
      </div>

      {!selectedExisting ? (
        <div className="mt-4 rounded-lg border border-brand-100 bg-brand-50 px-3 py-2.5 text-[12px] leading-5 text-brand-800">
          New guest record · A guest profile will be created only when this
          reservation is successfully confirmed.
        </div>
      ) : null}

      <label className="mt-4 flex w-fit cursor-pointer items-center gap-2.5 text-[13px] font-semibold text-ink">
        <Checkbox
          checked={guest.confirmedOutside}
          onChange={(e) => update({ confirmedOutside: e.target.checked })}
        />
        This booking was already confirmed outside StayCity
      </label>

      {modalOpen ? (
        <SelectGuestModal
          guests={guestsForLookup}
          propertyName={propertyName}
          initialQuery={query}
          onClose={() => setModalOpen(false)}
          onSelect={pickGuest}
          onContinueAsNew={() => {
            clearSelectedGuest();
            setQuery("");
          }}
        />
      ) : null}
    </section>
  );
}
