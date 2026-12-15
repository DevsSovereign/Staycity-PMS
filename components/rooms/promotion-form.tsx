"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  nextVersion,
  promotionState,
  versionAt,
  type PromotionRecord,
  type PromotionTerms,
} from "@/lib/data/promotion-records";
import { longDayLabel, shiftDay } from "@/lib/data/restriction-records";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import {
  revisePromotion,
  savePromotion,
  setPromotionDraft,
  usePromotionDraft,
} from "@/lib/rooms/promotion-store";
import { useAccount } from "@/lib/settings/settings-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { parseDateKey, toDateKey } from "@/lib/utils/dates";
import { wait } from "@/lib/utils/wait";
import { DateField } from "../reservations/new/date-field";
import { ModalButton } from "../ui/modal";
import { PageSpinner } from "../ui/page-spinner";
import { NotFound, PricingFrame } from "./pricing-parts";
import {
  DiscountPreview,
  EligibilityNotes,
  FundedNote,
  RoomTypePicker,
  promotionHrefs,
  usePromotionContext,
} from "./promotion-parts";
import { cardClasses, fieldInput, fieldLabel } from "./type-parts";

type Props = { propertyId: string; roomTypes: ApprovedRoomType[] };

type Values = {
  name: string;
  discount: string;
  roomTypeIds: string[];
  bookingFrom: string | null;
  bookingTo: string | null;
  stayFrom: string | null;
  stayTo: string | null;
  minNights: string;
};

type Errors = Partial<Record<keyof Values | "effective", string>>;

function toValues(terms: PromotionTerms): Values {
  return {
    ...terms,
    discount: String(terms.discount),
    minNights: terms.minNights ? String(terms.minNights) : "",
  };
}

function toTerms(values: Values): PromotionTerms {
  return {
    name: values.name.trim(),
    discount: Number(values.discount),
    roomTypeIds: values.roomTypeIds,
    bookingFrom: values.bookingFrom!,
    bookingTo: values.bookingTo!,
    stayFrom: values.stayFrom!,
    stayTo: values.stayTo!,
    minNights: values.minNights ? Number(values.minNights) : null,
  };
}

function validate(values: Values, today: string, lockedFrom: boolean) {
  const errors: Errors = {};
  const discount = Number(values.discount);
  if (!values.name.trim()) errors.name = "Enter a promotion name.";
  if (!Number.isInteger(discount) || discount < 1 || discount > 99)
    errors.discount = "Enter a whole number from 1 to 99.";
  if (!values.roomTypeIds.length)
    errors.roomTypeIds = "Select at least one room type.";
  if (!values.bookingFrom)
    errors.bookingFrom = "Choose the first booking date.";
  else if (!lockedFrom && values.bookingFrom < today)
    errors.bookingFrom = "The first booking date can't be in the past.";
  if (!values.bookingTo) errors.bookingTo = "Choose the last booking date.";
  else if (values.bookingFrom && values.bookingTo < values.bookingFrom)
    errors.bookingTo = "The last booking date must be on or after the first.";
  else if (values.bookingTo < today)
    errors.bookingTo = "The last booking date can't be in the past.";
  if (!values.stayFrom)
    errors.stayFrom = "Choose the first eligible stay night.";
  if (!values.stayTo) errors.stayTo = "Choose the last eligible stay night.";
  else if (values.stayFrom && values.stayTo < values.stayFrom)
    errors.stayTo = "The last stay night must be on or after the first.";
  else if (values.bookingFrom && values.stayTo < values.bookingFrom)
    errors.stayTo =
      "Eligible stay nights must end on or after the first booking date.";
  if (values.minNights) {
    const nights = Number(values.minNights);
    if (!Number.isInteger(nights) || nights < 1 || nights > 30)
      errors.minNights = "Enter a whole number of nights from 1 to 30.";
  }
  return errors;
}

function FieldError({ message }: { message?: string }) {
  return message ? (
    <p role="alert" className="mt-1 text-xs text-danger">
      {message}
    </p>
  ) : null;
}

function Required({
  children,
  htmlFor,
}: {
  children: string;
  htmlFor?: string;
}) {
  return (
    <label htmlFor={htmlFor} className={fieldLabel}>
      {children} <span className="text-danger">*</span>
    </label>
  );
}

function ReadOnly({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className={fieldLabel}>{label}</p>
      <p
        aria-readonly="true"
        className="flex h-10 items-center rounded-lg border border-line bg-field px-3 text-[13px] text-ink-muted"
      >
        {value}
      </p>
    </div>
  );
}

const keyDate = (key: string | null) => (key ? parseDateKey(key) : null);

function TermsFields({
  values,
  errors,
  types,
  today,
  lockedFrom,
  discountSlot,
  onChange,
}: {
  values: Values;
  errors: Errors;
  types: { id: string; name: string }[];
  today: string;
  lockedFrom: boolean;
  discountSlot: ReactNode;
  onChange: (patch: Partial<Values>) => void;
}) {
  const date = (
    field: "bookingFrom" | "bookingTo" | "stayFrom" | "stayTo",
    label: string,
    min: string | null,
    rangeStart?: string | null,
  ) => (
    <div>
      <DateField
        label={label}
        required
        value={keyDate(values[field])}
        minDate={keyDate(min ?? today)}
        rangeStart={rangeStart ? keyDate(rangeStart) : undefined}
        onChange={(value) => onChange({ [field]: toDateKey(value) })}
        className="sm:w-full"
      />
      <FieldError message={errors[field]} />
    </div>
  );
  return (
    <>
      <h2 className="text-lg font-bold text-ink">Offer details</h2>
      <p className="text-xs text-ink-muted">
        Automatic percentage discounts only.
      </p>
      <div className="mt-4">
        <Required htmlFor="promotion-name">Promotion name</Required>
        <input
          id="promotion-name"
          type="text"
          maxLength={60}
          value={values.name}
          aria-invalid={Boolean(errors.name) || undefined}
          onChange={(event) => onChange({ name: event.target.value })}
          placeholder="e.g. New Year escape"
          className={fieldInput}
        />
        <FieldError message={errors.name} />
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">{discountSlot}</div>

      <div className="my-5 border-t border-line" />
      <h2 className="text-lg font-bold text-ink">Eligibility</h2>
      <div className="mt-3">
        <p className={fieldLabel}>
          Eligible room types <span className="text-danger">*</span>
        </p>
        <RoomTypePicker
          types={types}
          value={values.roomTypeIds}
          invalid={Boolean(errors.roomTypeIds)}
          onChange={(roomTypeIds) => onChange({ roomTypeIds })}
        />
        <FieldError message={errors.roomTypeIds} />
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {lockedFrom ? (
          <ReadOnly
            label="First booking date"
            value={values.bookingFrom ? longDayLabel(values.bookingFrom) : "—"}
          />
        ) : (
          date("bookingFrom", "First booking date", today)
        )}
        {date(
          "bookingTo",
          "Last booking date",
          values.bookingFrom && values.bookingFrom > today
            ? values.bookingFrom
            : today,
          values.bookingFrom,
        )}
        {date("stayFrom", "First eligible stay night", today)}
        {date(
          "stayTo",
          "Last eligible stay night",
          values.stayFrom ?? today,
          values.stayFrom,
        )}
        <div>
          <label htmlFor="promotion-min" className={fieldLabel}>
            Minimum consecutive nights (optional)
          </label>
          <input
            id="promotion-min"
            type="number"
            min={1}
            max={30}
            value={values.minNights}
            aria-invalid={Boolean(errors.minNights) || undefined}
            onChange={(event) => onChange({ minNights: event.target.value })}
            placeholder="No minimum"
            className={fieldInput}
          />
          <FieldError message={errors.minNights} />
        </div>
        <ReadOnly label="Application method" value="Automatic" />
      </div>
      <p className="mt-3 text-xs text-ink-muted">
        Booking dates control when guests can book. Stay nights control which
        nights receive the discount. Any promotion minimum applies per room.
        Existing booking restrictions still apply.
      </p>
    </>
  );
}

function DiscountInput({
  label,
  values,
  errors,
  onChange,
}: {
  label: string;
  values: Values;
  errors: Errors;
  onChange: (patch: Partial<Values>) => void;
}) {
  return (
    <div>
      <Required htmlFor="promotion-discount">{label}</Required>
      <input
        id="promotion-discount"
        type="number"
        min={1}
        max={99}
        value={values.discount}
        aria-invalid={Boolean(errors.discount) || undefined}
        onChange={(event) => onChange({ discount: event.target.value })}
        className={fieldInput}
      />
      {errors.discount ? (
        <FieldError message={errors.discount} />
      ) : (
        <p className="mt-1 text-xs text-ink-muted">
          Enter a whole number from 1 to 99.
        </p>
      )}
    </div>
  );
}

function previewFor(
  values: Values,
  today: string,
  context: ReturnType<typeof usePromotionContext>,
) {
  const typeId = values.roomTypeIds[0];
  const night =
    values.stayFrom && values.stayTo
      ? values.stayFrom < today
        ? today <= values.stayTo
          ? today
          : null
        : values.stayFrom
      : values.stayFrom;
  const discount = Number(values.discount);
  return {
    typeName: context.typeList.find((type) => type.id === typeId)?.name,
    night: typeId ? night : null,
    rate: typeId && night ? context.rateFor(typeId, night) : 0,
    discount:
      Number.isInteger(discount) && discount >= 1 && discount <= 99
        ? discount
        : null,
  };
}

const createNotes = [
  "Only the active room types you select qualify.",
  "The booking date and stay nights must both qualify. Start and end dates are inclusive in local property time.",
  "The highest eligible discount applies per qualifying night. Discounts do not stack.",
];

export function PromotionForm({
  propertyId,
  roomTypes,
  editing,
}: Props & { editing?: string }) {
  const context = usePromotionContext(propertyId, roomTypes);
  const { today, promotions } = context;
  const draft = usePromotionDraft(propertyId);
  if (!today) return <PageSpinner />;
  const hrefs = promotionHrefs(propertyId);
  const existing = editing
    ? promotions.find((item) => item.reference === editing)
    : undefined;
  if (editing && (!existing || !existing.draft))
    return (
      <NotFound
        title="Draft not found"
        text="Only draft promotions can be edited here."
        href={hrefs.list}
        label="Back to Promotions & discounts"
      />
    );
  const fromDraft = draft && draft.editing === editing ? draft : null;
  const initial: Values = fromDraft
    ? toValues(fromDraft)
    : existing
      ? toValues(existing.versions[0].terms)
      : {
          name: "",
          discount: "",
          roomTypeIds: [],
          bookingFrom: today,
          bookingTo: null,
          stayFrom: null,
          stayTo: null,
          minNights: "",
        };
  return (
    <CreateForm
      propertyId={propertyId}
      context={context}
      today={today}
      initial={initial}
      editing={editing}
    />
  );
}

function CreateForm({
  propertyId,
  context,
  today,
  initial,
  editing,
}: {
  propertyId: string;
  context: ReturnType<typeof usePromotionContext>;
  today: string;
  initial: Values;
  editing?: string;
}) {
  const router = useRouter();
  const account = useAccount();
  const [values, setValues] = useState<Values>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [pending, setPending] = useState(false);
  const hrefs = promotionHrefs(propertyId);

  const change = (patch: Partial<Values>) => {
    setValues((current) => ({ ...current, ...patch }));
    setErrors((current) => {
      const next = { ...current };
      for (const key of Object.keys(patch)) delete next[key as keyof Values];
      return next;
    });
  };

  const check = () => {
    const next = validate(values, today, false);
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const saveDraft = async () => {
    if (!check()) return;
    setPending(true);
    await wait(900);
    const reference = savePromotion(
      propertyId,
      today,
      toTerms(values),
      account.name,
      {
        editing,
        activate: false,
      },
    );
    setPromotionDraft(propertyId, null);
    toast({
      title: "Draft saved",
      description: `${values.name.trim()} · ${reference} has no effect on quotes yet.`,
      tone: "success",
    });
    router.push(hrefs.detail(reference));
    setPending(false);
  };

  const review = () => {
    if (!check()) return;
    setPromotionDraft(propertyId, { ...toTerms(values), editing });
    router.push(hrefs.review);
  };

  const preview = previewFor(values, today, context);

  return (
    <PricingFrame
      crumbs={[
        { label: "Rooms & Inventory", href: hrefs.rooms },
        { label: "Promotions & discounts", href: hrefs.list },
        { label: editing ? "Edit draft" : "Create promotion" },
      ]}
      title={editing ? "Edit draft promotion" : "Create promotion"}
      description="Set a percentage discount for selected accommodation, booking dates and stay nights."
    >
      <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
        <section className={cardClasses}>
          <TermsFields
            values={values}
            errors={errors}
            types={context.typeList}
            today={today}
            lockedFrom={false}
            onChange={change}
            discountSlot={
              <>
                <ReadOnly label="Discount type" value="Percentage" />
                <DiscountInput
                  label="Discount percentage (%)"
                  values={values}
                  errors={errors}
                  onChange={change}
                />
              </>
            }
          />
          <div className="mt-5 flex flex-wrap justify-end gap-3 border-t border-line pt-4">
            <ModalButton
              tone="secondary"
              disabled={pending}
              onClick={() =>
                router.push(editing ? hrefs.detail(editing) : hrefs.list)
              }
            >
              Cancel
            </ModalButton>
            <ModalButton tone="secondary" pending={pending} onClick={saveDraft}>
              Save draft
            </ModalButton>
            <ModalButton disabled={pending} onClick={review}>
              Review promotion
            </ModalButton>
          </div>
        </section>
        <div className="flex flex-col gap-4">
          <DiscountPreview {...preview} />
          <FundedNote />
          <EligibilityNotes items={createNotes} />
        </div>
      </div>
    </PricingFrame>
  );
}

const editNotes = [
  "Booking dates and eligible stay nights are inclusive in local property time.",
  "The highest eligible property-funded discount applies per night.",
  "An ended promotion stays ended.",
];

export function PromotionEdit({
  propertyId,
  roomTypes,
  reference,
}: Props & { reference: string }) {
  const context = usePromotionContext(propertyId, roomTypes);
  const { today, promotions } = context;
  if (!today) return <PageSpinner />;
  const hrefs = promotionHrefs(propertyId);
  const promotion = promotions.find(
    (item) => item.reference.toLowerCase() === reference.toLowerCase(),
  );
  if (!promotion)
    return (
      <NotFound
        title="Promotion not found"
        text="This promotion isn't recorded for this property."
        href={hrefs.list}
        label="Back to Promotions & discounts"
      />
    );
  const state = promotionState(promotion, today);
  if (state === "draft")
    return (
      <PromotionForm
        propertyId={propertyId}
        roomTypes={roomTypes}
        editing={promotion.reference}
      />
    );
  if (state === "ended")
    return (
      <NotFound
        title="Promotion has ended"
        text="An ended promotion stays ended. Create a new campaign to run it again."
        href={hrefs.detail(promotion.reference)}
        label="Back to promotion details"
      />
    );
  return (
    <EditForm
      propertyId={propertyId}
      context={context}
      today={today}
      promotion={promotion}
      live={state === "active"}
    />
  );
}

function EditForm({
  propertyId,
  context,
  today,
  promotion,
  live,
}: {
  propertyId: string;
  context: ReturnType<typeof usePromotionContext>;
  today: string;
  promotion: PromotionRecord;
  live: boolean;
}) {
  const router = useRouter();
  const account = useAccount();
  const current = versionAt(promotion, today);
  const pendingVersion = nextVersion(promotion, today);
  const base = pendingVersion ?? current;
  const [values, setValues] = useState<Values>(toValues(base.terms));
  const [effective, setEffective] = useState<string>(
    pendingVersion?.from ?? shiftDay(today, 1),
  );
  const [errors, setErrors] = useState<Errors>({});
  const [pending, setPending] = useState(false);
  const hrefs = promotionHrefs(propertyId);
  const name = current.terms.name;
  const nextNumber = live
    ? Math.max(...promotion.versions.map((item) => item.version)) +
      (pendingVersion ? 0 : 1)
    : current.version;

  const change = (patch: Partial<Values>) => {
    setValues((existing) => ({ ...existing, ...patch }));
    setErrors((existing) => {
      const next = { ...existing };
      for (const key of Object.keys(patch)) delete next[key as keyof Values];
      return next;
    });
  };

  const save = async () => {
    const next = validate(values, today, live);
    if (live) {
      if (effective <= today) next.effective = "Choose a date after today.";
      else if (values.bookingTo && effective > values.bookingTo)
        next.effective =
          "The new version must start within the booking window.";
    }
    const terms = toTerms(values);
    if (
      Object.keys(next).length === 0 &&
      JSON.stringify(terms) === JSON.stringify(base.terms) &&
      (!live || effective === (pendingVersion?.from ?? effective))
    )
      next.name = "Change at least one term before saving.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setPending(true);
    await wait(900);
    const version = revisePromotion(
      propertyId,
      today,
      promotion.reference,
      terms,
      live ? effective : terms.bookingFrom,
      account.name,
    );
    toast({
      title: live ? "New version scheduled" : "Promotion updated",
      description: live
        ? `${terms.name} v${version} · ${terms.discount}% from ${longDayLabel(effective)}.`
        : `${terms.name} · changes apply when the booking window opens.`,
      tone: "success",
    });
    router.push(hrefs.detail(promotion.reference));
    setPending(false);
  };

  const preview = previewFor(values, today, context);

  return (
    <PricingFrame
      crumbs={[
        { label: "Rooms & Inventory", href: hrefs.rooms },
        { label: "Promotions & discounts", href: hrefs.list },
        { label: promotion.reference, href: hrefs.detail(promotion.reference) },
        { label: "Edit promotion" },
      ]}
      title={live ? "Edit active promotion" : "Edit scheduled promotion"}
      description={
        live
          ? `Schedule a new version of ${name}. Example as of ${longDayLabel(today)}.`
          : `Update ${name} before its booking window opens.`
      }
    >
      <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
        <section className={cardClasses}>
          <TermsFields
            values={values}
            errors={errors}
            types={context.typeList}
            today={today}
            lockedFrom={live}
            onChange={change}
            discountSlot={
              <>
                <ReadOnly label="Discount type" value="Percentage" />
                <DiscountInput
                  label={live ? "New discount (%)" : "Discount percentage (%)"}
                  values={values}
                  errors={errors}
                  onChange={change}
                />
                {live ? (
                  <>
                    <ReadOnly
                      label="Current discount"
                      value={`${current.terms.discount}%`}
                    />
                    <div>
                      <DateField
                        label="Effective from"
                        required
                        value={parseDateKey(effective)}
                        minDate={parseDateKey(shiftDay(today, 1))}
                        onChange={(value) => {
                          setEffective(toDateKey(value));
                          setErrors((existing) => ({
                            ...existing,
                            effective: undefined,
                          }));
                        }}
                        className="sm:w-full"
                      />
                      <FieldError message={errors.effective} />
                    </div>
                  </>
                ) : null}
              </>
            }
          />
          <div className="mt-5 flex flex-wrap justify-end gap-3 border-t border-line pt-4">
            <ModalButton
              tone="secondary"
              disabled={pending}
              onClick={() => router.push(hrefs.detail(promotion.reference))}
            >
              Cancel
            </ModalButton>
            <ModalButton pending={pending} onClick={save}>
              Save changes
            </ModalButton>
          </div>
        </section>
        <div className="flex flex-col gap-4">
          {live ? (
            <section className={cardClasses}>
              <h2 className="text-lg font-bold text-ink">Version preview</h2>
              <p className="text-xs text-ink-muted">{name}</p>
              <div className="mt-3 flex items-start justify-between gap-3 rounded-lg border border-line px-3.5 py-3">
                <div>
                  <p className="text-[13px] font-bold text-ink">
                    Current version (v{current.version})
                  </p>
                  <p className="text-xs text-ink-muted">
                    Applies through {longDayLabel(shiftDay(effective, -1))}
                  </p>
                </div>
                <p className="text-lg font-bold text-ink">
                  {current.terms.discount}%
                </p>
              </div>
              <div
                className={cn(
                  "mt-2 flex items-start justify-between gap-3 rounded-lg bg-success-50 px-3.5 py-3",
                )}
              >
                <div>
                  <p className="text-[13px] font-bold text-success">
                    New version (v{nextNumber})
                  </p>
                  <p className="text-xs text-success">
                    Effective from {longDayLabel(effective)}
                  </p>
                </div>
                <p className="text-xl font-bold text-success">
                  {preview.discount ? `${preview.discount}%` : "—"}
                </p>
              </div>
              <p className="mt-3 text-xs text-ink-muted">
                Version history keeps v{current.version}.
              </p>
            </section>
          ) : (
            <DiscountPreview {...preview} />
          )}
          <FundedNote>
            <p>
              {live
                ? "The new version applies to eligible new Direct and Marketplace bookings from its effective date."
                : "Updated terms apply to eligible Direct and Marketplace bookings once the booking window opens."}
            </p>
            <p>Confirmed bookings and valid holds keep their prices.</p>
          </FundedNote>
          <EligibilityNotes items={editNotes} />
        </div>
      </div>
    </PricingFrame>
  );
}
