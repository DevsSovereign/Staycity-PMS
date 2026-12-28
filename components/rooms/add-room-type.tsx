"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { inventoryApi } from "@/lib/api/inventory";
import { useOperationReference } from "@/lib/api/use-operation";
import { plural } from "@/lib/rooms/format";
import { useInventoryRefresh } from "@/lib/rooms/inventory";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { FormAlert } from "../ui/form-alert";
import { outlineButton, primaryButton } from "./room-parts";
import {
  AccommodationSummary,
  ManagePhotosModal,
  RoomTypeFormFields,
  createBody,
  emptyOfferForm,
  formReady,
  wideButton,
  type OfferForm,
} from "./room-type-form";
import { Breadcrumb, Note } from "./type-parts";

export function AddRoomType({ propertyId }: { propertyId: string }) {
  const router = useRouter();
  const workspace = useWorkspace();
  const refresh = useInventoryRefresh();
  const op = useOperationReference("OP-OFFER");
  const [form, setForm] = useState<OfferForm>(emptyOfferForm);
  const [managing, setManaging] = useState(false);
  const roomsHref = `/properties/${propertyId}/rooms`;

  const change = (patch: Partial<OfferForm>) =>
    setForm((value) => ({ ...value, ...patch }));

  const create = useMutation({
    mutationFn: () =>
      inventoryApi.createOffer(workspace.propertyId, {
        ...createBody(form, "HOTEL_ROOM_TYPE"),
        operationReference: op.current(),
      }),
    onSuccess: async (offer) => {
      op.settle();
      await refresh();
      toast({ title: "Room type created", description: form.name.trim() });
      router.push(`${roomsHref}/types/${offer.id}`);
    },
    onError: (error) => op.settle(error),
  });
  const pending = create.isPending;
  const ready = formReady(form, "add") && workspace.can("inventory.write");

  const actions = (
    <div className="flex items-center gap-3">
      <Link
        href={`${roomsHref}/types`}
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
        onClick={() => create.mutate()}
        disabled={pending || !ready}
        aria-busy={pending || undefined}
        className={cn(
          primaryButton,
          "h-10 min-w-[104px] px-4 text-[13px]",
          pending && "disabled:bg-brand-500",
        )}
      >
        {pending ? (
          <LoaderCircle
            className="size-4 animate-spin"
            aria-label="Saving draft"
          />
        ) : (
          "Save draft"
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
          { label: "Add room type" },
        ]}
      />
      <header className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">Add room type</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Create an accommodation offer and complete its guest-facing
            information.
          </p>
        </div>
        {actions}
      </header>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-4">
          <FormAlert error={create.error} />
          <RoomTypeFormFields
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
            fallbackName="New room type"
          />
          <Note tone="info" title="Activation follows setup">
            Register compatible physical inventory and complete room assessment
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
    </div>
  );
}
