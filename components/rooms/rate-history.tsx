"use client";

import { useState } from "react";
import { ArrowRight, ChevronRight, Search } from "lucide-react";
import Link from "next/link";
import {
  rangesLabel,
  rateRecord,
  recordStatusLabels,
  specialNights,
  specialStatus,
  standardStatus,
  type RecordStatus,
} from "@/lib/data/pricing-records";
import { dayLabel, shiftDay } from "@/lib/data/restriction-records";
import { formatNaira } from "@/lib/data/room-rates";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import { cn } from "@/lib/utils/cn";
import { Pagination } from "../reservations/pagination";
import { SelectMenu } from "../ui/select-menu";
import {
  PricingFrame,
  RecordPill,
  TableHead,
  TypeLoader,
  cellClasses,
  pricingHrefs,
  useTypeContext,
} from "./pricing-parts";
import { Note, cardClasses, linkClasses } from "./type-parts";

type Kind = "all" | "standard" | "special";

type Props = {
  propertyId: string;
  roomTypes: ApprovedRoomType[];
  roomTypeId: string;
  initialKind: Kind;
};

const statusOptions = [
  { value: "all", label: "All statuses" },
  ...(["effective", "scheduled", "ended", "replaced"] as RecordStatus[]).map(
    (value) => ({ value, label: recordStatusLabels[value] }),
  ),
];

const kindOptions = [
  { value: "all", label: "All rate kinds" },
  { value: "standard", label: "Standard" },
  { value: "special", label: "Special" },
];

const pageSize = 8;

type Row = {
  key: string;
  kind: "standard" | "special";
  search: string;
  nights: string;
  amount: number;
  status: RecordStatus;
  from: string;
  href: string;
  label: string;
};

export function RateHistory({
  propertyId,
  roomTypes,
  roomTypeId,
  initialKind,
}: Props) {
  const { today, type, records } = useTypeContext(
    propertyId,
    roomTypes,
    roomTypeId,
  );
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [kind, setKind] = useState<string>(initialKind);
  const [page, setPage] = useState(1);
  const hrefs = pricingHrefs(propertyId, roomTypeId);

  if (!today || !type)
    return (
      <TypeLoader
        propertyId={propertyId}
        ready={Boolean(today)}
        found={Boolean(type)}
      >
        {null}
      </TypeLoader>
    );

  const live = records.standards
    .filter((item) => !item.replaced)
    .sort((a, b) => a.from.localeCompare(b.from) || a.version - b.version);
  const followerOf = (from: string) => live.find((item) => item.from > from);

  const rows: Row[] = [
    ...[...records.standards]
      .sort((a, b) => a.from.localeCompare(b.from) || a.version - b.version)
      .map((item) => {
        const state = standardStatus(item, records.standards, today);
        const next = followerOf(item.from);
        const last = next ? shiftDay(next.from, -1) : null;
        const nights =
          state === "scheduled" || state === "replaced"
            ? `From ${dayLabel(item.from)}`
            : state === "effective"
              ? last
                ? `Until ${dayLabel(last)}`
                : `From ${dayLabel(item.from)}`
              : dayLabel(item.from);
        return {
          key: `standard-${item.version}`,
          kind: "standard" as const,
          search: `${type.name} standard ${rateRecord(type.id)} v${item.version}`,
          nights:
            state === "ended" && last
              ? `${dayLabel(item.from)} – ${dayLabel(last)}`
              : nights,
          amount: item.amount,
          status: state,
          from: item.from,
          href: hrefs.standard(item.version),
          label: `View ${rateRecord(type.id)} v${item.version}`,
        };
      }),
    ...[...records.specials]
      .sort((a, b) => a.from.localeCompare(b.from))
      .map((item) => {
        const nights = specialNights(item);
        return {
          key: item.reference,
          kind: "special" as const,
          search: `${item.name} ${item.reference}`,
          nights: nights.length ? rangesLabel(nights) : "—",
          amount: item.amount,
          status: specialStatus(item, today),
          from: item.from,
          href: hrefs.special(item.reference),
          label: `View ${item.name}`,
        };
      }),
  ];

  const query = search.trim().toLowerCase();
  const filtered = rows.filter(
    (row) =>
      (!query || row.search.toLowerCase().includes(query)) &&
      (status === "all" || row.status === status) &&
      (kind === "all" || row.kind === kind),
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pageCount);
  const visible = filtered.slice((current - 1) * pageSize, current * pageSize);
  const filter = (set: (value: string) => void) => (value: string) => {
    set(value);
    setPage(1);
  };

  return (
    <PricingFrame
      crumbs={[
        { label: "Rooms & Inventory", href: hrefs.rooms },
        { label: "Rates & restrictions", href: hrefs.rates },
        { label: type.name, href: hrefs.type },
      ]}
      title="Rate schedules & history"
      description={`Current, scheduled and historical nightly rates for ${type.name}.`}
    >
      <section className={cn(cardClasses, "mt-5")}>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,240px)_minmax(0,160px)_minmax(0,160px)]">
          <div>
            <label
              htmlFor="rate-search"
              className="mb-1.5 block text-[13px] font-semibold text-ink"
            >
              Search
            </label>
            <span className="flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3 transition-colors focus-within:border-brand-500">
              <Search
                className="size-4 shrink-0 text-ink-muted"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                id="rate-search"
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search by name or reference"
                className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-muted [&::-webkit-search-cancel-button]:hidden"
              />
            </span>
          </div>
          <div>
            <p className="mb-1.5 text-[13px] font-semibold text-ink">Status</p>
            <SelectMenu
              label="Status"
              value={status}
              options={statusOptions}
              onChange={filter(setStatus)}
            />
          </div>
          <div>
            <p className="mb-1.5 text-[13px] font-semibold text-ink">
              Rate kind
            </p>
            <SelectMenu
              label="Rate kind"
              value={kind}
              options={kindOptions}
              onChange={filter(setKind)}
            />
          </div>
        </div>

        <div className="mt-5 min-h-[180px] overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-[13px]">
            <TableHead
              columns={[
                "Room type",
                "Rate kind",
                "Effective nights",
                "Amount",
                "Status",
                "Action",
              ]}
            />
            <tbody>
              {visible.map((row) => (
                <tr key={row.key} className="border-b border-line">
                  <td className={cn(cellClasses, "font-bold text-ink")}>
                    {type.name}
                  </td>
                  <td className={cn(cellClasses, "text-ink")}>
                    {row.kind === "standard" ? "Standard" : "Special"}
                  </td>
                  <td className={cn(cellClasses, "text-ink")}>{row.nights}</td>
                  <td className={cn(cellClasses, "text-ink")}>
                    {formatNaira(row.amount)}
                  </td>
                  <td className={cellClasses}>
                    <RecordPill status={row.status} />
                  </td>
                  <td className={cellClasses}>
                    <Link
                      href={row.href}
                      aria-label={row.label}
                      className={linkClasses}
                    >
                      View
                      <ChevronRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-3 py-10 text-center text-[13px] text-ink-muted"
                  >
                    No rates match your search or filters.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        {pageCount > 1 ? (
          <div className="mt-4 flex justify-end">
            <Pagination
              page={current}
              pageCount={pageCount}
              onChange={setPage}
            />
          </div>
        ) : null}

        <Note tone="info" title="Historical records retained" className="mt-6">
          Rate history retains previous effective values and historical review
          records.
        </Note>
        <div className="mt-6 flex justify-end">
          <Link href={hrefs.type} className={linkClasses}>
            Back to {type.name} pricing
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </PricingFrame>
  );
}
