"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { inventoryApi, type Offer, type OfferKind } from "@/lib/api/inventory";
import { humanize } from "@/lib/api/labels";
import { useOperationReference } from "@/lib/api/use-operation";
import {
  offerName,
  useInventoryRefresh,
  useOffer,
} from "@/lib/rooms/inventory";
import { plural } from "@/lib/rooms/format";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { FormAlert } from "../ui/form-alert";
import { LoadError } from "../ui/load-error";
import { PageSpinner } from "../ui/page-spinner";
import { focusRing } from "../maintenance/maintenance-parts";
import { outlineButton, primaryButton } from "./room-parts";
import {
  AccommodationSummary,
  FormSection,
  ManagePhotosModal,
  RoomTypeFormFields,
  createBody,
  emptyOfferForm,
  formReady,
  isApprovedOffer,
  offerStatus,
  offerToForm,
  updateBody,
  wideButton,
  type OfferForm,
} from "./room-type-form";
import { Breadcrumb, Note } from "./type-parts";
import { PageHeader, PageShell, offerWords, unitHrefs } from "./unit-parts";

type FormProps = {
  propertyId: string;
  offerId?: string;
};

const kindOptions: { value: OfferKind; label: string; hint: string }[] = [
  {
    value: "SHORTLET_UNIT",
    label: "Distinct unit",
    hint: "Guests reserve one specific unit.",
  },
  {
    value: "IDENTICAL_UNIT_POOL",
    label: "Unit pool",
    hint: "Guests reserve a quantity of identical units.",
  },
];

export function UnitForm({ propertyId, offerId }: FormProps) {
  if (!offerId) return <AddForm propertyId={propertyId} />;
  return <EditLoader propertyId={propertyId} offerId={offerId} />;
}

function EditLoader({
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
  return <EditForm propertyId={propertyId} offer={offer.data} />;
}

function SaveButton({
  pending,
  disabled,
  label,
  onClick,
}: {
  pending: boolean;
  disabled: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending || disabled}
      aria-busy={pending || undefined}
      className={cn(
        primaryButton,
        "h-10 min-w-[104px] px-4 text-[13px]",
        pending && "disabled:bg-brand-500",
      )}
    >
      {pending ? (
        <LoaderCircle className="size-4 animate-spin" aria-label="Loading" />
      ) : (
        label
      )}
    </button>
  );
}

function AddForm({ propertyId }: { propertyId: string }) {
  const router = useRouter();
  const workspace = useWorkspace();
  const refresh = useInventoryRefresh();
  const op = useOperationReference("OP-OFFER");
  const hrefs = unitHrefs(propertyId);
  const [kind, setKind] = useState<OfferKind>("SHORTLET_UNIT");
  const [form, setForm] = useState<OfferForm>(emptyOfferForm);
  const [managing, setManaging] = useState(false);
  const words = offerWords[kind];
  const distinct = kind === "SHORTLET_UNIT";
  const canWrite = workspace.can("inventory.write");

  const create = useMutation({
    mutationFn: () =>
      inventoryApi.createOffer(workspace.propertyId, {
        ...createBody(form, kind),
        isPooled: kind === "IDENTICAL_UNIT_POOL",
        operationReference: op.current(),
      }),
    onSuccess: async (offer) => {
      op.settle();
      await refresh();
      toast({
        title: "Draft saved",
        description: `${form.name.trim()} was saved as a draft.`,
      });
      router.push(hrefs.offer(offer.id));
    },
    onError: (error) => op.settle(error),
  });

  const change = (patch: Partial<OfferForm>) =>
    setForm((value) => ({ ...value, ...patch }));

  const actions = (
    <div className="flex items-center gap-3">
      <Link
        href={hrefs.offers}
        className={cn(
          outlineButton,
          "h-10 border-line-strong px-4 text-[13px]",
          create.isPending && "pointer-events-none opacity-60",
        )}
      >
        Cancel
      </Link>
      <SaveButton
        pending={create.isPending}
        disabled={!canWrite || !formReady(form, "add")}
        label="Save draft"
        onClick={() => create.mutate()}
      />
    </div>
  );

  return (
    <PageShell>
      <Breadcrumb
        items={[
          { label: "Rooms & Inventory", href: hrefs.rooms },
          { label: words.many, href: hrefs.offers },
          { label: distinct ? "Add unit" : "Add unit type" },
        ]}
      />
      <PageHeader
        title={distinct ? "Add unit" : "Add unit type"}
        description="Create an accommodation offer and complete its guest-facing information."
        action={actions}
      />

      <FormAlert error={create.error} className="mt-5" />

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-5">
          <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
            <h2 className="text-lg font-bold text-ink">Offer type</h2>
            <div
              role="radiogroup"
              aria-label="Offer type"
              className="mt-3 grid gap-3 sm:grid-cols-2"
            >
              {kindOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={kind === option.value}
                  onClick={() => setKind(option.value)}
                  className={cn(
                    "rounded-lg border px-3.5 py-3 text-left transition-colors",
                    kind === option.value
                      ? "border-brand-500 bg-brand-50"
                      : "border-line hover:border-line-strong",
                    focusRing,
                  )}
                >
                  <span className="block text-[13px] font-semibold text-ink">
                    {option.label}
                  </span>
                  <span className="mt-0.5 block text-xs text-ink-muted">
                    {option.hint}
                  </span>
                </button>
              ))}
            </div>
          </section>
          <RoomTypeFormFields
            unit
            propertyId={propertyId}
            mode="add"
            value={form}
            error={create.error}
            onChange={change}
            managePhotos={
              <button
                type="button"
                onClick={() => setManaging(true)}
                className={wideButton}
              >
                Manage all {plural(form.images.length, "photo")}
              </button>
            }
          />
        </div>
        <aside className="flex flex-col gap-4 lg:sticky lg:top-5">
          <AccommodationSummary
            value={form}
            registered={0}
            fallbackName={distinct ? "New unit" : "New unit type"}
            registeredLabel="Registered units"
          />
          <Note tone="info" title="Activation follows setup">
            Register compatible physical inventory, and complete room assessment
            and required listing checks before activating this offer.
          </Note>
        </aside>
      </div>

      <div className="mt-5 flex justify-end">{actions}</div>

      {managing ? (
        <ManagePhotosModal
          name={form.name.trim()}
          images={form.images}
          onChange={(images) => change({ images })}
          onClose={() => setManaging(false)}
        />
      ) : null}
    </PageShell>
  );
}

function EditForm({ propertyId, offer }: { propertyId: string; offer: Offer }) {
  const router = useRouter();
  const workspace = useWorkspace();
  const refresh = useInventoryRefresh();
  const hrefs = unitHrefs(propertyId);
  const words = offerWords[offer.kind];
  const distinct = offer.kind === "SHORTLET_UNIT";
  const approved = isApprovedOffer(offer);
  const [form, setForm] = useState<OfferForm>(() => offerToForm(offer));
  const [managing, setManaging] = useState(false);
  const offerHref = hrefs.offer(offer.id);
  const body = updateBody(form, offer);
  const changed = Object.keys(body).length > 0;

  const save = useMutation({
    mutationFn: () =>
      inventoryApi.updateOffer(workspace.propertyId, offer.id, body),
    onSuccess: async () => {
      await refresh();
      toast({
        title: "Changes saved",
        description: `${form.name.trim() || offerName(offer)} was updated.`,
      });
      router.push(offerHref);
    },
  });

  const change = (patch: Partial<OfferForm>) =>
    setForm((value) => ({ ...value, ...patch }));

  const actions = (
    <div className="flex items-center gap-3">
      <Link
        href={offerHref}
        className={cn(
          outlineButton,
          "h-10 border-line-strong px-4 text-[13px]",
          save.isPending && "pointer-events-none opacity-60",
        )}
      >
        Cancel
      </Link>
      <SaveButton
        pending={save.isPending}
        disabled={
          !workspace.can("inventory.write") ||
          !changed ||
          !formReady(form, "edit")
        }
        label="Save changes"
        onClick={() => save.mutate()}
      />
    </div>
  );

  return (
    <PageShell>
      <Breadcrumb
        items={[
          { label: "Rooms & Inventory", href: hrefs.rooms },
          { label: words.many, href: hrefs.offers },
          { label: offerName(offer), href: offerHref },
          { label: distinct ? "Edit unit" : "Edit unit type" },
        ]}
      />
      <PageHeader
        title={distinct ? "Edit unit" : "Edit unit type"}
        description="Update the public details for this accommodation."
        action={actions}
      />

      <FormAlert error={save.error} className="mt-5" />

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <RoomTypeFormFields
          unit
          approved={approved}
          propertyId={propertyId}
          mode="edit"
          value={form}
          error={save.error}
          currency={offer.currency}
          minStayNights={offer.minStayNights}
          onChange={change}
          extraSection={
            approved && offer.proposedPublicName ? (
              <FormSection title="Public name review">
                <Note tone="info" title={offer.proposedPublicName}>
                  {humanize(offer.proposedNameStatus)}
                </Note>
              </FormSection>
            ) : null
          }
          managePhotos={
            <button
              type="button"
              onClick={() => setManaging(true)}
              className={wideButton}
            >
              Manage all {plural(form.images.length, "photo")}
            </button>
          }
        />
        <aside className="flex flex-col gap-4 lg:sticky lg:top-5">
          <AccommodationSummary
            value={form}
            registered={offer.registered}
            fallbackName={offerName(offer)}
            status={offerStatus(offer)}
            registeredLabel="Registered units"
          />
          <Note tone="info" title="Existing bookings and holds">
            Valid updates apply to eligible future sales. Confirmed bookings and
            valid holds keep their agreed terms.
          </Note>
        </aside>
      </div>

      <div className="mt-5 flex justify-end">{actions}</div>

      {managing ? (
        <ManagePhotosModal
          name={form.name.trim()}
          images={form.images}
          onChange={(images) => change({ images })}
          onClose={() => setManaging(false)}
        />
      ) : null}
    </PageShell>
  );
}
