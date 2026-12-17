"use client";

import { useState } from "react";
import Link from "next/link";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import { useRegisteredRooms } from "@/lib/rooms/registration-store";
import { useRoomTypeDetails } from "@/lib/rooms/room-type-store";
import { cn } from "@/lib/utils/cn";
import { SelectMenu } from "../ui/select-menu";
import { comingSoon } from "./rates-restrictions";
import { outlineButton, primaryButton } from "./room-parts";
import {
  Breadcrumb,
  Note,
  Pill,
  SummaryRows,
  cardClasses,
  fieldInput,
  fieldLabel,
} from "./type-parts";

const reasons = [
  "Accommodation no longer offered",
  "Merged into another room type",
  "Converted to another use",
  "Permanent closure",
];

export function RetireRoomType({
  propertyId,
  roomType,
}: {
  propertyId: string;
  roomType: ApprovedRoomType;
}) {
  const details = useRoomTypeDetails(propertyId, roomType);
  const registered = useRegisteredRooms(propertyId).filter(
    (room) => room.roomTypeId === roomType.id,
  ).length;
  const [reason, setReason] = useState("");
  const [error, setError] = useState(false);
  const roomsHref = `/properties/${propertyId}/rooms`;

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb
        separator="slash"
        items={[
          { label: "Rooms & Inventory", href: roomsHref },
          { label: "Retire room type" },
        ]}
      />
      <header className="mt-2">
        <h1 className="text-heading font-bold text-ink">Retire room type</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Permanently withdraw the offer and retire its physical rooms only when
          safe.
        </p>
      </header>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">Details</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="retire-type" className={fieldLabel}>
                Room type <span className="text-danger">*</span>
              </label>
              <input
                id="retire-type"
                value={details.name}
                readOnly
                className={fieldInput}
              />
            </div>
            <div>
              <label htmlFor="retire-rooms" className={fieldLabel}>
                Registered rooms
              </label>
              <input
                id="retire-rooms"
                value={registered}
                readOnly
                className={fieldInput}
              />
            </div>
            <div>
              <p className={fieldLabel}>
                Reason <span className="text-danger">*</span>
              </p>
              <SelectMenu
                label="Reason"
                value={reason}
                placeholder="Select a reason"
                options={reasons.map((item) => ({ value: item, label: item }))}
                onChange={(value) => {
                  setReason(value);
                  setError(false);
                }}
                className="[&>button]:h-10"
              />
              {error ? (
                <p className="mt-1 text-xs text-danger">Select a reason.</p>
              ) : null}
            </div>
            <div>
              <label htmlFor="retire-action" className={fieldLabel}>
                Action
              </label>
              <input
                id="retire-action"
                value="Retire after validation"
                readOnly
                className={fieldInput}
              />
            </div>
          </div>
        </section>

        <div className="flex flex-col gap-4">
          <section className={cardClasses}>
            <h2 className="text-lg font-bold text-ink">Impact</h2>
            <SummaryRows
              className="mt-2"
              rows={[
                {
                  label: "Current offer",
                  value: (
                    <Pill tone={details.status === "active" ? "green" : "gray"}>
                      {details.status === "active" ? "Active" : "Inactive"}
                    </Pill>
                  ),
                },
                {
                  label: "Active physical rooms",
                  value: `${registered} → 0`,
                },
                { label: "New sales", value: "Stop on successful retirement" },
                { label: "History", value: "Retained" },
              ]}
            />
          </section>
          <Note tone="warning" title="Protect existing commitments">
            Check every affected physical space, stay, hold and date before
            retiring. Do not cancel or substitute automatically.
          </Note>
          <div className="flex justify-end gap-3">
            <Link
              href={`${roomsHref}/types/${roomType.id}`}
              className={cn(
                outlineButton,
                "h-10 border-line-strong px-4 text-[13px]",
              )}
            >
              Cancel
            </Link>
            <button
              type="button"
              onClick={() => {
                if (!reason) {
                  setError(true);
                  return;
                }
                comingSoon("Retirement review");
              }}
              className={cn(primaryButton, "h-10 px-4 text-[13px]")}
            >
              Review retirement
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
