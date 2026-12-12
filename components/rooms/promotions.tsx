"use client";

import { useState } from "react";
import { CalendarDays, Tag } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Modal, ModalButton, ModalFooter } from "@/components/ui/modal";
import { SelectMenu } from "@/components/ui/select-menu";
import {
  formatBookingDates,
  formatDiscount,
  formatPromotionDate,
  promotionStatus,
  promotionStatusLabels,
  type Promotion,
  type PromotionStatus,
} from "@/lib/data/property-setup";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import { useToday } from "@/lib/rooms/registration-store";
import { usePromotions } from "@/lib/rooms/setup-store";
import { cn } from "@/lib/utils/cn";
import {
  BackLink,
  SuccessBanner,
  outlineButton,
  primaryButton,
} from "./room-parts";

const statusTones: Record<PromotionStatus, string> = {
  scheduled: "bg-brand-50 text-brand-600",
  active: "bg-success-50 text-success",
  ended: "bg-[#f2f4f7] text-ink-muted",
};

const statusFilters = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "scheduled", label: "Scheduled" },
  { value: "ended", label: "Ended" },
];

function StatusPill({ status }: { status: PromotionStatus }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full px-3 text-[11px] font-semibold",
        statusTones[status],
      )}
    >
      {promotionStatusLabels[status]}
    </span>
  );
}

function PromotionIcon() {
  return (
    <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-brand-50 text-brand-600">
      <Tag className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
    </span>
  );
}

function methodLabel(promotion: Promotion) {
  return promotion.method === "code" ? `Code · ${promotion.code}` : "Automatic";
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line py-3 text-[13px] last:border-b-0">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="text-right font-semibold text-ink">{value}</dd>
    </div>
  );
}

type PromotionsProps = {
  propertyId: string;
  roomTypes: ApprovedRoomType[];
};

export function Promotions({ propertyId, roomTypes }: PromotionsProps) {
  const promotions = usePromotions(propertyId);
  const today = useToday();
  const searchParams = useSearchParams();
  const createdId = searchParams.get("created");
  const [filter, setFilter] = useState("all");
  const [viewing, setViewing] = useState<Promotion | null>(null);
  const roomsHref = `/properties/${propertyId}/rooms`;

  const appliesTo = (promotion: Promotion) =>
    promotion.roomTypeIds === "all"
      ? "All room types"
      : roomTypes
          .filter((type) => promotion.roomTypeIds.includes(type.id))
          .map((type) => type.name)
          .join(", ");

  const rows = promotions.map((promotion) => ({
    promotion,
    status: promotionStatus(promotion, today),
  }));
  const visible = rows.filter(
    (row) => filter === "all" || row.status === filter,
  );
  const created = rows.find((row) => row.promotion.id === createdId);

  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      <BackLink href={`${roomsHref}/rates`}>
        Back to Rates &amp; Restrictions
      </BackLink>
      <header className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">
            Promotions &amp; Discounts
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Manage discounts on new Marketplace bookings.
          </p>
        </div>
        <Link
          href={`${roomsHref}/promotions/new`}
          className={cn(primaryButton, "h-10 px-5 text-[13px]")}
        >
          Create promotion
        </Link>
      </header>

      {created ? (
        <SuccessBanner
          title={
            created.status === "active"
              ? `${created.promotion.name} is live`
              : `${created.promotion.name} scheduled`
          }
          description={
            created.status === "active"
              ? "Available now for eligible Marketplace bookings."
              : `Starts ${formatPromotionDate(created.promotion.from)} for eligible Marketplace bookings.`
          }
          className="mt-5"
        />
      ) : null}

      {promotions.length === 0 ? (
        <section className="mt-5 flex min-h-[310px] flex-col items-center justify-center rounded-xl border border-line bg-surface px-4 py-12 text-center">
          <span className="flex size-14 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Tag className="size-6" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <h2 className="mt-5 text-xl font-bold text-ink">No promotions yet</h2>
          <p className="mt-2 text-xs text-ink-muted">
            Create an automatic discount or a code guests can enter at checkout.
          </p>
        </section>
      ) : (
        <section className="mt-5 rounded-xl border border-line bg-surface p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-ink">Promotions</h2>
            <SelectMenu
              label="Status"
              value={filter}
              onChange={setFilter}
              options={statusFilters}
              align="end"
              className="w-[150px]"
            />
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-[13px]">
              <thead>
                <tr className="bg-canvas text-xs text-ink-muted">
                  <th
                    scope="col"
                    className="rounded-l-lg px-3 py-2.5 font-semibold"
                  >
                    Promotion
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Discount
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Applies to
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Booking dates
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Status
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
                {visible.map(({ promotion, status }) => (
                  <tr
                    key={promotion.id}
                    className="border-b border-line last:border-b-0"
                  >
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        <PromotionIcon />
                        <div className="min-w-0">
                          <p className="font-semibold text-ink">
                            {promotion.name}
                          </p>
                          <p className="text-[11px] text-ink-muted">
                            {methodLabel(promotion)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 font-bold text-ink">
                      {formatDiscount(promotion.discountType, promotion.value)}
                    </td>
                    <td className="px-3 py-3 text-ink-muted">
                      {appliesTo(promotion)}
                    </td>
                    <td className="px-3 py-3 text-ink-muted">
                      {formatBookingDates(promotion.from, promotion.until)}
                    </td>
                    <td className="px-3 py-3">
                      <StatusPill status={status} />
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        onClick={() => setViewing(promotion)}
                        className={cn(outlineButton, "h-8 px-3 text-xs")}
                      >
                        View details
                      </button>
                    </td>
                  </tr>
                ))}
                {visible.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-3 py-10 text-center text-[13px] text-ink-muted"
                    >
                      No promotions match this status.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
          <p className="mt-4 flex items-center gap-2.5 rounded-lg bg-brand-50/70 px-4 py-3 text-xs text-ink-muted">
            <CalendarDays
              className="size-4 shrink-0 text-brand-600"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            Guests can use the offer during its booking window once the property
            and room type are bookable.
          </p>
        </section>
      )}

      {viewing ? (
        <Modal
          onClose={() => setViewing(null)}
          icon={
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
              <Tag
                className="size-[18px]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </span>
          }
          title={viewing.name}
          description={methodLabel(viewing)}
        >
          <dl className="border-t border-line">
            <DetailRow
              label="Discount"
              value={formatDiscount(viewing.discountType, viewing.value)}
            />
            <DetailRow label="Applies to" value={appliesTo(viewing)} />
            <DetailRow
              label="Booking dates"
              value={formatBookingDates(viewing.from, viewing.until)}
            />
            <DetailRow
              label="How guests get the discount"
              value={
                viewing.method === "code"
                  ? `Enter ${viewing.code} at checkout`
                  : "Automatic"
              }
            />
            <DetailRow
              label="Status"
              value={promotionStatusLabels[promotionStatus(viewing, today)]}
            />
          </dl>
          <ModalFooter>
            <ModalButton tone="secondary" onClick={() => setViewing(null)}>
              Close
            </ModalButton>
          </ModalFooter>
        </Modal>
      ) : null}
    </div>
  );
}
