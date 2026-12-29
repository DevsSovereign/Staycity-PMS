"use client";

import { useState } from "react";
import { ArrowRight, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Paged } from "@/components/ui/paged";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import {
  promotionRevisions,
  promotionTerms,
  type PromotionRevision,
} from "@/lib/api/rates";
import { cn } from "@/lib/utils/cn";
import { Modal, ModalButton, ModalFooter } from "../ui/modal";
import {
  EmptyRow,
  Loading,
  NotFound,
  PricingFrame,
  TableHead,
  cellClasses,
  longDayLabel,
  longStamp,
} from "./pricing-parts";
import {
  minNightsLabel,
  promotionLinks,
  usePromotion,
  usePromotionOffers,
  windowText,
} from "./promotion-list";
import {
  Note,
  Pill,
  SummaryRows,
  cardClasses,
  linkClasses,
} from "./type-parts";

function effectiveLabel(revision: PromotionRevision) {
  const value = revision.effectiveFrom ?? revision.createdAt;
  if (!value) return "—";
  return value.length === 10 ? longDayLabel(value) : longStamp(value);
}

export function PromotionVersions({ promotionId }: { promotionId: string }) {
  const { routeKey } = useWorkspace();
  const promotion = usePromotion(promotionId);
  const { names } = usePromotionOffers();
  const [viewing, setViewing] = useState<{
    revision: PromotionRevision;
    number: number;
  } | null>(null);
  const hrefs = promotionLinks(routeKey);

  return (
    <Loading queries={[promotion]}>
      {() => {
        const data = promotion.data!;
        if (data.status === "DRAFT")
          return (
            <NotFound
              title="No version history"
              text="Version history starts once a promotion is published."
              href={hrefs.detail(data.id)}
              label="Back to promotion details"
            />
          );
        const versions = promotionRevisions(data);
        const label = data.reference ?? data.name;
        const viewingTerms = viewing
          ? promotionTerms(data, viewing.revision)
          : null;

        return (
          <PricingFrame
            crumbs={[
              { label: "Rooms & Inventory", href: hrefs.rooms },
              { label: "Promotions & discounts", href: hrefs.list },
              { label, href: hrefs.detail(data.id) },
              { label: "Version history" },
            ]}
            title="Promotion version history"
            description={`${data.name} · compare prior and current terms.`}
          >
            <section className={cn(cardClasses, "mt-5")}>
              <h2 className="text-lg font-bold text-ink">Campaign versions</h2>
              <Paged rows={versions}>
                {(pageRows) => (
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
                        {pageRows.map(({ revision, number }) => {
                          const terms = promotionTerms(data, revision);
                          const current = number === versions[0].number;
                          return (
                            <tr
                              key={revision.id ?? number}
                              className="border-b border-line"
                            >
                              <td
                                className={cn(
                                  cellClasses,
                                  "font-bold text-ink",
                                )}
                              >
                                v{number}
                              </td>
                              <td className={cn(cellClasses, "text-ink")}>
                                {terms.discountPercent}%
                              </td>
                              <td className={cn(cellClasses, "text-ink")}>
                                {effectiveLabel(revision)}
                              </td>
                              <td className={cellClasses}>
                                <Pill tone={current ? "green" : "gray"}>
                                  {current
                                    ? data.status === "ENDED"
                                      ? "Ended"
                                      : "Current"
                                    : "Superseded"}
                                </Pill>
                              </td>
                              <td className={cn(cellClasses, "text-ink")}>
                                {revision.createdByName ?? "—"}
                              </td>
                              <td className={cellClasses}>
                                <button
                                  type="button"
                                  aria-label={`View version ${number}`}
                                  onClick={() =>
                                    setViewing({ revision, number })
                                  }
                                  className={linkClasses}
                                >
                                  View
                                  <ChevronRight
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                        {versions.length === 0 ? (
                          <EmptyRow colSpan={6}>
                            No revisions recorded yet.
                          </EmptyRow>
                        ) : null}
                      </tbody>
                    </table>
                  </div>
                )}
              </Paged>
              <Note tone="info" title="Versions are retained" className="mt-5">
                A change takes effect from the day it is saved. The version that
                was in force stays readable, and bookings already made keep
                their price.
              </Note>
              <div className="mt-5 flex justify-end">
                <Link href={hrefs.detail(data.id)} className={linkClasses}>
                  Back to promotion details
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            </section>

            {viewing && viewingTerms ? (
              <Modal
                onClose={() => setViewing(null)}
                size="md"
                title={`Version v${viewing.number}`}
                description={`${viewingTerms.name} · effective from ${effectiveLabel(viewing.revision)}`}
              >
                <SummaryRows
                  className="border-t border-line"
                  rows={[
                    {
                      label: "Discount",
                      value: `${viewingTerms.discountPercent}% off accommodation`,
                    },
                    {
                      label: "Eligible room types",
                      value: names(viewingTerms.offerIds, data).join(", "),
                    },
                    {
                      label: "Booking dates",
                      value: windowText(
                        viewingTerms.bookingStartDate,
                        viewingTerms.bookingEndDate,
                      ),
                    },
                    {
                      label: "Eligible stay nights",
                      value: windowText(
                        viewingTerms.stayStartDate,
                        viewingTerms.stayEndDate,
                      ),
                    },
                    {
                      label: "Minimum consecutive nights",
                      value: minNightsLabel(viewingTerms.minimumNights),
                    },
                    ...(viewing.revision.reason
                      ? [{ label: "Reason", value: viewing.revision.reason }]
                      : []),
                    {
                      label: "Changed by",
                      value: viewing.revision.createdByName ?? "—",
                    },
                  ]}
                />
                <ModalFooter>
                  <ModalButton
                    tone="secondary"
                    onClick={() => setViewing(null)}
                  >
                    Close
                  </ModalButton>
                </ModalFooter>
              </Modal>
            ) : null}
          </PricingFrame>
        );
      }}
    </Loading>
  );
}
