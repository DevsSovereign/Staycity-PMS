"use client";

import { useState, type ReactNode } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { fieldError } from "@/lib/api/errors";
import {
  promotionRevisions,
  promotionTerms,
  rateKeys,
  ratesApi,
  type Promotion,
  type PromotionInput,
  type PromotionTerms,
} from "@/lib/api/rates";
import { toast } from "@/lib/toast/toast-store";
import { parseDateKey, toDateKey } from "@/lib/utils/dates";
import { DateField } from "../reservations/new/date-field";
import { FormAlert } from "../ui/form-alert";
import { ModalButton } from "../ui/modal";
import { PageSpinner } from "../ui/page-spinner";
import {
  Loading,
  NotFound,
  PricingFrame,
  formatMoney,
  longDayLabel,
  offerName,
  shiftDay,
  useOffers,
  useRefreshPricing,
  useToday,
} from "./pricing-parts";
import {
  EligibilityNotes,
  FundedNote,
  RoomTypePicker,
} from "./promotion-parts";
import { promotionLinks, usePromotion } from "./promotion-list";
import { SummaryRows, cardClasses, fieldInput, fieldLabel } from "./type-parts";

type Values = {
  name: string;
  description: string;
  discount: string;
  offerIds: string[];
  bookingFrom: string | null;
  bookingTo: string | null;
  stayFrom: string | null;
  stayTo: string | null;
  minNights: string;
};

function toValues(terms: PromotionTerms): Values {
  return {
    name: terms.name,
    description: terms.description ?? "",
    discount: String(terms.discountPercent),
    offerIds: terms.offerIds,
    bookingFrom: terms.bookingStartDate,
    bookingTo: terms.bookingEndDate,
    stayFrom: terms.stayStartDate,
    stayTo: terms.stayEndDate,
    minNights: terms.minimumNights ? String(terms.minimumNights) : "",
  };
}

function toInput(values: Values): PromotionInput {
  return {
    name: values.name.trim(),
    description: values.description.trim() || undefined,
    discountPercent: Number(values.discount),
    offerIds: values.offerIds,
    bookingStartDate: values.bookingFrom!,
    bookingEndDate: values.bookingTo!,
    stayStartDate: values.stayFrom!,
    stayEndDate: values.stayTo!,
    minimumNights: values.minNights ? Number(values.minNights) : null,
  };
}

function complete(values: Values) {
  return Boolean(
    values.name.trim() &&
    values.discount &&
    values.offerIds.length &&
    values.bookingFrom &&
    values.bookingTo &&
    values.stayFrom &&
    values.stayTo,
  );
}

function ErrorText({ message }: { message?: string }) {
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
  error,
  today,
  discountSlot,
  onChange,
}: {
  values: Values;
  error: unknown;
  today: string;
  discountSlot: ReactNode;
  onChange: (patch: Partial<Values>) => void;
}) {
  const offers = useOffers();
  const types = (offers.data ?? []).map((offer) => ({
    id: offer.id,
    name: offerName(offer),
  }));
  const date = (
    field: "bookingFrom" | "bookingTo" | "stayFrom" | "stayTo",
    path: string,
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
      <ErrorText message={fieldError(error, path)} />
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
          maxLength={80}
          required
          value={values.name}
          onChange={(event) => onChange({ name: event.target.value })}
          placeholder="e.g. New Year escape"
          className={fieldInput}
        />
        <ErrorText message={fieldError(error, "name")} />
      </div>
      <div className="mt-4">
        <label htmlFor="promotion-description" className={fieldLabel}>
          Description (optional)
        </label>
        <input
          id="promotion-description"
          type="text"
          maxLength={200}
          value={values.description}
          onChange={(event) => onChange({ description: event.target.value })}
          className={fieldInput}
        />
        <ErrorText message={fieldError(error, "description")} />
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
          value={values.offerIds}
          invalid={Boolean(fieldError(error, "offerIds"))}
          onChange={(offerIds) => onChange({ offerIds })}
        />
        <ErrorText message={fieldError(error, "offerIds")} />
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {date("bookingFrom", "bookingStartDate", "First booking date", today)}
        {date(
          "bookingTo",
          "bookingEndDate",
          "Last booking date",
          values.bookingFrom && values.bookingFrom > today
            ? values.bookingFrom
            : today,
          values.bookingFrom,
        )}
        {date("stayFrom", "stayStartDate", "First eligible stay night", today)}
        {date(
          "stayTo",
          "stayEndDate",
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
            value={values.minNights}
            onChange={(event) => onChange({ minNights: event.target.value })}
            placeholder="No minimum"
            className={fieldInput}
          />
          <ErrorText message={fieldError(error, "minimumNights")} />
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
  error,
  onChange,
}: {
  label: string;
  values: Values;
  error: unknown;
  onChange: (patch: Partial<Values>) => void;
}) {
  const message = fieldError(error, "discountPercent");
  return (
    <div>
      <Required htmlFor="promotion-discount">{label}</Required>
      <input
        id="promotion-discount"
        type="number"
        min={1}
        max={99}
        required
        value={values.discount}
        onChange={(event) => onChange({ discount: event.target.value })}
        className={fieldInput}
      />
      {message ? (
        <ErrorText message={message} />
      ) : (
        <p className="mt-1 text-xs text-ink-muted">
          Enter a whole number from 1 to 99.
        </p>
      )}
    </div>
  );
}

function ReasonInput({
  value,
  error,
  onChange,
}: {
  value: string;
  error: unknown;
  onChange: (value: string) => void;
}) {
  return (
    <div className="sm:col-span-2">
      <Required htmlFor="promotion-reason">Reason for change</Required>
      <input
        id="promotion-reason"
        type="text"
        maxLength={200}
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={fieldInput}
      />
      <ErrorText message={fieldError(error, "reason")} />
    </div>
  );
}

export function DiscountPreview({
  offerId,
  night,
  discount,
  discountLabel = "Promotion discount",
  children,
}: {
  offerId: string | undefined;
  night: string | null;
  discount: number | null;
  discountLabel?: string;
  children?: ReactNode;
}) {
  const { propertyId } = useWorkspace();
  const offers = useOffers();
  const offer = offers.data?.find((item) => item.id === offerId);
  const ready = Boolean(offerId && night && discount);
  const until = night ? shiftDay(night, 1) : "";
  const calendar = useQuery({
    queryKey: rateKeys.calendar(propertyId, night ?? "", until, offerId),
    queryFn: () => ratesApi.calendar(propertyId, night!, until, offerId),
    enabled: ready,
  });
  const day = calendar.data
    ?.find((row) => row.offerId === offerId)
    ?.days.find((item) => item.date === night);
  const rate = Number(day?.baseAmount ?? 0);
  const amount = Math.round((rate * (discount ?? 0)) / 100);
  const currency = offer?.currency ?? "NGN";

  return (
    <section className={cardClasses}>
      <h2 className="text-lg font-bold text-ink">Discount preview</h2>
      <p className="text-xs text-ink-muted">Example for one eligible night.</p>
      {!ready ? (
        <p className="mt-4 rounded-lg bg-canvas px-3.5 py-6 text-center text-xs text-ink-muted">
          Choose a room type, stay nights and discount to see an example.
        </p>
      ) : calendar.isPending ? (
        <PageSpinner />
      ) : calendar.error ? (
        <FormAlert error={calendar.error} className="mt-4" />
      ) : day ? (
        <>
          <p className="mt-3 text-[13px] font-bold text-ink">
            {offer ? offerName(offer) : ""} · {longDayLabel(night!)}
          </p>
          <SummaryRows
            className="mt-1"
            rows={[
              {
                label: "Applicable nightly rate",
                value: formatMoney(rate, currency),
              },
              {
                label: discountLabel,
                value: `-${formatMoney(amount, currency)}${discountLabel === "Promotion discount" ? ` (${discount}%)` : ""}`,
              },
            ]}
          />
          <div className="mt-2 rounded-lg bg-success-50 px-3.5 py-3">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[13px] font-semibold text-success">
                Discounted night
              </p>
              <p className="text-xl font-bold text-success">
                {formatMoney(rate - amount, currency)}
              </p>
            </div>
            <p className="mt-0.5 text-[11px] text-success">
              Illustrative, before applicable fees and taxes
            </p>
          </div>
        </>
      ) : (
        <p className="mt-4 rounded-lg bg-canvas px-3.5 py-6 text-center text-xs text-ink-muted">
          No rate is published for this night.
        </p>
      )}
      {children}
    </section>
  );
}

export function exampleNight(
  stayFrom: string | null,
  stayTo: string | null,
  today: string,
) {
  if (!stayFrom) return null;
  if (stayFrom >= today) return stayFrom;
  return stayTo && today <= stayTo ? today : null;
}

const createNotes = [
  "Only the room types you select qualify. New room types are never added automatically.",
  "The booking date and stay nights must both qualify. Start and end dates are inclusive in local property time.",
  "The highest eligible discount applies per qualifying night. Discounts do not stack.",
];

export function PromotionForm({ editing }: { editing?: string }) {
  const today = useToday();
  const { routeKey } = useWorkspace();
  const existing = usePromotion(editing);
  const hrefs = promotionLinks(routeKey);
  if (!today || (editing && existing.isPending)) return <PageSpinner />;
  if (editing)
    return (
      <Loading queries={[existing]}>
        {() =>
          existing.data!.status !== "DRAFT" ? (
            <NotFound
              title="Draft not found"
              text="Only draft promotions can be edited here."
              href={hrefs.detail(existing.data!.id)}
              label="Back to promotion details"
            />
          ) : (
            <CreateForm
              today={today}
              initial={toValues(promotionTerms(existing.data!))}
              editing={existing.data!}
            />
          )
        }
      </Loading>
    );
  return (
    <CreateForm
      today={today}
      initial={{
        name: "",
        description: "",
        discount: "",
        offerIds: [],
        bookingFrom: today,
        bookingTo: null,
        stayFrom: null,
        stayTo: null,
        minNights: "",
      }}
    />
  );
}

function useSavePromotion(editing: Promotion | undefined) {
  const { propertyId } = useWorkspace();
  const refresh = useRefreshPricing();
  return useMutation({
    mutationFn: ({ values, reason }: { values: Values; reason: string }) =>
      editing
        ? ratesApi.revisePromotion(propertyId, editing.id, {
            ...toInput(values),
            reason: reason.trim(),
          })
        : ratesApi.createPromotion(propertyId, toInput(values)),
    onSuccess: () => refresh(),
  });
}

function CreateForm({
  today,
  initial,
  editing,
}: {
  today: string;
  initial: Values;
  editing?: Promotion;
}) {
  const router = useRouter();
  const { routeKey } = useWorkspace();
  const [values, setValues] = useState<Values>(initial);
  const [reason, setReason] = useState("");
  const [next, setNext] = useState<"draft" | "review" | null>(null);
  const hrefs = promotionLinks(routeKey);
  const save = useSavePromotion(editing);

  const change = (patch: Partial<Values>) =>
    setValues((current) => ({ ...current, ...patch }));

  const submit = (target: "draft" | "review") => {
    setNext(target);
    save.mutate(
      { values, reason },
      {
        onSuccess: (saved) => {
          const id = saved?.id ?? editing?.id;
          if (!id) return router.push(hrefs.list);
          if (target === "draft")
            toast({
              title: "Draft saved",
              description: `${values.name.trim()} has no effect on quotes yet.`,
              tone: "success",
            });
          router.push(target === "draft" ? hrefs.detail(id) : hrefs.review(id));
        },
      },
    );
  };

  const ready = complete(values) && (!editing || reason.trim());
  const discount = Number(values.discount);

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
            error={save.error}
            today={today}
            onChange={change}
            discountSlot={
              <>
                <ReadOnly label="Discount type" value="Percentage" />
                <DiscountInput
                  label="Discount percentage (%)"
                  values={values}
                  error={save.error}
                  onChange={change}
                />
                {editing ? (
                  <ReasonInput
                    value={reason}
                    error={save.error}
                    onChange={setReason}
                  />
                ) : null}
              </>
            }
          />
          <FormAlert error={save.error} className="mt-5" />
          <div className="mt-5 flex flex-wrap justify-end gap-3 border-t border-line pt-4">
            <ModalButton
              tone="secondary"
              disabled={save.isPending}
              onClick={() =>
                router.push(editing ? hrefs.detail(editing.id) : hrefs.list)
              }
            >
              Cancel
            </ModalButton>
            <ModalButton
              tone="secondary"
              pending={save.isPending && next === "draft"}
              disabled={!ready || save.isPending}
              onClick={() => submit("draft")}
            >
              Save draft
            </ModalButton>
            <ModalButton
              pending={save.isPending && next === "review"}
              disabled={!ready || save.isPending}
              onClick={() => submit("review")}
            >
              Review promotion
            </ModalButton>
          </div>
        </section>
        <div className="flex flex-col gap-4">
          <DiscountPreview
            offerId={values.offerIds[0]}
            night={exampleNight(values.stayFrom, values.stayTo, today)}
            discount={discount >= 1 && discount <= 99 ? discount : null}
          />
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

export function PromotionEdit({ promotionId }: { promotionId: string }) {
  const today = useToday();
  const { routeKey } = useWorkspace();
  const promotion = usePromotion(promotionId);
  const hrefs = promotionLinks(routeKey);
  return (
    <Loading queries={[promotion]}>
      {() => {
        if (!today) return null;
        const data = promotion.data!;
        if (data.status === "DRAFT") return <PromotionForm editing={data.id} />;
        if (data.status === "ENDED")
          return (
            <NotFound
              title="Promotion has ended"
              text="An ended promotion stays ended. Create a new campaign to run it again."
              href={hrefs.detail(data.id)}
              label="Back to promotion details"
            />
          );
        return <EditForm today={today} promotion={data} />;
      }}
    </Loading>
  );
}

function EditForm({
  today,
  promotion,
}: {
  today: string;
  promotion: Promotion;
}) {
  const router = useRouter();
  const { routeKey } = useWorkspace();
  const current = promotionTerms(promotion);
  const live = promotion.status === "ACTIVE";
  const [values, setValues] = useState<Values>(toValues(current));
  const [reason, setReason] = useState("");
  const hrefs = promotionLinks(routeKey);
  const save = useSavePromotion(promotion);
  const versions = promotionRevisions(promotion);
  const currentNumber = versions[0]?.number ?? promotion.version ?? 1;
  const discount = Number(values.discount);

  const change = (patch: Partial<Values>) =>
    setValues((existing) => ({ ...existing, ...patch }));

  const submit = () =>
    save.mutate(
      { values, reason },
      {
        onSuccess: () => {
          toast({
            title: live ? "New version saved" : "Promotion updated",
            description: live
              ? `${values.name.trim()} · ${discount}% from ${longDayLabel(today)}.`
              : `${values.name.trim()} · changes apply when the booking window opens.`,
            tone: "success",
          });
          router.push(hrefs.detail(promotion.id));
        },
      },
    );

  return (
    <PricingFrame
      crumbs={[
        { label: "Rooms & Inventory", href: hrefs.rooms },
        { label: "Promotions & discounts", href: hrefs.list },
        {
          label: promotion.reference ?? current.name,
          href: hrefs.detail(promotion.id),
        },
        { label: "Edit promotion" },
      ]}
      title={live ? "Edit active promotion" : "Edit scheduled promotion"}
      description={
        live
          ? `Save a new version of ${current.name}. It takes effect from today.`
          : `Update ${current.name} before its booking window opens.`
      }
    >
      <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
        <section className={cardClasses}>
          <TermsFields
            values={values}
            error={save.error}
            today={today}
            onChange={change}
            discountSlot={
              <>
                <ReadOnly label="Discount type" value="Percentage" />
                <DiscountInput
                  label={live ? "New discount (%)" : "Discount percentage (%)"}
                  values={values}
                  error={save.error}
                  onChange={change}
                />
                {live ? (
                  <ReadOnly
                    label="Current discount"
                    value={`${current.discountPercent}%`}
                  />
                ) : null}
                <ReasonInput
                  value={reason}
                  error={save.error}
                  onChange={setReason}
                />
              </>
            }
          />
          <FormAlert error={save.error} className="mt-5" />
          <div className="mt-5 flex flex-wrap justify-end gap-3 border-t border-line pt-4">
            <ModalButton
              tone="secondary"
              disabled={save.isPending}
              onClick={() => router.push(hrefs.detail(promotion.id))}
            >
              Cancel
            </ModalButton>
            <ModalButton
              pending={save.isPending}
              disabled={!complete(values) || !reason.trim()}
              onClick={submit}
            >
              Save changes
            </ModalButton>
          </div>
        </section>
        <div className="flex flex-col gap-4">
          {live ? (
            <section className={cardClasses}>
              <h2 className="text-lg font-bold text-ink">Version preview</h2>
              <p className="text-xs text-ink-muted">{current.name}</p>
              <div className="mt-3 flex items-start justify-between gap-3 rounded-lg border border-line px-3.5 py-3">
                <div>
                  <p className="text-[13px] font-bold text-ink">
                    Current version (v{currentNumber})
                  </p>
                  <p className="text-xs text-ink-muted">
                    Stays readable with what it already gave
                  </p>
                </div>
                <p className="text-lg font-bold text-ink">
                  {current.discountPercent}%
                </p>
              </div>
              <div className="mt-2 flex items-start justify-between gap-3 rounded-lg bg-success-50 px-3.5 py-3">
                <div>
                  <p className="text-[13px] font-bold text-success">
                    New version (v{currentNumber + 1})
                  </p>
                  <p className="text-xs text-success">
                    Effective from {longDayLabel(today)}
                  </p>
                </div>
                <p className="text-xl font-bold text-success">
                  {discount >= 1 && discount <= 99 ? `${discount}%` : "—"}
                </p>
              </div>
              <p className="mt-3 text-xs text-ink-muted">
                Version history keeps v{currentNumber}.
              </p>
            </section>
          ) : (
            <DiscountPreview
              offerId={values.offerIds[0]}
              night={exampleNight(values.stayFrom, values.stayTo, today)}
              discount={discount >= 1 && discount <= 99 ? discount : null}
            />
          )}
          <FundedNote>
            <p>
              {live
                ? "The new version applies to eligible new Direct and Marketplace bookings from today."
                : "Updated terms apply to eligible Direct and Marketplace bookings once the booking window opens."}
            </p>
            <p>Bookings already made keep their price.</p>
          </FundedNote>
          <EligibilityNotes items={editNotes} />
        </div>
      </div>
    </PricingFrame>
  );
}
