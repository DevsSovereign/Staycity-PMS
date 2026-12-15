"use client";

import Link from "next/link";
import {
  currentStandard,
  longDate,
  standardStatus,
  versionLabel,
} from "@/lib/data/pricing-records";
import { longDayLabel, shiftDay } from "@/lib/data/restriction-records";
import { formatNaira } from "@/lib/data/room-rates";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import {
  setPricingPreview,
  usePricingPreview,
} from "@/lib/rooms/pricing-store";
import { cn } from "@/lib/utils/cn";
import { primaryButton } from "./room-parts";
import {
  DetailsCard,
  NotFound,
  PricingFrame,
  RecordPill,
  TypeLoader,
  pricingHrefs,
  useTypeContext,
} from "./pricing-parts";
import { PreviewPill } from "./restriction-detail";
import { Note } from "./type-parts";

type Props = {
  propertyId: string;
  roomTypes: ApprovedRoomType[];
  roomTypeId: string;
  version: string;
};

const action = cn(primaryButton, "h-10 min-w-[150px] px-4 text-[13px]");

export function RateSchedule({
  propertyId,
  roomTypes,
  roomTypeId,
  version,
}: Props) {
  const { today, type, records } = useTypeContext(
    propertyId,
    roomTypes,
    roomTypeId,
  );
  const previewKey = `standard-${roomTypeId}-${version}`;
  const preview = usePricingPreview(propertyId, previewKey);
  const number = Number(version.replace(/^v/i, ""));
  const record = records.standards.find((item) => item.version === number);
  const hrefs = pricingHrefs(propertyId, roomTypeId);

  return (
    <TypeLoader
      propertyId={propertyId}
      ready={Boolean(today)}
      found={Boolean(type)}
    >
      {!today || !type ? null : !record ? (
        <NotFound
          title="Rate record not found"
          text="This standard rate version isn't recorded for this room type."
          href={hrefs.type}
          label={`Back to ${type.name} pricing`}
        />
      ) : (
        (() => {
          const asOf = preview ?? today;
          const status = standardStatus(record, records.standards, asOf);
          const previous = currentStandard(
            records.standards.filter(
              (item) =>
                item.version !== record.version && item.from !== record.from,
            ),
            shiftDay(record.from, -1),
          );
          const scheduled = status === "scheduled";
          const crumbs = [
            { label: "Rooms & Inventory", href: hrefs.rooms },
            { label: "Rates & restrictions", href: hrefs.rates },
            { label: type.name, href: hrefs.type },
            {
              label: scheduled
                ? "Standard rate scheduled"
                : status === "effective"
                  ? "Standard rate effective"
                  : versionLabel(type.id, record.version),
            },
          ];
          const recordVersion = versionLabel(type.id, record.version);
          const canPreview = record.from > today && !record.replaced;

          return (
            <PricingFrame
              crumbs={crumbs}
              title={
                scheduled
                  ? "Standard rate scheduled"
                  : status === "effective"
                    ? "Standard rate effective"
                    : status === "replaced"
                      ? "Rate schedule replaced"
                      : "Standard rate superseded"
              }
              description={
                scheduled
                  ? "The new standard rate begins on the selected stay night."
                  : status === "effective"
                    ? `${longDate(record.from)} ${record.from.slice(0, 4)} · the new shared standard rate is effective.`
                    : status === "replaced"
                      ? "A later schedule for the same stay night replaced this version before it started."
                      : "A later standard rate now applies. This version is kept for history."
              }
              action={
                scheduled ? (
                  <Link href={`${hrefs.rates}/calendar`} className={action}>
                    View rate calendar
                  </Link>
                ) : (
                  <Link href={hrefs.type} className={action}>
                    View pricing
                  </Link>
                )
              }
            >
              <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
                <DetailsCard
                  title="Details"
                  rows={
                    scheduled
                      ? [
                          { label: "Room type", value: type.name },
                          {
                            label: "Current nightly rate",
                            value: previous
                              ? formatNaira(previous.amount)
                              : "—",
                          },
                          {
                            label: "New nightly rate",
                            value: formatNaira(record.amount),
                          },
                          {
                            label: "First effective stay night",
                            value: longDayLabel(record.from),
                          },
                          {
                            label: "Applies to",
                            value: "Direct + Marketplace",
                          },
                          { label: "Record version", value: recordVersion },
                          ...(record.reason
                            ? [{ label: "Reason", value: record.reason }]
                            : []),
                        ]
                      : [
                          { label: "Room type", value: type.name },
                          {
                            label: "Previous nightly rate",
                            value: previous
                              ? formatNaira(previous.amount)
                              : "—",
                          },
                          {
                            label:
                              status === "effective"
                                ? "Current nightly rate"
                                : "Nightly rate",
                            value: formatNaira(record.amount),
                          },
                          {
                            label: "First affected stay night",
                            value: longDayLabel(record.from),
                          },
                          {
                            label: "Applies to",
                            value: "Direct + Marketplace",
                          },
                          { label: "Version", value: recordVersion },
                          ...(record.reason
                            ? [{ label: "Reason", value: record.reason }]
                            : []),
                        ]
                  }
                />
                <div className="flex flex-col gap-4">
                  {scheduled ? (
                    <DetailsCard
                      title="Schedule"
                      rows={[
                        {
                          label: "Status",
                          value: <RecordPill status="scheduled" />,
                        },
                        { label: "Existing bookings", value: "Preserved" },
                        { label: "Valid holds", value: "Preserved" },
                      ]}
                    />
                  ) : (
                    <DetailsCard
                      title="Status"
                      rows={[
                        {
                          label: "Rate",
                          value: <RecordPill status={status} />,
                        },
                        { label: "Confirmed stays", value: "Unchanged" },
                        { label: "Valid holds", value: "Unchanged" },
                        { label: "Activity", value: "Recorded" },
                      ]}
                    />
                  )}
                  {scheduled ? (
                    <Note tone="info" title="Effective date">
                      The previous rate remains effective for earlier nights.
                      New quotes use the shared schedule.
                    </Note>
                  ) : status === "effective" ? (
                    <Note tone="success" title="Current nightly rate">
                      Eligible new quotes use the effective schedule. Previously
                      agreed prices stay unchanged.
                    </Note>
                  ) : (
                    <Note tone="info" title="Historical record">
                      Rate history retains previous effective values. Previously
                      agreed prices stay unchanged.
                    </Note>
                  )}
                </div>
              </div>
              {canPreview ? (
                <PreviewPill
                  options={[
                    {
                      label: "Scheduled",
                      active: !preview,
                      onSelect: () =>
                        setPricingPreview(propertyId, previewKey, null),
                    },
                    {
                      label: "Effective",
                      active: Boolean(preview),
                      onSelect: () =>
                        setPricingPreview(propertyId, previewKey, record.from),
                    },
                  ]}
                />
              ) : null}
            </PricingFrame>
          );
        })()
      )}
    </TypeLoader>
  );
}
