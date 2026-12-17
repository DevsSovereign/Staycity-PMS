"use client";

import { useState } from "react";
import Link from "next/link";
import {
  nightsList,
  rangesLabel,
  specialNights,
  specialStatus,
  weekdaysLabel,
} from "@/lib/data/pricing-records";
import { longDayLabel } from "@/lib/data/restriction-records";
import { formatNaira } from "@/lib/data/room-rates";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import { usePricing } from "@/lib/rooms/pricing-store";
import { cn } from "@/lib/utils/cn";
import { primaryButton } from "./room-parts";
import { SpecialRateModal } from "./pricing-modals";
import {
  DetailsCard,
  NotFound,
  PricingFrame,
  RecordPill,
  TypeLoader,
  pricingHrefs,
  useTypeContext,
} from "./pricing-parts";
import { Note, linkClasses } from "./type-parts";

type Props = {
  propertyId: string;
  roomTypes: ApprovedRoomType[];
  roomTypeId: string;
  reference: string;
};

export function SpecialRateDetail({
  propertyId,
  roomTypes,
  roomTypeId,
  reference,
}: Props) {
  const { today, type, typeList, records } = useTypeContext(
    propertyId,
    roomTypes,
    roomTypeId,
  );
  const all = usePricing(propertyId);
  const [editing, setEditing] = useState(false);
  const hrefs = pricingHrefs(propertyId, roomTypeId);
  const special = records.specials.find(
    (item) => item.reference.toLowerCase() === reference.toLowerCase(),
  );

  if (!today || !type)
    return (
      <TypeLoader
        propertyId={propertyId}
        ready={Boolean(today)}
        found={Boolean(type)}
      >
        {null}
      </TypeLoader>
    );
  if (!special)
    return (
      <NotFound
        title="Special rate not found"
        text="This special rate isn't recorded for this room type."
        href={hrefs.type}
        label={`Back to ${type.name} pricing`}
      />
    );

  const status = specialStatus(special, today);
  const nights = specialNights(special);
  const open = status === "scheduled" || status === "effective";
  const replacing = all.specials.find(
    (item) => item.reference === special.replacedBy,
  );

  return (
    <PricingFrame
      crumbs={[
        { label: "Rooms & Inventory", href: hrefs.rooms },
        { label: "Rates & restrictions", href: hrefs.rates },
        { label: type.name, href: hrefs.type },
        { label: special.name },
      ]}
      title={special.name}
      description={
        nights.length
          ? `The shared special rate ${status === "ended" ? "replaced" : "replaces"} the standard rate on ${nightsList(nights, true)}.`
          : "Every night of this special rate has been replaced by a later special rate."
      }
      action={
        open ? (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className={cn(primaryButton, "h-10 min-w-[150px] px-4 text-[13px]")}
          >
            Edit schedule
          </button>
        ) : null
      }
    >
      <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
        <DetailsCard
          title="Details"
          rows={[
            { label: "Room type", value: type.name },
            { label: "First night", value: longDayLabel(special.from) },
            {
              label: "First night after rate",
              value: longDayLabel(special.until),
            },
            { label: "Weekdays", value: weekdaysLabel(special.weekdays, true) },
            { label: "Nightly special", value: formatNaira(special.amount) },
            { label: "Applies to", value: "Direct + Marketplace" },
            ...(special.excluded.length
              ? [
                  {
                    label: "Replaced nights",
                    value: replacing ? (
                      <Link
                        href={hrefs.special(replacing.reference)}
                        className={linkClasses}
                      >
                        {rangesLabel(special.excluded)} · {replacing.name}
                      </Link>
                    ) : (
                      rangesLabel(special.excluded)
                    ),
                  },
                ]
              : []),
          ]}
        />
        <div className="flex flex-col gap-4">
          <DetailsCard
            title="Rate state"
            rows={[
              { label: "Status", value: <RecordPill status={status} /> },
              {
                label: "Version",
                value: `${special.reference} · v${special.version}`,
              },
              { label: "Source", value: "Property management" },
              { label: "Existing terms", value: "Protected" },
            ]}
          />
          <Note tone="info" title="Manage prospectively">
            Edit the schedule prospectively. Existing confirmed or held terms
            are not repriced.
          </Note>
        </div>
      </div>
      {editing ? (
        <SpecialRateModal
          propertyId={propertyId}
          types={typeList}
          initialTypeId={type.id}
          specials={all.specials}
          standards={all.standards}
          editing={special}
          onClose={() => setEditing(false)}
        />
      ) : null}
    </PricingFrame>
  );
}
