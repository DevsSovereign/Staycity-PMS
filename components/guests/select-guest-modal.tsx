"use client";

import { useDeferredValue, useState } from "react";
import { LoaderCircle } from "lucide-react";
import {
  formatGuestDate,
  relationshipLabel,
} from "@/components/guests/guests-ui";
import { useGuestLookup } from "@/components/guests/use-guests";
import { FormAlert } from "@/components/ui/form-alert";
import { Modal, ModalButton } from "@/components/ui/modal";
import type { GuestCandidate } from "@/lib/api/guests";
import { cn } from "@/lib/utils/cn";

function candidateMeta(guest: GuestCandidate) {
  return [
    guest.visits !== null
      ? `${guest.visits} actual visit${guest.visits === 1 ? "" : "s"}`
      : null,
    guest.lastArrival
      ? `Latest arrival ${formatGuestDate(guest.lastArrival)}`
      : null,
    relationshipLabel(guest.relationship) || null,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function useGuestCandidates(initialQuery = "", excludeId?: string) {
  const [query, setQuery] = useState(initialQuery);
  const term = useDeferredValue(query.trim());
  const lookup = useGuestLookup(term);
  const searching = term.length >= 2;
  const matches = searching
    ? (lookup.data ?? []).filter((guest) => guest.id !== excludeId)
    : [];
  return { query, setQuery, lookup, searching, matches };
}

export function GuestCandidateList({
  search,
  selectedId,
  onSelect,
  scopeLabel,
}: {
  search: ReturnType<typeof useGuestCandidates>;
  selectedId: string | null;
  onSelect: (guest: GuestCandidate) => void;
  scopeLabel?: string;
}) {
  const { query, setQuery, lookup, searching, matches } = search;

  return (
    <div className="space-y-4">
      <label className="block">
        <span className="mb-1.5 block text-[13px] font-semibold text-ink">
          Search guest
        </span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by name, email or phone"
          className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none placeholder:text-ink-placeholder focus:border-brand-500"
        />
      </label>

      {searching && lookup.isError ? (
        <FormAlert error={lookup.error} />
      ) : searching && lookup.isPending ? (
        <div className="flex justify-center py-4">
          <LoaderCircle
            className="size-5 animate-spin text-brand-500"
            aria-label="Loading"
          />
        </div>
      ) : searching ? (
        <p className="text-[12px] text-ink-muted">
          {matches.length} matching guest{matches.length === 1 ? "" : "s"}
        </p>
      ) : scopeLabel ? (
        <p className="text-[12px] text-ink-muted">{scopeLabel}</p>
      ) : null}

      {matches.length > 0 ? (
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
                  onChange={() => onSelect(guest)}
                  className="mt-1"
                />
                <span className="min-w-0">
                  <span className="block text-[13px] font-semibold text-ink">
                    {[guest.fullName, guest.reference]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  <span className="mt-0.5 block text-[12px] text-ink-muted">
                    {guest.email ?? "No email"} · {guest.phone ?? "No phone"}
                  </span>
                  {candidateMeta(guest) ? (
                    <span className="mt-0.5 block text-[12px] text-ink-muted">
                      {candidateMeta(guest)}
                    </span>
                  ) : null}
                </span>
              </label>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export function SelectGuestModal({
  propertyName,
  initialQuery = "",
  onClose,
  onSelect,
  onContinueAsNew,
}: {
  propertyName: string;
  initialQuery?: string;
  onClose: () => void;
  onSelect: (guest: GuestCandidate) => void;
  onContinueAsNew?: () => void;
}) {
  const search = useGuestCandidates(initialQuery);
  const matches = search.matches;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = matches.find((guest) => guest.id === selectedId) ?? null;

  const ambiguous =
    matches.length > 1 &&
    new Set(matches.map((guest) => guest.fullName.toLowerCase())).size === 1;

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
        <GuestCandidateList
          search={search}
          selectedId={selectedId}
          onSelect={(guest) => setSelectedId(guest.id)}
          scopeLabel={`Lookup is scoped to ${propertyName}.`}
        />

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
          {matches.length > 1 ? (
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
