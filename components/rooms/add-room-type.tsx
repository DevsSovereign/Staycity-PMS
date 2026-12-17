"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  emptyRoomType,
  plural,
  validateDetails,
  type DetailErrors,
  type RoomTypeDetails,
} from "@/lib/data/room-type-details";
import { createRoomType } from "@/lib/rooms/room-type-store";
import { useAccount } from "@/lib/settings/settings-store";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import { outlineButton, primaryButton } from "./room-parts";
import {
  AccommodationSummary,
  ManagePhotosModal,
  RoomTypeFormFields,
  wideButton,
} from "./room-type-form";
import { Breadcrumb, Note } from "./type-parts";

export function AddRoomType({ propertyId }: { propertyId: string }) {
  const router = useRouter();
  const account = useAccount();
  const [details, setDetails] = useState<RoomTypeDetails>(emptyRoomType);
  const [errors, setErrors] = useState<DetailErrors>({});
  const [managing, setManaging] = useState(false);
  const [pending, setPending] = useState(false);
  const roomsHref = `/properties/${propertyId}/rooms`;

  const change = (patch: Partial<RoomTypeDetails>) =>
    setDetails((value) => ({ ...value, ...patch }));

  const save = async () => {
    const next = validateDetails(details, { rate: true });
    setErrors(next);
    if (Object.keys(next).length) {
      document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
      return;
    }
    setPending(true);
    await wait(900);
    const id = createRoomType(
      propertyId,
      {
        ...details,
        name: details.name.trim(),
        internalLabel: details.internalLabel.trim() || details.name.trim(),
        description: details.description.trim(),
      },
      account.name,
    );
    router.push(`${roomsHref}/types/${id}`);
  };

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
        onClick={save}
        disabled={pending}
        aria-busy={pending || undefined}
        className={cn(
          primaryButton,
          "h-10 min-w-[104px] px-4 text-[13px] disabled:bg-brand-500",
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
        <RoomTypeFormFields
          propertyId={propertyId}
          mode="add"
          value={details}
          basePhotos={[]}
          errors={errors}
          photoError={false}
          minStay={1}
          onChange={change}
          onClearError={(key) =>
            key === "photos"
              ? undefined
              : setErrors((value) => ({ ...value, [key]: undefined }))
          }
          managePhotos={
            <button
              type="button"
              onClick={() => setManaging(true)}
              className={wideButton}
            >
              Manage all {plural(details.photos.length, "photo")}
            </button>
          }
        />
        <aside className="flex flex-col gap-4 lg:sticky lg:top-5">
          <AccommodationSummary
            details={details}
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
          name={details.name.trim()}
          photos={details.photos}
          onChange={(photos) => change({ photos })}
          onClose={() => setManaging(false)}
        />
      ) : null}
    </div>
  );
}
