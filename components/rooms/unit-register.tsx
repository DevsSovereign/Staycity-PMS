"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";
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
import { fieldError } from "@/lib/api/errors";
import { useOperationReference } from "@/lib/api/use-operation";
import {
  offerImages,
  offerName,
  useInventoryRefresh,
  useOffer,
} from "@/lib/rooms/inventory";
import { joinAnd, parseRoomList } from "@/lib/rooms/format";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { FormAlert } from "../ui/form-alert";
import { LoadError } from "../ui/load-error";
import { PageSpinner } from "../ui/page-spinner";
import { SelectMenu } from "../ui/select-menu";
import { useBatchLimit } from "./register-rooms";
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
  offerWords,
  plural,
  unitHrefs,
} from "./unit-parts";

type Method = "single" | "range" | "list";

const methodOptions: { value: Method; label: string }[] = [
  { value: "single", label: "Single unit" },
  { value: "range", label: "Identifier range" },
  { value: "list", label: "Paste a list" },
];

function parseRange(first: string, last: string) {
  const start = /^(.*?)(\d+)$/.exec(first.trim());
  const end = /^(.*?)(\d+)$/.exec(last.trim());
  if (!start || !end || start[1] !== end[1]) return null;
  return {
    prefix: start[1],
    from: Number(start[2]),
    to: Number(end[2]),
    padding: start[2].length,
  };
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

function previewList(preview: RegistrationPreview) {
  return {
    create: preview.wouldCreate ?? preview.identifiers ?? [],
    taken: preview.alreadyTaken ?? preview.taken ?? preview.conflicts ?? [],
    exceeds: Boolean(preview.exceedsApproved ?? preview.overLimit),
  };
}

export function UnitRegister({
  propertyId,
  offerId,
}: {
  propertyId: string;
  offerId: string;
}) {
  const offer = useOffer(offerId);
  if (offer.error)
    return (
      <LoadError
        error={offer.error}
        onRetry={() => offer.refetch()}
        retrying={offer.isFetching}
      />
    );
  if (!offer.data) return <PageSpinner />;
  return <RegisterView propertyId={propertyId} offer={offer.data} />;
}

function RegisterView({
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
  const hrefs = unitHrefs(propertyId);
  const name = offerName(offer);
  const registered = Number(offer.registered ?? 0);
  const [method, setMethod] = useState<Method>("list");
  const [single, setSingle] = useState("");
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [list, setList] = useState("");
  const [floor, setFloor] = useState("");
  const [location, setLocation] = useState("");
  const [note, setNote] = useState("");

  const range = method === "range" ? parseRange(first, last) : null;
  const identifiers =
    method === "single"
      ? parseRoomList(single).slice(0, 1)
      : method === "list"
        ? parseRoomList(list)
        : [];
  const body: SpaceRegistration = {
    ...(method === "range"
      ? range
        ? { range }
        : { identifiers: [first.trim(), last.trim()].filter(Boolean) }
      : { identifiers }),
    floor: floor.trim() || undefined,
    building: location.trim() || undefined,
    internalNotes: note.trim() || undefined,
  };
  const bodyKey = JSON.stringify(body);
  const count = range
    ? Math.max(range.to - range.from + 1, 0)
    : (body.identifiers?.length ?? 0);
  const batchLimit = useBatchLimit();
  const ready =
    (method === "range" ? Boolean(first.trim() && last.trim()) : count > 0) &&
    count <= batchLimit;

  const preview = useMutation({
    mutationFn: () =>
      inventoryApi.previewSpaces(workspace.propertyId, offer.id, body),
  });
  const [previewKey, setPreviewKey] = useState<string | null>(null);
  const current = preview.data && previewKey === bodyKey ? preview.data : null;
  const summary = current ? previewList(current) : null;

  const register = useMutation({
    mutationFn: () =>
      inventoryApi.registerSpaces(workspace.propertyId, offer.id, {
        ...body,
        operationReference: op.current(),
      }),
    onSuccess: async () => {
      op.settle();
      await refresh();
      const created = summary?.create ?? [];
      toast({
        title: `${plural(created.length || count, "unit")} registered`,
        description: `${created.length ? joinAnd(created) : plural(count, "unit")} added to ${name}. Assess ${count === 1 ? "it" : "them"} before assignment.`,
      });
      router.push(`${hrefs.offer(offer.id)}?tab=units`);
    },
    onError: (error) => op.settle(error),
  });

  const runPreview = () => {
    setPreviewKey(bodyKey);
    preview.mutate();
  };

  const canRegister =
    workspace.can("inventory.write") &&
    Boolean(summary) &&
    (summary?.taken.length ?? 0) === 0 &&
    !summary?.exceeds;
  const pending = preview.isPending || register.isPending;
  const scope =
    count === 2
      ? "both units"
      : count === 1
        ? "this unit"
        : count
          ? `all ${count} units`
          : "every unit";
  const error = register.error ?? preview.error;
  const pathError = (path: string) => fieldError(error, path);

  return (
    <PageShell>
      <Breadcrumb
        items={[
          { label: "Rooms & Inventory", href: hrefs.rooms },
          { label: offerWords[offer.kind].many, href: hrefs.offers },
          { label: name, href: hrefs.offer(offer.id) },
          { label: "Register units" },
        ]}
      />
      <PageHeader
        title="Register additional units"
        description={`Add physical units to ${name} at ${workspace.property.name}.`}
      />

      <FormAlert error={error} className="mt-5" />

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
                  value={name}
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
                  onChange={(value) => setMethod(value as Method)}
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
                    aria-invalid={Boolean(pathError("identifiers"))}
                    className={fieldInput}
                  />
                  <ErrorText
                    id="single-error"
                    message={pathError("identifiers")}
                  />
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
                      aria-invalid={Boolean(pathError("range"))}
                      className={fieldInput}
                    />
                    <ErrorText id="last-error" message={pathError("range")} />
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
                    aria-invalid={Boolean(pathError("identifiers"))}
                    aria-describedby="list-hint"
                    className={cn(fieldInput, "h-auto resize-none py-2.5")}
                  />
                  {pathError("identifiers") ? (
                    <ErrorText
                      id="list-error"
                      message={pathError("identifiers")}
                    />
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
          {summary ? (
            <section className={cardClasses}>
              <h2 className="text-lg font-bold text-ink">
                Registration preview
              </h2>
              <SummaryRows
                className="mt-2"
                rows={[
                  {
                    label: "Units to create",
                    value: summary.create.length
                      ? joinAnd(summary.create)
                      : "—",
                  },
                  {
                    label: "Already taken",
                    value: summary.taken.length
                      ? joinAnd(summary.taken)
                      : "None",
                  },
                ]}
              />
              {summary.taken.length ? (
                <Note
                  tone="danger"
                  title="Identifiers already in use"
                  className="mt-3"
                >
                  {joinAnd(summary.taken)}
                </Note>
              ) : null}
              {summary.exceeds ? (
                <Note
                  tone="danger"
                  title="Over the approved quantity"
                  className="mt-3"
                >
                  {offer.approvedQuantity !== null
                    ? `${plural(Number(offer.approvedQuantity), "unit")} approved`
                    : null}
                </Note>
              ) : null}
            </section>
          ) : null}
          <Note tone="info" title="Housekeeping assessment">
            New units can be assigned once assessed and marked Ready, subject to
            bookings and blocks.
          </Note>
        </div>

        <aside className="rounded-xl border border-brand-500/15 bg-brand-50/70 p-4 sm:p-5">
          <h2 className="text-lg font-bold text-ink">Unit type summary</h2>
          <TypePhoto
            url={offerImages(offer)[0]?.url}
            alt={name}
            sizes="300px"
            className="mt-3 aspect-[16/10] w-full rounded-lg"
          />
          <SummaryRows
            className="mt-2"
            rows={[
              { label: "Registered now", value: registered },
              { label: "New identifiers", value: count },
              {
                label: "After registration",
                value: registered + count,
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
        {summary ? (
          <button
            type="button"
            onClick={() => register.mutate()}
            disabled={!canRegister || pending}
            aria-busy={register.isPending || undefined}
            className={cn(
              primaryButton,
              "h-10 min-w-[150px] px-4 text-[13px]",
              register.isPending && "disabled:bg-brand-500",
            )}
          >
            {register.isPending ? (
              <LoaderCircle
                className="size-4 animate-spin"
                aria-label="Loading"
              />
            ) : (
              `Register ${count > 1 ? `${count} units` : "unit"}`
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={runPreview}
            disabled={!ready || pending || !workspace.can("inventory.write")}
            aria-busy={preview.isPending || undefined}
            className={cn(
              primaryButton,
              "h-10 min-w-[150px] px-4 text-[13px]",
              preview.isPending && "disabled:bg-brand-500",
            )}
          >
            {preview.isPending ? (
              <LoaderCircle
                className="size-4 animate-spin"
                aria-label="Loading"
              />
            ) : (
              "Preview registration"
            )}
          </button>
        )}
      </div>
    </PageShell>
  );
}
