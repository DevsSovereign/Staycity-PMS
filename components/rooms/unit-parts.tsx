"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { Offer, OfferKind, SpaceCondition } from "@/lib/api/inventory";
import { conditionLabel } from "@/lib/rooms/inventory";
import { cn } from "@/lib/utils/cn";
import { primaryButton } from "./room-parts";
import { Pill, type PillTone } from "./type-parts";

export function unitHrefs(propertyId: string) {
  const rooms = `/properties/${propertyId}/rooms`;
  return {
    property: `/properties/${propertyId}`,
    rooms,
    offers: `${rooms}/types`,
    add: `${rooms}/types/new`,
    offer: (id: string) => `${rooms}/types/${id}`,
    edit: (id: string) => `${rooms}/types/${id}/edit`,
    register: (id: string) => `${rooms}/types/${id}/register`,
    physical: `${rooms}/physical`,
    unit: (id: string) => `${rooms}/physical/${encodeURIComponent(id)}`,
    calendar: `${rooms}/calendar`,
    night: (offerId: string, night: string, channel: string) =>
      `${rooms}/calendar/${offerId}/${night}?channel=${channel}`,
    blocks: `${rooms}/blocks`,
    rates: `${rooms}/rates`,
    promotions: `${rooms}/promotions`,
    restrictions: `${rooms}/restrictions`,
    housekeeping: `/properties/${propertyId}/housekeeping`,
    maintenance: `/properties/${propertyId}/maintenance/issues`,
    reservations: `/properties/${propertyId}/reservations`,
  };
}

export type OfferWords = { one: string; many: string; lower: string };

export const offerWords: Record<OfferKind, OfferWords> = {
  SHORTLET_UNIT: {
    one: "Unit offer",
    many: "Unit offers",
    lower: "unit offer",
  },
  IDENTICAL_UNIT_POOL: {
    one: "Unit type",
    many: "Unit types",
    lower: "unit type",
  },
  HOTEL_ROOM_TYPE: { one: "Room type", many: "Room types", lower: "room type" },
};

export function isPoolOffers(offers: Pick<Offer, "kind">[]) {
  return (
    offers.length > 0 &&
    offers.every((offer) => offer.kind === "IDENTICAL_UNIT_POOL")
  );
}

export function wordsFor(offers: Pick<Offer, "kind">[]) {
  return offerWords[
    isPoolOffers(offers) ? "IDENTICAL_UNIT_POOL" : "SHORTLET_UNIT"
  ];
}

const conditionTones: Record<SpaceCondition, PillTone> = {
  READY: "green",
  CLEAN: "blue",
  DIRTY: "amber",
  NOT_ASSESSED: "gray",
};

export function ConditionPill({
  state,
  label,
}: {
  state: SpaceCondition;
  label?: string | null;
}) {
  return (
    <Pill tone={conditionTones[state] ?? "gray"}>
      {conditionLabel(state, label)}
    </Pill>
  );
}

export function InfoBox({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg bg-canvas px-3 py-2.5">
      <Icon
        className="mt-0.5 size-4 shrink-0 text-ink-muted"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <div className="min-w-0">
        <p className="text-[11px] text-ink-muted">{label}</p>
        <p className="mt-0.5 text-[13px] font-semibold text-ink">{value}</p>
      </div>
    </div>
  );
}

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <header className="mt-2 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-heading font-bold text-ink">{title}</h1>
        <p className="mt-1 text-sm text-ink-muted">{description}</p>
      </div>
      {action}
    </header>
  );
}

export function UnitNotFound({
  propertyId,
  title,
  description,
}: {
  propertyId: string;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <p className="text-xl font-bold text-ink">{title}</p>
      <p className="mt-1 text-sm text-ink-muted">{description}</p>
      <Link
        href={unitHrefs(propertyId).rooms}
        className={cn(primaryButton, "mt-5 h-10 px-4 text-[13px]")}
      >
        Back to Rooms &amp; Inventory
      </Link>
    </div>
  );
}

export const plural = (count: number, word: string, many = `${word}s`) =>
  `${count} ${count === 1 ? word : many}`;
