"use client";

import { useState } from "react";
import { LoaderCircle, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { inventoryApi, type Offer } from "@/lib/api/inventory";
import { plural } from "@/lib/rooms/format";
import {
  offerImages,
  offerName,
  useInventoryRefresh,
} from "@/lib/rooms/inventory";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { FormAlert } from "../ui/form-alert";
import { focusRing } from "../maintenance/maintenance-parts";
import { outlineButton, primaryButton } from "./room-parts";
import {
  AddPhotoTile,
  Breadcrumb,
  PhotoCard,
  Pill,
  SummaryRows,
  TypePhoto,
  cardClasses,
  photoLabel,
  usePhotoSlots,
} from "./type-parts";

type Props = {
  propertyId: string;
  offer: Offer;
};

const secondaryButton = cn(
  outlineButton,
  "h-10 border-line-strong px-4 text-[13px]",
);
const mainButton = cn(
  primaryButton,
  "h-10 min-w-[120px] px-4 text-[13px] disabled:bg-[#e4e7ec] disabled:text-ink-muted",
);

export function EditRoomTypePhotos({ propertyId, offer }: Props) {
  const router = useRouter();
  const workspace = useWorkspace();
  const refresh = useInventoryRefresh();
  const current = offerImages(offer).map((image) => image.url);
  const [images, setImages] = useState(current);
  const name = offerName(offer);
  const roomsHref = `/properties/${propertyId}/rooms`;
  const typeHref = `${roomsHref}/types/${offer.id}`;

  const { limits } = usePhotoSlots(images.length);
  const full = limits ? images.length >= limits.max : false;
  const removed = current.filter((url) => !images.includes(url));
  const changed = images.join("|") !== current.join("|");

  const save = useMutation({
    mutationFn: () =>
      inventoryApi.updateOffer(workspace.propertyId, offer.id, { images }),
    onSuccess: async () => {
      await refresh();
      toast({ title: "Photos saved", description: name });
      router.push(`${typeHref}?tab=amenities`);
    },
  });

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb
        items={[
          { label: "Rooms & Inventory", href: roomsHref },
          { label: "Room types", href: `${roomsHref}/types` },
          { label: name, href: typeHref },
          { label: "Edit photos" },
        ]}
      />
      <header className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">
            Edit room type photos
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Add, remove or restore the photos guests see for this room type.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href={typeHref}
            className={cn(
              secondaryButton,
              save.isPending && "pointer-events-none opacity-60",
            )}
          >
            Discard changes
          </Link>
          <button
            type="button"
            disabled={
              !changed ||
              save.isPending ||
              !workspace.can("inventory.write") ||
              Boolean(limits && images.length > limits.max)
            }
            aria-busy={save.isPending || undefined}
            onClick={() => save.mutate()}
            className={cn(
              mainButton,
              save.isPending && "disabled:bg-brand-500 disabled:text-white",
            )}
          >
            {save.isPending ? (
              <LoaderCircle
                className="size-4 animate-spin"
                aria-label="Loading"
              />
            ) : (
              "Save photos"
            )}
          </button>
        </div>
      </header>

      <FormAlert error={save.error} className="mt-5" />

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">Listing photos</h2>
          <p className="mt-0.5 text-[13px] text-ink-muted">
            Add a photo or restore one you removed to keep the gallery complete.
          </p>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {images.map((url, index) => (
              <li key={`${url}-${index}`}>
                <PhotoCard
                  url={url}
                  label={photoLabel(index)}
                  onRemove={() =>
                    setImages(
                      images.filter((_, position) => position !== index),
                    )
                  }
                />
              </li>
            ))}
            <li>
              <AddPhotoTile
                count={images.length}
                onAdd={(urls) => setImages([...images, ...urls])}
              />
            </li>
          </ul>

          {removed.length ? (
            <div className="mt-4 border-t border-line pt-4">
              <h3 className="text-sm font-bold text-ink">Removed photos</h3>
              <ul className="mt-2.5 flex flex-wrap gap-2.5">
                {removed.map((url) => (
                  <li
                    key={url}
                    className="flex items-center gap-2.5 rounded-lg border border-line py-1.5 pr-2 pl-1.5"
                  >
                    <TypePhoto
                      url={url}
                      alt={photoLabel(current.indexOf(url))}
                      sizes="56px"
                      className="h-9 w-12 rounded-md"
                    />
                    <span className="text-xs font-semibold text-ink">
                      {photoLabel(current.indexOf(url))}
                    </span>
                    <button
                      type="button"
                      disabled={full}
                      onClick={() => setImages([...images, url])}
                      className={cn(
                        "inline-flex items-center gap-1 rounded text-xs font-semibold text-brand-600 hover:text-brand-700 disabled:pointer-events-none disabled:opacity-60",
                        focusRing,
                      )}
                    >
                      <RotateCcw className="size-3.5" aria-hidden="true" />
                      Restore
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>

        <section className="rounded-xl border border-brand-500/15 bg-brand-50/70 p-4 sm:p-5">
          <h2 className="text-lg font-bold text-ink">Current listing</h2>
          <SummaryRows
            className="mt-2"
            rows={[
              {
                label: "Live gallery",
                value: plural(current.length, "photo"),
              },
              {
                label: "Proposed gallery",
                value: plural(images.length, "photo"),
              },
              ...(limits
                ? [
                    {
                      label: "Photo limit",
                      value: `${limits.min}–${limits.max} photos`,
                    },
                  ]
                : []),
              {
                label: "Public update",
                value: (
                  <Pill tone={changed ? "gray" : "green"}>
                    {changed ? "Changes unsaved" : "No changes"}
                  </Pill>
                ),
              },
            ]}
          />
        </section>
      </div>
    </div>
  );
}
