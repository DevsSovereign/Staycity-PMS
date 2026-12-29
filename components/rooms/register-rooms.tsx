"use client";

import { useId, useState, type ReactNode } from "react";
import { LoaderCircle, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import {
  inventoryApi,
  type Offer,
  type RegistrationPreview,
  type SpaceRegistration,
} from "@/lib/api/inventory";
import { useOperationReference } from "@/lib/api/use-operation";
import { useOptionValue } from "@/lib/api/use-options";
import {
  formatRoomRanges,
  nextRoomNumber,
  parseRoomList,
} from "@/lib/rooms/format";
import {
  isRetiredSpace,
  offerImages,
  offerName,
  useAllSpaces,
  useInventoryRefresh,
  useOffer,
} from "@/lib/rooms/inventory";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { FormAlert } from "../ui/form-alert";
import { LoadError } from "../ui/load-error";
import { PageSpinner } from "../ui/page-spinner";
import { ChoiceCard } from "../maintenance/choice-card";
import { focusRing } from "../maintenance/maintenance-parts";
import {
  BackToOverview,
  RoomTypePhoto,
  outlineButton,
  primaryButton,
} from "./room-parts";

const rangeLimit = 1000;

export function useBatchLimit() {
  return (
    useOptionValue("inventory.registrationLimits", "maxPerBatch") ?? rangeLimit
  );
}

export function expandRange(first: string, last: string, limit = rangeLimit) {
  const from = first.trim();
  const to = last.trim();
  if (!/^\d+$/.test(from) || !/^\d+$/.test(to)) return [];
  const start = Number(from);
  const end = Number(to);
  if (end < start || end - start >= limit) return [];
  const width = from.length === to.length ? from.length : 0;
  return Array.from({ length: end - start + 1 }, (_, index) =>
    String(start + index).padStart(width, "0"),
  );
}

export function pluralRoomType(name: string) {
  return name.endsWith("s") ? name : `${name}s`;
}

export function readPreview(preview: RegistrationPreview, requested: string[]) {
  const taken =
    preview.alreadyTaken ?? preview.taken ?? preview.conflicts ?? [];
  const created =
    preview.wouldCreate ??
    preview.identifiers ??
    requested.filter((name) => !taken.includes(name));
  return {
    created,
    taken,
    overLimit: Boolean(preview.exceedsApproved ?? preview.overLimit),
  };
}

type Mode = "one" | "range" | "list";

const modes: { value: Mode; label: string }[] = [
  { value: "one", label: "Add one room" },
  { value: "range", label: "Generate a range" },
  { value: "list", label: "Paste a list" },
];

const labelClasses = "mb-1.5 block text-[13px] font-semibold text-ink";
const fieldClasses =
  "h-11 w-full rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-placeholder hover:border-line-strong focus:border-brand-500";

const roomsLabel = (count: number) =>
  `${count} ${count === 1 ? "room" : "rooms"}`;

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <dd className="text-xl leading-none font-bold text-ink">{value}</dd>
      <dt className="mt-1.5 text-xs text-ink-muted">{label}</dt>
    </div>
  );
}

function Pill({
  tone,
  children,
}: {
  tone: "success" | "warning";
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-[11px] font-semibold",
        tone === "success"
          ? "bg-success-50 text-success"
          : "bg-[#fef3e6] text-[#e8890c]",
      )}
    >
      {children}
    </span>
  );
}

type RegisterRoomsProps = {
  propertyId: string;
  roomTypeId: string;
};

export function RegisterRooms({ propertyId, roomTypeId }: RegisterRoomsProps) {
  const offer = useOffer(roomTypeId);
  const spaces = useAllSpaces({ offerId: roomTypeId });
  const failed = offer.error ?? spaces.error;
  if (failed)
    return (
      <LoadError
        error={failed}
        onRetry={() => (offer.error ? offer.refetch() : spaces.refetch())}
        retrying={offer.isFetching || spaces.isFetching}
      />
    );
  if (!offer.data || !spaces.data) return <PageSpinner />;
  return (
    <RegisterRoomsForm
      propertyId={propertyId}
      offer={offer.data}
      existing={spaces.data
        .filter((space) => !isRetiredSpace(space))
        .map((space) => space.identifier)}
    />
  );
}

function RegisterRoomsForm({
  propertyId,
  offer,
  existing,
}: {
  propertyId: string;
  offer: Offer;
  existing: string[];
}) {
  const id = useId();
  const router = useRouter();
  const workspace = useWorkspace();
  const refresh = useInventoryRefresh();
  const op = useOperationReference("OP-SPACE");
  const name = offerName(offer);
  const approved = offer.approvedQuantity ?? 0;
  const registered = offer.registered;
  const remaining = Math.max(offer.remaining ?? approved - registered, 0);
  const plural = pluralRoomType(name);
  const roomsHref = `/properties/${propertyId}/rooms`;

  const suggestedFirst = nextRoomNumber(existing);
  const [mode, setMode] = useState<Mode>(remaining === 1 ? "one" : "range");
  const [single, setSingle] = useState("");
  const [first, setFirst] = useState(suggestedFirst);
  const [last, setLast] = useState(
    suggestedFirst && remaining
      ? String(Number(suggestedFirst) + remaining - 1).padStart(
          suggestedFirst.length,
          "0",
        )
      : "",
  );
  const [list, setList] = useState("");
  const [floor, setFloor] = useState("");
  const [building, setBuilding] = useState("");
  const [notes, setNotes] = useState("");
  const [preview, setPreview] = useState<string[] | null>(null);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [overLimit, setOverLimit] = useState(false);
  const batchLimit = useBatchLimit();

  const candidates =
    mode === "one"
      ? single.trim()
        ? [single.trim()]
        : []
      : mode === "range"
        ? expandRange(first, last, batchLimit)
        : parseRoomList(list);

  const details = (): Omit<SpaceRegistration, "identifiers" | "range"> =>
    mode === "one"
      ? {
          floor: floor.trim() || undefined,
          building: building.trim() || undefined,
          internalNotes: notes.trim() || undefined,
        }
      : {};

  const check = useMutation({
    mutationFn: (identifiers: string[]) =>
      inventoryApi.previewSpaces(workspace.propertyId, offer.id, {
        identifiers,
        ...details(),
      }),
    onSuccess: (result, identifiers) => {
      const read = readPreview(result, identifiers);
      setPreview(read.created);
      setSkipped(read.taken);
      setOverLimit(read.overLimit);
    },
  });

  const save = useMutation({
    mutationFn: (identifiers: string[]) =>
      inventoryApi.registerSpaces(workspace.propertyId, offer.id, {
        identifiers,
        ...details(),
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
        `${roomsHref}/physical?type=${offer.id}&registered=${encodeURIComponent(identifiers.join(","))}`,
      );
    },
    onError: (error) => op.settle(error),
  });
  const pending = save.isPending;

  const edit = (apply: () => void) => {
    apply();
    setPreview(null);
    setSkipped([]);
    setOverLimit(false);
    check.reset();
  };

  const buildPreview = () => check.mutate(candidates);

  const canRegister =
    Boolean(preview?.length) &&
    !overLimit &&
    !pending &&
    workspace.can("inventory.write");

  const singleName = single.trim();

  const register = () => {
    const names = mode === "one" ? [singleName] : (preview ?? []);
    if (!names.length || !names[0]) return;
    save.mutate(names);
  };

  const cancel = () => router.push(roomsHref);

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <BackToOverview propertyId={propertyId} />
      <header className="mt-2">
        <h1 className="text-heading font-bold text-ink">Register {plural}</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Add physical rooms to the approved {name} type.
        </p>
      </header>

      <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="text-base font-bold text-ink">Room identifiers</h2>
          <p className="mt-0.5 text-[13px] text-ink-muted">
            Choose how you want to add the room numbers or names.
          </p>

          {remaining === 0 ? (
            <div className="mt-4 rounded-lg bg-success-50 px-4 py-3 text-[13px] text-ink">
              All approved {plural} are registered.{" "}
              <Link
                href={`${roomsHref}/physical?type=${offer.id}`}
                className={cn(
                  "rounded font-semibold text-brand-600 hover:text-brand-700",
                  focusRing,
                )}
              >
                View rooms
              </Link>
            </div>
          ) : (
            <>
              <div
                role="radiogroup"
                aria-label="How to add rooms"
                className="mt-4 grid gap-2.5 sm:grid-cols-3"
              >
                {modes.map((item) => (
                  <ChoiceCard
                    key={item.value}
                    name={`${id}-mode`}
                    checked={mode === item.value}
                    onChange={() => edit(() => setMode(item.value))}
                    title={item.label}
                    className="py-2.5"
                  />
                ))}
              </div>

              <div className="mt-5">
                {mode === "one" ? (
                  <>
                    <div>
                      <label htmlFor={`${id}-single`} className={labelClasses}>
                        Room number or name
                        <span className="text-danger"> *</span>
                      </label>
                      <input
                        id={`${id}-single`}
                        type="text"
                        value={single}
                        onChange={(e) => setSingle(e.target.value)}
                        placeholder={`e.g. ${suggestedFirst || "101"}`}
                        className={fieldClasses}
                      />
                      <p className="mt-2 text-xs text-ink-muted">
                        Use the identifier your staff use to find this room.
                      </p>
                    </div>
                    <div className="mt-5 border-t border-line pt-5">
                      <h3 className="text-[15px] font-bold text-ink">
                        Room details (optional)
                      </h3>
                      <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor={`${id}-floor`}
                            className={labelClasses}
                          >
                            Floor
                          </label>
                          <input
                            id={`${id}-floor`}
                            type="text"
                            value={floor}
                            onChange={(e) => setFloor(e.target.value)}
                            placeholder="e.g. 1st floor"
                            className={fieldClasses}
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`${id}-building`}
                            className={labelClasses}
                          >
                            Building or wing
                          </label>
                          <input
                            id={`${id}-building`}
                            type="text"
                            value={building}
                            onChange={(e) => setBuilding(e.target.value)}
                            placeholder="e.g. Main building"
                            className={fieldClasses}
                          />
                        </div>
                      </div>
                      <div className="mt-4">
                        <label htmlFor={`${id}-notes`} className={labelClasses}>
                          Internal notes
                        </label>
                        <input
                          id={`${id}-notes`}
                          type="text"
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="For example, near the lift"
                          className={fieldClasses}
                        />
                      </div>
                    </div>
                  </>
                ) : null}

                {mode === "range" ? (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor={`${id}-first`} className={labelClasses}>
                          First room number
                        </label>
                        <input
                          id={`${id}-first`}
                          type="text"
                          inputMode="numeric"
                          value={first}
                          onChange={(e) => edit(() => setFirst(e.target.value))}
                          placeholder="e.g. 101"
                          className={fieldClasses}
                        />
                      </div>
                      <div>
                        <label htmlFor={`${id}-last`} className={labelClasses}>
                          Last room number
                        </label>
                        <input
                          id={`${id}-last`}
                          type="text"
                          inputMode="numeric"
                          value={last}
                          onChange={(e) => edit(() => setLast(e.target.value))}
                          placeholder="e.g. 114"
                          className={fieldClasses}
                        />
                      </div>
                    </div>
                    <p className="mt-2 text-xs text-ink-muted">
                      The range includes the first and last numbers.
                    </p>
                  </>
                ) : null}

                {mode === "list" ? (
                  <div>
                    <label htmlFor={`${id}-list`} className={labelClasses}>
                      Room numbers or names
                      <span className="text-danger"> *</span>
                    </label>
                    <p
                      id={`${id}-list-help`}
                      className="-mt-0.5 mb-2 text-xs text-ink-muted"
                    >
                      Paste one identifier per line. You can copy a single
                      column from a spreadsheet.
                    </p>
                    <textarea
                      id={`${id}-list`}
                      rows={5}
                      value={list}
                      onChange={(e) => edit(() => setList(e.target.value))}
                      aria-describedby={`${id}-list-help`}
                      className={cn(fieldClasses, "h-auto resize-y py-2.5")}
                    />
                  </div>
                ) : null}
              </div>

              {preview ? (
                <div className="mt-5 rounded-lg border border-brand-500/20 bg-brand-50/40 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-ink">
                      {roomsLabel(preview.length)} to register
                    </h3>
                    {preview.length ? (
                      <Pill tone={overLimit ? "warning" : "success"}>
                        {overLimit
                          ? "Over approved limit"
                          : "Ready to register"}
                      </Pill>
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">
                    {mode === "list"
                      ? "Check the list before saving. Remove any rooms you want to skip."
                      : "Review the generated numbers. Remove any rooms you want to skip."}
                  </p>
                  {preview.length ? (
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {preview.map((name) => (
                        <li
                          key={name}
                          className="flex h-9 min-w-[72px] items-center justify-between gap-3 rounded-lg border border-line bg-surface pr-1.5 pl-3 text-[13px] font-semibold text-ink"
                        >
                          {name}
                          <button
                            type="button"
                            aria-label={`Remove room ${name}`}
                            onClick={() =>
                              setPreview((current) =>
                                (current ?? []).filter((item) => item !== name),
                              )
                            }
                            className={cn(
                              "flex size-6 items-center justify-center rounded text-ink-muted hover:bg-canvas hover:text-ink",
                              focusRing,
                            )}
                          >
                            <X className="size-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-[13px] text-ink">
                      No rooms left to register.
                    </p>
                  )}
                  {skipped.length ? (
                    <p className="mt-3 text-xs text-[#b25e09]">
                      Skipped {formatRoomRanges(skipped)}:{" "}
                      {skipped.length === 1
                        ? "this room is"
                        : "these rooms are"}{" "}
                      already registered.
                    </p>
                  ) : null}
                  {overLimit ? (
                    <p className="mt-3 text-xs text-[#b25e09]">
                      Only {roomsLabel(remaining)} remain for this room type.
                    </p>
                  ) : null}
                  {preview.length && !overLimit ? (
                    <div className="mt-4 border-t border-line pt-4">
                      <p className="text-xs font-semibold text-ink">
                        After saving
                      </p>
                      <p className="mt-1 text-[13px] font-bold text-ink">
                        {registered + preview.length} of {approved} {plural}{" "}
                        registered
                      </p>
                      <p className="mt-1.5 text-xs text-ink-muted">
                        Housekeeping can assess the newly registered rooms.
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : null}

              <FormAlert error={check.error ?? save.error} className="mt-5" />

              <div className="mt-5 flex flex-wrap justify-end gap-3 border-t border-line pt-5">
                <button
                  type="button"
                  onClick={cancel}
                  disabled={pending}
                  className={cn(
                    outlineButton,
                    "h-10 min-w-[92px] px-4 text-[13px]",
                  )}
                >
                  Cancel
                </button>
                {mode === "one" ? (
                  <button
                    type="button"
                    onClick={register}
                    disabled={
                      !singleName ||
                      pending ||
                      !workspace.can("inventory.write")
                    }
                    aria-busy={pending || undefined}
                    className={cn(
                      primaryButton,
                      "h-10 min-w-[148px] px-5 text-[13px]",
                      pending && "disabled:bg-brand-500",
                    )}
                  >
                    {pending ? (
                      <LoaderCircle
                        className="size-4 animate-spin"
                        aria-label="Loading"
                      />
                    ) : (
                      "Register room"
                    )}
                  </button>
                ) : preview ? (
                  <button
                    type="button"
                    onClick={register}
                    disabled={!canRegister}
                    aria-busy={pending || undefined}
                    className={cn(
                      primaryButton,
                      "h-10 min-w-[148px] px-5 text-[13px]",
                      pending && "disabled:bg-brand-500",
                    )}
                  >
                    {pending ? (
                      <LoaderCircle
                        className="size-4 animate-spin"
                        aria-label="Loading"
                      />
                    ) : (
                      `Register ${roomsLabel(preview.length)}`
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={buildPreview}
                    disabled={
                      !candidates.length ||
                      candidates.length > batchLimit ||
                      check.isPending
                    }
                    aria-busy={check.isPending || undefined}
                    className={cn(
                      primaryButton,
                      "h-10 min-w-[148px] px-5 text-[13px]",
                      check.isPending && "disabled:bg-brand-500",
                    )}
                  >
                    {check.isPending ? (
                      <LoaderCircle
                        className="size-4 animate-spin"
                        aria-label="Loading"
                      />
                    ) : (
                      `Preview ${roomsLabel(candidates.length)}`
                    )}
                  </button>
                )}
              </div>
            </>
          )}
        </section>

        <aside className="rounded-xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="text-[13px] font-semibold text-ink">
            Selected room type
          </h2>
          <RoomTypePhoto
            name={name}
            src={offerImages(offer)[0]?.url}
            sizes="(min-width: 1024px) 360px, 100vw"
            className="mt-3 aspect-[2.3/1] w-full rounded-lg"
          />
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-lg font-bold text-ink">{name}</p>
            <Pill tone="success">Approved type</Pill>
          </div>
          <dl className="mt-3 grid grid-cols-3 gap-3 border-t border-line pt-3">
            <Stat value={approved} label="Approved" />
            <Stat value={registered} label="Registered" />
            <Stat value={remaining} label="Remaining" />
          </dl>
          <div
            role="progressbar"
            aria-label="Registration progress"
            aria-valuemin={0}
            aria-valuemax={approved}
            aria-valuenow={Math.min(registered, approved)}
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-brand-50"
          >
            <div
              className="h-full rounded-full bg-brand-500 transition-[width] duration-500"
              style={{
                width: `${approved ? Math.min((registered / approved) * 100, 100) : 0}%`,
              }}
            />
          </div>
          <div className="mt-4 border-t border-line pt-3">
            <p className="text-xs font-semibold text-ink">Already registered</p>
            <p className="mt-1 text-xs text-ink-muted">
              {existing.length
                ? `Rooms ${formatRoomRanges(existing)}`
                : "None yet"}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
