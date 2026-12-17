"use client";

import { useState } from "react";
import { ArrowRight, ChevronRight } from "lucide-react";
import Link from "next/link";
import {
  fullWindowLabel,
  minNightsLabel,
  versionAt,
  versionState,
  versionStateLabels,
  type PromotionVersion,
} from "@/lib/data/promotion-records";
import { longDayLabel } from "@/lib/data/restriction-records";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import { cn } from "@/lib/utils/cn";
import { Modal, ModalButton, ModalFooter } from "../ui/modal";
import { PageSpinner } from "../ui/page-spinner";
import {
  NotFound,
  PricingFrame,
  TableHead,
  cellClasses,
} from "./pricing-parts";
import { promotionHrefs, usePromotionContext } from "./promotion-parts";
import {
  Note,
  Pill,
  SummaryRows,
  cardClasses,
  linkClasses,
} from "./type-parts";

type Props = { propertyId: string; roomTypes: ApprovedRoomType[] };

const tones = {
  scheduled: "blue",
  effective: "green",
  superseded: "gray",
  cancelled: "gray",
} as const;

export function PromotionVersions({
  propertyId,
  roomTypes,
  reference,
}: Props & { reference: string }) {
  const { today, promotions, typeNames } = usePromotionContext(
    propertyId,
    roomTypes,
  );
  const [viewing, setViewing] = useState<PromotionVersion | null>(null);
  if (!today) return <PageSpinner />;
  const hrefs = promotionHrefs(propertyId);
  const promotion = promotions.find(
    (item) => item.reference.toLowerCase() === reference.toLowerCase(),
  );
  if (!promotion || promotion.draft)
    return (
      <NotFound
        title="No version history"
        text="Version history starts once a promotion is scheduled or active."
        href={hrefs.list}
        label="Back to Promotions & discounts"
      />
    );
  const name = versionAt(promotion, today).terms.name;
  const versions = [...promotion.versions].sort(
    (a, b) => b.version - a.version,
  );
  const hasScheduled = versions.some(
    (version) => versionState(promotion, version, today) === "scheduled",
  );

  return (
    <PricingFrame
      crumbs={[
        { label: "Rooms & Inventory", href: hrefs.rooms },
        { label: "Promotions & discounts", href: hrefs.list },
        { label: promotion.reference, href: hrefs.detail(promotion.reference) },
        { label: "Version history" },
      ]}
      title="Promotion version history"
      description={`${name} · compare prior and prospective terms.`}
    >
      <section className={cn(cardClasses, "mt-5")}>
        <h2 className="text-lg font-bold text-ink">Campaign versions</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-[13px]">
            <TableHead
              columns={[
                "Version",
                "Discount",
                "Effective from",
                "Status",
                "Changed by",
                "Action",
              ]}
            />
            <tbody>
              {versions.map((version) => {
                const state = versionState(promotion, version, today);
                return (
                  <tr key={version.version} className="border-b border-line">
                    <td className={cn(cellClasses, "font-bold text-ink")}>
                      v{version.version}
                    </td>
                    <td className={cn(cellClasses, "text-ink")}>
                      {version.terms.discount}%
                    </td>
                    <td className={cn(cellClasses, "text-ink")}>
                      {longDayLabel(version.from)}
                    </td>
                    <td className={cellClasses}>
                      <Pill tone={tones[state]}>
                        {versionStateLabels[state]}
                      </Pill>
                    </td>
                    <td className={cn(cellClasses, "text-ink")}>
                      {version.createdBy}
                    </td>
                    <td className={cellClasses}>
                      <button
                        type="button"
                        aria-label={`View version ${version.version}`}
                        onClick={() => setViewing(version)}
                        className={linkClasses}
                      >
                        View
                        <ChevronRight className="size-3.5" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Note
          tone="info"
          title={
            hasScheduled
              ? "Current version remains effective until change starts"
              : "Versions are retained"
          }
          className="mt-5"
        >
          The new version is prospective; no stale change can reactivate an
          ended promotion. Existing quoted prices are preserved.
        </Note>
        <div className="mt-5 flex justify-end">
          <Link
            href={hrefs.detail(promotion.reference)}
            className={linkClasses}
          >
            Back to promotion details
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {viewing ? (
        <Modal
          onClose={() => setViewing(null)}
          size="md"
          title={`Version v${viewing.version}`}
          description={`${viewing.terms.name} · effective from ${longDayLabel(viewing.from)}`}
        >
          <SummaryRows
            className="border-t border-line"
            rows={[
              {
                label: "Discount",
                value: `${viewing.terms.discount}% off accommodation`,
              },
              {
                label: "Eligible room types",
                value: typeNames(viewing.terms.roomTypeIds).join(", "),
              },
              {
                label: "Booking dates",
                value: fullWindowLabel(
                  viewing.terms.bookingFrom,
                  viewing.terms.bookingTo,
                ),
              },
              {
                label: "Eligible stay nights",
                value: fullWindowLabel(
                  viewing.terms.stayFrom,
                  viewing.terms.stayTo,
                ),
              },
              {
                label: "Minimum consecutive nights",
                value: minNightsLabel(viewing.terms.minNights),
              },
              { label: "Changed by", value: viewing.createdBy },
            ]}
          />
          <ModalFooter>
            <ModalButton tone="secondary" onClick={() => setViewing(null)}>
              Close
            </ModalButton>
          </ModalFooter>
        </Modal>
      ) : null}
    </PricingFrame>
  );
}
