"use client";

import { useState } from "react";
import { ArrowRight, ChevronRight } from "lucide-react";
import Link from "next/link";
import {
  currentStandard,
  nextStandard,
  nightsWord,
  overrideDates,
  overrideStatus,
  rangesLabel,
  scopeLabels,
  specialNights,
  specialStatus,
  standardMinimum,
  weekdaysLabel,
  type RuleScope,
} from "@/lib/data/pricing-records";
import { longDayLabel, stayRange } from "@/lib/data/restriction-records";
import { formatNaira, getVerifiedRate } from "@/lib/data/room-rates";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import { usePricing } from "@/lib/rooms/pricing-store";
import { cn } from "@/lib/utils/cn";
import { outlineButton, primaryButton } from "./room-parts";
import {
  EditRateModal,
  OverrideModal,
  SpecialRateModal,
  StandardMinimumModal,
} from "./pricing-modals";
import {
  PricingFrame,
  RecordPill,
  TableHead,
  TypeLoader,
  cellClasses,
  pricingHrefs,
  useTypeContext,
} from "./pricing-parts";
import { Pill, cardClasses, linkClasses } from "./type-parts";

type Props = {
  propertyId: string;
  roomTypes: ApprovedRoomType[];
  roomTypeId: string;
};

type ModalState =
  | { kind: "rate" }
  | { kind: "special" }
  | { kind: "minimum"; scope: RuleScope }
  | { kind: "override" }
  | null;

const secondary = cn(
  outlineButton,
  "h-10 min-w-[150px] border-brand-500/50 px-4 text-[13px]",
);
const primary = cn(primaryButton, "h-10 min-w-[150px] px-4 text-[13px]");

function longKey(key: string) {
  return longDayLabel(key);
}

export function TypePricing({ propertyId, roomTypes, roomTypeId }: Props) {
  const { today, typeList, type, records, registered } = useTypeContext(
    propertyId,
    roomTypes,
    roomTypeId,
  );
  const [modal, setModal] = useState<ModalState>(null);
  return (
    <TypeLoader
      propertyId={propertyId}
      ready={Boolean(today)}
      found={Boolean(type)}
    >
      {today && type ? (
        <Content
          {...{ propertyId, today, type, records, registered, typeList }}
          modal={modal}
          setModal={setModal}
        />
      ) : null}
    </TypeLoader>
  );
}

function Content({
  propertyId,
  today,
  type,
  records,
  registered,
  typeList,
  modal,
  setModal,
}: {
  propertyId: string;
  today: string;
  type: { id: string; name: string };
  records: ReturnType<typeof useTypeContext>["records"];
  registered: number;
  typeList: { id: string; name: string }[];
  modal: ModalState;
  setModal: (modal: ModalState) => void;
}) {
  const all = usePricing(propertyId);
  const hrefs = pricingHrefs(propertyId, type.id);
  const { standards, specials, minimums, overrides } = records;
  const current =
    currentStandard(standards, today)?.amount ?? getVerifiedRate(type.id);
  const next = nextStandard(standards, today);
  const direct = standardMinimum(minimums, today, "direct");
  const marketplace = standardMinimum(minimums, today, "marketplace");
  const sameMinimum = direct?.nights === marketplace?.nights;

  const upcomingMinimums = minimums
    .filter((item) => item.from > today)
    .sort((a, b) => a.from.localeCompare(b.from));

  const minimumRows: {
    key: string;
    rule: string;
    dates: string;
    scope: string;
    nights: string;
    status: "effective" | "scheduled" | "ended" | "replaced";
    action: "edit" | "view";
    scopeValue?: RuleScope;
    reference?: string;
  }[] = [
    ...(sameMinimum
      ? [
          {
            key: "standard",
            rule: "Standard minimum",
            dates: "All other arrival dates",
            scope: scopeLabels.both,
            nights: nightsWord(direct?.nights ?? 1),
            status: "effective" as const,
            action: "edit" as const,
            scopeValue: "both" as const,
          },
        ]
      : (["direct", "marketplace"] as const).map((channel) => ({
          key: `standard-${channel}`,
          rule: "Standard minimum",
          dates: "All other arrival dates",
          scope: scopeLabels[channel],
          nights: nightsWord(
            (channel === "direct" ? direct : marketplace)?.nights ?? 1,
          ),
          status: "effective" as const,
          action: "edit" as const,
          scopeValue: channel,
        }))),
    ...upcomingMinimums.map((item) => ({
      key: `upcoming-${item.from}-${item.scope}-${item.createdAt}`,
      rule: "Standard minimum",
      dates: `From ${longKey(item.from)}`,
      scope: scopeLabels[item.scope],
      nights: nightsWord(item.nights),
      status: "scheduled" as const,
      action: "edit" as const,
      scopeValue: item.scope,
    })),
    ...overrides
      .map((item) => ({ item, status: overrideStatus(item, today) }))
      .filter(({ status }) => status === "scheduled" || status === "effective")
      .map(({ item, status }) => {
        const dates = overrideDates(item);
        return {
          key: item.reference,
          rule: item.name,
          dates: `${rangesLabel(dates)} ${dates[0].slice(0, 4)}`,
          scope: scopeLabels[item.scope],
          nights: nightsWord(item.nights),
          status,
          action: "view" as const,
          reference: item.reference,
        };
      }),
  ];

  const specialRows = specials
    .map((item) => ({ item, status: specialStatus(item, today) }))
    .filter(({ status }) => status === "scheduled" || status === "effective")
    .sort((a, b) => a.item.from.localeCompare(b.item.from));

  return (
    <PricingFrame
      crumbs={[
        { label: "Rooms & Inventory", href: hrefs.rooms },
        { label: "Rates & restrictions", href: hrefs.rates },
        { label: type.name },
      ]}
      title={`${type.name} — pricing`}
      description="Manage the standard nightly rate, special rates and minimum-stay rules."
    >
      <section className={cn(cardClasses, "mt-5")}>
        <h2 className="text-lg font-bold text-ink">Standard nightly rate</h2>
        <p className="text-xs text-ink-muted">
          {registered} registered {registered === 1 ? "room" : "rooms"}
        </p>
        <div className="mt-3 grid items-center gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto_auto]">
          <div>
            <p className="text-xs text-ink-muted">Current rate</p>
            <p className="mt-1 text-2xl font-bold text-ink">
              {formatNaira(current)}
            </p>
          </div>
          <div>
            <p className="text-xs text-ink-muted">Next scheduled rate</p>
            <p className="mt-1 text-2xl font-bold text-ink">
              {next ? formatNaira(next.amount) : "—"}
            </p>
            {next ? (
              <p className="text-xs text-ink-muted">
                From {longKey(next.from)}
              </p>
            ) : null}
          </div>
          <div>
            <p className="text-xs text-ink-muted">Standard minimum stay</p>
            <p className="mt-1 text-2xl font-bold text-ink">
              {sameMinimum
                ? nightsWord(direct?.nights ?? 1)
                : `${direct?.nights ?? 1} / ${marketplace?.nights ?? 1} nights`}
            </p>
            {sameMinimum ? null : (
              <p className="text-xs text-ink-muted">Direct / Marketplace</p>
            )}
          </div>
          <Pill tone="blue">Direct + Marketplace</Pill>
          <button
            type="button"
            onClick={() => setModal({ kind: "rate" })}
            className={primary}
          >
            Edit rate
          </button>
        </div>
      </section>

      <section className={cn(cardClasses, "mt-4")}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-ink">Special rates</h2>
            <p className="text-xs text-ink-muted">
              Matching nights use the special rate for Direct and Marketplace
              bookings.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModal({ kind: "special" })}
            className={secondary}
          >
            Create special rate
          </button>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-[13px]">
            <TableHead
              columns={[
                "Name / reference",
                "Stay nights",
                "Weekdays",
                "Nightly rate",
                "Status",
                "Action",
              ]}
            />
            <tbody>
              {specialRows.map(({ item, status }) => {
                const nights = specialNights(item);
                return (
                  <tr key={item.reference} className="border-b border-line">
                    <td className={cn(cellClasses, "font-bold text-ink")}>
                      {item.name} · {item.reference}
                    </td>
                    <td className={cn(cellClasses, "text-ink")}>
                      {nights.length === 0
                        ? "—"
                        : nights.length === 1
                          ? longDayLabel(nights[0])
                          : stayRange(nights[0], nights.at(-1)!)}
                    </td>
                    <td className={cn(cellClasses, "text-ink")}>
                      {weekdaysLabel(item.weekdays)}
                    </td>
                    <td className={cn(cellClasses, "text-ink")}>
                      {formatNaira(item.amount)}
                    </td>
                    <td className={cellClasses}>
                      <RecordPill status={status} />
                    </td>
                    <td className={cellClasses}>
                      <Link
                        href={hrefs.special(item.reference)}
                        aria-label={`View ${item.name}`}
                        className={linkClasses}
                      >
                        View
                        <ChevronRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {specialRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="border-b border-line px-3 py-6 text-center text-[13px] text-ink-muted"
                  >
                    No special rates scheduled.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex justify-end">
          <Link href={`${hrefs.history}?kind=special`} className={linkClasses}>
            View all special rates
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className={cn(cardClasses, "mt-4")}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-ink">Minimum-stay rules</h2>
            <p className="text-xs text-ink-muted">
              A dated override replaces the standard minimum for matching
              arrival dates and booking sources.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setModal({ kind: "minimum", scope: "both" })}
              className={secondary}
            >
              Edit standard minimum
            </button>
            <button
              type="button"
              onClick={() => setModal({ kind: "override" })}
              className={primary}
            >
              Add dated override
            </button>
          </div>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-[13px]">
            <TableHead
              columns={[
                "Rule",
                "Arrival dates",
                "Booking scope",
                "Minimum nights",
                "Status",
                "Action",
              ]}
            />
            <tbody>
              {minimumRows.map((row) => (
                <tr key={row.key} className="border-b border-line">
                  <td className={cn(cellClasses, "font-bold text-ink")}>
                    {row.rule}
                  </td>
                  <td className={cn(cellClasses, "text-ink")}>{row.dates}</td>
                  <td className={cn(cellClasses, "text-ink")}>{row.scope}</td>
                  <td className={cn(cellClasses, "text-ink")}>{row.nights}</td>
                  <td className={cellClasses}>
                    <RecordPill status={row.status} />
                  </td>
                  <td className={cellClasses}>
                    {row.action === "edit" ? (
                      <button
                        type="button"
                        aria-label={`Edit ${row.rule.toLowerCase()} for ${row.scope}`}
                        onClick={() =>
                          setModal({
                            kind: "minimum",
                            scope: row.scopeValue ?? "both",
                          })
                        }
                        className={linkClasses}
                      >
                        Edit
                        <ChevronRight className="size-3.5" aria-hidden="true" />
                      </button>
                    ) : (
                      <Link
                        href={hrefs.override(row.reference ?? "")}
                        aria-label={`View ${row.rule}`}
                        className={linkClasses}
                      >
                        View
                        <ChevronRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex justify-end">
          <Link href={hrefs.restrictions} className={linkClasses}>
            View booking restrictions
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <div className="mt-5 flex justify-end">
        <Link href={hrefs.history} className={linkClasses}>
          View pricing history
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      {modal?.kind === "rate" ? (
        <EditRateModal
          propertyId={propertyId}
          type={type}
          standards={standards}
          onClose={() => setModal(null)}
        />
      ) : modal?.kind === "special" ? (
        <SpecialRateModal
          propertyId={propertyId}
          types={typeList}
          initialTypeId={type.id}
          specials={all.specials}
          standards={all.standards}
          onClose={() => setModal(null)}
        />
      ) : modal?.kind === "minimum" ? (
        <StandardMinimumModal
          propertyId={propertyId}
          type={type}
          minimums={minimums}
          initialScope={modal.scope}
          onClose={() => setModal(null)}
        />
      ) : modal?.kind === "override" ? (
        <OverrideModal
          propertyId={propertyId}
          type={type}
          minimums={minimums}
          overrides={overrides}
          onClose={() => setModal(null)}
        />
      ) : null}
    </PricingFrame>
  );
}
