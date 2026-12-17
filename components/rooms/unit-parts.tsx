"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { HousekeepingState } from "@/lib/data/room-registration";
import {
  modelOptions,
  type InventoryModel,
  type UnitData,
  type UnitModel,
} from "@/lib/data/unit-records";
import { useToday } from "@/lib/rooms/registration-store";
import {
  setInventoryModel,
  useInventoryModel,
  useUnitData,
} from "@/lib/rooms/unit-store";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";
import { primaryButton } from "./room-parts";
import { Pill, type PillTone } from "./type-parts";

export type SetupPreview = {
  complete: boolean;
  onSetup: () => void;
  onComplete: () => void;
};

const option = (active: boolean) =>
  cn(
    "h-8 rounded-full px-3.5 text-xs font-semibold whitespace-nowrap transition-colors",
    active
      ? "bg-brand-500 text-white"
      : "text-ink-muted hover:bg-canvas hover:text-ink",
    focusRing,
  );

const recordPath = /^(.*\/rooms)\/(types|physical|calendar)\/[^/]+/;

export function PreviewBar({ setup }: { setup?: SetupPreview }) {
  const model = useInventoryModel();
  const pathname = usePathname();
  const router = useRouter();
  const choose = (next: InventoryModel) => {
    if (next === model) return;
    setInventoryModel(next);
    const match = recordPath.exec(pathname);
    if (match && !pathname.endsWith("/types/new")) router.push(match[1]);
  };
  return (
    <div className="fixed right-5 bottom-5 z-30 flex flex-wrap items-center justify-end gap-1 rounded-3xl border border-line bg-surface p-1 shadow-lg shadow-ink/10">
      <span className="px-2.5 text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
        Preview
      </span>
      <div
        role="group"
        aria-label="Property type preview"
        className="flex items-center gap-1"
      >
        {modelOptions.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={model === item.value}
            onClick={() => choose(item.value)}
            className={option(model === item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {setup ? (
        <>
          <span aria-hidden="true" className="mx-1 h-5 w-px bg-line" />
          <div
            role="group"
            aria-label="Rooms setup preview"
            className="flex items-center gap-1"
          >
            <button
              type="button"
              aria-pressed={!setup.complete}
              onClick={() => !setup.complete || setup.onSetup()}
              className={option(!setup.complete)}
            >
              Initial setup
            </button>
            <button
              type="button"
              aria-pressed={setup.complete}
              onClick={() => setup.complete || setup.onComplete()}
              className={option(setup.complete)}
            >
              Completed setup
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}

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

export const offerWords: Record<
  UnitModel,
  { one: string; many: string; lower: string }
> = {
  distinct: { one: "Unit offer", many: "Unit offers", lower: "unit offer" },
  pool: { one: "Unit type", many: "Unit types", lower: "unit type" },
};

export function useUnitContext(model: UnitModel) {
  const today = useToday();
  const data = useUnitData(model);
  return today && data ? { today, data } : null;
}

export type UnitContext = { today: string; data: UnitData };

export const conditionLabels: Record<HousekeepingState, string> = {
  ready: "Ready",
  clean: "Clean",
  dirty: "Dirty",
  "not-assessed": "Not assessed",
};

const conditionTones: Record<HousekeepingState, PillTone> = {
  ready: "green",
  clean: "blue",
  dirty: "amber",
  "not-assessed": "gray",
};

export function ConditionPill({ state }: { state: HousekeepingState }) {
  return <Pill tone={conditionTones[state]}>{conditionLabels[state]}</Pill>;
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
