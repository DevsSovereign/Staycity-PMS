"use client";

import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ChevronRight, Percent, Search } from "lucide-react";
import Link from "next/link";
import { Paged } from "@/components/ui/paged";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import {
  rateKeys,
  ratesApi,
  type Promotion,
  type PromotionStatus,
} from "@/lib/api/rates";
import { cn } from "@/lib/utils/cn";
import { Pagination } from "../reservations/pagination";
import { LoadError } from "../ui/load-error";
import { PageSpinner } from "../ui/page-spinner";
import { SelectMenu } from "../ui/select-menu";
import { PromotionForm } from "./promotion-form";
import {
  PricingFrame,
  TableHead,
  cellClasses,
  longDayLabel,
  offerName,
  stayRange,
  useOffers,
} from "./pricing-parts";
import { outlineButton, primaryButton } from "./room-parts";
import { Note, Pill, cardClasses, linkClasses } from "./type-parts";

const statusLabels: Record<PromotionStatus, string> = {
  DRAFT: "Draft",
  SCHEDULED: "Scheduled",
  ACTIVE: "Active",
  ENDED: "Ended",
};

const statusTones = {
  DRAFT: "gray",
  SCHEDULED: "blue",
  ACTIVE: "green",
  ENDED: "gray",
} as const;

export function PromotionStatusPill({ status }: { status: PromotionStatus }) {
  return (
    <Pill tone={statusTones[status] ?? "gray"}>
      {statusLabels[status] ?? status}
    </Pill>
  );
}

export function promotionLinks(routeKey: string) {
  const rooms = `/properties/${routeKey}/rooms`;
  const list = `${rooms}/promotions`;
  return {
    rooms,
    list,
    create: `${list}/new`,
    editDraft: (id: string) => `${list}/new?edit=${id}`,
    review: (id: string) => `${list}/review?promotion=${id}`,
    preview: (id?: string) =>
      id ? `${list}/preview?promotion=${id}` : `${list}/preview`,
    detail: (id: string) => `${list}/${id}`,
    edit: (id: string) => `${list}/${id}/edit`,
    versions: (id: string) => `${list}/${id}/versions`,
  };
}

export function windowText(from: string, to: string) {
  if (from === to) return longDayLabel(from);
  if (from.slice(0, 4) !== to.slice(0, 4))
    return `${longDayLabel(from)} – ${longDayLabel(to)}`;
  return stayRange(from, to);
}

export function minNightsLabel(minNights: number | null | undefined) {
  return minNights
    ? `${minNights} ${minNights === 1 ? "night" : "nights"} per room`
    : "No minimum";
}

export function usePromotionOffers() {
  const offers = useOffers();
  const names = (ids: string[], promotion?: Promotion) =>
    ids.map((id) => {
      const own = promotion?.offers?.find((item) => item.id === id);
      if (own) return own.name;
      const offer = offers.data?.find((item) => item.id === id);
      return offer ? offerName(offer) : id;
    });
  return { offers, names };
}

export function usePromotion(promotionId: string | undefined) {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: rateKeys.promotion(propertyId, promotionId ?? ""),
    queryFn: () => ratesApi.promotion(propertyId, promotionId!),
    enabled: Boolean(promotionId),
  });
}

export function PromotionsRoute() {
  return <PromotionList />;
}

export function NewPromotionRoute({ editing }: { editing?: string }) {
  return <PromotionForm editing={editing} />;
}

const statusOptions = [
  { value: "all", label: "All statuses" },
  ...(["ACTIVE", "SCHEDULED", "DRAFT", "ENDED"] as PromotionStatus[]).map(
    (value) => ({ value, label: statusLabels[value] }),
  ),
];

const pageSize = 7;
const searchPageSize = 100;

function PromotionList() {
  const { propertyId, routeKey, can } = useWorkspace();
  const { names } = usePromotionOffers();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const hrefs = promotionLinks(routeKey);
  const term = search.trim().toLowerCase();
  const query = {
    page,
    pageSize: term ? searchPageSize : pageSize,
    status: status === "all" ? undefined : (status as PromotionStatus),
  };
  const promotions = useQuery({
    queryKey: rateKeys.promotions(propertyId, query),
    queryFn: () => ratesApi.promotions(propertyId, query),
    placeholderData: keepPreviousData,
  });
  const canWrite = can("inventory.write");
  const items = promotions.data?.items ?? [];
  const verifiedEmpty =
    status === "all" && promotions.data?.pagination.total === 0;
  const visible = items.filter(
    (item) =>
      !term ||
      item.name.toLowerCase().includes(term) ||
      (item.reference ?? "").toLowerCase().includes(term),
  );

  const createButton = canWrite ? (
    <Link
      href={hrefs.create}
      className={cn(primaryButton, "h-10 min-w-[160px] px-4 text-[13px]")}
    >
      Create promotion
    </Link>
  ) : null;

  return (
    <PricingFrame
      crumbs={[
        { label: "Rooms & Inventory", href: hrefs.rooms },
        { label: "Promotions & discounts" },
      ]}
      title="Promotions & discounts"
      description={
        verifiedEmpty
          ? "Create property-funded percentage discounts for eligible accommodations."
          : "Manage property-funded discounts for eligible accommodation bookings."
      }
      action={
        verifiedEmpty ? (
          createButton
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={hrefs.preview()}
              className={cn(outlineButton, "h-10 px-4 text-[13px]")}
            >
              Preview eligibility
            </Link>
            {createButton}
          </div>
        )
      }
    >
      {promotions.isPending ? (
        <PageSpinner />
      ) : promotions.error ? (
        <LoadError
          error={promotions.error}
          onRetry={() => promotions.refetch()}
          retrying={promotions.isFetching}
        />
      ) : verifiedEmpty ? (
        <section
          className={cn(
            cardClasses,
            "mt-5 flex min-h-[360px] flex-col items-center justify-center text-center",
          )}
        >
          <span className="flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <Percent className="size-5" strokeWidth={2} aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-ink">No promotions yet</h2>
          <p className="mt-1 text-[13px] text-ink-muted">
            Create a promotion for eligible direct and Marketplace bookings.
          </p>
          {createButton ? <div className="mt-5">{createButton}</div> : null}
        </section>
      ) : (
        <section className={cn(cardClasses, "mt-5")}>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,260px)_minmax(0,180px)]">
            <div>
              <label
                htmlFor="promotion-search"
                className="mb-1.5 block text-[13px] font-semibold text-ink"
              >
                Search
              </label>
              <span className="flex h-10 items-center gap-2 rounded-lg border border-line bg-surface px-3 transition-colors focus-within:border-brand-500">
                <Search
                  className="size-4 shrink-0 text-ink-muted"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <input
                  id="promotion-search"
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
              <p className="mb-1.5 text-[13px] font-semibold text-ink">
                Filter
              </p>
              <SelectMenu
                label="Filter"
                value={status}
                options={statusOptions}
                onChange={(value) => {
                  setStatus(value);
                  setPage(1);
                }}
                className="[&>button]:h-10"
              />
            </div>
          </div>
          <Paged
            rows={visible}
            pageSize={pageSize}
            resetKey={`${term}|${status}`}
          >
            {(pageRows) => (
              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-[13px]">
                  <TableHead
                    columns={[
                      "Promotion",
                      "Eligible offers",
                      "Booking window",
                      "Discount",
                      "Status",
                      "Action",
                    ]}
                  />
                  <tbody>
                    {pageRows.map((promotion) => {
                      const draft = promotion.status === "DRAFT";
                      return (
                        <tr key={promotion.id} className="border-b border-line">
                          <td className={cn(cellClasses, "font-bold text-ink")}>
                            {promotion.name}
                          </td>
                          <td className={cn(cellClasses, "text-ink")}>
                            {names(
                              promotion.offerIds ??
                                promotion.offers?.map((item) => item.id) ??
                                [],
                              promotion,
                            ).join(" + ")}
                          </td>
                          <td className={cn(cellClasses, "text-ink")}>
                            {draft
                              ? "Not published"
                              : windowText(
                                  promotion.bookingStartDate,
                                  promotion.bookingEndDate,
                                )}
                          </td>
                          <td className={cn(cellClasses, "text-ink")}>
                            {Number(promotion.discountPercent)}%
                          </td>
                          <td className={cellClasses}>
                            <PromotionStatusPill status={promotion.status} />
                          </td>
                          <td className={cellClasses}>
                            <Link
                              href={
                                draft && canWrite
                                  ? hrefs.editDraft(promotion.id)
                                  : hrefs.detail(promotion.id)
                              }
                              aria-label={`${draft && canWrite ? "Edit" : "View"} ${promotion.name}`}
                              className={linkClasses}
                            >
                              {draft && canWrite ? "Edit" : "View"}
                              <ChevronRight
                                className="size-3.5"
                                aria-hidden="true"
                              />
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                    {visible.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-3 py-10 text-center text-[13px] text-ink-muted"
                        >
                          No promotions match your search or filter.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            )}
          </Paged>
          {(promotions.data?.pagination.totalPages ?? 1) > 1 ? (
            <div className="mt-4 flex justify-end">
              <Pagination
                page={page}
                pageCount={promotions.data!.pagination.totalPages}
                onChange={setPage}
              />
            </div>
          ) : null}
          <Note
            tone="info"
            title="Same eligibility for all booking sources"
            className="mt-5"
          >
            The highest eligible property-funded percentage applies
            automatically per stay night. No stacking.
          </Note>
        </section>
      )}
    </PricingFrame>
  );
}
