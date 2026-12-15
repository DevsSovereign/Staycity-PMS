"use client";

import { useState } from "react";
import { ChevronRight, Percent, Search } from "lucide-react";
import Link from "next/link";
import {
  promotionState,
  promotionStateLabels,
  promotionStateOrder,
  versionAt,
  windowLabel,
  type PromotionState,
} from "@/lib/data/promotion-records";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import {
  completeRegistration,
  resetRegistration,
  useSetupComplete,
} from "@/lib/rooms/registration-store";
import { cn } from "@/lib/utils/cn";
import { Pagination } from "../reservations/pagination";
import { PageSpinner } from "../ui/page-spinner";
import { SelectMenu } from "../ui/select-menu";
import { CreatePromotion as SetupCreatePromotion } from "./create-promotion";
import { Promotions as SetupPromotions } from "./promotions";
import { PromotionForm } from "./promotion-form";
import { PricingFrame, TableHead, cellClasses } from "./pricing-parts";
import {
  PromotionPill,
  promotionHrefs,
  usePromotionContext,
} from "./promotion-parts";
import { outlineButton, primaryButton } from "./room-parts";
import { SetupToggle } from "./rooms-overview";
import { Note, cardClasses, linkClasses } from "./type-parts";

type Props = { propertyId: string; roomTypes: ApprovedRoomType[] };

function Toggle({ propertyId, roomTypes, done }: Props & { done: boolean }) {
  return (
    <SetupToggle
      complete={done}
      onSetup={() => resetRegistration(propertyId)}
      onComplete={() => completeRegistration(propertyId, roomTypes)}
    />
  );
}

export function PromotionsRoute({ propertyId, roomTypes }: Props) {
  const done = useSetupComplete(propertyId, roomTypes);
  return (
    <>
      {done ? (
        <PromotionList propertyId={propertyId} roomTypes={roomTypes} />
      ) : (
        <SetupPromotions propertyId={propertyId} roomTypes={roomTypes} />
      )}
      <Toggle propertyId={propertyId} roomTypes={roomTypes} done={done} />
    </>
  );
}

export function NewPromotionRoute({
  propertyId,
  roomTypes,
  editing,
}: Props & { editing?: string }) {
  const done = useSetupComplete(propertyId, roomTypes);
  return (
    <>
      {done ? (
        <PromotionForm
          propertyId={propertyId}
          roomTypes={roomTypes}
          editing={editing}
        />
      ) : (
        <SetupCreatePromotion propertyId={propertyId} roomTypes={roomTypes} />
      )}
      <Toggle propertyId={propertyId} roomTypes={roomTypes} done={done} />
    </>
  );
}

const statusOptions = [
  { value: "all", label: "All statuses" },
  ...(["active", "scheduled", "draft", "ended"] as PromotionState[]).map(
    (value) => ({ value, label: promotionStateLabels[value] }),
  ),
];

const pageSize = 8;

function PromotionList({ propertyId, roomTypes }: Props) {
  const { today, promotions, typeNames } = usePromotionContext(
    propertyId,
    roomTypes,
  );
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  if (!today) return <PageSpinner />;
  const hrefs = promotionHrefs(propertyId);

  const rows = promotions
    .map((promotion) => {
      const terms = versionAt(promotion, today).terms;
      return { promotion, terms, state: promotionState(promotion, today) };
    })
    .sort(
      (a, b) =>
        promotionStateOrder[a.state] - promotionStateOrder[b.state] ||
        a.terms.bookingFrom.localeCompare(b.terms.bookingFrom) ||
        a.promotion.reference.localeCompare(b.promotion.reference),
    );
  const query = search.trim().toLowerCase();
  const filtered = rows.filter(
    (row) =>
      (!query ||
        row.terms.name.toLowerCase().includes(query) ||
        row.promotion.reference.toLowerCase().includes(query)) &&
      (status === "all" || row.state === status),
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pageCount);
  const visible = filtered.slice((current - 1) * pageSize, current * pageSize);

  const createButton = (
    <Link
      href={hrefs.create}
      className={cn(primaryButton, "h-10 min-w-[160px] px-4 text-[13px]")}
    >
      Create promotion
    </Link>
  );

  return (
    <PricingFrame
      crumbs={[
        { label: "Rooms & Inventory", href: hrefs.rooms },
        { label: "Promotions & discounts" },
      ]}
      title="Promotions & discounts"
      description={
        rows.length
          ? "Manage property-funded discounts for eligible accommodation bookings."
          : "Create property-funded percentage discounts for eligible accommodations."
      }
      action={
        rows.length ? (
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={hrefs.preview()}
              className={cn(outlineButton, "h-10 px-4 text-[13px]")}
            >
              Preview eligibility
            </Link>
            {createButton}
          </div>
        ) : (
          createButton
        )
      }
    >
      {rows.length === 0 ? (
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
          <div className="mt-5">{createButton}</div>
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
                {visible.map(({ promotion, terms, state }) => (
                  <tr
                    key={promotion.reference}
                    className="border-b border-line"
                  >
                    <td className={cn(cellClasses, "font-bold text-ink")}>
                      {terms.name}
                    </td>
                    <td className={cn(cellClasses, "text-ink")}>
                      {typeNames(terms.roomTypeIds).join(" + ")}
                    </td>
                    <td className={cn(cellClasses, "text-ink")}>
                      {state === "draft"
                        ? "Not activated"
                        : windowLabel(terms.bookingFrom, terms.bookingTo)}
                    </td>
                    <td className={cn(cellClasses, "text-ink")}>
                      {terms.discount}%
                    </td>
                    <td className={cellClasses}>
                      <PromotionPill state={state} />
                    </td>
                    <td className={cellClasses}>
                      <Link
                        href={
                          state === "draft"
                            ? `${hrefs.create}?edit=${promotion.reference}`
                            : hrefs.detail(promotion.reference)
                        }
                        aria-label={`${state === "draft" ? "Edit" : "View"} ${terms.name}`}
                        className={linkClasses}
                      >
                        {state === "draft" ? "Edit" : "View"}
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
                      No promotions match your search or filter.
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
