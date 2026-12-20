"use client";

import { useId, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { LoaderCircle, Search } from "lucide-react";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { errorMessage } from "@/lib/api/errors";
import {
  guestKeys,
  guestsApi,
  type GuestCandidate,
  type GuestLookup,
} from "@/lib/api/guests";
import { humanize } from "@/lib/api/labels";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { cn } from "@/lib/utils/cn";
import { splitPhone } from "../format";

export type LeadGuest = {
  name: string;
  countryCode: string;
  phone: string;
  email: string;
  guestId?: string | null;
  guestReference?: string | null;
  relationshipLabel?: string | null;
};

export const emptyGuest: LeadGuest = {
  name: "",
  countryCode: "",
  phone: "",
  email: "",
  guestId: null,
  guestReference: null,
  relationshipLabel: null,
};

function lookupBody(term: string): GuestLookup {
  if (term.includes("@")) return { email: term };
  if (/^\+?[\d\s()-]+$/.test(term)) return { phone: term.replace(/\s/g, "") };
  return { fullName: term };
}

const labelClasses = "mb-1.5 block text-[13px] font-semibold text-ink";

const fieldClasses =
  "h-10 w-full rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-placeholder hover:border-line-strong focus:border-brand-500";

type GuestStepProps = {
  guest: LeadGuest;
  onChange: (guest: LeadGuest) => void;
};

export function GuestStep({ guest, onChange }: GuestStepProps) {
  const id = useId();
  const { propertyId, property } = useWorkspace();
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const term = useDebouncedValue(query.trim(), 300);
  const body = lookupBody(term);

  const lookup = useQuery({
    queryKey: guestKeys.lookup(propertyId, body),
    queryFn: () => guestsApi.lookup(propertyId, body),
    enabled: term.length >= 2,
    retry: false,
  });

  const update = (patch: Partial<LeadGuest>) =>
    onChange({ ...guest, ...patch });

  const matches = (lookup.data ?? []).slice(0, 5);

  const pickGuest = (item: GuestCandidate) => {
    update({
      name: item.fullName,
      email: item.email ?? "",
      ...splitPhone(item.phone),
      guestId: item.id,
      guestReference: item.reference,
      relationshipLabel: item.relationship ? humanize(item.relationship) : null,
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

  const selectedExisting = Boolean(guest.guestId);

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
            {[guest.name, guest.guestReference, guest.relationshipLabel]
              .filter(Boolean)
              .join(" · ")}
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
            if (!e.currentTarget.contains(e.relatedTarget))
              setSearchOpen(false);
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
          {searchOpen && term.length >= 2 ? (
            <div className="absolute inset-x-0 top-full z-20 mt-1 rounded-lg border border-line bg-surface p-1 shadow-lg shadow-ink/5">
              {lookup.isPending ? (
                <div className="flex justify-center px-3 py-2">
                  <LoaderCircle
                    className="size-4 animate-spin text-brand-500"
                    aria-label="Loading"
                  />
                </div>
              ) : lookup.isError ? (
                <p role="alert" className="px-3 py-2 text-[13px] text-danger">
                  {errorMessage(lookup.error)}
                </p>
              ) : matches.length ? (
                <ul aria-label="Matching guests">
                  {matches.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => pickGuest(item)}
                        className="flex w-full flex-col items-start rounded-md px-3 py-2 text-left transition-colors hover:bg-canvas focus-visible:bg-canvas focus-visible:outline-none"
                      >
                        <span className="text-[13px] font-semibold text-ink">
                          {[item.fullName, item.reference]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                        <span className="text-xs text-ink-muted">
                          {item.email ?? "No email"} ·{" "}
                          {item.phone ?? "No phone"}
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
          Guest lookup is scoped to {property.name}.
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
              <input
                aria-label="Country code"
                type="text"
                autoComplete="tel-country-code"
                value={guest.countryCode}
                onChange={(e) => update({ countryCode: e.target.value })}
                placeholder="+234"
                className="w-16 shrink-0 border-r border-line bg-transparent px-3 text-[13px] font-semibold text-ink outline-none placeholder:text-ink-placeholder"
              />
              <input
                id={`${id}-phone`}
                type="number"
                inputMode="tel"
                autoComplete="tel-national"
                value={guest.phone}
                onChange={(e) => update({ phone: e.target.value })}
                placeholder="Enter phone number"
                className="w-full min-w-0 [appearance:textfield] bg-transparent px-3 text-[13px] text-ink outline-none placeholder:text-ink-placeholder [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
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
    </section>
  );
}
