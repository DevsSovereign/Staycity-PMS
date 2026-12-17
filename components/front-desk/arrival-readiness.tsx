"use client";

import { useState } from "react";
import Link from "next/link";
import {
  blockLabel,
  eligibilityOf,
  fullDay,
  pendingStays,
  activeArrivals,
  readinessOf,
  readyNow,
  stayRange,
  type DeskData,
  type Eligibility,
} from "@/lib/data/front-desk";
import { setDeskPreview } from "@/lib/front-desk/front-desk-store";
import { cn } from "@/lib/utils/cn";
import {
  ArrowButton,
  ArrowLink,
  Callout,
  DeskDialog,
  Pill,
  HousekeepingTag,
  deskHrefs,
  primaryAction,
  secondaryAction,
  type Tone,
} from "./front-desk-parts";

export type ArrivalFilterIntent = { typeId?: string };

function Snapshot({ today, live = true }: { today: string; live?: boolean }) {
  return (
    <>
      Today, {fullDay(today)} ·{" "}
      {live ? "Live planning snapshot" : "Availability and room condition"}
    </>
  );
}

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
  "Capacity considers each booked offer, its stay dates, occupancy, housekeeping and blockers, without allocating the same room twice. Payment and identity requirements are still checked separately. Actual room assignment happens only at check-in.";

export function ReadinessModal({
  propertyId,
  data,
  today,
  failed,
  onClose,
  onViewArrivals,
  onReviewType,
}: {
  propertyId: string;
  data: DeskData;
  today: string;
  failed: boolean;
  onClose: () => void;
  onViewArrivals: (intent: ArrivalFilterIntent) => void;
  onReviewType: (typeId: string) => void;
}) {
  const [retrying, setRetrying] = useState(false);
  const shortlet = data.type === "shortlet";
  const rows = readinessOf(data);
  const pending = rows.reduce((sum, row) => sum + row.pending, 0);
  const atRisk = rows.reduce((sum, row) => sum + row.atRisk, 0);
  const ready = data.rooms.filter(readyNow).length;
  const word = shortlet ? "unit" : "room";
  const subtitle = <Snapshot today={today} />;

  if (failed) {
    return (
      <DeskDialog
        title="Arrival readiness"
        subtitle={subtitle}
        onClose={onClose}
        size="lg"
        busy={retrying}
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
                setRetrying(true);
                setTimeout(() => {
                  setRetrying(false);
                  setDeskPreview({ scenario: "live" });
                }, 900);
              }}
              className={cn(primaryAction, "min-w-[104px]")}
            >
              {retrying ? <Spinner /> : "Try again"}
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <Callout tone="danger" title="Unable to verify room readiness">
            The current readiness assessment is unavailable. Do not assume that
            all rooms are ready or assign a room from stale information.
          </Callout>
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

  const hrefs = deskHrefs(propertyId);
  const riskRow = rows.find((row) => row.atRisk > 0);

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
            <Link href={hrefs.physical} className={primaryAction}>
              View {shortlet ? "units" : "rooms"} &amp; inventory
            </Link>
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
      <div className="grid grid-cols-3 rounded-lg bg-[#f2f4f7]">
        <Stat label={`Pending ${word} stays`} value={pending} />
        <Stat
          label={`${shortlet ? "Units" : "Rooms"} ready now`}
          value={ready}
        />
        <Stat
          label={`${shortlet ? "Unit" : "Room"} stays at risk`}
          value={atRisk}
          tone={atRisk > 0 ? "amber" : "green"}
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
            {atRisk > 0 && riskRow ? (
              shortlet && riskRow.type.unit ? (
                <Callout
                  tone="warning"
                  title={`${atRisk} booked unit${atRisk === 1 ? " needs" : "s need"} attention`}
                >
                  {riskRow.type.unit} is the exact unit booked and is not Ready.
                  Other available apartments are not automatic replacements.
                </Callout>
              ) : (
                <Callout
                  tone="warning"
                  title={`${atRisk} ${word} stay${atRisk === 1 ? "" : "s"} at risk`}
                >
                  {riskRow.type.name} has no eligible Ready {word} for the
                  remaining stays. Review the affected arrivals and {word}{" "}
                  conditions.
                </Callout>
              )
            ) : (
              <Callout
                tone="success"
                title={`All pending ${word} stays can be accommodated`}
              >
                There is sufficient eligible Ready capacity for the pending{" "}
                {word} stays right now.
              </Callout>
            )}
            <div className="overflow-x-auto rounded-lg border border-line">
              <table className="w-full min-w-[560px] border-collapse text-left text-[13px]">
                <thead>
                  <tr className="bg-[#f2f4f7] text-xs text-ink-muted">
                    <th scope="col" className="px-3.5 py-2.5 font-medium">
                      {shortlet ? "Booked offer / unit" : "Booked room type"}
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-medium">
                      Pending stays
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-medium">
                      Eligible capacity*
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-medium">
                      At risk
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-medium">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr
                      key={row.type.id}
                      className={cn(
                        "border-t border-line",
                        row.atRisk > 0 && "bg-[#fffaf3]",
                      )}
                    >
                      <td className="px-3.5 py-3">
                        <p className="font-semibold text-ink">
                          {row.type.name}
                        </p>
                        {shortlet ? (
                          <p className="text-[11px] text-ink-subtle">
                            {row.type.pooled
                              ? "Pooled · identical units"
                              : `Specific · ${row.type.unit}`}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-3 py-3 font-semibold text-ink">
                        {row.pending}
                      </td>
                      <td
                        className={cn(
                          "px-3 py-3 font-semibold",
                          row.capacity === row.pending
                            ? "text-success"
                            : "text-ink",
                        )}
                      >
                        {row.capacity}
                      </td>
                      <td className="px-3 py-3">
                        {row.atRisk > 0 ? (
                          <Pill tone="amber">{row.atRisk} at risk</Pill>
                        ) : (
                          <Pill tone="green">0</Pill>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-col items-start gap-1">
                          <ArrowButton
                            onClick={() =>
                              onViewArrivals({ typeId: row.type.id })
                            }
                          >
                            View arrivals
                          </ArrowButton>
                          {row.atRisk > 0 ? (
                            <ArrowButton
                              onClick={() => onReviewType(row.type.id)}
                            >
                              {shortlet && row.type.unit
                                ? "Review unit"
                                : "Review rooms"}
                            </ArrowButton>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Callout
              tone="info"
              title="*Eligible capacity is not an assignment"
            >
              {capacityNote}
            </Callout>
          </>
        )}
      </div>
    </DeskDialog>
  );
}

const eligibilityPills: Record<Eligibility, { tone: Tone; label: string }> = {
  eligible: { tone: "green", label: "Eligible" },
  occupied: { tone: "amber", label: "Still occupied" },
  "not-ready": { tone: "amber", label: "Not Ready" },
  blocked: { tone: "amber", label: "Blocked" },
  "date-conflict": { tone: "amber", label: "Date conflict" },
};

export function TypeReadinessModal({
  propertyId,
  data,
  today,
  typeId,
  onBack,
  onClose,
  onViewArrivals,
}: {
  propertyId: string;
  data: DeskData;
  today: string;
  typeId: string;
  onBack: () => void;
  onClose: () => void;
  onViewArrivals: (intent: ArrivalFilterIntent) => void;
}) {
  const hrefs = deskHrefs(propertyId);
  const type = data.types.find((item) => item.id === typeId);
  if (!type) return null;
  const specific = data.type === "shortlet" && Boolean(type.unit);
  const affected = activeArrivals(data).filter((arrival) =>
    pendingStays(arrival).some((stay) => stay.typeId === typeId),
  );
  const start = affected.map((a) => a.checkIn).sort()[0] ?? today;
  const end =
    affected
      .map((a) => a.checkOut)
      .sort()
      .at(-1) ?? today;
  const rooms = data.rooms.filter(
    (room) => room.typeId === typeId && !room.filler,
  );
  const stays = affected.reduce(
    (sum, arrival) =>
      sum + pendingStays(arrival).filter((s) => s.typeId === typeId).length,
    0,
  );
  const names = affected.map(
    (arrival) =>
      `${arrival.guest} (${stayRange(arrival.checkIn, arrival.checkOut, false)})`,
  );
  const nameList =
    names.length > 1
      ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`
      : (names[0] ?? "");
  const booked = affected[0];

  const actionFor = (status: Eligibility, occupant: string | null) => {
    if (status === "occupied" && occupant)
      return (
        <ArrowLink href={hrefs.reservation(occupant)}>View stay</ArrowLink>
      );
    if (status === "not-ready")
      return <ArrowLink href={hrefs.housekeeping}>Housekeeping</ArrowLink>;
    if (status === "blocked")
      return <ArrowLink href={hrefs.maintenance}>Maintenance</ArrowLink>;
    if (status === "date-conflict")
      return <ArrowLink href={hrefs.calendar}>View calendar</ArrowLink>;
    return <span className="text-ink-subtle">—</span>;
  };

  return (
    <DeskDialog
      title={
        specific
          ? `${type.name} · ${type.unit} readiness`
          : `${type.name} readiness`
      }
      subtitle={<Snapshot today={today} live={false} />}
      onClose={onClose}
      size="xl"
      footer={
        <>
          <button
            type="button"
            onClick={onBack}
            className={cn(secondaryAction, "mr-auto")}
          >
            Back
          </button>
          <button
            type="button"
            onClick={() => onViewArrivals({ typeId })}
            className={primaryAction}
          >
            View affected arrivals
          </button>
        </>
      }
    >
      {specific && booked ? (
        <Callout tone="warning" title="Specific unit reserved">
          {booked.reference} · {booked.guest} ·{" "}
          {stayRange(booked.checkIn, booked.checkOut)}. The booked unit cannot
          be substituted here.
        </Callout>
      ) : (
        <Callout
          tone="warning"
          title="No eligible Ready rooms for the affected stays"
        >
          {stays} pending room stay{stays === 1 ? "" : "s"} · {nameList}
        </Callout>
      )}

      <h3 className="mt-4 mb-2 text-sm font-bold text-ink">
        {specific ? "Physical unit condition" : "Physical room conditions"}
      </h3>
      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full min-w-[600px] border-collapse text-left text-[13px]">
          <thead>
            <tr className="bg-[#f2f4f7] text-xs text-ink-muted">
              {[
                specific ? "Unit" : "Room",
                "Occupancy",
                "Housekeeping",
                "Block / restriction",
                "Eligibility",
                "Action",
              ].map((label) => (
                <th
                  key={label}
                  scope="col"
                  className="px-3 py-2.5 font-medium whitespace-nowrap"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rooms.map((room) => {
              const status = eligibilityOf(room, start, end);
              const pill = eligibilityPills[status];
              return (
                <tr key={room.id} className="border-t border-line">
                  <td className="px-3 py-3 font-semibold whitespace-nowrap text-ink">
                    {room.name}
                  </td>
                  <td className="px-3 py-3">
                    {room.occupiedBy ? (
                      <Pill tone="blue">Occupied</Pill>
                    ) : (
                      <Pill tone="gray">Vacant</Pill>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <HousekeepingTag state={room.housekeeping} />
                  </td>
                  <td className="px-3 py-3">
                    {room.block ? (
                      <span
                        className={cn(
                          "whitespace-nowrap",
                          room.block.kind === "maintenance"
                            ? "font-medium text-danger"
                            : "text-ink",
                        )}
                      >
                        {blockLabel(room.block)}
                      </span>
                    ) : (
                      <span className="text-ink-subtle">None</span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <Pill tone={pill.tone}>
                      {specific && status !== "eligible"
                        ? "Not eligible"
                        : pill.label}
                    </Pill>
                  </td>
                  <td className="px-3 py-3">
                    {actionFor(status, room.occupiedBy)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-col gap-3">
        {specific ? (
          <>
            <Callout tone="info" title="Resolve the underlying condition">
              {type.unit} must be marked Ready by Housekeeping before check-in.
              If it cannot be made available, use the established reservation
              amendment or Support route.
            </Callout>
            <Callout tone="info" title="Booked unit remains reserved">
              This is a read-only view. The booked identity is retained.
              Check-in requires that exact unit to be Ready and available.
            </Callout>
          </>
        ) : (
          <>
            <Callout tone="info" title="Resolve the underlying condition">
              Use Housekeeping for room readiness, Maintenance for blockers, the
              Reservations calendar for date conflicts, or Departures for
              occupied rooms. Front Desk cannot override readiness or release a
              block.
            </Callout>
            <Callout tone="info" title="No allocation has been made">
              This is a read-only view. Check-in remains the only place to
              allocate a physical room from the booked pool.
            </Callout>
          </>
        )}
      </div>
    </DeskDialog>
  );
}

export function Spinner() {
  return (
    <span
      aria-label="Loading"
      className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
    />
  );
}
