"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { properties } from "@/lib/data/properties";
import { formatNaira } from "@/lib/data/room-rates";
import {
  compareRoomNames,
  type ApprovedRoomType,
} from "@/lib/data/room-registration";
import { maxPhotos, minPhotos, plural } from "@/lib/data/room-type-details";
import {
  assessRooms,
  useRegisteredRooms,
} from "@/lib/rooms/registration-store";
import {
  activateRoomType,
  useRoomTypeDetails,
} from "@/lib/rooms/room-type-store";
import { useAccount } from "@/lib/settings/settings-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import { Checkbox } from "../ui/checkbox";
import { Modal, ModalButton, ModalFooter } from "../ui/modal";
import { outlineButton, primaryButton } from "./room-parts";
import {
  Breadcrumb,
  Note,
  Pill,
  SummaryRows,
  cardClasses,
  type PillTone,
} from "./type-parts";

export type RequirementStatus =
  "Complete" | "Incomplete" | "In progress" | "Not started";

export const requirementTones: Record<RequirementStatus, PillTone> = {
  Complete: "green",
  Incomplete: "amber",
  "In progress": "blue",
  "Not started": "gray",
};

export function useActivation(
  propertyId: string,
  roomType: { id: string; name: string },
) {
  const details = useRoomTypeDetails(propertyId, roomType);
  const rooms = useRegisteredRooms(propertyId)
    .filter((room) => room.roomTypeId === roomType.id)
    .sort((a, b) => compareRoomNames(a.name, b.name));
  const assessed = rooms.filter(
    (room) => room.housekeeping !== "not-assessed",
  ).length;
  const content: RequirementStatus =
    details.name &&
    details.description &&
    details.photos.length >= minPhotos &&
    details.photos.length <= maxPhotos
      ? "Complete"
      : "Incomplete";
  const listing: RequirementStatus =
    content === "Complete" && details.nightlyRate > 0
      ? "Complete"
      : "Incomplete";
  const registration: RequirementStatus = rooms.length
    ? "Complete"
    : "Incomplete";
  const assessment: RequirementStatus =
    rooms.length && assessed === rooms.length
      ? "Complete"
      : assessed
        ? "In progress"
        : "Not started";
  const rates: RequirementStatus =
    details.nightlyRate > 0 ? "Complete" : "Incomplete";
  return {
    details,
    rooms,
    assessed,
    content,
    listing,
    registration,
    assessment,
    rates,
    ready:
      content === "Complete" &&
      registration === "Complete" &&
      assessment === "Complete" &&
      rates === "Complete",
  };
}

export function AssessRoomsModal({
  propertyId,
  rooms,
  onClose,
}: {
  propertyId: string;
  rooms: { id: string; name: string }[];
  onClose: () => void;
}) {
  const [selected, setSelected] = useState(() => rooms.map((room) => room.id));
  const [pending, setPending] = useState(false);

  const confirm = async () => {
    setPending(true);
    await wait(700);
    assessRooms(propertyId, selected, "ready");
    toast({
      title: "Assessment recorded",
      description: `${plural(selected.length, "room")} marked Ready.`,
      tone: "success",
    });
    onClose();
  };

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      title="Record room assessment"
      description="Confirm the rooms that passed their housekeeping assessment."
    >
      <ul className="divide-y divide-line rounded-lg border border-line">
        {rooms.map((room) => (
          <li key={room.id}>
            <label className="flex cursor-pointer items-center gap-3 px-3.5 py-2.5 text-[13px] text-ink">
              <Checkbox
                checked={selected.includes(room.id)}
                onChange={(event) =>
                  setSelected((value) =>
                    event.target.checked
                      ? [...value, room.id]
                      : value.filter((id) => id !== room.id),
                  )
                }
              />
              <span className="font-semibold">Room {room.name}</span>
              <span className="ml-auto text-xs text-ink-muted">
                Not assessed
              </span>
            </label>
          </li>
        ))}
      </ul>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton
          onClick={confirm}
          pending={pending}
          disabled={!selected.length}
        >
          Mark as Ready
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

export function ActivateRoomType({
  propertyId,
  roomType,
}: {
  propertyId: string;
  roomType: ApprovedRoomType;
}) {
  const router = useRouter();
  const account = useAccount();
  const activation = useActivation(propertyId, roomType);
  const { details } = activation;
  const [confirmed, setConfirmed] = useState(false);
  const [pending, setPending] = useState(false);
  const roomsHref = `/properties/${propertyId}/rooms`;
  const typeHref = `${roomsHref}/types/${roomType.id}`;
  const published =
    properties.find((property) => property.id === propertyId)?.isPublished ??
    false;
  const alreadyActive = details.status === "active" && !pending;

  const rows: {
    requirement: string;
    status: RequirementStatus | "Ready";
    detail: string;
  }[] = [
    {
      requirement: "Public content is ready",
      status: activation.content,
      detail: `${details.photos.length} current photos`,
    },
    {
      requirement: "Physical registration",
      status: activation.registration,
      detail: `${activation.rooms.length} compatible ${activation.rooms.length === 1 ? "room" : "rooms"}`,
    },
    {
      requirement: "Assessment",
      status: activation.assessment,
      detail: `${activation.assessed} assessed ${activation.assessed === 1 ? "room" : "rooms"}`,
    },
    {
      requirement: "Rates & guest terms",
      status: activation.rates,
      detail: details.nightlyRate
        ? `${formatNaira(details.nightlyRate)} nightly`
        : "No nightly rate",
    },
    {
      requirement: "Sales settings",
      status: "Ready",
      detail: "Direct + Marketplace",
    },
  ];

  const activate = async () => {
    setPending(true);
    await wait(1000);
    activateRoomType(propertyId, roomType, account.name);
    router.push(`${typeHref}?saved=1`);
  };

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb
        separator="slash"
        items={[
          { label: "Rooms & Inventory", href: roomsHref },
          { label: "Activate accommodation" },
        ]}
      />
      <header className="mt-2">
        <h1 className="text-heading font-bold text-ink">
          Activate accommodation
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Review the completed items before this guest-facing offer goes live
          and confirm its accuracy.
        </p>
      </header>

      {alreadyActive ? (
        <section
          className={cn(
            cardClasses,
            "mt-5 flex flex-col items-center py-12 text-center",
          )}
        >
          <p className="text-base font-bold text-ink">
            {details.name} is already active
          </p>
          <p className="mt-1 text-[13px] text-ink-muted">
            This offer is open for eligible new sales.
          </p>
          <Link
            href={typeHref}
            className={cn(primaryButton, "mt-4 h-10 px-4 text-[13px]")}
          >
            View room type
          </Link>
        </section>
      ) : (
        <>
          <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
            <section className={cardClasses}>
              <h2 className="text-lg font-bold text-ink">
                Activation checklist
              </h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[480px] text-left text-[13px]">
                  <thead>
                    <tr className="bg-canvas text-xs text-ink-muted">
                      <th
                        scope="col"
                        className="rounded-l-lg px-3 py-2.5 font-semibold"
                      >
                        Requirement
                      </th>
                      <th scope="col" className="px-3 py-2.5 font-semibold">
                        Status
                      </th>
                      <th
                        scope="col"
                        className="rounded-r-lg px-3 py-2.5 font-semibold"
                      >
                        Details
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr
                        key={row.requirement}
                        className="border-b border-line last:border-b-0"
                      >
                        <td className="px-3 py-3 font-semibold text-ink">
                          {row.requirement}
                        </td>
                        <td className="px-3 py-3">
                          <Pill
                            tone={
                              row.status === "Ready"
                                ? "blue"
                                : requirementTones[row.status]
                            }
                          >
                            {row.status}
                          </Pill>
                        </td>
                        <td className="px-3 py-3 text-ink">{row.detail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-lg bg-canvas px-3.5 py-3 text-[13px] text-ink">
                <Checkbox
                  className="mt-px"
                  checked={confirmed}
                  disabled={!activation.ready || pending}
                  onChange={(event) => setConfirmed(event.target.checked)}
                />
                I confirm this accommodation name and all guest-facing details
                are accurate.
              </label>
              {!activation.ready ? (
                <p className="mt-2 text-xs text-ink-muted">
                  Complete every requirement before activating this offer.
                </p>
              ) : null}
            </section>

            <div className="flex flex-col gap-4">
              <section className={cardClasses}>
                <h2 className="text-lg font-bold text-ink">
                  Publication context
                </h2>
                <SummaryRows
                  className="mt-2"
                  rows={[
                    {
                      label: "Property",
                      value: (
                        <Pill tone={published ? "green" : "gray"}>
                          {published ? "Published" : "Unpublished"}
                        </Pill>
                      ),
                    },
                    {
                      label: "Offer",
                      value: <Pill tone="gray">Draft</Pill>,
                    },
                    {
                      label: "After activation",
                      value: <Pill tone="green">Active</Pill>,
                    },
                    { label: "New sales", value: "Subject to eligibility" },
                  ]}
                />
              </section>
              <Note tone="info" title="No routine approval">
                Activation uses system validation. Significant changes are
                recorded for oversight.
              </Note>
            </div>
          </div>
          <div className="mt-5 flex justify-end gap-3">
            <Link
              href={typeHref}
              className={cn(
                outlineButton,
                "h-10 border-line-strong px-4 text-[13px]",
                pending && "pointer-events-none opacity-60",
              )}
            >
              Back
            </Link>
            <button
              type="button"
              onClick={activate}
              disabled={!activation.ready || !confirmed || pending}
              aria-busy={pending || undefined}
              className={cn(
                primaryButton,
                "h-10 min-w-[160px] px-4 text-[13px]",
                pending && "disabled:bg-brand-500",
              )}
            >
              {pending ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-label="Activating room type"
                />
              ) : (
                "Activate room type"
              )}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
