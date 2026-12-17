"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  diffRoomType,
  maxPhotos,
  minPhotos,
  plural,
  validateDetails,
  type ActivityChange,
  type DetailErrors,
  type RoomTypeDetails,
} from "@/lib/data/room-type-details";
import {
  emptyOffer,
  nextIdentifiers,
  unitAmenityOptions,
  unitRuleOptions,
  unitServiceOptions,
  unitTypeOptions,
  type UnitData,
  type UnitModel,
  type UnitOffer,
} from "@/lib/data/unit-records";
import { createOffer, saveOffer } from "@/lib/rooms/unit-store";
import { useAccount } from "@/lib/settings/settings-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import { Modal, ModalButton, ModalFooter } from "../ui/modal";
import { PageSpinner } from "../ui/page-spinner";
import { outlineButton, primaryButton } from "./room-parts";
import {
  AccommodationSummary,
  FormSection,
  ManagePhotosModal,
  RoomTypeFormFields,
  wideButton,
  type UnitFields,
} from "./room-type-form";
import { Breadcrumb, Note, fieldInput, fieldLabel } from "./type-parts";
import {
  PageHeader,
  PageShell,
  UnitNotFound,
  offerWords,
  unitHrefs,
  useUnitContext,
  type UnitContext,
} from "./unit-parts";

type FormProps = {
  propertyId: string;
  model: UnitModel;
  offerId?: string;
};

type UnitErrors = {
  bedrooms?: string;
  bathrooms?: string;
  physical?: string;
};

const formOptions = {
  amenities: unitAmenityOptions,
  services: unitServiceOptions,
  rules: unitRuleOptions,
};

function wholeNumber(text: string) {
  const value = Number(text);
  return text.trim() !== "" && Number.isInteger(value) && value >= 0
    ? value
    : null;
}

function takenIdentifiers(data: UnitData, except?: string) {
  return [
    ...data.units.map((unit) => unit.id),
    ...data.offers.map((offer) => offer.reference),
  ].filter((id) => id !== except);
}

export function UnitForm(props: FormProps) {
  const context = useUnitContext(props.model);
  if (!context) return <PageSpinner />;
  if (!props.offerId) return <AddForm {...props} {...context} />;
  const offer = context.data.offers.find((item) => item.id === props.offerId);
  if (!offer)
    return (
      <UnitNotFound
        propertyId={props.propertyId}
        title={`${offerWords[props.model].one} not found`}
        description={`This ${offerWords[props.model].lower} isn't set up for this property.`}
      />
    );
  return <EditForm {...props} {...context} offer={offer} />;
}

function useUnitInputs(initial: UnitOffer) {
  const [unitType, setUnitType] = useState(initial.unitType);
  const [bedrooms, setBedrooms] = useState(String(initial.bedrooms));
  const [bathrooms, setBathrooms] = useState(String(initial.bathrooms));
  const [unitErrors, setUnitErrors] = useState<UnitErrors>({});

  const fields = (): UnitFields => ({
    unitType,
    bedrooms,
    bathrooms,
    typeOptions: unitTypeOptions,
    errors: unitErrors,
    onChange: (patch) => {
      if (patch.unitType !== undefined) setUnitType(patch.unitType);
      if (patch.bedrooms !== undefined) {
        setBedrooms(patch.bedrooms);
        setUnitErrors((value) => ({ ...value, bedrooms: undefined }));
      }
      if (patch.bathrooms !== undefined) {
        setBathrooms(patch.bathrooms);
        setUnitErrors((value) => ({ ...value, bathrooms: undefined }));
      }
    },
  });

  const check = (physical: string | null, taken: string[]) => {
    const found: UnitErrors = {};
    if (wholeNumber(bedrooms) === null)
      found.bedrooms = "Enter the number of bedrooms.";
    if (bathrooms.trim() !== "" && wholeNumber(bathrooms) === null)
      found.bathrooms = "Enter a whole number.";
    if (physical !== null) {
      const id = physical.trim().toUpperCase();
      if (!id) found.physical = "Enter the internal physical unit ID.";
      else if (taken.includes(id))
        found.physical = `${id} is already linked at this property.`;
    }
    setUnitErrors(found);
    return found;
  };

  const values = () => ({
    unitType,
    bedrooms: wholeNumber(bedrooms) ?? 0,
    bathrooms: wholeNumber(bathrooms) ?? 0,
  });

  return { fields, check, values, unitErrors, setUnitErrors };
}

function PhysicalLink({
  value,
  status,
  error,
  onChange,
}: {
  value: string;
  status: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  return (
    <FormSection title="Physical unit link">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="physical-unit-id" className={fieldLabel}>
            Internal physical unit ID <span className="text-danger">*</span>
          </label>
          <input
            id="physical-unit-id"
            value={value}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "physical-unit-id-error" : undefined}
            onChange={(event) => onChange(event.target.value)}
            className={fieldInput}
          />
          {error ? (
            <p id="physical-unit-id-error" className="mt-1 text-xs text-danger">
              {error}
            </p>
          ) : null}
        </div>
        <div>
          <label htmlFor="physical-status" className={fieldLabel}>
            Physical status
          </label>
          <input
            id="physical-status"
            value={status}
            disabled
            className={fieldInput}
          />
        </div>
      </div>
    </FormSection>
  );
}

function focusFirstError() {
  requestAnimationFrame(() =>
    document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus(),
  );
}

function AddForm({ propertyId, model, data, today }: FormProps & UnitContext) {
  const router = useRouter();
  const account = useAccount();
  const hrefs = unitHrefs(propertyId);
  const words = offerWords[model];
  const distinct = model === "distinct";
  const [details, setDetails] = useState<UnitOffer>(emptyOffer);
  const [errors, setErrors] = useState<DetailErrors>({});
  const [physical, setPhysical] = useState(
    () => nextIdentifiers(takenIdentifiers(data), 1)[0],
  );
  const [managing, setManaging] = useState(false);
  const [pending, setPending] = useState(false);
  const inputs = useUnitInputs(details);

  const change = (patch: Partial<RoomTypeDetails>) =>
    setDetails((value) => ({ ...value, ...patch }));

  const save = async () => {
    const next = validateDetails(details, { rate: true });
    const unitFound = inputs.check(
      distinct ? physical : null,
      takenIdentifiers(data),
    );
    setErrors(next);
    if (Object.keys(next).length || Object.keys(unitFound).length) {
      focusFirstError();
      return;
    }
    setPending(true);
    await wait(900);
    const id = createOffer(
      model,
      today,
      {
        ...details,
        ...inputs.values(),
        name: details.name.trim(),
        internalLabel: details.internalLabel.trim() || details.name.trim(),
        description: details.description.trim(),
        reference: distinct ? physical.trim().toUpperCase() : "",
      },
      account.name,
    );
    toast({
      title: "Draft saved",
      description: `${details.name.trim()} was saved as a draft.`,
    });
    router.push(hrefs.offer(id));
  };

  const actions = (
    <div className="flex items-center gap-3">
      <Link
        href={hrefs.offers}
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

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <RoomTypeFormFields
          unit={inputs.fields()}
          options={formOptions}
          extraSection={
            distinct ? (
              <PhysicalLink
                value={physical}
                status="Awaiting registration"
                error={inputs.unitErrors.physical}
                onChange={(value) => {
                  setPhysical(value);
                  inputs.setUnitErrors((current) => ({
                    ...current,
                    physical: undefined,
                  }));
                }}
              />
            ) : null
          }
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
          name={details.name.trim()}
          photos={details.photos}
          onChange={(photos) => change({ photos })}
          onClose={() => setManaging(false)}
        />
      ) : null}
    </PageShell>
  );
}

function EditForm({
  propertyId,
  model,
  data,
  today,
  offer,
}: FormProps & UnitContext & { offer: UnitOffer }) {
  const router = useRouter();
  const account = useAccount();
  const hrefs = unitHrefs(propertyId);
  const words = offerWords[model];
  const distinct = model === "distinct";
  const units = data.units.filter((unit) => unit.offerId === offer.id);
  const [draft, setDraft] = useState<UnitOffer>(offer);
  const [errors, setErrors] = useState<DetailErrors>({});
  const [photoError, setPhotoError] = useState(false);
  const [physical, setPhysical] = useState(offer.reference);
  const [managing, setManaging] = useState(false);
  const [review, setReview] = useState<ActivityChange[] | null>(null);
  const [pending, setPending] = useState(false);
  const inputs = useUnitInputs(offer);
  const offerHref = hrefs.offer(offer.id);
  const linkedRegistered = units.some((unit) => unit.id === offer.reference);

  const change = (patch: Partial<RoomTypeDetails>) =>
    setDraft((value) => ({ ...value, ...patch }));

  const nextOffer = (): UnitOffer => ({
    ...draft,
    ...inputs.values(),
    name: draft.name.trim(),
    internalLabel: draft.internalLabel.trim() || draft.name.trim(),
    description: draft.description.trim(),
    reference: distinct ? physical.trim().toUpperCase() : offer.reference,
  });

  const openReview = () => {
    const next = validateDetails(draft);
    const photosInvalid =
      draft.photos.length < minPhotos || draft.photos.length > maxPhotos;
    const unitFound = inputs.check(
      distinct ? physical : null,
      takenIdentifiers(data, offer.reference),
    );
    setErrors(next);
    setPhotoError(photosInvalid);
    if (
      Object.keys(next).length ||
      photosInvalid ||
      Object.keys(unitFound).length
    ) {
      focusFirstError();
      return;
    }
    const proposed = nextOffer();
    const changes: ActivityChange[] = diffRoomType(offer, proposed).map(
      ({ field, before, after }) => ({ field, before, after }),
    );
    const extra: [string, string | number, string | number][] = [
      ["Unit type", offer.unitType, proposed.unitType],
      ["Bedrooms", offer.bedrooms, proposed.bedrooms],
      ["Bathrooms", offer.bathrooms, proposed.bathrooms],
      ...(distinct
        ? ([
            ["Internal physical unit ID", offer.reference, proposed.reference],
          ] as [string, string, string][])
        : []),
    ];
    extra.forEach(([field, before, after]) => {
      if (before !== after)
        changes.push({ field, before: String(before), after: String(after) });
    });
    if (!changes.length) {
      toast({
        title: "No changes to review",
        description: "Update a field before reviewing changes.",
        tone: "info",
      });
      return;
    }
    setReview(changes);
  };

  const confirm = async () => {
    if (!review) return;
    setPending(true);
    await wait(800);
    saveOffer(
      model,
      today,
      nextOffer(),
      review,
      account.name,
      `${plural(review.length, "change")} saved to ${draft.name.trim()}. Valid updates apply to eligible future sales.`,
    );
    router.push(`${offerHref}?saved=1`);
  };

  const actions = (
    <div className="flex items-center gap-3">
      <Link
        href={offerHref}
        className={cn(
          outlineButton,
          "h-10 border-line-strong px-4 text-[13px]",
        )}
      >
        Cancel
      </Link>
      <button
        type="button"
        onClick={openReview}
        className={cn(primaryButton, "h-10 px-4 text-[13px]")}
      >
        Review changes
      </button>
    </div>
  );

  return (
    <PageShell>
      <Breadcrumb
        items={[
          { label: "Rooms & Inventory", href: hrefs.rooms },
          { label: words.many, href: hrefs.offers },
          { label: offer.name, href: offerHref },
          { label: distinct ? "Edit unit" : "Edit unit type" },
        ]}
      />
      <PageHeader
        title={distinct ? "Edit unit" : "Edit unit type"}
        description="Update the public details for this accommodation."
        action={actions}
      />

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <RoomTypeFormFields
          unit={inputs.fields()}
          options={formOptions}
          extraSection={
            distinct ? (
              <PhysicalLink
                value={physical}
                status={
                  linkedRegistered ? "Registered" : "Awaiting registration"
                }
                error={inputs.unitErrors.physical}
                onChange={(value) => {
                  setPhysical(value);
                  inputs.setUnitErrors((current) => ({
                    ...current,
                    physical: undefined,
                  }));
                }}
              />
            ) : null
          }
          propertyId={propertyId}
          mode="edit"
          value={draft}
          basePhotos={offer.photos}
          errors={errors}
          photoError={photoError}
          minStay={1}
          onChange={change}
          onClearError={(key) =>
            key === "photos"
              ? setPhotoError(false)
              : setErrors((value) => ({ ...value, [key]: undefined }))
          }
          managePhotos={
            <button
              type="button"
              onClick={() => setManaging(true)}
              className={wideButton}
            >
              Manage all {plural(draft.photos.length, "photo")}
            </button>
          }
        />
        <aside className="flex flex-col gap-4 lg:sticky lg:top-5">
          <AccommodationSummary
            details={draft}
            registered={units.length}
            fallbackName={offer.name}
            registeredLabel="Registered units"
          />
          <Note tone="info" title="Existing bookings and holds">
            Valid updates apply to eligible future sales. Resolve conflicts
            before saving, and keep previously agreed booking terms.
          </Note>
        </aside>
      </div>

      <div className="mt-5 flex justify-end">{actions}</div>

      {managing ? (
        <ManagePhotosModal
          name={draft.name.trim()}
          photos={draft.photos}
          onChange={(photos) => {
            setPhotoError(false);
            change({ photos });
          }}
          onClose={() => setManaging(false)}
        />
      ) : null}

      {review ? (
        <Modal
          onClose={() => setReview(null)}
          busy={pending}
          size="lg"
          title="Review changes"
          description={`${draft.name.trim()} · ${plural(review.length, "change")}`}
        >
          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-canvas text-ink-muted">
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Field
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Current
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    New
                  </th>
                </tr>
              </thead>
              <tbody>
                {review.map((item) => (
                  <tr
                    key={item.field}
                    className="border-t border-line align-top"
                  >
                    <td className="px-3 py-2.5 font-semibold text-ink">
                      {item.field}
                    </td>
                    <td className="px-3 py-2.5 text-ink-muted">
                      {item.before}
                    </td>
                    <td className="px-3 py-2.5 text-ink">{item.after}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Note
            tone="info"
            title="Existing bookings and holds"
            className="mt-4"
          >
            Confirmed bookings and valid holds keep their agreed terms. Changes
            apply to eligible future sales.
          </Note>
          <ModalFooter>
            <ModalButton
              tone="secondary"
              onClick={() => setReview(null)}
              disabled={pending}
            >
              Back to edit
            </ModalButton>
            <ModalButton onClick={confirm} pending={pending}>
              Save changes
            </ModalButton>
          </ModalFooter>
        </Modal>
      ) : null}
    </PageShell>
  );
}
