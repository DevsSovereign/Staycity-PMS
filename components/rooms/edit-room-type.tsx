"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import {
  diffRoomType,
  getCommitment,
  maxPhotos,
  minPhotos,
  plural,
  validateDetails,
  type DetailErrors,
  type RoomTypeDetails,
} from "@/lib/data/room-type-details";
import { useRegisteredRooms } from "@/lib/rooms/registration-store";
import { useRoomTypeRates } from "@/lib/rooms/rates-store";
import {
  discardDraft,
  updateDraft,
  useRoomTypeDetails,
  useRoomTypeDraft,
} from "@/lib/rooms/room-type-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { Modal, ModalButton, ModalFooter } from "../ui/modal";
import { outlineButton, primaryButton } from "./room-parts";
import {
  AccommodationSummary,
  RoomTypeFormFields,
  wideButton,
} from "./room-type-form";
import { Breadcrumb, Note, SummaryRows, linkClasses } from "./type-parts";

type EditProps = {
  propertyId: string;
  roomType: ApprovedRoomType;
};

export function EditRoomType({ propertyId, roomType }: EditProps) {
  const router = useRouter();
  const current = useRoomTypeDetails(propertyId, roomType);
  const draft = useRoomTypeDraft(propertyId, roomType) ?? current;
  const rates = useRoomTypeRates(propertyId);
  const registered = useRegisteredRooms(propertyId).filter(
    (room) => room.roomTypeId === roomType.id,
  ).length;
  const [errors, setErrors] = useState<DetailErrors>({});
  const [photoError, setPhotoError] = useState(false);
  const [conflict, setConflict] = useState(false);

  const roomsHref = `/properties/${propertyId}/rooms`;
  const typeHref = `${roomsHref}/types/${roomType.id}`;
  const commitment = getCommitment(roomType.id);
  const minStay = rates[roomType.id]?.confirmed?.minStay ?? 1;

  const change = (patch: Partial<RoomTypeDetails>) =>
    updateDraft(propertyId, roomType, (value) => ({ ...value, ...patch }));

  const cancel = () => {
    discardDraft(propertyId, roomType.id);
    router.push(typeHref);
  };

  const review = () => {
    const next = validateDetails(draft);
    const photosInvalid =
      draft.photos.length < minPhotos || draft.photos.length > maxPhotos;
    setErrors(next);
    setPhotoError(photosInvalid);
    if (Object.keys(next).length || photosInvalid) return;
    if (
      commitment &&
      (draft.maxAdults < commitment.adults ||
        draft.maxChildren < commitment.children)
    ) {
      setConflict(true);
      return;
    }
    if (!diffRoomType(current, draft).length) {
      toast({
        title: "No changes to review",
        description: "Update a field before reviewing changes.",
        tone: "info",
      });
      return;
    }
    router.push(`${typeHref}/review`);
  };

  const actions = (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={cancel}
        className={cn(
          outlineButton,
          "h-10 border-line-strong px-4 text-[13px]",
        )}
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={review}
        className={cn(primaryButton, "h-10 px-4 text-[13px]")}
      >
        Review changes
      </button>
    </div>
  );

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb
        items={[
          { label: "Rooms & Inventory", href: roomsHref },
          { label: "Room types", href: `${roomsHref}/types` },
          { label: current.name, href: typeHref },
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
        <RoomTypeFormFields
          propertyId={propertyId}
          mode="edit"
          value={draft}
          basePhotos={current.photos}
          errors={errors}
          photoError={photoError}
          minStay={minStay}
          onChange={change}
          onClearError={(key) =>
            key === "photos"
              ? setPhotoError(false)
              : setErrors((value) => ({ ...value, [key]: undefined }))
          }
          managePhotos={
            <Link href={`${typeHref}/photos`} className={wideButton}>
              Manage all {plural(draft.photos.length, "photo")}
            </Link>
          }
        />
        <aside className="flex flex-col gap-4 lg:sticky lg:top-5">
          <AccommodationSummary
            details={draft}
            registered={registered}
            fallbackName={current.name}
          />
          <Note tone="info" title="Existing bookings and holds">
            Valid updates apply to eligible future sales. Resolve conflicts
            before saving and keep previously agreed booking terms.
          </Note>
        </aside>
      </div>

      <div className="mt-5 flex justify-end">{actions}</div>

      {conflict && commitment ? (
        <Modal
          onClose={() => setConflict(false)}
          title="Capacity change conflicts"
          description="The proposed capacity would affect an existing reservation."
        >
          <SummaryRows
            rows={[
              { label: "Accommodation", value: current.name },
              ...(draft.maxAdults < commitment.adults
                ? [
                    {
                      label: "Proposed maximum adults",
                      value: String(draft.maxAdults),
                    },
                  ]
                : []),
              ...(draft.maxChildren < commitment.children
                ? [
                    {
                      label: "Proposed maximum children",
                      value: String(draft.maxChildren),
                    },
                  ]
                : []),
              {
                label: "Affected reservation",
                value: (
                  <Link
                    href={`/properties/${propertyId}/reservations`}
                    className={linkClasses}
                  >
                    {commitment.reference}
                    <ChevronRight className="size-3.5" aria-hidden="true" />
                  </Link>
                ),
              },
              {
                label: "Booked party",
                value: `${plural(commitment.adults, "adult")} · ${plural(commitment.children, "child", "children")}`,
              },
            ]}
          />
          <Note
            tone="warning"
            title="Changes have not been applied"
            className="mt-3"
          >
            Keep the existing capacity or resolve the commitment through the
            authorised reservation workflow.
          </Note>
          <ModalFooter>
            <ModalButton onClick={() => setConflict(false)}>
              Back to edit
            </ModalButton>
          </ModalFooter>
        </Modal>
      ) : null}
    </div>
  );
}
