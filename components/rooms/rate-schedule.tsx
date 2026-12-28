"use client";

import Link from "next/link";
import { scheduleAuthor, scheduleStatus } from "@/lib/api/rates";
import { cn } from "@/lib/utils/cn";
import { primaryButton } from "./room-parts";
import {
  DetailsCard,
  Loading,
  NotFound,
  PricingFrame,
  RecordPill,
  formatMoney,
  longDate,
  longDayLabel,
  longStamp,
  offerName,
  useSchedules,
  useTypeContext,
} from "./pricing-parts";
import { Note } from "./type-parts";

const action = cn(primaryButton, "h-10 min-w-[150px] px-4 text-[13px]");

export function RateSchedule({
  roomTypeId,
  scheduleId,
}: {
  roomTypeId: string;
  scheduleId: string;
}) {
  const { today, offers, offer, hrefs, notFound } = useTypeContext(roomTypeId);
  const schedules = useSchedules(roomTypeId);

  return (
    <Loading queries={[offers, schedules]}>
      {() => {
        if (!today) return null;
        if (!offer) return notFound;
        const name = offerName(offer);
        const all = schedules.data ?? [];
        const record = all.find((item) => item.id === scheduleId);
        if (!record)
          return (
            <NotFound
              title="Rate record not found"
              text="This standard rate isn't recorded for this room type."
              href={hrefs.type}
              label={`Back to ${name} pricing`}
            />
          );
        const status = scheduleStatus(record, today);
        const previous = all
          .filter(
            (item) =>
              item.kind === "STANDARD" &&
              item.id !== record.id &&
              item.startDate < record.startDate,
          )
          .sort((a, b) => b.startDate.localeCompare(a.startDate))[0];
        const scheduled = status === "scheduled";
        const currency = offer.currency;
        const author = scheduleAuthor(record);
        const extra = [
          ...(record.endDate
            ? [
                {
                  label: "Last stay night",
                  value: longDayLabel(record.endDate),
                },
              ]
            : []),
          ...(record.weekendRate !== null && record.weekendRate !== undefined
            ? [
                {
                  label: "Weekend rate",
                  value: formatMoney(record.weekendRate, currency),
                },
              ]
            : []),
          ...(record.reason ? [{ label: "Reason", value: record.reason }] : []),
          ...(author ? [{ label: "Created by", value: author }] : []),
          ...(record.createdAt
            ? [{ label: "Created", value: longStamp(record.createdAt) }]
            : []),
        ];

        return (
          <PricingFrame
            crumbs={[
              { label: "Rooms & Inventory", href: hrefs.rooms },
              { label: "Rates & restrictions", href: hrefs.rates },
              { label: name, href: hrefs.type },
              {
                label: scheduled
                  ? "Standard rate scheduled"
                  : status === "effective"
                    ? "Standard rate effective"
                    : "Standard rate",
              },
            ]}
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
                  ? `${longDate(record.startDate)} ${record.startDate.slice(0, 4)} · the new shared standard rate is effective.`
                  : status === "replaced"
                    ? "This schedule was ended before it started."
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
                rows={[
                  { label: "Room type", value: name },
                  {
                    label: scheduled
                      ? "Current nightly rate"
                      : "Previous nightly rate",
                    value: previous
                      ? formatMoney(previous.nightlyRate, currency)
                      : "—",
                  },
                  {
                    label: scheduled
                      ? "New nightly rate"
                      : status === "effective"
                        ? "Current nightly rate"
                        : "Nightly rate",
                    value: formatMoney(record.nightlyRate, currency),
                  },
                  {
                    label: scheduled
                      ? "First effective stay night"
                      : "First affected stay night",
                    value: longDayLabel(record.startDate),
                  },
                  { label: "Applies to", value: "Direct + Marketplace" },
                  ...extra,
                ]}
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
                      { label: "Rate", value: <RecordPill status={status} /> },
                      { label: "Confirmed stays", value: "Unchanged" },
                      { label: "Valid holds", value: "Unchanged" },
                      ...(record.endedAt
                        ? [
                            {
                              label: "Ended",
                              value: longStamp(record.endedAt),
                            },
                          ]
                        : []),
                      ...((record.endReason ?? record.endedReason)
                        ? [
                            {
                              label: "Reason for ending",
                              value: (record.endReason ?? record.endedReason)!,
                            },
                          ]
                        : []),
                    ]}
                  />
                )}
                {scheduled ? (
                  <Note tone="info" title="Effective date">
                    The previous rate remains effective for earlier nights. New
                    quotes use the shared schedule.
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
          </PricingFrame>
        );
      }}
    </Loading>
  );
}
