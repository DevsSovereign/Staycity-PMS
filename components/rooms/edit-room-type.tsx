"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { inventoryApi, type Offer } from "@/lib/api/inventory";
import { plural } from "@/lib/rooms/format";
import { offerName, useInventoryRefresh } from "@/lib/rooms/inventory";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { FormAlert } from "../ui/form-alert";
import { outlineButton, primaryButton } from "./room-parts";
import {
  AccommodationSummary,
  ManagePhotosModal,
  RoomTypeFormFields,
  formReady,
  isApprovedOffer,
  offerStatus,
  offerToForm,
  updateBody,
  wideButton,
  type OfferForm,
} from "./room-type-form";
import { Breadcrumb, Note } from "./type-parts";

type EditProps = {
  propertyId: string;
  offer: Offer;
};

export function EditRoomType({ propertyId, offer }: EditProps) {
  const router = useRouter();
  const workspace = useWorkspace();
  const refresh = useInventoryRefresh();
  const [form, setForm] = useState<OfferForm>(() => offerToForm(offer));
  const [managing, setManaging] = useState(false);
  const approved = isApprovedOffer(offer);
  const name = offerName(offer);

  const roomsHref = `/properties/${propertyId}/rooms`;
  const typeHref = `${roomsHref}/types/${offer.id}`;
  const body = updateBody(form, offer);
  const changed = Object.keys(body).length > 0;

  const change = (patch: Partial<OfferForm>) =>
    setForm((value) => ({ ...value, ...patch }));

  const save = useMutation({
    mutationFn: () =>
      inventoryApi.updateOffer(workspace.propertyId, offer.id, body),
    onSuccess: async () => {
      await refresh();
      toast({
        title: "Changes saved",
        description: body.proposedPublicName
          ? "The new public name was sent for approval."
          : name,
      });
      router.push(typeHref);
    },
  });
  const pending = save.isPending;

  const actions = (
    <div className="flex items-center gap-3">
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
        onClick={() => save.mutate()}
        disabled={
          pending ||
          !changed ||
          !formReady(form, "edit") ||
          !workspace.can("inventory.write")
        }
        aria-busy={pending || undefined}
        className={cn(
          primaryButton,
          "h-10 min-w-[120px] px-4 text-[13px]",
          pending && "disabled:bg-brand-500",
        )}
      >
        {pending ? (
          <LoaderCircle className="size-4 animate-spin" aria-label="Loading" />
        ) : (
          "Save changes"
        )}
      </button>
    </div>
  );

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb
        items={[
          { label: "Rooms & Inventory", href: roomsHref },
          { label: "Room types", href: `${roomsHref}/types` },
          { label: name, href: typeHref },
          { label: "Edit room type" },
        ]}
      />
      <header className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">Edit room type</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Update the public details for this accommodation.
          </p>
        </div>
        {actions}
      </header>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-4">
          <FormAlert error={save.error} />
          <RoomTypeFormFields
            propertyId={propertyId}
            mode="edit"
            value={form}
            error={save.error}
            approved={approved}
            currency={offer.currency}
            minStayNights={offer.minStayNights}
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
            registered={offer.registered}
            fallbackName={name}
            status={offerStatus(offer)}
          />
          {approved ? (
            <Note tone="info" title="Approved accommodation">
              A new public name goes to StayCity for approval. The approved
              capacity stays as agreed.
            </Note>
          ) : null}
          <Note tone="info" title="Existing bookings and holds">
            Valid updates apply to eligible future sales. Resolve conflicts
            before saving and keep previously agreed booking terms.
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
    </div>
  );
}
