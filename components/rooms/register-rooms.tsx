"use client";

import { useId, useState, useTransition, type ReactNode } from "react";
import { LoaderCircle, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  expandRange,
  formatRoomRanges,
  maxRoomsPerBatch,
  nextRoomNumber,
  parseRoomList,
  pluralRoomType,
  type ApprovedRoomType,
} from "@/lib/data/room-registration";
import {
  registerRooms,
  useRegisteredRooms,
} from "@/lib/rooms/registration-store";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import { ChoiceCard } from "../maintenance/choice-card";
import { focusRing } from "../maintenance/maintenance-parts";
import {
  BackToOverview,
  RoomTypePhoto,
  outlineButton,
  primaryButton,
} from "./room-parts";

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
  roomType: ApprovedRoomType;
};

export function RegisterRooms(props: RegisterRoomsProps) {
  const [formKey, setFormKey] = useState(0);
  return (
    <RegisterRoomsForm
      key={formKey}
      {...props}
      onDone={() => setFormKey((key) => key + 1)}
    />
  );
}

function RegisterRoomsForm({
  propertyId,
  roomType,
  onDone,
}: RegisterRoomsProps & { onDone: () => void }) {
  const id = useId();
  const router = useRouter();
  const rooms = useRegisteredRooms(propertyId);
  const existing = rooms
    .filter((room) => room.roomTypeId === roomType.id)
    .map((room) => room.name);
  const taken = new Set(rooms.map((room) => room.name.toLowerCase()));
  const registered = existing.length;
  const remaining = Math.max(roomType.approved - registered, 0);
  const plural = pluralRoomType(roomType.name);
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
  const [pending, startTransition] = useTransition();

  const candidates =
    mode === "one"
      ? single.trim()
        ? [single.trim()]
        : []
      : mode === "range"
        ? expandRange(first, last)
        : parseRoomList(list);

  const rangeError =
    mode === "range" && first.trim() && last.trim() && !candidates.length
      ? !/^\d+$/.test(first.trim()) || !/^\d+$/.test(last.trim())
        ? "Use numbers only to generate a range."
        : Number(last) < Number(first)
          ? "The last room number must be after the first."
          : `You can generate up to ${maxRoomsPerBatch} rooms at a time.`
      : null;

  const edit = (apply: () => void) => {
    apply();
    setPreview(null);
    setSkipped([]);
  };

  const buildPreview = () => {
    setSkipped(candidates.filter((name) => taken.has(name.toLowerCase())));
    setPreview(candidates.filter((name) => !taken.has(name.toLowerCase())));
  };

  const overLimit = preview ? preview.length > remaining : false;
  const canRegister = Boolean(preview?.length) && !overLimit && !pending;

  const singleName = single.trim();
  const singleTaken =
    Boolean(singleName) && taken.has(singleName.toLowerCase());

  const register = () =>
    startTransition(async () => {
      const names = mode === "one" ? [singleName] : (preview ?? []);
      if (!names.length || !names[0]) return;
      await wait(800);
      const batch = registerRooms(
        propertyId,
        roomType.id,
        names,
        mode === "one"
          ? {
              floor: floor.trim() || undefined,
              building: building.trim() || undefined,
              notes: notes.trim() || undefined,
            }
          : {},
      );
      router.push(`${roomsHref}/physical?type=${roomType.id}&batch=${batch}`);
      onDone();
    });

  const cancel = () => {
    router.push(roomsHref);
    onDone();
  };

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <BackToOverview propertyId={propertyId} />
      <header className="mt-2">
        <h1 className="text-heading font-bold text-ink">Register {plural}</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Add physical rooms to the approved {roomType.name} type.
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
                href={`${roomsHref}/physical?type=${roomType.id}`}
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
                        aria-invalid={singleTaken || undefined}
                        className={cn(
                          fieldClasses,
                          singleTaken && "border-danger hover:border-danger",
                        )}
                      />
                      <p
                        className={cn(
                          "mt-2 text-xs",
                          singleTaken ? "text-danger" : "text-ink-muted",
                        )}
                      >
                        {singleTaken
                          ? `Room ${singleName} is already registered.`
                          : "Use the identifier your staff use to find this room."}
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
                    <p
                      className={cn(
                        "mt-2 text-xs",
                        rangeError ? "text-danger" : "text-ink-muted",
                      )}
                    >
                      {rangeError ??
                        "The range includes the first and last numbers."}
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
                      Remove {roomsLabel(preview.length - remaining)} to
                      continue.
                    </p>
                  ) : null}
                  {preview.length && !overLimit ? (
                    <div className="mt-4 border-t border-line pt-4">
                      <p className="text-xs font-semibold text-ink">
                        After saving
                      </p>
                      <p className="mt-1 text-[13px] font-bold text-ink">
                        {registered + preview.length} of {roomType.approved}{" "}
                        {plural} registered
                      </p>
                      <p className="mt-1.5 text-xs text-ink-muted">
                        Housekeeping can assess the newly registered rooms.
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : null}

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
                    disabled={!singleName || singleTaken || pending}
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
                    disabled={!candidates.length}
                    className={cn(
                      primaryButton,
                      "h-10 min-w-[148px] px-5 text-[13px]",
                    )}
                  >
                    Preview {roomsLabel(candidates.length)}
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
            name={roomType.name}
            sizes="(min-width: 1024px) 360px, 100vw"
            className="mt-3 aspect-[2.3/1] w-full rounded-lg"
          />
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-lg font-bold text-ink">{roomType.name}</p>
            <Pill tone="success">Approved type</Pill>
          </div>
          <dl className="mt-3 grid grid-cols-3 gap-3 border-t border-line pt-3">
            <Stat value={roomType.approved} label="Approved" />
            <Stat value={registered} label="Registered" />
            <Stat value={remaining} label="Remaining" />
          </dl>
          <div
            role="progressbar"
            aria-label="Registration progress"
            aria-valuemin={0}
            aria-valuemax={roomType.approved}
            aria-valuenow={Math.min(registered, roomType.approved)}
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-brand-50"
          >
            <div
              className="h-full rounded-full bg-brand-500 transition-[width] duration-500"
              style={{
                width: `${roomType.approved ? Math.min((registered / roomType.approved) * 100, 100) : 0}%`,
              }}
            />
          </div>
          <div className="mt-4 border-t border-line pt-3">
            <p className="text-xs font-semibold text-ink">Already registered</p>
            <p className="mt-1 text-xs text-ink-muted">
              {registered ? `Rooms ${formatRoomRanges(existing)}` : "None yet"}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
