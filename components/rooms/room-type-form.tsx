"use client";

import { type ReactNode } from "react";
import { ChevronRight, Plus, X } from "lucide-react";
import Link from "next/link";
import type {
  Offer,
  OfferInput,
  OfferKind,
  OfferUpdate,
} from "@/lib/api/inventory";
import { fieldError } from "@/lib/api/errors";
import {
  formatMoney,
  offerImages,
  publicName,
  useAmenities,
} from "@/lib/rooms/inventory";
import { plural } from "@/lib/rooms/format";
import { cn } from "@/lib/utils/cn";
import { FormAlert } from "../ui/form-alert";
import { OptionSelect } from "../ui/option-select";
import { Menu, menuItemClasses } from "../ui/menu";
import { Modal, ModalButton, ModalFooter } from "../ui/modal";
import { focusRing } from "../maintenance/maintenance-parts";
import {
  AddPhotoTile,
  Pill,
  PhotoCard,
  SummaryRows,
  TypePhoto,
  cardClasses,
  fieldInput,
  fieldLabel,
  linkClasses,
  photoLabel,
  type PillTone,
} from "./type-parts";

export const wideButton = cn(
  "flex h-9 w-full items-center rounded-lg border border-line-strong bg-surface px-3 text-[13px] font-semibold text-brand-600 transition-colors hover:bg-brand-50",
  focusRing,
);

export type BedRow = { type: string; quantity: string };

export type OfferForm = {
  name: string;
  internalName: string;
  description: string;
  adults: string;
  children: string;
  maximumGuests: string;
  beds: BedRow[];
  amenities: string[];
  images: string[];
  nightlyRate: string;
  weekendRate: string;
};

export function emptyOfferForm(): OfferForm {
  return {
    name: "",
    internalName: "",
    description: "",
    adults: "",
    children: "",
    maximumGuests: "",
    beds: [{ type: "", quantity: "1" }],
    amenities: [],
    images: [],
    nightlyRate: "",
    weekendRate: "",
  };
}

const text = (value: string | number | null | undefined) =>
  value === null || value === undefined ? "" : String(value);

export function isApprovedOffer(offer: Pick<Offer, "approvedName" | "origin">) {
  if (offer.origin) return offer.origin !== "PROPERTY";
  return Boolean(offer.approvedName);
}

export function offerToForm(offer: Offer): OfferForm {
  return {
    name: isApprovedOffer(offer)
      ? (offer.proposedPublicName ?? publicName(offer))
      : publicName(offer),
    internalName: offer.internalName ?? "",
    description: offer.description ?? "",
    adults: text(offer.adults),
    children: text(offer.children),
    maximumGuests: text(offer.maximumGuests),
    beds: (offer.bedConfiguration ?? []).map((bed) => ({
      type: bed.type,
      quantity: String(bed.quantity),
    })),
    amenities: offer.amenities ?? [],
    images: offerImages(offer).map((image) => image.url),
    nightlyRate: text(offer.nightlyRate),
    weekendRate: text(offer.weekendRate),
  };
}

const toNumber = (value: string) =>
  value.trim() === "" ? undefined : Number(value);

function beds(form: OfferForm) {
  return form.beds
    .filter((bed) => bed.type.trim())
    .map((bed) => ({
      type: bed.type.trim(),
      quantity: Number(bed.quantity) || 1,
    }));
}

export function createBody(form: OfferForm, kind: OfferKind): OfferInput {
  return {
    kind,
    publicName: form.name.trim(),
    maximumGuests: Number(form.maximumGuests),
    nightlyRate: Number(form.nightlyRate),
    weekendRate: toNumber(form.weekendRate),
    description: form.description.trim() || undefined,
    adults: toNumber(form.adults),
    children: toNumber(form.children),
    bedConfiguration: beds(form),
    amenities: form.amenities,
    images: form.images,
  };
}

export function updateBody(form: OfferForm, offer: Offer): OfferUpdate {
  const before = offerToForm(offer);
  const body: OfferUpdate = {};
  const approved = isApprovedOffer(offer);
  if (form.name.trim() !== before.name.trim()) {
    if (approved) body.proposedPublicName = form.name.trim();
    else body.publicName = form.name.trim();
  }
  if (form.internalName !== before.internalName)
    body.internalName = form.internalName.trim();
  if (form.description !== before.description)
    body.description = form.description.trim();
  if (form.adults !== before.adults) body.adults = toNumber(form.adults);
  if (form.children !== before.children)
    body.children = toNumber(form.children);
  if (!approved && form.maximumGuests !== before.maximumGuests)
    body.maximumGuests = toNumber(form.maximumGuests);
  if (JSON.stringify(beds(form)) !== JSON.stringify(beds(before)))
    body.bedConfiguration = beds(form);
  if (form.amenities.join("|") !== before.amenities.join("|"))
    body.amenities = form.amenities;
  if (form.images.join("|") !== before.images.join("|"))
    body.images = form.images;
  return body;
}

export function formReady(form: OfferForm, mode: "add" | "edit") {
  if (!form.name.trim()) return false;
  if (mode === "add")
    return Boolean(form.maximumGuests.trim() && form.nightlyRate.trim());
  return true;
}

function Section({
  title,
  children,
  first,
}: {
  title: string;
  children: ReactNode;
  first?: boolean;
}) {
  return (
    <section className={cn(!first && "mt-5 border-t border-line pt-5")}>
      <h2 className="text-lg font-bold text-ink">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} className="mt-1 text-xs text-danger">
      {message}
    </p>
  ) : null;
}

function Required() {
  return <span className="text-danger">*</span>;
}

function EditableChips({
  items,
  onRemove,
}: {
  items: string[];
  onRemove: (item: string) => void;
}) {
  if (!items.length) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li
          key={item}
          className="inline-flex h-7 items-center gap-1 rounded-full bg-brand-50 pr-1 pl-3 text-xs text-ink"
        >
          {item}
          <button
            type="button"
            onClick={() => onRemove(item)}
            aria-label={`Remove ${item}`}
            className={cn(
              "flex size-5 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface hover:text-danger",
              focusRing,
            )}
          >
            <X className="size-3" aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}

function AddMenu({
  label,
  options,
  onAdd,
}: {
  label: string;
  options: string[];
  onAdd: (item: string) => void;
}) {
  return (
    <Menu
      className="mt-2.5 w-fit"
      triggerClassName={cn(
        "inline-flex items-center gap-1.5 rounded text-[13px] font-semibold text-brand-600 hover:text-brand-700",
        focusRing,
      )}
      trigger={
        <>
          <Plus className="size-4" aria-hidden="true" />
          {label}
        </>
      }
      panelClassName="max-h-64 w-56 overflow-y-auto"
    >
      {(close) =>
        options.length ? (
          options.map((option) => (
            <button
              key={option}
              type="button"
              role="menuitem"
              onClick={() => {
                onAdd(option);
                close();
              }}
              className={cn(menuItemClasses, "text-[13px]")}
            >
              {option}
            </button>
          ))
        ) : (
          <p className="px-3 py-2 text-[13px] text-ink-muted">
            Everything is already included.
          </p>
        )
      }
    </Menu>
  );
}

function AmenityPicker({
  value,
  onChange,
}: {
  value: string[];
  onChange: (amenities: string[]) => void;
}) {
  const amenities = useAmenities();
  return (
    <>
      <div className="mt-2.5">
        <EditableChips
          items={value}
          onRemove={(item) => onChange(value.filter((entry) => entry !== item))}
        />
      </div>
      {amenities.error ? (
        <FormAlert error={amenities.error} className="mt-2.5" />
      ) : amenities.data ? (
        <AddMenu
          label="Add amenity"
          options={amenities.data.amenities.filter(
            (item) => !value.includes(item),
          )}
          onAdd={(item) => onChange([...value, item])}
        />
      ) : null}
    </>
  );
}

export function ManagePhotosModal({
  name,
  images,
  onChange,
  onClose,
}: {
  name: string;
  images: string[];
  onChange: (images: string[]) => void;
  onClose: () => void;
}) {
  return (
    <Modal
      onClose={onClose}
      title={name ? `${name} photos` : "Listing photos"}
      description={plural(images.length, "photo")}
      size="xl"
    >
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {images.map((url, index) => (
          <li key={`${url}-${index}`}>
            <PhotoCard
              url={url}
              label={photoLabel(index)}
              onRemove={() =>
                onChange(images.filter((_, position) => position !== index))
              }
            />
          </li>
        ))}
        <li>
          <AddPhotoTile
            count={images.length}
            onAdd={(urls) => onChange([...images, ...urls])}
          />
        </li>
      </ul>
      <ModalFooter>
        <ModalButton onClick={onClose}>Done</ModalButton>
      </ModalFooter>
    </Modal>
  );
}

export function FormSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return <Section title={title}>{children}</Section>;
}

type FormProps = {
  propertyId: string;
  mode: "add" | "edit";
  value: OfferForm;
  error: unknown;
  approved?: boolean;
  unit?: boolean;
  currency?: string;
  minStayNights?: number | null;
  extraSection?: ReactNode;
  managePhotos: ReactNode;
  onChange: (patch: Partial<OfferForm>) => void;
};

export function RoomTypeFormFields({
  propertyId,
  mode,
  value,
  error,
  approved = false,
  unit = false,
  currency = "NGN",
  minStayNights,
  extraSection,
  managePhotos,
  onChange,
}: FormProps) {
  const termsHref = `/properties/${propertyId}/settings/stay-policies`;
  const nameField =
    mode === "edit" && approved ? "proposedPublicName" : "publicName";

  const input = (
    id: string,
    label: string,
    key: "adults" | "children" | "maximumGuests",
    path: string,
    required: boolean,
    min: number,
    disabled = false,
  ) => {
    const message = fieldError(error, path);
    return (
      <div>
        <label htmlFor={id} className={fieldLabel}>
          {label} {required ? <Required /> : null}
        </label>
        <input
          id={id}
          type="number"
          min={min}
          inputMode="numeric"
          required={required}
          disabled={disabled}
          value={value[key]}
          aria-invalid={Boolean(message)}
          aria-describedby={message ? `${id}-error` : undefined}
          onChange={(event) => onChange({ [key]: event.target.value })}
          className={fieldInput}
        />
        <FieldError id={`${id}-error`} message={message} />
      </div>
    );
  };

  const setBed = (index: number, patch: Partial<BedRow>) =>
    onChange({
      beds: value.beds.map((bed, position) =>
        position === index ? { ...bed, ...patch } : bed,
      ),
    });

  const images = value.images;
  const rateMessage = fieldError(error, "nightlyRate");
  const weekendMessage = fieldError(error, "weekendRate");

  return (
    <div className={cardClasses}>
      <Section title="Accommodation details" first>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="public-name" className={fieldLabel}>
              Public name <Required />
            </label>
            <input
              id="public-name"
              required
              value={value.name}
              aria-invalid={Boolean(fieldError(error, nameField))}
              aria-describedby={
                fieldError(error, nameField) ? "public-name-error" : undefined
              }
              onChange={(event) => onChange({ name: event.target.value })}
              className={fieldInput}
            />
            <FieldError
              id="public-name-error"
              message={fieldError(error, nameField)}
            />
          </div>
          <div>
            <label htmlFor="internal-label" className={fieldLabel}>
              Internal reference label
            </label>
            <input
              id="internal-label"
              value={value.internalName}
              aria-invalid={Boolean(fieldError(error, "internalName"))}
              onChange={(event) =>
                onChange({ internalName: event.target.value })
              }
              className={fieldInput}
            />
            <FieldError
              id="internal-label-error"
              message={fieldError(error, "internalName")}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="public-description" className={fieldLabel}>
              Public description
            </label>
            <textarea
              id="public-description"
              rows={3}
              value={value.description}
              aria-invalid={Boolean(fieldError(error, "description"))}
              aria-describedby={
                fieldError(error, "description")
                  ? "public-description-error"
                  : undefined
              }
              onChange={(event) =>
                onChange({ description: event.target.value })
              }
              className={cn(fieldInput, "h-auto resize-none py-2.5")}
            />
            <FieldError
              id="public-description-error"
              message={fieldError(error, "description")}
            />
          </div>
        </div>
      </Section>

      <Section title="Guest capacity & bed configuration">
        <div className="grid gap-4 sm:grid-cols-2">
          {input("max-adults", "Maximum adults", "adults", "adults", false, 1)}
          {input(
            "max-children",
            "Maximum children",
            "children",
            "children",
            false,
            0,
          )}
          {input(
            "max-guests",
            "Maximum guests",
            "maximumGuests",
            "maximumGuests",
            mode === "add",
            1,
            mode === "edit" && approved,
          )}
        </div>
        <ul className="mt-4 flex flex-col gap-3">
          {value.beds.map((bed, index) => (
            <li
              key={index}
              className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_160px_auto]"
            >
              <div>
                <label htmlFor={`bed-type-${index}`} className={fieldLabel}>
                  Bed type
                </label>
                <OptionSelect
                  group="inventory.bedTypes"
                  id={`bed-type-${index}`}
                  value={bed.type}
                  aria-invalid={Boolean(
                    fieldError(error, `bedConfiguration.${index}.type`),
                  )}
                  onChange={(type) => setBed(index, { type })}
                  placeholder="Select bed type"
                  className={fieldInput}
                />
                <FieldError
                  id={`bed-type-${index}-error`}
                  message={fieldError(error, `bedConfiguration.${index}.type`)}
                />
              </div>
              <div>
                <label htmlFor={`bed-count-${index}`} className={fieldLabel}>
                  Number of beds
                </label>
                <input
                  id={`bed-count-${index}`}
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={bed.quantity}
                  aria-invalid={Boolean(
                    fieldError(error, `bedConfiguration.${index}.quantity`),
                  )}
                  onChange={(event) =>
                    setBed(index, { quantity: event.target.value })
                  }
                  className={fieldInput}
                />
                <FieldError
                  id={`bed-count-${index}-error`}
                  message={fieldError(
                    error,
                    `bedConfiguration.${index}.quantity`,
                  )}
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    beds: value.beds.filter(
                      (_, position) => position !== index,
                    ),
                  })
                }
                aria-label={`Remove bed ${index + 1}`}
                className={cn(
                  "mb-2.5 flex size-6 items-center justify-center rounded text-ink-muted transition-colors hover:bg-[#fdecec] hover:text-danger",
                  focusRing,
                )}
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() =>
            onChange({ beds: [...value.beds, { type: "", quantity: "1" }] })
          }
          className={cn(
            "mt-2.5 inline-flex items-center gap-1.5 rounded text-[13px] font-semibold text-brand-600 hover:text-brand-700",
            focusRing,
          )}
        >
          <Plus className="size-4" aria-hidden="true" />
          Add bed
        </button>
      </Section>

      <Section
        title={unit ? "Unit amenities & services" : "Room amenities & services"}
      >
        <h3 className="text-sm font-bold text-ink">Included amenities</h3>
        <AmenityPicker
          value={value.amenities}
          onChange={(amenities) => onChange({ amenities })}
        />
      </Section>

      <Section title="Listing photos">
        <p className="-mt-2 text-xs text-ink-muted">
          {plural(images.length, "photo")} saved
        </p>
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {images.slice(0, 3).map((url, index) => (
            <li key={`${url}-${index}`}>
              <PhotoCard
                url={url}
                label={photoLabel(index)}
                onRemove={() =>
                  onChange({
                    images: images.filter((_, position) => position !== index),
                  })
                }
              />
            </li>
          ))}
          <li>
            <AddPhotoTile
              count={images.length}
              onAdd={(urls) => onChange({ images: [...images, ...urls] })}
            />
          </li>
        </ul>
        <p className="mt-2.5 text-xs text-ink-muted">
          Showing {plural(Math.min(images.length, 3), "photo")}. Use the gallery
          to browse and manage the complete set.
        </p>
        <FieldError id="images-error" message={fieldError(error, "images")} />
        <div className="mt-3">{managePhotos}</div>
      </Section>

      {extraSection}

      <Section title="Rates & stay terms">
        <dl className="divide-y divide-line">
          <div className="flex items-center justify-between gap-4 py-2.5 text-[13px]">
            <dt className="text-ink-muted">
              {mode === "add" ? (
                <label htmlFor="nightly-rate">
                  Standard nightly rate <Required />
                </label>
              ) : (
                "Standard nightly rate"
              )}
            </dt>
            <dd className="font-semibold text-ink">
              {mode === "add" ? (
                <div className="flex flex-col items-end">
                  <div className="flex items-center gap-1.5">
                    <span aria-hidden="true">₦</span>
                    <input
                      id="nightly-rate"
                      type="number"
                      min={1}
                      required
                      inputMode="numeric"
                      value={value.nightlyRate}
                      placeholder="0"
                      aria-invalid={Boolean(rateMessage)}
                      aria-describedby={
                        rateMessage ? "nightly-rate-error" : undefined
                      }
                      onChange={(event) =>
                        onChange({ nightlyRate: event.target.value })
                      }
                      className={cn(
                        fieldInput,
                        "h-9 w-32 text-right font-semibold",
                      )}
                    />
                  </div>
                  <FieldError id="nightly-rate-error" message={rateMessage} />
                </div>
              ) : (
                (formatMoney(value.nightlyRate, currency) ?? "—")
              )}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5 text-[13px]">
            <dt className="text-ink-muted">
              {mode === "add" ? (
                <label htmlFor="weekend-rate">Weekend nightly rate</label>
              ) : (
                "Weekend nightly rate"
              )}
            </dt>
            <dd className="font-semibold text-ink">
              {mode === "add" ? (
                <div className="flex flex-col items-end">
                  <div className="flex items-center gap-1.5">
                    <span aria-hidden="true">₦</span>
                    <input
                      id="weekend-rate"
                      type="number"
                      min={1}
                      inputMode="numeric"
                      value={value.weekendRate}
                      placeholder="0"
                      aria-invalid={Boolean(weekendMessage)}
                      aria-describedby={
                        weekendMessage ? "weekend-rate-error" : undefined
                      }
                      onChange={(event) =>
                        onChange({ weekendRate: event.target.value })
                      }
                      className={cn(
                        fieldInput,
                        "h-9 w-32 text-right font-semibold",
                      )}
                    />
                  </div>
                  <FieldError
                    id="weekend-rate-error"
                    message={weekendMessage}
                  />
                </div>
              ) : (
                (formatMoney(value.weekendRate, currency) ?? "—")
              )}
            </dd>
          </div>
          {typeof minStayNights === "number" ? (
            <div className="flex items-center justify-between gap-4 py-2.5 text-[13px]">
              <dt className="text-ink-muted">Minimum stay</dt>
              <dd className="font-semibold text-ink">
                {plural(minStayNights, "night")}
              </dd>
            </div>
          ) : null}
          <div className="flex items-center justify-between gap-4 py-2.5 text-[13px]">
            <dt className="text-ink-muted">Guest terms</dt>
            <dd>
              <Link href={termsHref} className={linkClasses}>
                View current terms
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </Link>
            </dd>
          </div>
        </dl>
        <div className="mt-3 flex flex-col gap-2">
          <Link
            href={`/properties/${propertyId}/rooms/rates`}
            className={wideButton}
          >
            Manage rates &amp; restrictions
          </Link>
          <Link href={termsHref} className={wideButton}>
            View guest terms
          </Link>
        </div>
      </Section>
    </div>
  );
}

export function guestCapacity(
  form: Pick<OfferForm, "adults" | "children" | "maximumGuests">,
) {
  const parts = [
    form.adults.trim() ? plural(Number(form.adults), "adult") : null,
    form.children.trim()
      ? plural(Number(form.children), "child", "children")
      : null,
  ].filter(Boolean);
  if (parts.length) return parts.join(" + ");
  return form.maximumGuests.trim()
    ? plural(Number(form.maximumGuests), "guest")
    : "—";
}

export function bedSummary(form: Pick<OfferForm, "beds">) {
  const rows = form.beds.filter((bed) => bed.type.trim());
  if (!rows.length) return "—";
  return rows
    .map((bed) => `${Number(bed.quantity) || 1} × ${bed.type.trim()}`)
    .join(", ");
}

export function AccommodationSummary({
  value,
  registered,
  fallbackName,
  status,
  registeredLabel = "Registered rooms",
}: {
  value: OfferForm;
  registered: number;
  fallbackName: string;
  status?: { label: string; tone: PillTone } | null;
  registeredLabel?: string;
}) {
  return (
    <section className="rounded-xl border border-brand-500/15 bg-brand-50/70 p-4 sm:p-5">
      <h2 className="text-lg font-bold text-ink">Accommodation summary</h2>
      <div className="mt-3 aspect-[16/10] w-full overflow-hidden rounded-lg bg-surface">
        {value.images[0] ? (
          <TypePhoto
            url={value.images[0]}
            alt={value.name || fallbackName}
            sizes="300px"
            className="size-full"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-xs text-ink-muted">
            No photos yet
          </div>
        )}
      </div>
      <SummaryRows
        className="mt-2"
        rows={[
          { label: "Offer", value: value.name.trim() || fallbackName },
          { label: "Guest capacity", value: guestCapacity(value) },
          { label: "Bed configuration", value: bedSummary(value) },
          { label: registeredLabel, value: registered },
          ...(status
            ? [
                {
                  label: "Listing status",
                  value: <Pill tone={status.tone}>{status.label}</Pill>,
                },
              ]
            : []),
        ]}
      />
    </section>
  );
}

export function offerStatus(
  offer: Pick<Offer, "status" | "isActive">,
): { label: string; tone: PillTone } | null {
  if (offer.status) {
    const tone: PillTone =
      offer.status === "ACTIVE"
        ? "green"
        : offer.status === "RETIRED"
          ? "red"
          : "gray";
    return {
      label: offer.status.charAt(0) + offer.status.slice(1).toLowerCase(),
      tone,
    };
  }
  if (offer.isActive === undefined) return null;
  return offer.isActive
    ? { label: "Active", tone: "green" }
    : { label: "Inactive", tone: "gray" };
}
