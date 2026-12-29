"use client";

import Link from "next/link";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { FormAlert } from "@/components/ui/form-alert";
import { PageSpinner } from "@/components/ui/page-spinner";
import { fullDay } from "@/lib/front-desk/format";
import { useDayList, useDeskOverview } from "@/lib/front-desk/queries";
import { cn } from "@/lib/utils/cn";
import {
  ArrowButton,
  Callout,
  DeskDialog,
  Spinner,
  deskHrefs,
  primaryAction,
  secondaryAction,
} from "./front-desk-parts";

export { Spinner };

export type ArrivalFilterIntent = { offer?: string };

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone?: "amber" | "green";
}) {
  return (
    <div className="min-w-0 px-4 py-3 not-first:border-l not-first:border-line">
      <p className="text-xs text-ink-muted">{label}</p>
      <p
        className={cn(
          "mt-1 text-2xl font-bold text-ink",
          tone === "amber" && "text-[#d27b14]",
          tone === "green" && "text-success",
        )}
      >
        {value}
      </p>
    </div>
  );
}

const capacityNote =
  "Ready rooms are counted as vacant, Ready and unblocked right now. Payment and identity requirements are still checked separately. Actual room assignment happens only at check-in.";

export function ReadinessModal({
  today,
  onClose,
  onViewArrivals,
}: {
  today: string;
  onClose: () => void;
  onViewArrivals: (intent: ArrivalFilterIntent) => void;
}) {
  const { routeKey, property, can } = useWorkspace();
  const overview = useDeskOverview();
  const arrivals = useDayList("arrivals", today);
  const shortlet = property.propertyKind === "SHORTLET";
  const word = shortlet ? "unit" : "room";
  const subtitle = <>Today, {fullDay(today)} · Live planning snapshot</>;
  const failed = overview.error ?? arrivals.error;

  if (failed) {
    const retrying = overview.isFetching || arrivals.isFetching;
    return (
      <DeskDialog
        title="Arrival readiness"
        subtitle={subtitle}
        onClose={onClose}
        size="lg"
        footer={
          <>
            <button type="button" onClick={onClose} className={secondaryAction}>
              Close
            </button>
            <button
              type="button"
              disabled={retrying}
              aria-busy={retrying || undefined}
              onClick={() => {
                overview.refetch();
                arrivals.refetch();
              }}
              className={cn(primaryAction, "min-w-[104px]")}
            >
              {retrying ? <Spinner /> : "Try again"}
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <FormAlert error={failed} />
          <Callout
            tone="info"
            title="Check-in remains subject to live validation"
          >
            Room assignment requires a current availability and readiness check.
          </Callout>
        </div>
      </DeskDialog>
    );
  }

  if (!overview.data || !arrivals.data) {
    return (
      <DeskDialog
        title="Arrival readiness"
        subtitle={subtitle}
        onClose={onClose}
      >
        <PageSpinner />
      </DeskDialog>
    );
  }

  const hrefs = deskHrefs(routeKey);
  const pendingRows = arrivals.data.filter(
    (row) => row.status !== "CHECKED_IN" && row.status !== "CHECKED_OUT",
  );
  const pending = pendingRows.length;
  const ready = overview.data.totals.readyRooms;
  const byOffer = [
    ...pendingRows
      .reduce((map, row) => {
        map.set(row.offerName, (map.get(row.offerName) ?? 0) + 1);
        return map;
      }, new Map<string, number>())
      .entries(),
  ];

  return (
    <DeskDialog
      title="Arrival readiness"
      subtitle={subtitle}
      onClose={onClose}
      size="xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className={cn(secondaryAction, "mr-auto")}
          >
            Close
          </button>
          {pending === 0 ? (
            can("inventory.read") ? (
              <Link href={hrefs.physical} className={primaryAction}>
                View {shortlet ? "units" : "rooms"} &amp; inventory
              </Link>
            ) : null
          ) : (
            <button
              type="button"
              onClick={() => onViewArrivals({})}
              className={primaryAction}
            >
              View all arrivals
            </button>
          )}
        </>
      }
    >
      <div className="grid grid-cols-2 rounded-lg bg-[#f2f4f7]">
        <Stat label={`Pending ${word} stays`} value={pending} />
        <Stat
          label={`${shortlet ? "Units" : "Rooms"} ready now`}
          value={ready}
          tone={ready >= pending ? "green" : "amber"}
        />
      </div>

      <div className="mt-4 flex flex-col gap-3">
        {pending === 0 ? (
          <>
            <Callout tone="success" title={`No pending ${word} stays today`}>
              Every scheduled arrival has been checked in or otherwise resolved.
              Older unresolved arrivals are reviewed separately.
            </Callout>
            <Callout
              tone="info"
              title={`${shortlet ? "Units" : "Rooms"} ready now`}
            >
              This shows current vacant, Ready and unblocked physical{" "}
              {shortlet ? "units" : "rooms"}. Check Reservations for future
              bookings and availability.
            </Callout>
          </>
        ) : (
          <>
            <div className="overflow-x-auto rounded-lg border border-line">
              <table className="w-full min-w-[420px] border-collapse text-left text-[13px]">
                <thead>
                  <tr className="bg-[#f2f4f7] text-xs text-ink-muted">
                    <th scope="col" className="px-3.5 py-2.5 font-medium">
                      {shortlet ? "Booked offer / unit" : "Booked room type"}
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-medium">
                      Pending stays
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-medium">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {byOffer.map(([offer, count]) => (
                    <tr key={offer} className="border-t border-line">
                      <td className="px-3.5 py-3 font-semibold text-ink">
                        {offer}
                      </td>
                      <td className="px-3 py-3 font-semibold text-ink">
                        {count}
                      </td>
                      <td className="px-3 py-3">
                        <ArrowButton onClick={() => onViewArrivals({ offer })}>
                          View arrivals
                        </ArrowButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Callout tone="info" title="Ready rooms are not an assignment">
              {capacityNote}
            </Callout>
          </>
        )}
      </div>
    </DeskDialog>
  );
}
