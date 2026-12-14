"use client";

import { useMemo, useState } from "react";
import { Modal, ModalButton } from "@/components/ui/modal";
import {
  formatGuestDate,
  relationshipLabel,
  type PropertyGuest,
} from "@/lib/data/guests";
import { cn } from "@/lib/utils/cn";

function maskEmail(email: string | null) {
  if (!email) return "No email";
  const [local, domain] = email.split("@");
  if (!domain) return email;
  const visible = local.slice(0, 1);
  return `${visible}***@${domain}`;
}

function maskPhone(phone: string | null) {
  if (!phone) return "No phone";
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return phone;
  return `${phone.slice(0, 5)} **** ${digits.slice(-4)}`;
}

export function SelectGuestModal({
  guests,
  propertyName,
  initialQuery = "",
  onClose,
  onSelect,
  onContinueAsNew,
}: {
  guests: PropertyGuest[];
  propertyName: string;
  initialQuery?: string;
  onClose: () => void;
  onSelect: (guest: PropertyGuest) => void;
  onContinueAsNew?: () => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const matches = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return [];
    return guests.filter((guest) =>
      [
        guest.fullName,
        guest.reference,
        guest.email ?? "",
        guest.phone ?? "",
      ].some((value) => value.toLowerCase().includes(term)),
    );
  }, [guests, query]);

  const ambiguous =
    matches.length > 1 &&
    new Set(matches.map((guest) => guest.fullName.toLowerCase())).size === 1;

  const selected = matches.find((guest) => guest.id === selectedId) ?? null;

  return (
    <Modal
      onClose={onClose}
      title="Select existing guest"
      description={
        ambiguous
          ? "Two similar names were found. Review the details before choosing."
          : "Search guest records belonging to this property"
      }
      size="md"
    >
      <div className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-semibold text-ink">
            Search guest
          </span>
          <input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSelectedId(null);
            }}
            placeholder="Search by name, email or phone"
            className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none placeholder:text-ink-placeholder focus:border-brand-500"
          />
        </label>

        {query.trim() ? (
          <p className="text-[12px] text-ink-muted">
            {matches.length} matching guest{matches.length === 1 ? "" : "s"}
          </p>
        ) : (
          <p className="text-[12px] text-ink-muted">
            Lookup is scoped to {propertyName}.
          </p>
        )}

        <div className="max-h-[240px] space-y-2 overflow-y-auto">
          {matches.map((guest) => {
            const active = selectedId === guest.id;
            return (
              <label
                key={guest.id}
                className={cn(
                  "flex cursor-pointer gap-3 rounded-xl border px-3 py-3 transition-colors",
                  active
                    ? "border-brand-300 bg-brand-50"
                    : "border-line hover:border-line-strong",
                )}
              >
                <input
                  type="radio"
                  name="selected-guest"
                  checked={active}
                  onChange={() => setSelectedId(guest.id)}
                  className="mt-1"
                />
                <span className="min-w-0">
                  <span className="block text-[13px] font-semibold text-ink">
                    {guest.fullName} · {guest.reference}
                  </span>
                  <span className="mt-0.5 block text-[12px] text-ink-muted">
                    {maskEmail(guest.email)} · {maskPhone(guest.phone)}
                  </span>
                  <span className="mt-0.5 block text-[12px] text-ink-muted">
                    {guest.visits} actual visit{guest.visits === 1 ? "" : "s"}
                    {guest.lastArrival
                      ? ` · Latest arrival ${formatGuestDate(guest.lastArrival)}`
                      : " · Upcoming booking"}
                    {" · "}
                    {relationshipLabel(guest.relationship)}
                  </span>
                </span>
              </label>
            );
          })}
        </div>

        {matches.length === 1 ? (
          <div className="rounded-lg border border-brand-100 bg-brand-50 px-3 py-2.5 text-[12px] leading-5 text-brand-800">
            Confirm identity before using a record. Select only the existing
            guest you can identify. Contact details may be shared between
            people.
          </div>
        ) : null}

        {ambiguous ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-[12px] leading-5 text-amber-900">
            Similar details do not prove identity. If not certain, continue with
            a new guest using the existing reservation form. Do not combine
            records.
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2">
          {ambiguous || matches.length > 1 ? (
            <button
              type="button"
              onClick={() => {
                onContinueAsNew?.();
                onClose();
              }}
              className="text-[13px] font-semibold text-brand-600 hover:text-brand-700"
            >
              Continue as new guest
            </button>
          ) : (
            <ModalButton tone="secondary" onClick={onClose}>
              Cancel
            </ModalButton>
          )}
          <ModalButton
            disabled={!selected}
            onClick={() => {
              if (!selected) return;
              onSelect(selected);
              onClose();
            }}
          >
            Use selected guest
          </ModalButton>
        </div>
      </div>
    </Modal>
  );
}
