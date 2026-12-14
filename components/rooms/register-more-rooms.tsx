"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  compareRoomNames,
  expandRange,
  formatRoomRanges,
  parseRoomList,
  type ApprovedRoomType,
} from "@/lib/data/room-registration";
import { plural } from "@/lib/data/room-type-details";
import {
  registerRooms,
  useRegisteredRooms,
  useRegistrationBatch,
} from "@/lib/rooms/registration-store";
import {
  recordRoomTypeActivity,
  useAllRoomTypeDetails,
  useRoomTypeList,
} from "@/lib/rooms/room-type-store";
import { useAccount } from "@/lib/settings/settings-store";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import { SelectMenu } from "../ui/select-menu";
import { outlineButton, primaryButton } from "./room-parts";
import {
  Breadcrumb,
  Note,
  Pill,
  SummaryRows,
  TypePhoto,
  cardClasses,
  fieldInput,
  fieldLabel,
} from "./type-parts";

type Method = "single" | "range" | "list";

const methodOptions: { value: Method; label: string }[] = [
  { value: "single", label: "Single room" },
  { value: "range", label: "Number range" },
  { value: "list", label: "Paste a list" },
];

const numberWords = [
  "Zero",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
];

function Required() {
  return <span className="text-danger">*</span>;
}

function ErrorText({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} className="mt-1 text-xs text-danger">
      {message}
    </p>
  ) : null;
}

export function RegisterAdditionalRooms({
  propertyId,
  roomType,
  roomTypes,
}: {
  propertyId: string;
  roomType: ApprovedRoomType;
  roomTypes: ApprovedRoomType[];
}) {
  const router = useRouter();
  const account = useAccount();
  const rooms = useRegisteredRooms(propertyId);
  const allDetails = useAllRoomTypeDetails(propertyId, roomTypes);
  const [typeId, setTypeId] = useState(roomType.id);
  const [method, setMethod] = useState<Method>("range");
  const [single, setSingle] = useState("");
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [list, setList] = useState("");
  const [floor, setFloor] = useState("");
  const [building, setBuilding] = useState("");
  const [notes, setNotes] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState(false);

  const roomsHref = `/properties/${propertyId}/rooms`;
  const typeHref = `${roomsHref}/types/${roomType.id}`;
  const typeIndex = Math.max(
    roomTypes.findIndex((item) => item.id === typeId),
    0,
  );
  const selectedDetails = allDetails[typeIndex];
  const routeDetails =
    allDetails[roomTypes.findIndex((item) => item.id === roomType.id)];

  const names =
    method === "single"
      ? single.trim()
        ? [single.trim()]
        : []
      : method === "range"
        ? expandRange(first, last)
        : parseRoomList(list);
  const existing = new Set(rooms.map((room) => room.name.toLowerCase()));
  const duplicates = names.filter((name) => existing.has(name.toLowerCase()));
  const registeredNow = rooms.filter(
    (room) => room.roomTypeId === typeId,
  ).length;

  const errors: Record<string, string | undefined> = {};
  if (submitted) {
    if (method === "single" && !single.trim())
      errors.single = "Enter a room identifier.";
    if (method === "range") {
      if (!first.trim()) errors.first = "Enter the first room identifier.";
      if (!last.trim()) errors.last = "Enter the last room identifier.";
      if (first.trim() && last.trim() && !names.length)
        errors.last = "Enter a numeric range of up to 200 rooms.";
    }
    if (method === "list" && !names.length)
      errors.list = "Enter at least one room identifier.";
  }
  const duplicateMessage = duplicates.length
    ? duplicates.length === 1
      ? `Room ${duplicates[0]} is already registered.`
      : `Rooms ${formatRoomRanges(duplicates)} are already registered.`
    : undefined;
  const identifierKey =
    method === "single" ? "single" : method === "range" ? "last" : "list";
  if (duplicateMessage) errors[identifierKey] = duplicateMessage;

  const count = duplicates.length ? 0 : names.length;
  const eligibility = count
    ? `${count === 1 ? "Room" : "Rooms"} ${formatRoomRanges(names)} ${count === 1 ? "becomes" : "become"} eligible for assignment once assessed and Ready, subject to current blocks and bookings.`
    : "New rooms become eligible for assignment once assessed and Ready, subject to current blocks and bookings.";

  const submit = async () => {
    setSubmitted(true);
    if (!count) return;
    setPending(true);
    await wait(900);
    const batch = registerRooms(propertyId, typeId, names, {
      floor: floor.trim() || undefined,
      building: building.trim() || undefined,
      notes: notes.trim() || undefined,
    });
    recordRoomTypeActivity(propertyId, typeId, {
      kind: "rooms",
      title: "Rooms registered",
      summary: `${plural(count, "physical room")} added.`,
      by: account.name,
      changes: [
        {
          field: "Physical rooms",
          before: `${registeredNow} registered`,
          after: `${registeredNow + count} registered · ${formatRoomRanges(names)} added`,
        },
      ],
    });
    router.push(`${roomsHref}/registered?batch=${batch}`);
  };

  const describedBy = (key: string) =>
    errors[key] ? `${key}-error` : undefined;

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb
        items={[
          { label: "Rooms & Inventory", href: roomsHref },
          { label: "Room types", href: `${roomsHref}/types` },
          { label: routeDetails?.name ?? roomType.name, href: typeHref },
          { label: "Register rooms" },
        ]}
      />
      <header className="mt-2">
        <h1 className="text-heading font-bold text-ink">
          Register additional rooms
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Register physical rooms under this type using one room, a number range
          or a pasted list.
        </p>
      </header>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">Registration details</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <p className={fieldLabel}>
                Room type <Required />
              </p>
              <SelectMenu
                label="Room type"
                value={typeId}
                options={roomTypes.map((item, index) => ({
                  value: item.id,
                  label: allDetails[index]?.name ?? item.name,
                }))}
                onChange={setTypeId}
                className="[&>button]:h-10"
              />
            </div>
            <div>
              <p className={fieldLabel}>
                Registration method <Required />
              </p>
              <SelectMenu
                label="Registration method"
                value={method}
                options={methodOptions}
                onChange={(value) => setMethod(value as Method)}
                className="[&>button]:h-10"
              />
            </div>

            {method === "single" ? (
              <div className="sm:col-span-2">
                <label htmlFor="single" className={fieldLabel}>
                  Room identifier <Required />
                </label>
                <input
                  id="single"
                  value={single}
                  onChange={(event) => setSingle(event.target.value)}
                  placeholder="e.g. 211"
                  aria-invalid={Boolean(errors.single)}
                  aria-describedby={describedBy("single")}
                  className={fieldInput}
                />
                <ErrorText id="single-error" message={errors.single} />
              </div>
            ) : method === "range" ? (
              <>
                <div>
                  <label htmlFor="first" className={fieldLabel}>
                    First room identifier <Required />
                  </label>
                  <input
                    id="first"
                    value={first}
                    inputMode="numeric"
                    onChange={(event) => setFirst(event.target.value)}
                    placeholder="e.g. 211"
                    aria-invalid={Boolean(errors.first)}
                    aria-describedby={describedBy("first")}
                    className={fieldInput}
                  />
                  <ErrorText id="first-error" message={errors.first} />
                </div>
                <div>
                  <label htmlFor="last" className={fieldLabel}>
                    Last room identifier <Required />
                  </label>
                  <input
                    id="last"
                    value={last}
                    inputMode="numeric"
                    onChange={(event) => setLast(event.target.value)}
                    placeholder="e.g. 213"
                    aria-invalid={Boolean(errors.last)}
                    aria-describedby={describedBy("last")}
                    className={fieldInput}
                  />
                  <ErrorText id="last-error" message={errors.last} />
                </div>
              </>
            ) : (
              <div className="sm:col-span-2">
                <label htmlFor="list" className={fieldLabel}>
                  Room identifiers <Required />
                </label>
                <textarea
                  id="list"
                  rows={4}
                  value={list}
                  onChange={(event) => setList(event.target.value)}
                  aria-invalid={Boolean(errors.list)}
                  aria-describedby={describedBy("list") ?? "list-hint"}
                  className={cn(fieldInput, "h-auto resize-none py-2.5")}
                />
                {errors.list ? (
                  <ErrorText id="list-error" message={errors.list} />
                ) : (
                  <p id="list-hint" className="mt-1 text-xs text-ink-muted">
                    Enter one unique identifier per line.
                  </p>
                )}
              </div>
            )}

            <div>
              <label htmlFor="floor" className={fieldLabel}>
                Floor
              </label>
              <input
                id="floor"
                value={floor}
                onChange={(event) => setFloor(event.target.value)}
                placeholder="e.g. 2nd floor"
                className={fieldInput}
              />
            </div>
            <div>
              <label htmlFor="building" className={fieldLabel}>
                Building or wing
              </label>
              <input
                id="building"
                value={building}
                onChange={(event) => setBuilding(event.target.value)}
                placeholder="e.g. East wing"
                className={fieldInput}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="notes" className={fieldLabel}>
                Internal notes
              </label>
              <textarea
                id="notes"
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                className={cn(fieldInput, "h-auto resize-none py-2.5")}
              />
            </div>
          </div>
        </section>

        <aside className="flex flex-col gap-4">
          <section className="rounded-xl border border-brand-500/15 bg-brand-50/70 p-4 sm:p-5">
            <h2 className="text-lg font-bold text-ink">Room Type Summary</h2>
            <TypePhoto
              photo={selectedDetails?.photos[0]}
              sizes="300px"
              className="mt-3 aspect-[16/10] w-full rounded-lg"
            />
            <SummaryRows
              className="mt-2"
              rows={[
                { label: "Registered now", value: registeredNow },
                { label: "New identifiers", value: count },
                { label: "After registration", value: registeredNow + count },
                {
                  label: "Initial condition",
                  value: <Pill tone="amber">Not assessed</Pill>,
                },
              ]}
            />
          </section>
          <Note tone="info" title="Housekeeping assessment">
            {eligibility}
          </Note>
          <div className="flex justify-end gap-3">
            <Link
              href={typeHref}
              className={cn(
                outlineButton,
                "h-10 border-line-strong px-4 text-[13px]",
                pending && "pointer-events-none opacity-60",
              )}
            >
              Cancel
            </Link>
            <button
              type="button"
              onClick={submit}
              disabled={pending}
              aria-busy={pending || undefined}
              className={cn(
                primaryButton,
                "h-10 min-w-[140px] px-4 text-[13px] disabled:bg-brand-500",
              )}
            >
              {pending ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-label="Registering rooms"
                />
              ) : count ? (
                `Register ${plural(count, "room")}`
              ) : (
                "Register rooms"
              )}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

export function RoomsRegistered({
  propertyId,
  roomTypes,
}: {
  propertyId: string;
  roomTypes: ApprovedRoomType[];
}) {
  const searchParams = useSearchParams();
  const batch = useRegistrationBatch(propertyId, searchParams.get("batch"));
  const list = useRoomTypeList(propertyId, roomTypes);
  const rooms = useRegisteredRooms(propertyId);
  const roomsHref = `/properties/${propertyId}/rooms`;

  if (!batch) {
    return (
      <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
        <Breadcrumb
          separator="slash"
          items={[
            { label: "Rooms & Inventory", href: roomsHref },
            { label: "Rooms registered" },
          ]}
        />
        <section
          className={cn(
            cardClasses,
            "mt-5 flex flex-col items-center py-12 text-center",
          )}
        >
          <p className="text-base font-bold text-ink">No recent registration</p>
          <p className="mt-1 text-[13px] text-ink-muted">
            Register rooms from a room type to see the result here.
          </p>
          <Link
            href={`${roomsHref}/types`}
            className={cn(primaryButton, "mt-4 h-10 px-4 text-[13px]")}
          >
            View room types
          </Link>
        </section>
      </div>
    );
  }

  const typeName =
    list.find((item) => item.id === batch.roomTypeId)?.name ?? "";
  const count = batch.names.length;
  const sorted = [...batch.names].sort(compareRoomNames);
  const word = numberWords[count] ?? String(count);

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb
        separator="slash"
        items={[
          { label: "Rooms & Inventory", href: roomsHref },
          { label: "Rooms registered" },
        ]}
      />
      <header className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">Rooms registered</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {word} {count === 1 ? "room has" : "rooms have"} been added under{" "}
            {typeName}.
          </p>
        </div>
        <Link
          href={`/properties/${propertyId}/housekeeping`}
          className={cn(primaryButton, "h-10 px-4 text-[13px]")}
        >
          Go to Housekeeping
        </Link>
      </header>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">Details</h2>
          <SummaryRows
            className="mt-2"
            rows={[
              {
                label: "New rooms",
                value:
                  sorted.length > 6
                    ? formatRoomRanges(sorted)
                    : sorted.join(", "),
              },
              {
                label: `${typeName} registered`,
                value: rooms.filter(
                  (room) => room.roomTypeId === batch.roomTypeId,
                ).length,
              },
              { label: "Total registered rooms", value: rooms.length },
              {
                label: "Room condition",
                value: <Pill tone="amber">Not assessed</Pill>,
              },
              { label: "Activity", value: "Recorded" },
            ]}
          />
        </section>
        <div className="flex flex-col gap-4">
          <section className={cardClasses}>
            <h2 className="text-lg font-bold text-ink">Next step</h2>
            <SummaryRows
              className="mt-2"
              rows={[
                { label: "Housekeeping assessment", value: "Required" },
                { label: "Ready for assignment", value: "Not yet" },
                { label: "New room sales", value: "Not eligible yet" },
              ]}
            />
          </section>
          <Note tone="success" title="Assess newly registered rooms">
            Housekeeping owns the condition transition. Registration alone
            cannot make rooms sellable.
          </Note>
        </div>
      </div>
    </div>
  );
}
