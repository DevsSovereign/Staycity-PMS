"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ChevronRight, Search } from "lucide-react";
import Link from "next/link";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import {
  rateKeys,
  ratesApi,
  scheduleStatus,
  type RateSchedule,
} from "@/lib/api/rates";
import { cn } from "@/lib/utils/cn";
import { Pagination } from "../reservations/pagination";
import { LoadError } from "../ui/load-error";
import { PageSpinner } from "../ui/page-spinner";
import { SelectMenu } from "../ui/select-menu";
import {
  ErrorRow,
  Loading,
  PricingFrame,
  RecordPill,
  TableHead,
  cellClasses,
  dayLabel,
  formatMoney,
  longStamp,
  offerName,
  rangesLabel,
  recordStatusOptions,
  scheduleNights,
  useSchedules,
  useTypeContext,
} from "./pricing-parts";
import { Note, cardClasses, linkClasses } from "./type-parts";

type Kind = "all" | "standard" | "special";

const statusOptions = [
  { value: "all", label: "All statuses" },
  ...recordStatusOptions,
];

const kindOptions = [
  { value: "all", label: "All rate kinds" },
  { value: "standard", label: "Standard" },
  { value: "special", label: "Special" },
];

const pageSize = 8;

function nightsText(item: RateSchedule) {
  if (item.kind === "SPECIAL") {
    const nights = scheduleNights(item);
    return nights.length ? rangesLabel(nights) : "—";
  }
  return item.endDate
    ? `${dayLabel(item.startDate)} – ${dayLabel(item.endDate)}`
    : `From ${dayLabel(item.startDate)}`;
}

function RateActivity({
  offerId,
  recordIds,
}: {
  offerId: string;
  recordIds: string[];
}) {
  const { propertyId } = useWorkspace();
  const query = {
    module: "INVENTORY",
    category: "RATE",
    pageSize: 100,
  };
  const activity = useQuery({
    queryKey: rateKeys.activities(propertyId, query),
    queryFn: () => ratesApi.activities(propertyId, query),
  });
  if (activity.error)
    return (
      <LoadError
        error={activity.error}
        onRetry={() => activity.refetch()}
        retrying={activity.isFetching}
        className="py-6"
      />
    );
  if (activity.isPending) return <PageSpinner />;
  const ids = new Set([offerId, ...recordIds]);
  const items = activity.data.items.filter(
    (item) => item.relatedRecordId && ids.has(item.relatedRecordId),
  );
  if (!items.length)
    return (
      <p className="mt-3 text-[13px] text-ink-muted">
        No rate activity recorded yet.
      </p>
    );
  return (
    <ol className="mt-3 divide-y divide-line border-t border-line">
      {items.map((item) => (
        <li key={item.id} className="py-3">
          <p className="text-[13px] font-semibold text-ink">{item.title}</p>
          {item.description ? (
            <p className="mt-0.5 text-xs text-ink">{item.description}</p>
          ) : null}
          <p className="mt-0.5 text-xs text-ink-muted">
            {item.actorName ? `${item.actorName} · ` : ""}
            {longStamp(item.occurredAt)}
          </p>
        </li>
      ))}
    </ol>
  );
}

export function RateHistory({
  roomTypeId,
  initialKind,
}: {
  roomTypeId: string;
  initialKind: Kind;
}) {
  const { today, offers, offer, hrefs, notFound } = useTypeContext(roomTypeId);
  const schedules = useSchedules(roomTypeId);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [kind, setKind] = useState<string>(initialKind);
  const [page, setPage] = useState(1);

  return (
    <Loading queries={[offers]}>
      {() => {
        if (!today) return null;
        if (!offer) return notFound;
        const name = offerName(offer);
        const rows = [...(schedules.data ?? [])]
          .sort((a, b) => a.startDate.localeCompare(b.startDate))
          .map((item) => ({
            item,
            kind: item.kind === "SPECIAL" ? "special" : "standard",
            status: scheduleStatus(item, today),
            search: `${name} ${item.name ?? ""} ${item.kind}`.toLowerCase(),
          }));
        const query = search.trim().toLowerCase();
        const filtered = rows.filter(
          (row) =>
            (!query || row.search.includes(query)) &&
            (status === "all" || row.status === status) &&
            (kind === "all" || row.kind === kind),
        );
        const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
        const current = Math.min(page, pageCount);
        const visible = filtered.slice(
          (current - 1) * pageSize,
          current * pageSize,
        );
        const filter = (set: (value: string) => void) => (value: string) => {
          set(value);
          setPage(1);
        };

        return (
          <PricingFrame
            crumbs={[
              { label: "Rooms & Inventory", href: hrefs.rooms },
              { label: "Rates & restrictions", href: hrefs.rates },
              { label: name, href: hrefs.type },
            ]}
            title="Rate schedules & history"
            description={`Current, scheduled and historical nightly rates for ${name}.`}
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
                      placeholder="Search by name"
                      className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-muted [&::-webkit-search-cancel-button]:hidden"
                    />
                  </span>
                </div>
                <div>
                  <p className="mb-1.5 text-[13px] font-semibold text-ink">
                    Status
                  </p>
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
                      <tr key={row.item.id} className="border-b border-line">
                        <td className={cn(cellClasses, "font-bold text-ink")}>
                          {row.item.name ?? name}
                        </td>
                        <td className={cn(cellClasses, "text-ink")}>
                          {row.kind === "standard" ? "Standard" : "Special"}
                        </td>
                        <td className={cn(cellClasses, "text-ink")}>
                          {nightsText(row.item)}
                        </td>
                        <td className={cn(cellClasses, "text-ink")}>
                          {formatMoney(row.item.nightlyRate, offer.currency)}
                        </td>
                        <td className={cellClasses}>
                          <RecordPill status={row.status} />
                        </td>
                        <td className={cellClasses}>
                          <Link
                            href={
                              row.kind === "special"
                                ? hrefs.special(row.item.id)
                                : hrefs.standard(row.item.id)
                            }
                            aria-label={`View ${row.item.name ?? row.kind} rate`}
                            className={linkClasses}
                          >
                            View
                            <ChevronRight
                              className="size-3.5"
                              aria-hidden="true"
                            />
                          </Link>
                        </td>
                      </tr>
                    ))}
                    {schedules.error ? (
                      <ErrorRow colSpan={6} query={schedules} />
                    ) : schedules.isPending ? (
                      <tr>
                        <td colSpan={6}>
                          <PageSpinner />
                        </td>
                      </tr>
                    ) : filtered.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-3 py-10 text-center text-[13px] text-ink-muted"
                        >
                          {rows.length
                            ? "No rates match your search or filters."
                            : "No rate schedules recorded yet."}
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

              <Note
                tone="info"
                title="Historical records retained"
                className="mt-6"
              >
                Rate history retains previous effective values and historical
                review records.
              </Note>
            </section>

            <section className={cn(cardClasses, "mt-4")}>
              <h2 className="text-lg font-bold text-ink">Rate activity</h2>
              <RateActivity
                offerId={offer.id}
                recordIds={rows.map((row) => row.item.id)}
              />
              <div className="mt-6 flex justify-end">
                <Link href={hrefs.type} className={linkClasses}>
                  Back to {name} pricing
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            </section>
          </PricingFrame>
        );
      }}
    </Loading>
  );
}
