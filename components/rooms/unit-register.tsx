"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  modelPropertyNames,
  nextIdentifiers,
  parseIdentifiers,
  type UnitModel,
  type UnitOffer,
} from "@/lib/data/unit-records";
import { registerUnits } from "@/lib/rooms/unit-store";
import { useAccount } from "@/lib/settings/settings-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import { PageSpinner } from "../ui/page-spinner";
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
import {
  PageHeader,
  PageShell,
  UnitNotFound,
  offerWords,
  plural,
  unitHrefs,
  useUnitContext,
  type UnitContext,
} from "./unit-parts";

type Method = "single" | "range" | "list";

const methodOptions: { value: Method; label: string }[] = [
  { value: "single", label: "Single unit" },
  { value: "range", label: "Identifier range" },
  { value: "list", label: "Paste a list" },
];

const maxBatch = 50;

function expandIdentifiers(first: string, last: string) {
  const start = /^([A-Z-]*?)(\d+)$/.exec(first.trim().toUpperCase());
  const end = /^([A-Z-]*?)(\d+)$/.exec(last.trim().toUpperCase());
  if (!start || !end || start[1] !== end[1]) return [];
  const from = Number(start[2]);
  const to = Number(end[2]);
  if (to < from || to - from >= maxBatch) return [];
  const width = start[2].length;
  return Array.from(
    { length: to - from + 1 },
    (_, index) => `${start[1]}${String(from + index).padStart(width, "0")}`,
  );
}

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

function joinIds(ids: string[]) {
  if (ids.length <= 1) return ids.join("");
  return `${ids.slice(0, -1).join(", ")} and ${ids.at(-1)}`;
}

export function UnitRegister({
  propertyId,
  model,
  offerId,
}: {
  propertyId: string;
  model: UnitModel;
  offerId: string;
}) {
  const context = useUnitContext(model);
  if (!context) return <PageSpinner />;
  const offer = context.data.offers.find((item) => item.id === offerId);
  if (!offer || model === "distinct")
    return (
      <UnitNotFound
        propertyId={propertyId}
        title={offer ? "Registration not available" : "Unit type not found"}
        description={
          offer
            ? "A distinct unit offer is linked to exactly one physical unit."
            : "This unit type isn't set up for this property."
        }
      />
    );
  return (
    <RegisterView
      propertyId={propertyId}
      model={model}
      offer={offer}
      {...context}
    />
  );
}

function RegisterView({
  propertyId,
  model,
  offer,
  data,
  today,
}: {
  propertyId: string;
  model: UnitModel;
  offer: UnitOffer;
} & UnitContext) {
  const router = useRouter();
  const account = useAccount();
  const hrefs = unitHrefs(propertyId);
  const existing = data.units.map((unit) => unit.id);
  const registered = data.units.filter(
    (unit) => unit.offerId === offer.id,
  ).length;
  const suggested = nextIdentifiers(existing, 2);
  const [method, setMethod] = useState<Method>("list");
  const [single, setSingle] = useState(suggested[0]);
  const [first, setFirst] = useState(suggested[0]);
  const [last, setLast] = useState(suggested[1]);
  const [list, setList] = useState(suggested.join("\n"));
  const [floor, setFloor] = useState("Ground floor");
  const [location, setLocation] = useState("Block A");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  const ids =
    method === "single"
      ? parseIdentifiers(single).slice(0, 1)
      : method === "range"
        ? expandIdentifiers(first, last)
        : parseIdentifiers(list);
  const unique = [...new Set(ids)];
  const propertyName = modelPropertyNames[model];
  const scope =
    unique.length === 2
      ? "both units"
      : unique.length === 1
        ? "this unit"
        : unique.length
          ? `all ${unique.length} units`
          : "every unit";

  const submit = async () => {
    const found: Record<string, string> = {};
    const field =
      method === "single" ? "single" : method === "range" ? "last" : "list";
    if (!unique.length)
      found[field] =
        method === "range"
          ? "Enter a valid range with the same prefix, up to 50 units."
          : "Enter at least one unit identifier.";
    else if (unique.length !== ids.length)
      found[field] = "Each identifier must be unique.";
    else {
      const clash = unique.filter((id) => existing.includes(id));
      if (clash.length)
        found[field] =
          `${joinIds(clash)} ${clash.length === 1 ? "is" : "are"} already registered.`;
    }
    setErrors(found);
    if (Object.keys(found).length) return;
    setPending(true);
    await wait(900);
    registerUnits(
      model,
      today,
      offer.id,
      unique,
      { floor: floor.trim(), location: location.trim(), note: note.trim() },
      account.name,
    );
    toast({
      title: `${plural(unique.length, "unit")} registered`,
      description: `${joinIds(unique)} added to ${offer.name}. Assess ${unique.length === 1 ? "it" : "them"} before assignment.`,
    });
    router.push(`${hrefs.offer(offer.id)}?tab=units`);
  };

  const describedBy = (key: string) =>
    errors[key] ? `${key}-error` : undefined;

  return (
    <PageShell>
      <Breadcrumb
        separator="slash"
        items={[
          { label: "Rooms & Inventory", href: hrefs.rooms },
          { label: offerWords[model].many, href: hrefs.offers },
          { label: offer.name, href: hrefs.offer(offer.id) },
          { label: "Register units" },
        ]}
      />
      <PageHeader
        title="Register additional units"
        description={`Add physical units to the ${offer.name} pool at ${propertyName}.`}
      />

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-4">
          <section className={cardClasses}>
            <h2 className="text-lg font-bold text-ink">Registration details</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="register-type" className={fieldLabel}>
                  Unit type <Required />
                </label>
                <input
                  id="register-type"
                  value={offer.name}
                  disabled
                  className={fieldInput}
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
                  onChange={(value) => {
                    setMethod(value as Method);
                    setErrors({});
                  }}
                  className="[&>button]:h-10"
                />
              </div>

              {method === "single" ? (
                <div className="sm:col-span-2">
                  <label htmlFor="single" className={fieldLabel}>
                    Unit identifier <Required />
                  </label>
                  <input
                    id="single"
                    value={single}
                    onChange={(event) => setSingle(event.target.value)}
                    placeholder={`e.g. ${suggested[0]}`}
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
                      First unit identifier <Required />
                    </label>
                    <input
                      id="first"
                      value={first}
                      onChange={(event) => setFirst(event.target.value)}
                      placeholder={`e.g. ${suggested[0]}`}
                      className={fieldInput}
                    />
                  </div>
                  <div>
                    <label htmlFor="last" className={fieldLabel}>
                      Last unit identifier <Required />
                    </label>
                    <input
                      id="last"
                      value={last}
                      onChange={(event) => setLast(event.target.value)}
                      placeholder={`e.g. ${suggested[1]}`}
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
                    Unit identifiers <Required />
                  </label>
                  <textarea
                    id="list"
                    rows={3}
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
                  Floor (optional)
                </label>
                <input
                  id="floor"
                  value={floor}
                  onChange={(event) => setFloor(event.target.value)}
                  className={fieldInput}
                />
              </div>
              <div>
                <label htmlFor="location" className={fieldLabel}>
                  Building or location (optional)
                </label>
                <input
                  id="location"
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  className={fieldInput}
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="notes" className={fieldLabel}>
                  Internal notes (optional)
                </label>
                <input
                  id="notes"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  className={fieldInput}
                />
                <p className="mt-1.5 text-xs text-ink-muted">
                  Floor, location and notes apply to {scope} in this
                  registration.
                </p>
              </div>
            </div>
          </section>
          <Note tone="info" title="Housekeeping assessment">
            {unique.length
              ? `${joinIds(unique)} can be assigned once assessed and marked Ready, subject to bookings and blocks.`
              : "New units can be assigned once assessed and marked Ready, subject to bookings and blocks."}
          </Note>
        </div>

        <aside className="rounded-xl border border-brand-500/15 bg-brand-50/70 p-4 sm:p-5">
          <h2 className="text-lg font-bold text-ink">Unit type summary</h2>
          <TypePhoto
            photo={offer.photos[0]}
            sizes="300px"
            className="mt-3 aspect-[16/10] w-full rounded-lg"
          />
          <SummaryRows
            className="mt-2"
            rows={[
              { label: "Registered now", value: registered },
              { label: "New identifiers", value: unique.length },
              {
                label: "After registration",
                value: registered + unique.length,
              },
              {
                label: "Initial condition",
                value: <Pill tone="amber">Not assessed</Pill>,
              },
            ]}
          />
        </aside>
      </div>

      <div className="mt-5 flex justify-end gap-3">
        <Link
          href={hrefs.offer(offer.id)}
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
            "h-10 min-w-[150px] px-4 text-[13px] disabled:bg-brand-500",
          )}
        >
          {pending ? (
            <LoaderCircle
              className="size-4 animate-spin"
              aria-label="Registering units"
            />
          ) : (
            `Register ${unique.length > 1 ? `${unique.length} units` : "unit"}`
          )}
        </button>
      </div>
    </PageShell>
  );
}
