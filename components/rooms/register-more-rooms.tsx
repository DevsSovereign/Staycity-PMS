"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { inventoryApi, type Offer } from "@/lib/api/inventory";
import { useOperationReference } from "@/lib/api/use-operation";
import {
  compareRoomNames,
  formatRoomRanges,
  parseRoomList,
  plural,
} from "@/lib/rooms/format";
import {
  isUnitKind,
  offerImages,
  offerName,
  useInventoryRefresh,
  useOffer,
  useOffers,
  useSetupProgress,
} from "@/lib/rooms/inventory";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { FormAlert } from "../ui/form-alert";
import { LoadError } from "../ui/load-error";
import { PageSpinner } from "../ui/page-spinner";
import { SelectMenu } from "../ui/select-menu";
import { expandRange, readPreview, useBatchLimit } from "./register-rooms";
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

export function RegisterAdditionalRooms({
  propertyId,
  offer,
}: {
  propertyId: string;
  offer: Offer;
}) {
  const router = useRouter();
  const workspace = useWorkspace();
  const refresh = useInventoryRefresh();
  const op = useOperationReference("OP-SPACE");
  const offers = useOffers();
  const [typeId, setTypeId] = useState(offer.id);
  const [method, setMethod] = useState<Method>("range");
  const [single, setSingle] = useState("");
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [list, setList] = useState("");
  const [floor, setFloor] = useState("");
  const [building, setBuilding] = useState("");
  const [notes, setNotes] = useState("");
  const [preview, setPreview] = useState<ReturnType<typeof readPreview> | null>(
    null,
  );

  const roomsHref = `/properties/${propertyId}/rooms`;
  const typeHref = `${roomsHref}/types/${offer.id}`;
  const types = (offers.data ?? [offer]).filter(
    (item) => !isUnitKind(item.kind),
  );
  const selected = types.find((item) => item.id === typeId) ?? offer;

  const batchLimit = useBatchLimit();
  const names =
    method === "single"
      ? single.trim()
        ? [single.trim()]
        : []
      : method === "range"
        ? expandRange(first, last, batchLimit)
        : parseRoomList(list);
  const registeredNow = selected.registered;
  const details = {
    floor: floor.trim() || undefined,
    building: building.trim() || undefined,
    internalNotes: notes.trim() || undefined,
  };

  const check = useMutation({
    mutationFn: () =>
      inventoryApi.previewSpaces(workspace.propertyId, typeId, {
        identifiers: names,
        ...details,
      }),
    onSuccess: (result) => setPreview(readPreview(result, names)),
  });
  const save = useMutation({
    mutationFn: (identifiers: string[]) =>
      inventoryApi.registerSpaces(workspace.propertyId, typeId, {
        identifiers,
        ...details,
        operationReference: op.current(),
      }),
    onSuccess: async (_, identifiers) => {
      op.settle();
      await refresh();
      toast({
        title:
          identifiers.length === 1
            ? "Room registered"
            : `${identifiers.length} rooms registered`,
      });
      router.push(
        `${roomsHref}/registered?type=${typeId}&rooms=${encodeURIComponent(identifiers.join(","))}`,
      );
    },
    onError: (error) => op.settle(error),
  });
  const pending = save.isPending || check.isPending;

  const reset =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      setPreview(null);
      check.reset();
      save.reset();
    };

  const count = preview ? preview.created.length : names.length;
  const blocked = Boolean(
    preview && (preview.taken.length || preview.overLimit),
  );
  const eligibility = count
    ? `${count === 1 ? "Room" : "Rooms"} ${formatRoomRanges(preview ? preview.created : names)} ${count === 1 ? "becomes" : "become"} eligible for assignment once assessed and Ready, subject to current blocks and bookings.`
    : "New rooms become eligible for assignment once assessed and Ready, subject to current blocks and bookings.";

  const submit = () => {
    if (!preview) {
      check.mutate();
      return;
    }
    save.mutate(preview.created);
  };

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb
        items={[
          { label: "Rooms & Inventory", href: roomsHref },
          { label: "Room types", href: `${roomsHref}/types` },
          { label: offerName(offer), href: typeHref },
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
                options={types.map((item) => ({
                  value: item.id,
                  label: offerName(item),
                }))}
                onChange={reset(setTypeId)}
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
                onChange={(value) => reset(setMethod)(value as Method)}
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
                  onChange={(event) => reset(setSingle)(event.target.value)}
                  placeholder="e.g. 211"
                  className={fieldInput}
                />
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
                    onChange={(event) => reset(setFirst)(event.target.value)}
                    placeholder="e.g. 211"
                    className={fieldInput}
                  />
                </div>
                <div>
                  <label htmlFor="last" className={fieldLabel}>
                    Last room identifier <Required />
                  </label>
                  <input
                    id="last"
                    value={last}
                    inputMode="numeric"
                    onChange={(event) => reset(setLast)(event.target.value)}
                    placeholder="e.g. 213"
                    className={fieldInput}
                  />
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
                  onChange={(event) => reset(setList)(event.target.value)}
                  aria-describedby="list-hint"
                  className={cn(fieldInput, "h-auto resize-none py-2.5")}
                />
                <p id="list-hint" className="mt-1 text-xs text-ink-muted">
                  Enter one unique identifier per line.
                </p>
              </div>
            )}

            <div>
              <label htmlFor="floor" className={fieldLabel}>
                Floor
              </label>
              <input
                id="floor"
                value={floor}
                onChange={(event) => reset(setFloor)(event.target.value)}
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
                onChange={(event) => reset(setBuilding)(event.target.value)}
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
                onChange={(event) => reset(setNotes)(event.target.value)}
                className={cn(fieldInput, "h-auto resize-none py-2.5")}
              />
            </div>
          </div>
        </section>

        <aside className="flex flex-col gap-4">
          <section className="rounded-xl border border-brand-500/15 bg-brand-50/70 p-4 sm:p-5">
            <h2 className="text-lg font-bold text-ink">Room Type Summary</h2>
            <TypePhoto
              url={offerImages(selected)[0]?.url}
              alt={offerName(selected)}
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
          {preview && preview.taken.length ? (
            <Note tone="warning" title="Already registered">
              {formatRoomRanges(preview.taken)}
            </Note>
          ) : null}
          {preview && preview.overLimit ? (
            <Note tone="warning" title="Over approved limit">
              {plural(count, "room")} would exceed the approved quantity.
            </Note>
          ) : null}
          <FormAlert error={check.error ?? save.error} />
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
              disabled={
                pending ||
                !names.length ||
                names.length > batchLimit ||
                blocked ||
                (preview !== null && !count) ||
                !workspace.can("inventory.write")
              }
              aria-busy={pending || undefined}
              className={cn(
                primaryButton,
                "h-10 min-w-[140px] px-4 text-[13px]",
                pending && "disabled:bg-brand-500",
              )}
            >
              {pending ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-label="Loading"
                />
              ) : !preview ? (
                "Preview rooms"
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

export function RoomsRegistered({ propertyId }: { propertyId: string }) {
  const { can } = useWorkspace();
  const searchParams = useSearchParams();
  const typeId = searchParams.get("type") ?? "";
  const names = (searchParams.get("rooms") ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const offer = useOffer(typeId);
  const progress = useSetupProgress();
  const roomsHref = `/properties/${propertyId}/rooms`;
  const batch = typeId && names.length ? { names } : null;

  if (!batch) {
    return (
      <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
        <Breadcrumb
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

  if (offer.error)
    return (
      <LoadError
        error={offer.error}
        onRetry={() => offer.refetch()}
        retrying={offer.isFetching}
      />
    );
  if (!offer.data) return <PageSpinner />;

  const typeName = offerName(offer.data);
  const count = batch.names.length;
  const sorted = [...batch.names].sort(compareRoomNames);
  const word = numberWords[count] ?? String(count);

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb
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
        {can("housekeeping.read") ? (
          <Link
            href={`/properties/${propertyId}/housekeeping`}
            className={cn(primaryButton, "h-10 px-4 text-[13px]")}
          >
            Go to Housekeeping
          </Link>
        ) : null}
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
                value: offer.data.registered,
              },
              {
                label: "Total registered rooms",
                value: progress.data ? progress.data.inventory.registered : "—",
              },
              {
                label: "Room condition",
                value: <Pill tone="amber">Not assessed</Pill>,
              },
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
