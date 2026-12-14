"use client";

import { useState } from "react";
import { LoaderCircle, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import {
  diffRoomType,
  maxPhotos,
  minPhotos,
  photoChange,
  placePhoto,
  plural,
  type FieldChange,
} from "@/lib/data/room-type-details";
import {
  applyDraft,
  resetDraftPhotos,
  updateDraft,
  useRoomTypeDetails,
  useRoomTypeDraft,
} from "@/lib/rooms/room-type-store";
import { useAccount } from "@/lib/settings/settings-store";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import { focusRing } from "../maintenance/maintenance-parts";
import { outlineButton, primaryButton } from "./room-parts";
import {
  AddPhotoTile,
  Breadcrumb,
  Note,
  PhotoCard,
  Pill,
  SummaryRows,
  TypePhoto,
  cardClasses,
} from "./type-parts";

type Props = {
  propertyId: string;
  roomType: ApprovedRoomType;
};

const secondaryButton = cn(
  outlineButton,
  "h-10 border-line-strong px-4 text-[13px]",
);
const mainButton = cn(
  primaryButton,
  "h-10 px-4 text-[13px] disabled:bg-[#e4e7ec] disabled:text-ink-muted",
);

export function EditRoomTypePhotos({ propertyId, roomType }: Props) {
  const router = useRouter();
  const current = useRoomTypeDetails(propertyId, roomType);
  const draft = useRoomTypeDraft(propertyId, roomType) ?? current;
  const roomsHref = `/properties/${propertyId}/rooms`;
  const typeHref = `${roomsHref}/types/${roomType.id}`;

  const photos = draft.photos;
  const removed = current.photos.filter(
    (photo) => !photos.some((item) => item.id === photo.id),
  );
  const tooFew = photos.length < minPhotos;
  const tooMany = photos.length > maxPhotos;
  const photosChanged = photoChange(current.photos, photos).changed;
  const anyChanges = diffRoomType(current, draft).length > 0;

  const setPhotos = (next: typeof photos) =>
    updateDraft(propertyId, roomType, (value) => ({ ...value, photos: next }));

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb
        items={[
          { label: "Rooms & Inventory", href: roomsHref },
          { label: "Room types", href: `${roomsHref}/types` },
          { label: current.name, href: typeHref },
          { label: "Edit photos" },
        ]}
      />
      <header className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">
            Edit room type photos
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Photo changes are still in this edit.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              resetDraftPhotos(propertyId, roomType);
              router.push(`${typeHref}/edit`);
            }}
            className={secondaryButton}
          >
            Discard changes
          </button>
          <button
            type="button"
            disabled={tooFew || tooMany || !anyChanges}
            onClick={() => router.push(`${typeHref}/review`)}
            className={mainButton}
          >
            Review changes
          </button>
        </div>
      </header>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">Listing photos</h2>
          <p className="mt-0.5 text-[13px] text-ink-muted">
            Add a photo or restore one you removed to keep the gallery complete.
          </p>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {photos.map((photo) => (
              <li key={photo.id}>
                <PhotoCard
                  photo={photo}
                  onRemove={() =>
                    setPhotos(photos.filter((item) => item.id !== photo.id))
                  }
                />
              </li>
            ))}
            <li>
              <AddPhotoTile
                onAdd={(photo) =>
                  setPhotos(placePhoto(photos, current.photos, photo))
                }
              />
            </li>
          </ul>
          <p className="mt-2.5 text-xs text-ink-muted">
            Showing recent gallery changes. Open the gallery to manage all
            photos.
          </p>

          {removed.length ? (
            <div className="mt-4 border-t border-line pt-4">
              <h3 className="text-sm font-bold text-ink">Removed photos</h3>
              <ul className="mt-2.5 flex flex-wrap gap-2.5">
                {removed.map((photo) => (
                  <li
                    key={photo.id}
                    className="flex items-center gap-2.5 rounded-lg border border-line py-1.5 pr-2 pl-1.5"
                  >
                    <TypePhoto
                      photo={photo}
                      sizes="56px"
                      className="h-9 w-12 rounded-md"
                    />
                    <span className="text-xs font-semibold text-ink">
                      {photo.label}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPhotos(placePhoto(photos, current.photos, photo))
                      }
                      className={cn(
                        "inline-flex items-center gap-1 rounded text-xs font-semibold text-brand-600 hover:text-brand-700",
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

          {tooFew || tooMany ? (
            <Note
              tone="danger"
              title={`${plural(photos.length, "photo")} selected · ${tooFew ? `minimum ${minPhotos}` : `maximum ${maxPhotos}`}`}
              className="mt-4"
            >
              {tooFew
                ? "At least seven usable photos are required for a complete accommodation listing."
                : "Remove photos so the listing stays within 15 photos."}
            </Note>
          ) : null}
        </section>

        <section className="rounded-xl border border-brand-500/15 bg-brand-50/70 p-4 sm:p-5">
          <h2 className="text-lg font-bold text-ink">Current listing</h2>
          <SummaryRows
            className="mt-2"
            rows={[
              {
                label: "Live gallery",
                value: plural(current.photos.length, "photo"),
              },
              {
                label: "Proposed gallery",
                value: plural(photos.length, "photo"),
              },
              {
                label: "Public update",
                value: (
                  <Pill tone={photosChanged ? "gray" : "green"}>
                    {photosChanged ? "Changes unsaved" : "No changes"}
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

export function ReviewRoomTypeChanges({ propertyId, roomType }: Props) {
  const router = useRouter();
  const account = useAccount();
  const current = useRoomTypeDetails(propertyId, roomType);
  const draft = useRoomTypeDraft(propertyId, roomType);
  const [pending, setPending] = useState(false);
  const [frozen, setFrozen] = useState<FieldChange[] | null>(null);
  const roomsHref = `/properties/${propertyId}/rooms`;
  const typeHref = `${roomsHref}/types/${roomType.id}`;

  const changes = frozen ?? (draft ? diffRoomType(current, draft) : []);
  const galleryMet =
    !draft ||
    (draft.photos.length >= minPhotos && draft.photos.length <= maxPhotos);
  const capacityChanged = changes.some((change) => change.area === "capacity");

  const apply = async () => {
    setFrozen(changes);
    setPending(true);
    await wait(900);
    const applied = applyDraft(propertyId, roomType, account.name);
    const listing = applied.some((change) =>
      ["amenities", "services", "rules", "gallery"].includes(change.area),
    );
    router.push(`${typeHref}?${listing ? "tab=amenities&" : ""}saved=1`);
  };

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb
        items={[
          { label: "Rooms & Inventory", href: roomsHref },
          { label: "Room types", href: `${roomsHref}/types` },
          { label: current.name, href: typeHref },
          { label: "Review changes" },
        ]}
      />
      <header className="mt-2">
        <h1 className="text-heading font-bold text-ink">
          Review room type changes
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Review the affected fields before applying the update.
        </p>
      </header>

      {changes.length === 0 ? (
        <section
          className={cn(
            cardClasses,
            "mt-5 flex flex-col items-center py-12 text-center",
          )}
        >
          <p className="text-base font-bold text-ink">No changes to review</p>
          <p className="mt-1 text-[13px] text-ink-muted">
            Edit this room type to prepare an update.
          </p>
          <Link
            href={`${typeHref}/edit`}
            className={cn(primaryButton, "mt-4 h-10 px-4 text-[13px]")}
          >
            Back to edit
          </Link>
        </section>
      ) : (
        <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex flex-col gap-4">
            <section className={cardClasses}>
              <h2 className="text-lg font-bold text-ink">
                {current.name} · Changes
              </h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[480px] text-left text-[13px]">
                  <thead>
                    <tr className="bg-canvas text-xs text-ink-muted">
                      <th
                        scope="col"
                        className="rounded-l-lg px-3 py-2.5 font-semibold"
                      >
                        Field
                      </th>
                      <th scope="col" className="px-3 py-2.5 font-semibold">
                        Current
                      </th>
                      <th
                        scope="col"
                        className="rounded-r-lg px-3 py-2.5 font-semibold"
                      >
                        After change
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {changes.map((change) => (
                      <tr
                        key={change.field}
                        className="border-b border-line align-top last:border-b-0"
                      >
                        <td className="px-3 py-3 font-semibold text-ink">
                          {change.field}
                        </td>
                        <td className="px-3 py-3 text-ink-muted">
                          {change.before || "—"}
                        </td>
                        <td className="px-3 py-3 text-ink">
                          {change.after || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            <Note tone="info" title="Publication and booking impact">
              Validated public facts update the eligible published offer for
              future shoppers. Existing confirmed booking and valid hold terms
              are protected.
            </Note>
          </div>

          <div className="flex flex-col gap-4">
            <section className={cardClasses}>
              <h2 className="text-lg font-bold text-ink">Validation</h2>
              <SummaryRows
                className="mt-2"
                rows={[
                  {
                    label: "Gallery requirements",
                    value: (
                      <Pill tone={galleryMet ? "green" : "red"}>
                        {galleryMet ? "Met" : "Not met"}
                      </Pill>
                    ),
                  },
                  {
                    label: "Capacity changes",
                    value: capacityChanged ? "No conflicts" : "None",
                  },
                  {
                    label: "Future commitments",
                    value: <Pill tone="green">Protected</Pill>,
                  },
                  {
                    label: "Listing history",
                    value: "Version recorded on save",
                  },
                ]}
              />
            </section>
            <div className="flex justify-end gap-3">
              <Link
                href={`${typeHref}/edit`}
                aria-disabled={pending || undefined}
                className={cn(
                  secondaryButton,
                  pending && "pointer-events-none opacity-60",
                )}
              >
                Back to edit
              </Link>
              <button
                type="button"
                onClick={apply}
                disabled={pending || !galleryMet}
                aria-busy={pending || undefined}
                className={cn(
                  mainButton,
                  "min-w-[124px]",
                  pending && "disabled:bg-brand-500 disabled:text-white",
                )}
              >
                {pending ? (
                  <LoaderCircle
                    className="size-4 animate-spin"
                    aria-label="Applying changes"
                  />
                ) : (
                  "Apply changes"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
