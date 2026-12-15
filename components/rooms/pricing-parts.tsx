"use client";

import { useMemo, type ReactNode } from "react";
import Link from "next/link";
import {
  recordStatusLabels,
  recordStatusTones,
  type RecordStatus,
} from "@/lib/data/pricing-records";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import { useAllRooms, useToday } from "@/lib/rooms/registration-store";
import { usePricing } from "@/lib/rooms/pricing-store";
import { useRoomTypeList } from "@/lib/rooms/room-type-store";
import { cn } from "@/lib/utils/cn";
import { PageSpinner } from "../ui/page-spinner";
import {
  Breadcrumb,
  Pill,
  SummaryRows,
  cardClasses,
  linkClasses,
} from "./type-parts";

export function RecordPill({ status }: { status: RecordStatus }) {
  return (
    <Pill tone={recordStatusTones[status]}>{recordStatusLabels[status]}</Pill>
  );
}

export function TableHead({
  columns,
  alignLast = false,
}: {
  columns: string[];
  alignLast?: boolean;
}) {
  return (
    <thead>
      <tr className="bg-canvas text-xs text-ink-muted">
        {columns.map((column, index) => (
          <th
            key={column}
            scope="col"
            className={cn(
              "px-3 py-2.5 font-semibold",
              index === 0 && "rounded-l-lg",
              index === columns.length - 1 && "rounded-r-lg",
              alignLast && index === columns.length - 1 && "text-right",
            )}
          >
            {column}
          </th>
        ))}
      </tr>
    </thead>
  );
}

export const cellClasses = "px-3 py-3.5";

export function PricingFrame({
  crumbs,
  title,
  description,
  action,
  children,
}: {
  crumbs: { label: string; href?: string }[];
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb separator="slash" items={crumbs} />
      <header className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-heading font-bold text-ink">{title}</h1>
          <p className="mt-1 text-sm text-ink-muted">{description}</p>
        </div>
        {action}
      </header>
      {children}
    </div>
  );
}

export function DetailsCard({
  title,
  rows,
  className,
}: {
  title: string;
  rows: { label: string; value: ReactNode }[];
  className?: string;
}) {
  return (
    <section className={cn(cardClasses, className)}>
      <h2 className="text-lg font-bold text-ink">{title}</h2>
      <SummaryRows rows={rows} className="mt-2" />
    </section>
  );
}

export function NotFound({
  title,
  text,
  href,
  label,
}: {
  title: string;
  text: string;
  href: string;
  label: string;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <p className="text-xl font-bold text-ink">{title}</p>
      <p className="mt-1 text-sm text-ink-muted">{text}</p>
      <Link href={href} className={cn(linkClasses, "mt-4")}>
        {label}
      </Link>
    </div>
  );
}

export function useTypeContext(
  propertyId: string,
  roomTypes: ApprovedRoomType[],
  roomTypeId: string,
) {
  const today = useToday();
  const typeList = useRoomTypeList(propertyId, roomTypes);
  const rooms = useAllRooms(propertyId);
  const pricing = usePricing(propertyId);
  const type = typeList.find((item) => item.id === roomTypeId);
  const records = useMemo(
    () => ({
      standards: pricing.standards.filter(
        (item) => item.roomTypeId === roomTypeId,
      ),
      specials: pricing.specials.filter(
        (item) => item.roomTypeId === roomTypeId,
      ),
      minimums: pricing.minimums.filter(
        (item) => item.roomTypeId === roomTypeId,
      ),
      overrides: pricing.overrides.filter(
        (item) => item.roomTypeId === roomTypeId,
      ),
    }),
    [pricing, roomTypeId],
  );
  const registered = rooms.filter(
    (room) => room.roomTypeId === roomTypeId && !room.retired,
  ).length;
  return { today, typeList, type, records, registered };
}

export function pricingHrefs(propertyId: string, roomTypeId: string) {
  const rooms = `/properties/${propertyId}/rooms`;
  const rates = `${rooms}/rates`;
  const type = `${rates}/${roomTypeId}`;
  return {
    rooms,
    rates,
    type,
    history: `${type}/history`,
    standard: (version: number) => `${type}/standard/v${version}`,
    special: (reference: string) => `${type}/specials/${reference}`,
    override: (reference: string) => `${type}/minimum-stay/${reference}`,
    overlaps: `${type}/minimum-stay/overlaps`,
    restrictions: `${rooms}/restrictions`,
  };
}

export function TypeLoader({
  propertyId,
  ready,
  found,
  children,
}: {
  propertyId: string;
  ready: boolean;
  found: boolean;
  children: ReactNode;
}) {
  if (!ready) return <PageSpinner />;
  if (!found)
    return (
      <NotFound
        title="Room type not found"
        text="This room type isn't approved for this property."
        href={`/properties/${propertyId}/rooms/rates`}
        label="Back to Rates & restrictions"
      />
    );
  return <>{children}</>;
}
