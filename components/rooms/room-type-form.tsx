"use client";

import { useState, type ReactNode } from "react";
import { ChevronRight, Plus, X } from "lucide-react";
import Link from "next/link";
import { formatNaira, formatNights } from "@/lib/data/room-rates";
import {
  additionalBedTypes,
  amenityOptions,
  bedConfiguration,
  bedTypes,
  guestCapacity,
  maxPhotos,
  minPhotos,
  placePhoto,
  plural,
  ruleOptions,
  serviceOptions,
  type DetailErrors,
  type RoomTypeDetails,
  type RoomTypePhoto,
} from "@/lib/data/room-type-details";
import { cn } from "@/lib/utils/cn";
import { Menu, menuItemClasses } from "../ui/menu";
import { Modal, ModalButton, ModalFooter } from "../ui/modal";
import { SelectMenu } from "../ui/select-menu";
import { focusRing } from "../maintenance/maintenance-parts";
import {
  AddPhotoTile,
  Note,
  PhotoCard,
  Pill,
  SummaryRows,
  TypePhoto,
  cardClasses,
  fieldInput,
  fieldLabel,
  linkClasses,
} from "./type-parts";

export const wideButton = cn(
  "flex h-9 w-full items-center rounded-lg border border-line-strong bg-surface px-3 text-[13px] font-semibold text-brand-600 transition-colors hover:bg-brand-50",
  focusRing,
);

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

export function PhotoRequirementError({ count }: { count: number }) {
  const tooFew = count < minPhotos;
  return (
    <Note
      tone="danger"
      title={`${plural(count, "photo")} selected · ${tooFew ? `minimum ${minPhotos}` : `maximum ${maxPhotos}`}`}
      className="mt-3"
    >
      {tooFew
        ? "At least seven usable photos are required for a complete accommodation listing."
        : "Remove photos so the listing stays within 15 photos."}
    </Note>
  );
}

export function ManagePhotosModal({
  name,
  photos,
  onChange,
  onClose,
}: {
  name: string;
  photos: RoomTypePhoto[];
  onChange: (photos: RoomTypePhoto[]) => void;
  onClose: () => void;
}) {
  return (
    <Modal
      onClose={onClose}
      title={name ? `${name} photos` : "Listing photos"}
      description={`${plural(photos.length, "photo")} · ${minPhotos}–${maxPhotos} photos required for a complete listing`}
      size="xl"
    >
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {photos.map((photo) => (
          <li key={photo.id}>
            <PhotoCard
              photo={photo}
              onRemove={() =>
                onChange(photos.filter((item) => item.id !== photo.id))
              }
            />
          </li>
        ))}
        <li>
          <AddPhotoTile onAdd={(photo) => onChange([...photos, photo])} />
        </li>
      </ul>
      <ModalFooter>
        <ModalButton onClick={onClose}>Done</ModalButton>
      </ModalFooter>
    </Modal>
  );
}

export type UnitFields = {
  unitType: string;
  bedrooms: string;
  bathrooms: string;
  typeOptions: string[];
  errors: { bedrooms?: string; bathrooms?: string };
  onChange: (
    patch: Partial<Pick<UnitFields, "unitType" | "bedrooms" | "bathrooms">>,
  ) => void;
};

type FormProps = {
  unit?: UnitFields;
  options?: { amenities: string[]; services: string[]; rules: string[] };
  extraSection?: ReactNode;
  propertyId: string;
  mode: "add" | "edit";
  value: RoomTypeDetails;
  basePhotos: RoomTypePhoto[];
  errors: DetailErrors;
  photoError: boolean;
  minStay: number;
  managePhotos: ReactNode;
  onChange: (patch: Partial<RoomTypeDetails>) => void;
  onClearError: (key: keyof DetailErrors | "photos") => void;
};

export function FormSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return <Section title={title}>{children}</Section>;
}

export function RoomTypeFormFields({
  unit,
  options,
  extraSection,
  propertyId,
  mode,
  value,
  basePhotos,
  errors,
  photoError,
  minStay,
  managePhotos,
  onChange,
  onClearError,
}: FormProps) {
  const [numbers, setNumbers] = useState({
    adults: String(value.maxAdults),
    children: String(value.maxChildren),
    beds: String(value.bedCount),
    extraBeds: String(value.extraBedCount),
    rate: value.nightlyRate ? String(value.nightlyRate) : "",
  });
  const termsHref = `/properties/${propertyId}/settings/stay-policies`;

  const parse = (text: string) =>
    text.trim() === "" ? Number.NaN : Number(text);
  const setNumber = (
    key: keyof typeof numbers,
    field:
      | "maxAdults"
      | "maxChildren"
      | "bedCount"
      | "extraBedCount"
      | "nightlyRate",
    text: string,
  ) => {
    setNumbers((previous) => ({ ...previous, [key]: text }));
    onClearError(key);
    onChange({ [field]: parse(text) });
  };

  const numberField = (
    id: string,
    label: string,
    key: "adults" | "children" | "beds" | "extraBeds",
    field: "maxAdults" | "maxChildren" | "bedCount" | "extraBedCount",
    required: boolean,
    min: number,
    disabled = false,
  ) => (
    <div>
      <label htmlFor={id} className={fieldLabel}>
        {label} {required ? <Required /> : null}
      </label>
      <input
        id={id}
        type="number"
        min={min}
        inputMode="numeric"
        disabled={disabled}
        value={disabled ? "" : numbers[key]}
        aria-invalid={Boolean(errors[key])}
        aria-describedby={errors[key] ? `${id}-error` : undefined}
        onChange={(event) => setNumber(key, field, event.target.value)}
        className={fieldInput}
      />
      <FieldError id={`${id}-error`} message={errors[key]} />
    </div>
  );

  const photos = value.photos;
  const setPhotos = (next: RoomTypePhoto[]) => {
    onClearError("photos");
    onChange({ photos: next });
  };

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
              value={value.name}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "public-name-error" : undefined}
              onChange={(event) => {
                onClearError("name");
                onChange({ name: event.target.value });
              }}
              className={fieldInput}
            />
            <FieldError id="public-name-error" message={errors.name} />
          </div>
          <div>
            <label htmlFor="internal-label" className={fieldLabel}>
              Internal reference label
            </label>
            <input
              id="internal-label"
              value={value.internalLabel}
              onChange={(event) =>
                onChange({ internalLabel: event.target.value })
              }
              className={fieldInput}
            />
          </div>
          {unit ? (
            <>
              <div>
                <p className={fieldLabel}>
                  Unit type <Required />
                </p>
                <SelectMenu
                  label="Unit type"
                  value={unit.unitType}
                  options={unit.typeOptions.map((item) => ({
                    value: item,
                    label: item,
                  }))}
                  onChange={(unitType) => unit.onChange({ unitType })}
                  className="[&>button]:h-10"
                />
              </div>
              <div>
                <label htmlFor="unit-bedrooms" className={fieldLabel}>
                  Bedrooms <Required />
                </label>
                <input
                  id="unit-bedrooms"
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={unit.bedrooms}
                  aria-invalid={Boolean(unit.errors.bedrooms)}
                  aria-describedby={
                    unit.errors.bedrooms ? "unit-bedrooms-error" : undefined
                  }
                  onChange={(event) =>
                    unit.onChange({ bedrooms: event.target.value })
                  }
                  className={fieldInput}
                />
                <FieldError
                  id="unit-bedrooms-error"
                  message={unit.errors.bedrooms}
                />
              </div>
              <div>
                <label htmlFor="unit-bathrooms" className={fieldLabel}>
                  Bathrooms
                </label>
                <input
                  id="unit-bathrooms"
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={unit.bathrooms}
                  aria-invalid={Boolean(unit.errors.bathrooms)}
                  aria-describedby={
                    unit.errors.bathrooms ? "unit-bathrooms-error" : undefined
                  }
                  onChange={(event) =>
                    unit.onChange({ bathrooms: event.target.value })
                  }
                  className={fieldInput}
                />
                <FieldError
                  id="unit-bathrooms-error"
                  message={unit.errors.bathrooms}
                />
              </div>
            </>
          ) : null}
          <div className="sm:col-span-2">
            <label htmlFor="public-description" className={fieldLabel}>
              Public description <Required />
            </label>
            <textarea
              id="public-description"
              rows={3}
              value={value.description}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={
                errors.description ? "public-description-error" : undefined
              }
              onChange={(event) => {
                onClearError("description");
                onChange({ description: event.target.value });
              }}
              className={cn(fieldInput, "h-auto resize-none py-2.5")}
            />
            <FieldError
              id="public-description-error"
              message={errors.description}
            />
          </div>
        </div>
      </Section>

      <Section title="Guest capacity & bed configuration">
        <div className="grid gap-4 sm:grid-cols-2">
          {numberField(
            "max-adults",
            "Maximum adults",
            "adults",
            "maxAdults",
            true,
            1,
          )}
          {numberField(
            "max-children",
            "Maximum children",
            "children",
            "maxChildren",
            true,
            0,
          )}
          <div>
            <p className={fieldLabel}>
              Bed type <Required />
            </p>
            <SelectMenu
              label="Bed type"
              value={value.bedType}
              options={bedTypes.map((item) => ({ value: item, label: item }))}
              onChange={(bedType) => onChange({ bedType })}
              className="[&>button]:h-10"
            />
          </div>
          {numberField(
            "bed-count",
            "Number of beds",
            "beds",
            "bedCount",
            true,
            1,
          )}
          {mode === "add" && !unit ? (
            <>
              <div>
                <p className={fieldLabel}>Additional bed type</p>
                <SelectMenu
                  label="Additional bed type"
                  value={value.extraBedType || "None"}
                  options={additionalBedTypes.map((item) => ({
                    value: item,
                    label: item,
                  }))}
                  onChange={(type) => {
                    onClearError("extraBeds");
                    if (type === "None") {
                      onChange({ extraBedType: "", extraBedCount: 0 });
                      return;
                    }
                    const count = parse(numbers.extraBeds);
                    const next =
                      Number.isInteger(count) && count > 0 ? count : 1;
                    setNumbers((previous) => ({
                      ...previous,
                      extraBeds: String(next),
                    }));
                    onChange({ extraBedType: type, extraBedCount: next });
                  }}
                  className="[&>button]:h-10"
                />
              </div>
              {numberField(
                "extra-bed-count",
                "Number of additional beds",
                "extraBeds",
                "extraBedCount",
                false,
                1,
                !value.extraBedType,
              )}
            </>
          ) : null}
        </div>
      </Section>

      <Section
        title={unit ? "Unit amenities & services" : "Room amenities & services"}
      >
        <h3 className="text-sm font-bold text-ink">Included amenities</h3>
        <div className="mt-2.5">
          <EditableChips
            items={value.amenities}
            onRemove={(item) =>
              onChange({
                amenities: value.amenities.filter((entry) => entry !== item),
              })
            }
          />
        </div>
        <AddMenu
          label="Add amenity"
          options={(options?.amenities ?? amenityOptions).filter(
            (item) => !value.amenities.includes(item),
          )}
          onAdd={(item) => onChange({ amenities: [...value.amenities, item] })}
        />
        <h3 className="mt-4 text-sm font-bold text-ink">Included services</h3>
        <div className="mt-2.5">
          <EditableChips
            items={value.services}
            onRemove={(item) =>
              onChange({
                services: value.services.filter((entry) => entry !== item),
              })
            }
          />
        </div>
        <AddMenu
          label="Add service"
          options={(options?.services ?? serviceOptions).filter(
            (item) => !value.services.includes(item),
          )}
          onAdd={(item) => onChange({ services: [...value.services, item] })}
        />
      </Section>

      <Section title="Accommodation rules">
        <EditableChips
          items={value.rules}
          onRemove={(item) =>
            onChange({ rules: value.rules.filter((entry) => entry !== item) })
          }
        />
        <AddMenu
          label="Add rule"
          options={(options?.rules ?? ruleOptions).filter(
            (item) => !value.rules.includes(item),
          )}
          onAdd={(item) => onChange({ rules: [...value.rules, item] })}
        />
        <Note tone="info" title="Property rules" className="mt-4">
          Inherited house rules are managed in Property Settings. Paid extras
          follow the existing charge review.
        </Note>
      </Section>

      <Section title="Listing photos">
        <p className="-mt-2 text-xs text-ink-muted">
          {plural(photos.length, "photo")} saved · {minPhotos}–{maxPhotos}{" "}
          photos required for a complete listing
        </p>
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {photos.slice(0, 3).map((photo) => (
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
                setPhotos(placePhoto(photos, basePhotos, photo))
              }
            />
          </li>
        </ul>
        <p className="mt-2.5 text-xs text-ink-muted">
          Showing {plural(Math.min(photos.length, 3), "photo")}. Use the gallery
          to browse and manage the complete set.
        </p>
        {photoError ? <PhotoRequirementError count={photos.length} /> : null}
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
                      inputMode="numeric"
                      value={numbers.rate}
                      placeholder="0"
                      aria-invalid={Boolean(errors.rate)}
                      aria-describedby={
                        errors.rate ? "nightly-rate-error" : undefined
                      }
                      onChange={(event) =>
                        setNumber("rate", "nightlyRate", event.target.value)
                      }
                      className={cn(
                        fieldInput,
                        "h-9 w-32 text-right font-semibold",
                      )}
                    />
                  </div>
                  <FieldError id="nightly-rate-error" message={errors.rate} />
                </div>
              ) : (
                formatNaira(value.nightlyRate)
              )}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5 text-[13px]">
            <dt className="text-ink-muted">Minimum stay</dt>
            <dd className="font-semibold text-ink">{formatNights(minStay)}</dd>
          </div>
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

export function AccommodationSummary({
  details,
  registered,
  fallbackName,
  registeredLabel = "Registered rooms",
}: {
  details: RoomTypeDetails;
  registered: number;
  fallbackName: string;
  registeredLabel?: string;
}) {
  const statusLabel =
    details.status === "active"
      ? "Active"
      : details.status === "draft"
        ? "Draft"
        : "Inactive";
  return (
    <section className="rounded-xl border border-brand-500/15 bg-brand-50/70 p-4 sm:p-5">
      <h2 className="text-lg font-bold text-ink">Accommodation summary</h2>
      <div className="mt-3 aspect-[16/10] w-full overflow-hidden rounded-lg bg-surface">
        {details.photos[0] ? (
          <TypePhoto
            photo={details.photos[0]}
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
          { label: "Offer", value: details.name.trim() || fallbackName },
          {
            label: "Guest capacity",
            value:
              Number.isFinite(details.maxAdults) &&
              Number.isFinite(details.maxChildren)
                ? guestCapacity(details)
                : "—",
          },
          {
            label: "Bed configuration",
            value: Number.isFinite(details.bedCount)
              ? bedConfiguration({
                  ...details,
                  extraBedCount: Number.isFinite(details.extraBedCount)
                    ? details.extraBedCount
                    : 0,
                })
              : "—",
          },
          { label: registeredLabel, value: registered },
          {
            label: "Listing status",
            value: (
              <Pill tone={details.status === "active" ? "green" : "gray"}>
                {statusLabel}
              </Pill>
            ),
          },
        ]}
      />
    </section>
  );
}
