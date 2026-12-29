"use client";

import {
  ArrowRight,
  BedDouble,
  Check,
  ChevronRight,
  UserRound,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { Paged } from "@/components/ui/paged";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import type {
  InventoryOverview,
  Offer,
  SellingState,
  Space,
} from "@/lib/api/inventory";
import {
  offerName,
  overviewCounts,
  overviewOfferCounts,
  overviewTotal,
  spaceConditionLabel,
  useAllSpaces,
  useInventoryOverview,
  useOffers,
  type DispositionCounts,
} from "@/lib/rooms/inventory";
import { compareRoomNames } from "@/lib/rooms/format";
import { cn } from "@/lib/utils/cn";
import { LoadError } from "../ui/load-error";
import { PageSpinner } from "../ui/page-spinner";
import { focusRing } from "../maintenance/maintenance-parts";
import {
  Breadcrumb,
  Pill,
  cardClasses,
  linkClasses,
  smallOutlineButton,
  type PillTone,
} from "./type-parts";
import { PageHeader, PageShell, unitHrefs, wordsFor } from "./unit-parts";

export type UnitDisposition = "occupied" | "ready" | "not-ready" | "blocked";

export const dispositionOrder: UnitDisposition[] = [
  "occupied",
  "ready",
  "not-ready",
  "blocked",
];

export const dispositionLabels: Record<UnitDisposition, string> = {
  occupied: "Occupied",
  ready: "Vacant · Ready",
  "not-ready": "Vacant · Not ready",
  blocked: "Vacant · Blocked",
};

export const dispositionColors: Record<UnitDisposition, string> = {
  occupied: "#2a78d6",
  ready: "#1fa855",
  "not-ready": "#e8a317",
  blocked: "#d64545",
};

const stateOf: Record<UnitDisposition, SellingState> = {
  occupied: "OCCUPIED",
  ready: "VACANT_READY",
  "not-ready": "VACANT_NOT_READY",
  blocked: "VACANT_BLOCKED",
};

export function dispositionOf(space: Pick<Space, "sellingState">) {
  return (
    dispositionOrder.find((key) => stateOf[key] === space.sellingState) ?? null
  );
}

function toUnitCounts(counts: DispositionCounts) {
  return {
    occupied: counts.occupied,
    ready: counts.ready,
    "not-ready": counts.notReady,
    blocked: counts.blocked,
  } satisfies Record<UnitDisposition, number>;
}

export function UnitStat({
  icon: Icon,
  label,
  value,
  hint,
  circled,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  hint: string;
  circled?: boolean;
}) {
  return (
    <div className="rounded-xl border border-line bg-surface p-3.5 sm:p-4">
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-full text-ink",
            circled && "bg-brand-50",
          )}
        >
          <Icon
            className={circled ? "size-5" : "size-7"}
            strokeWidth={1.5}
            aria-hidden="true"
          />
        </span>
        <div className="min-w-0">
          <dt className="text-[13px] font-semibold text-ink">{label}</dt>
          <dd className="mt-1 text-2xl leading-none font-bold text-ink">
            {value}
          </dd>
        </div>
      </div>
      <dd className="mt-3 text-xs text-ink-muted">{hint}</dd>
    </div>
  );
}

function OccupancyRing({ percent }: { percent: number }) {
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  return (
    <span className="relative flex size-[60px] shrink-0 items-center justify-center">
      <svg viewBox="0 0 60 60" className="absolute inset-0 -rotate-90">
        <circle
          cx="30"
          cy="30"
          r={radius}
          fill="none"
          strokeWidth="6"
          className="stroke-brand-50"
        />
        {percent > 0 ? (
          <circle
            cx="30"
            cy="30"
            r={radius}
            fill="none"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - percent / 100)}
            className="stroke-brand-500"
          />
        ) : null}
      </svg>
      <span className="text-sm font-bold text-ink">{percent}%</span>
    </span>
  );
}

function StatusBar({
  counts,
  total,
}: {
  counts: Record<UnitDisposition, number>;
  total: number;
}) {
  return (
    <>
      <div
        role="img"
        aria-label={dispositionOrder
          .map((key) => `${dispositionLabels[key]} ${counts[key]}`)
          .join(", ")}
        className="mt-4 flex h-2.5 w-full gap-[2px]"
      >
        {total === 0 ? (
          <span className="h-full w-full rounded-full bg-[#f2f4f7]" />
        ) : (
          dispositionOrder
            .filter((key) => counts[key] > 0)
            .map((key) => (
              <span
                key={key}
                className="h-full first:rounded-l-full last:rounded-r-full"
                style={{
                  width: `${(counts[key] / total) * 100}%`,
                  backgroundColor: dispositionColors[key],
                }}
              />
            ))
        )}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-8 gap-y-2">
        {dispositionOrder.map((key) => (
          <li
            key={key}
            className="flex items-center justify-between gap-2 text-xs"
          >
            <span className="flex items-center gap-1.5 text-ink-muted">
              <span
                aria-hidden="true"
                className="h-2.5 w-1 rounded-full"
                style={{ backgroundColor: dispositionColors[key] }}
              />
              {dispositionLabels[key]}
            </span>
            <span className="font-semibold text-ink">{counts[key]}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

type AttentionItem = {
  key: string;
  unit: string;
  label: string;
  tone: PillTone;
  href: string | null;
  action: string;
};

const conditionTones: Record<string, PillTone> = {
  DIRTY: "amber",
  CLEAN: "blue",
  NOT_ASSESSED: "gray",
};

function attentionItems(
  propertyId: string,
  spaces: Space[],
  canViewHousekeeping: boolean,
): AttentionItem[] {
  const hrefs = unitHrefs(propertyId);
  return [...spaces]
    .sort((a, b) => compareRoomNames(a.identifier, b.identifier))
    .flatMap((space): AttentionItem[] => {
      const disposition = dispositionOf(space);
      if (disposition === "blocked")
        return [
          {
            key: `${space.id}-block`,
            unit: space.identifier,
            label: space.currentBlock?.reason || "Blocked",
            tone: "red",
            href: hrefs.blocks,
            action: "View block",
          },
        ];
      if (disposition === "not-ready")
        return [
          {
            key: `${space.id}-condition`,
            unit: space.identifier,
            label:
              space.condition === "CLEAN"
                ? "Inspection"
                : spaceConditionLabel(space),
            tone: conditionTones[space.condition] ?? "gray",
            href: canViewHousekeeping ? hrefs.housekeeping : null,
            action: "View housekeeping",
          },
        ];
      return [];
    });
}

export function UnitsOverview({ propertyId }: { propertyId: string }) {
  const overview = useInventoryOverview();
  const offers = useOffers();
  const spaces = useAllSpaces();
  const failed = overview.error ?? offers.error ?? spaces.error;
  if (failed)
    return (
      <LoadError
        error={failed}
        onRetry={() => {
          if (overview.error) overview.refetch();
          if (offers.error) offers.refetch();
          if (spaces.error) spaces.refetch();
        }}
        retrying={overview.isFetching || offers.isFetching || spaces.isFetching}
      />
    );
  if (!overview.data || !offers.data || !spaces.data) return <PageSpinner />;
  return (
    <OverviewView
      propertyId={propertyId}
      overview={overview.data}
      offers={offers.data}
      spaces={spaces.data}
    />
  );
}

function OverviewView({
  propertyId,
  overview,
  offers,
  spaces,
}: {
  propertyId: string;
  overview: InventoryOverview;
  offers: Offer[];
  spaces: Space[];
}) {
  const { property, can } = useWorkspace();
  const hrefs = unitHrefs(propertyId);
  const words = wordsFor(offers);
  const pool = words.one === "Unit type";
  const counts = toUnitCounts(overviewCounts(overview));
  const total = overviewTotal(overview);
  const percent = total ? Math.round((counts.occupied / total) * 100) : 0;
  const attention = attentionItems(
    propertyId,
    spaces,
    can("housekeeping.read"),
  );
  const byOffer = overview.offers ?? [];
  const nameOf = (offerId: string, fallback: string) => {
    const match = offers.find((offer) => offer.id === offerId);
    return match ? offerName(match) : fallback;
  };
  const tiles = [
    { label: words.many, href: hrefs.offers },
    { label: "Physical units", href: hrefs.physical },
    { label: "Availability calendar", href: hrefs.calendar },
    { label: "Units status & blocks", href: hrefs.blocks },
    { label: "Rates & restrictions", href: hrefs.rates },
    { label: "Promotions & discounts", href: hrefs.promotions },
  ];
  return (
    <PageShell>
      <Breadcrumb items={[{ label: "Rooms & Inventory" }]} />
      <PageHeader
        title="Units overview"
        description="See current inventory, occupancy and room condition across the property."
        action={
          <Link href={hrefs.calendar} className={smallOutlineButton}>
            View calendar
          </Link>
        }
      />

      <dl className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <UnitStat
          icon={BedDouble}
          label="Registered units"
          value={total}
          hint="Current registered units"
        />
        <UnitStat
          icon={UserRound}
          label="Occupied units"
          value={counts.occupied}
          hint="Checked-in stays"
        />
        <UnitStat
          icon={Check}
          circled
          label="Ready for assignment"
          value={counts.ready}
          hint="Vacant, Ready and unblocked"
        />
        <UnitStat
          icon={Wrench}
          label="Blocked units"
          value={counts.blocked}
          hint="Current physical blocks"
        />
      </dl>

      <section
        className={cn(
          cardClasses,
          "mt-4 grid items-start gap-5 lg:grid-cols-2",
        )}
      >
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-ink">
              Units status overview
            </h2>
            <Link href={hrefs.physical} className={linkClasses}>
              View physical units
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <OccupancyRing percent={percent} />
            <div>
              <p className="text-[13px] font-bold text-ink">
                {counts.occupied} of {total} occupied
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">Current occupancy</p>
            </div>
          </div>
          <StatusBar counts={counts} total={total} />
        </div>
        <div className="flex flex-col rounded-lg border border-brand-500/10 bg-[#f4f7fb] px-4 py-3.5">
          <p className="text-[13px] font-bold text-ink">
            Availability depends on dates
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {!pool
              ? "Guests reserve the exact unit. The booking retains that unit's identity. Use the calendar to check availability across the entire stay."
              : "Guests reserve a quantity from this pool. Check capacity across the entire stay. At check-in, allocate a compatible Ready unit."}
          </p>
          <Link
            href={hrefs.calendar}
            className={cn(linkClasses, "mt-4 self-end")}
          >
            View availability calendar
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <section className={cardClasses}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-ink">Accommodation offers</h2>
            <Link href={hrefs.offers} className={smallOutlineButton}>
              View {words.many.toLowerCase()}
            </Link>
          </div>
          <Paged rows={byOffer}>
            {(pageRows) => (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[480px] text-left text-[13px]">
                  <thead>
                    <tr className="bg-canvas text-xs text-ink-muted">
                      {[
                        "Type",
                        "Registered",
                        "Occupied",
                        "Ready",
                        "Not Ready",
                        "Blocked",
                      ].map((column, index, all) => (
                        <th
                          key={column}
                          scope="col"
                          className={cn(
                            "px-3 py-2.5 font-semibold",
                            index === 0 && "rounded-l-lg",
                            index === all.length - 1 && "rounded-r-lg",
                          )}
                        >
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows.map((row) => {
                      const offerCounts = toUnitCounts(
                        overviewOfferCounts(row, spaces),
                      );
                      return (
                        <tr
                          key={row.offerId}
                          className="border-b border-line last:border-b-0"
                        >
                          <td className="px-3 py-3">
                            <Link
                              href={hrefs.offer(row.offerId)}
                              className={cn(
                                "rounded font-semibold text-brand-600 hover:text-brand-700",
                                focusRing,
                              )}
                            >
                              {nameOf(row.offerId, row.name)}
                            </Link>
                          </td>
                          <td className="px-3 py-3 text-ink">
                            {row.registered}
                          </td>
                          <td className="px-3 py-3 text-ink">
                            {offerCounts.occupied}
                          </td>
                          <td className="px-3 py-3 text-ink">
                            {offerCounts.ready}
                          </td>
                          <td className="px-3 py-3 text-ink">
                            {offerCounts["not-ready"]}
                          </td>
                          <td className="px-3 py-3 text-ink">
                            {offerCounts.blocked}
                          </td>
                        </tr>
                      );
                    })}
                    {byOffer.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-3 py-8 text-center text-xs text-ink-muted"
                        >
                          No {words.many.toLowerCase()} are set up at{" "}
                          {property.name} yet.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            )}
          </Paged>
        </section>

        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">
            Units needing attention
          </h2>
          <Paged rows={attention}>
            {(pageRows) => (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[320px] text-left text-[13px]">
                  <thead>
                    <tr className="bg-canvas text-xs text-ink-muted">
                      <th
                        scope="col"
                        className="rounded-l-lg px-3 py-2.5 font-semibold"
                      >
                        Unit
                      </th>
                      <th scope="col" className="px-3 py-2.5 font-semibold">
                        Condition
                      </th>
                      <th
                        scope="col"
                        className="rounded-r-lg px-3 py-2.5 font-semibold"
                      >
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows.map((item) => (
                      <tr
                        key={item.key}
                        className="border-b border-line last:border-b-0"
                      >
                        <td className="px-3 py-3 align-top font-semibold text-ink">
                          {item.unit}
                        </td>
                        <td className="px-3 py-3 align-top text-ink">
                          <Pill tone={item.tone}>{item.label}</Pill>
                        </td>
                        <td className="px-3 py-3 align-top">
                          {item.href ? (
                            <Link href={item.href} className={linkClasses}>
                              {item.action}
                              <ChevronRight
                                className="size-3.5"
                                aria-hidden="true"
                              />
                            </Link>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                    {attention.length === 0 ? (
                      <tr>
                        <td
                          colSpan={3}
                          className="px-3 py-8 text-center text-xs text-ink-muted"
                        >
                          No units need attention right now.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            )}
          </Paged>
        </section>
      </div>

      <section className={cn(cardClasses, "mt-4")}>
        <h2 className="text-lg font-bold text-ink">
          Manage Rooms &amp; Inventory
        </h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {tiles.map((tile) => (
            <Link
              key={tile.label}
              href={tile.href}
              className={cn(
                "flex h-11 items-center justify-between gap-3 rounded-lg border border-line bg-canvas/60 px-3.5 text-[13px] font-semibold text-ink transition-colors hover:border-brand-500/40 hover:bg-brand-50/50",
                focusRing,
              )}
            >
              {tile.label}
              <ChevronRight
                className="size-4 shrink-0 text-ink-muted"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      </section>
    </PageShell>
  );
}
