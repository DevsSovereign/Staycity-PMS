"use client";

import { useId, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  ArrowRight,
  BedDouble,
  Calendar as CalendarIcon,
  Check,
  ChevronDown,
  TriangleAlert,
} from "lucide-react";
import { FormAlert } from "@/components/ui/form-alert";
import {
  Modal,
  ModalButton,
  ModalFooter,
  ModalSummary,
  modalFieldClasses,
  modalLabelClasses,
} from "@/components/ui/modal";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import {
  reservationsApi,
  type AmendmentInput,
  type AmendmentPreview,
  type OfferOption,
  type ReservationRecord,
  type ReservationStay,
} from "@/lib/api/reservations";
import { useOperationReference } from "@/lib/api/use-operation";
import { useOptionRange } from "@/lib/api/use-options";
import { cn } from "@/lib/utils/cn";
import {
  addDays,
  formatDayDate,
  parseDateKey,
  toDateKey,
} from "@/lib/utils/dates";
import { formatMoney, nightsBetween, plural, stayOfferName } from "../format";
import { DateField } from "../new/date-field";

type ModifyReservationModalProps = {
  onClose: () => void;
  reservation: ReservationRecord;
  offers: OfferOption[];
  source: string;
  onSaved: (outcome: "amended" | "proposed") => void;
};

type StayDraft = {
  offerId: string;
  checkInDate: string;
  checkOutDate: string;
  adults: number;
  children: number;
};

const guestWord = (adults: number, children: number) =>
  [
    plural(adults, "adult", "adults"),
    children ? plural(children, "child", "children") : null,
  ]
    .filter(Boolean)
    .join(", ");

function SelectField({
  id,
  label,
  value,
  onChange,
  options,
  disabled,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  disabled?: boolean;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={modalLabelClasses}>
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            modalFieldClasses,
            "cursor-pointer appearance-none pr-9 disabled:cursor-not-allowed disabled:bg-field disabled:text-ink-muted",
          )}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-muted" />
      </div>
    </div>
  );
}

function range(from: number, to: number) {
  return Array.from({ length: Math.max(to - from + 1, 0) }, (_, index) => {
    const value = String(from + index);
    return { value, label: value };
  });
}

function draftOf(stay: ReservationStay): StayDraft {
  return {
    offerId: stay.offerId ?? "",
    checkInDate: stay.checkInDate ?? "",
    checkOutDate: stay.checkOutDate ?? "",
    adults: stay.adults,
    children: stay.children,
  };
}

function amendmentFor(
  stay: ReservationStay,
  draft: StayDraft,
  reason: string,
): AmendmentInput {
  const original = draftOf(stay);
  return {
    reason: reason || undefined,
    stays: [
      {
        stayId: stay.stayId,
        ...(draft.offerId !== original.offerId
          ? { offerId: draft.offerId }
          : {}),
        ...(draft.checkInDate !== original.checkInDate
          ? { checkInDate: draft.checkInDate }
          : {}),
        ...(draft.checkOutDate !== original.checkOutDate
          ? { checkOutDate: draft.checkOutDate }
          : {}),
        ...(draft.adults !== original.adults ? { adults: draft.adults } : {}),
        ...(draft.children !== original.children
          ? { children: draft.children }
          : {}),
      },
    ],
  };
}

export function ModifyReservationModal(props: ModifyReservationModalProps) {
  const { propertyId } = useWorkspace();
  const operation = useOperationReference("OP-RES");
  const editable = props.reservation.stays.filter(
    (stay) =>
      stay.stayId &&
      (stay.status === null ||
        stay.status === "PENDING" ||
        stay.status === "CHECKED_IN"),
  );
  const [stayId, setStayId] = useState(editable[0]?.stayId ?? "");
  const stay = editable.find((item) => item.stayId === stayId) ?? editable[0];
  const [draft, setDraft] = useState<StayDraft>(() =>
    stay ? draftOf(stay) : draftOf(props.reservation.stays[0]),
  );
  const [reason, setReason] = useState("");
  const [step, setStep] = useState<"edit" | "review">("edit");

  const body = stay ? amendmentFor(stay, draft, reason.trim()) : null;

  const preview = useMutation({
    mutationFn: (input: AmendmentInput) =>
      reservationsApi.previewAmendment(propertyId, props.reservation.id, input),
    onSuccess: () => setStep("review"),
  });

  const save = useMutation({
    mutationFn: async (requiresGuestAcceptance: boolean) => {
      if (!body) return "amended" as const;
      const input = { ...body, operationReference: operation.current() };
      if (requiresGuestAcceptance) {
        await reservationsApi.propose(propertyId, props.reservation.id, input);
        return "proposed" as const;
      }
      await reservationsApi.amend(propertyId, props.reservation.id, input);
      return "amended" as const;
    },
    onSuccess: (outcome) => {
      operation.settle();
      props.onSaved(outcome);
    },
    onError: (error) => operation.settle(error),
  });

  const pending = preview.isPending || save.isPending;
  const review = step === "review" && preview.data;

  return (
    <Modal
      onClose={props.onClose}
      busy={pending}
      size="lg"
      title={review ? "Review changes" : "Modify reservation"}
      description={
        review
          ? "Review the proposed stay and updated balance before saving."
          : "Update the dates, room type, or guest count for this stay."
      }
    >
      {review && stay ? (
        <ReviewStep
          {...props}
          stay={stay}
          preview={preview.data}
          pending={save.isPending}
          error={save.error}
          onBack={() => {
            save.reset();
            setStep("edit");
          }}
          onSave={() => save.mutate(preview.data.requiresGuestAcceptance)}
        />
      ) : stay ? (
        <EditStep
          {...props}
          editable={editable}
          stay={stay}
          onStayChange={(next) => {
            const nextStay = editable.find((item) => item.stayId === next);
            setStayId(next);
            if (nextStay) setDraft(draftOf(nextStay));
          }}
          draft={draft}
          onDraftChange={setDraft}
          reason={reason}
          onReasonChange={setReason}
          pending={preview.isPending}
          error={preview.error}
          onReview={() => {
            if (body) preview.mutate(body);
          }}
        />
      ) : null}
    </Modal>
  );
}

type EditStepProps = ModifyReservationModalProps & {
  editable: ReservationStay[];
  stay: ReservationStay;
  onStayChange: (stayId: string) => void;
  draft: StayDraft;
  onDraftChange: (draft: StayDraft) => void;
  reason: string;
  onReasonChange: (reason: string) => void;
  pending: boolean;
  error: unknown;
  onReview: () => void;
};

function EditStep({
  reservation,
  offers,
  source,
  editable,
  stay,
  onStayChange,
  draft,
  onDraftChange,
  reason,
  onReasonChange,
  pending,
  error,
  onReview,
  onClose,
}: EditStepProps) {
  const id = useId();
  const checkInLocked = stay.status === "CHECKED_IN";
  const offer = offers.find((item) => item.id === draft.offerId);
  const adultLimits = useOptionRange("reservation.guestLimits", "adults") ?? {
    min: 1,
    max: 20,
  };
  const childLimits = useOptionRange("reservation.guestLimits", "children") ?? {
    min: 0,
    max: 20,
  };
  const maxAdults = Math.min(
    offer?.maxGuests ?? adultLimits.max,
    adultLimits.max,
  );
  const maxChildren = Math.min(
    offer?.maxGuests ?? childLimits.max,
    childLimits.max,
  );
  const checkIn = draft.checkInDate ? parseDateKey(draft.checkInDate) : null;
  const checkOut = draft.checkOutDate ? parseDateKey(draft.checkOutDate) : null;

  const update = (patch: Partial<StayDraft>) =>
    onDraftChange({ ...draft, ...patch });

  const original = draftOf(stay);
  const changed = (Object.keys(draft) as (keyof StayDraft)[]).some(
    (key) => draft[key] !== original[key],
  );
  const roomTypeChanged = draft.offerId !== original.offerId;
  const offerOptions = offers.some((item) => item.id === draft.offerId)
    ? offers
    : [
        {
          id: draft.offerId,
          name: stayOfferName(stay, offers) ?? draft.offerId,
        },
        ...offers,
      ];

  return (
    <>
      <ModalSummary
        title={`${reservation.reference} · ${reservation.leadGuestName}`}
        aside={source}
      />

      <FormAlert error={error} className="mt-4" />

      {editable.length > 1 ? (
        <div className="mt-4">
          <SelectField
            id={`${id}-stay`}
            label="Room"
            value={stay.stayId}
            onChange={onStayChange}
            options={editable.map((item, index) => ({
              value: item.stayId,
              label: [
                `Room ${index + 1}`,
                stayOfferName(item, offers),
                item.room?.identifier,
              ]
                .filter(Boolean)
                .join(" · "),
            }))}
          />
        </div>
      ) : null}

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {checkInLocked || !checkIn ? (
          <div>
            <p className={modalLabelClasses}>Check-in</p>
            <div className="flex h-10 items-center gap-2 rounded-lg border border-line bg-field px-3 text-[13px] font-semibold text-ink-muted">
              <CalendarIcon className="size-4 shrink-0" strokeWidth={1.75} />
              {checkIn ? formatDayDate(checkIn) : "—"}
            </div>
            {checkInLocked ? (
              <p className="mt-1 text-[11px] text-ink-subtle">
                Guest has already checked in.
              </p>
            ) : null}
          </div>
        ) : (
          <DateField
            floating
            label="Check-in"
            value={checkIn}
            className="sm:w-full"
            onChange={(day) => {
              update({
                checkInDate: toDateKey(day),
                checkOutDate:
                  checkOut && day >= checkOut
                    ? toDateKey(addDays(day, 1))
                    : draft.checkOutDate,
              });
            }}
          />
        )}
        <DateField
          floating
          label="Check-out"
          value={checkOut}
          rangeStart={checkIn}
          minDate={checkIn ? addDays(checkIn, 1) : null}
          className="sm:w-full"
          onChange={(day) => update({ checkOutDate: toDateKey(day) })}
        />
      </div>

      <div className="mt-4">
        <SelectField
          id={`${id}-room-type`}
          label="Room type"
          value={draft.offerId}
          disabled={checkInLocked}
          onChange={(value) => update({ offerId: value })}
          options={offerOptions.map((item) => ({
            value: item.id,
            label: item.name,
          }))}
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4">
        <SelectField
          id={`${id}-adults`}
          label="Adults"
          value={String(draft.adults)}
          onChange={(value) => update({ adults: Number(value) })}
          options={range(adultLimits.min, Math.max(maxAdults, draft.adults))}
        />
        <SelectField
          id={`${id}-children`}
          label="Children"
          value={String(draft.children)}
          onChange={(value) => update({ children: Number(value) })}
          options={range(
            childLimits.min,
            Math.max(maxChildren, draft.children),
          )}
        />
      </div>

      <div className="mt-4">
        <label htmlFor={`${id}-reason`} className={modalLabelClasses}>
          Reason for change (optional)
        </label>
        <input
          id={`${id}-reason`}
          type="text"
          value={reason}
          onChange={(e) => onReasonChange(e.target.value)}
          placeholder="e.g. Guest requested one additional night."
          className={modalFieldClasses}
        />
      </div>

      <div className="mt-4 flex items-start gap-3 rounded-lg bg-brand-50/60 px-3.5 py-3">
        <BedDouble
          className="mt-0.5 size-4 shrink-0 text-brand-500"
          strokeWidth={1.75}
        />
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-ink">
            {stay.room
              ? `Current assignment · ${stay.room.identifier}`
              : "No room assigned yet"}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            {!stay.room
              ? "Rooms are assigned at check-in."
              : roomTypeChanged
                ? "Changing the room type removes this assignment."
                : "Kept if the room type does not change."}
          </p>
        </div>
      </div>

      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton pending={pending} disabled={!changed} onClick={onReview}>
          Review changes
        </ModalButton>
      </ModalFooter>
    </>
  );
}

type ReviewStepProps = ModifyReservationModalProps & {
  stay: ReservationStay;
  preview: AmendmentPreview;
  pending: boolean;
  error: unknown;
  onBack: () => void;
  onSave: () => void;
};

type Side = {
  offerId?: string;
  offerName?: string;
  checkInDate?: string;
  checkOutDate?: string;
  adults?: number;
  children?: number;
  nights?: number;
};

function blockerText(blocker: AmendmentPreview["blockers"][number]) {
  return typeof blocker === "string"
    ? blocker
    : (blocker.message ?? blocker.code ?? "");
}

function ReviewStep({
  reservation,
  offers,
  source,
  stay,
  preview,
  pending,
  error,
  onBack,
  onSave,
}: ReviewStepProps) {
  const currency = preview.reservation?.currency ?? reservation.currency;
  const money = (value: unknown) =>
    formatMoney(
      value === null || value === undefined ? null : Number(value),
      currency,
    );
  const change =
    preview.stays.find((item) => item.stayId === stay.stayId) ??
    preview.stays[0];
  const from = (change?.from ?? {}) as Side;
  const to = (change?.to ?? {}) as Side;
  const nameOf = (side: Side) =>
    side.offerName ??
    offers.find((item) => item.id === side.offerId)?.name ??
    stayOfferName(stay, offers) ??
    "—";
  const dateOf = (key?: string) =>
    key ? formatDayDate(parseDateKey(key.slice(0, 10))) : "—";
  const nightsOf = (side: Side) =>
    side.nights ??
    (side.checkInDate && side.checkOutDate
      ? nightsBetween(
          side.checkInDate.slice(0, 10),
          side.checkOutDate.slice(0, 10),
        )
      : 0);
  const currentNights = nightsOf(from);
  const nextNights = nightsOf(to);
  const nightsDiff = nextNights - currentNights;
  const delta = Number(preview.difference ?? 0);
  const blockers = (preview.blockers ?? []).map(blockerText).filter(Boolean);
  const roomName = nameOf(to);

  const rows = [
    {
      label: "Check-in date",
      from: dateOf(from.checkInDate),
      to: dateOf(to.checkInDate),
    },
    {
      label: "Check-out date",
      from: dateOf(from.checkOutDate),
      to: dateOf(to.checkOutDate),
    },
    { label: "Room type", from: nameOf(from), to: roomName },
    {
      label: "Length of stay",
      from: plural(currentNights, "night", "nights"),
      to: plural(nextNights, "night", "nights"),
    },
    {
      label: "Number of guests",
      from: guestWord(Number(from.adults ?? 0), Number(from.children ?? 0)),
      to: guestWord(Number(to.adults ?? 0), Number(to.children ?? 0)),
    },
  ];

  const deltaLabel =
    delta === 0
      ? "No change in price"
      : nightsDiff !== 0 && nameOf(from) === roomName
        ? `${delta > 0 ? "Increase" : "Decrease"} for ${plural(Math.abs(nightsDiff), "night", "nights")}`
        : delta > 0
          ? "Increase"
          : "Decrease";

  const refund = Number(preview.refundAmount ?? 0);
  const additional = Number(preview.additionalAmount ?? 0);

  return (
    <>
      <ModalSummary
        title={`${reservation.reference} · ${reservation.leadGuestName}`}
        aside={source}
      />

      <FormAlert error={error} className="mt-4" />

      <div className="mt-4 rounded-xl border border-line">
        <div className="grid grid-cols-[minmax(0,1fr)_28px_minmax(0,1fr)] border-b border-line px-3.5 py-2.5 text-[13px] font-bold text-ink">
          <p>Current reservation</p>
          <span />
          <p>Proposed changes</p>
        </div>
        <dl className="divide-y divide-line px-3.5">
          {rows.map((row) => {
            const changed = row.from !== row.to;
            return (
              <div
                key={row.label}
                className="grid grid-cols-[minmax(0,1fr)_28px_minmax(0,1fr)] items-center py-2"
              >
                <div className="min-w-0">
                  <dt className="text-[11px] text-ink-muted">{row.label}</dt>
                  <dd className="text-[13px] font-semibold text-ink">
                    {row.from}
                  </dd>
                </div>
                <ArrowRight
                  aria-hidden="true"
                  className={cn(
                    "size-3.5",
                    changed ? "text-brand-500" : "text-ink-placeholder",
                  )}
                />
                <div className="min-w-0">
                  <dt className="text-[11px] text-ink-muted">{row.label}</dt>
                  <dd
                    className={cn(
                      "text-[13px] font-semibold",
                      changed ? "text-brand-600" : "text-ink",
                    )}
                  >
                    {row.to}
                    {changed ? (
                      <span className="sr-only"> (changed)</span>
                    ) : null}
                  </dd>
                </div>
              </div>
            );
          })}
        </dl>
      </div>

      <h3 className="mt-5 text-[15px] font-bold text-ink">
        Updated price &amp; balance
      </h3>
      <dl className="mt-2 flex flex-col gap-2 text-[13px]">
        <div className="flex justify-between gap-4">
          <dt className="text-ink-muted">Previous total</dt>
          <dd className="text-ink">{money(preview.currentTotal)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-ink-muted">{deltaLabel}</dt>
          <dd className="text-ink">
            {delta < 0 ? `−${money(-delta)}` : money(delta)}
          </dd>
        </div>
        <div className="flex justify-between gap-4 border-t border-line pt-2">
          <dt className="font-semibold text-ink">New total</dt>
          <dd className="font-semibold text-ink">{money(preview.newTotal)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-ink-muted">Amount already received</dt>
          <dd className="text-ink">{money(preview.paid)}</dd>
        </div>
        <div className="flex justify-between gap-4 border-t border-line pt-2">
          <dt className="font-semibold text-ink">
            {refund > 0 ? "Refund due" : "Balance due"}
          </dt>
          <dd className="font-semibold text-ink">
            {money(refund > 0 ? refund : additional)}
          </dd>
        </div>
      </dl>

      {!preview.applicable ? (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-lg border border-[#f7d9a4] bg-[#fef6e7] px-3.5 py-3"
        >
          <TriangleAlert
            className="mt-0.5 size-4 shrink-0 text-[#b45309]"
            strokeWidth={1.75}
          />
          <ul className="flex flex-col gap-1">
            {blockers.map((blocker) => (
              <li
                key={blocker}
                className="text-[13px] font-semibold text-[#92400e]"
              >
                {blocker}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="mt-4 flex items-start gap-2.5 rounded-lg bg-brand-50/60 px-3.5 py-3">
          <Check
            className="mt-0.5 size-4 shrink-0 text-success"
            strokeWidth={2}
          />
          <div>
            <p className="text-[13px] font-semibold text-ink">
              {roomName} is available for the{" "}
              {nightsDiff > 0 ? "extended" : "updated"} stay.
            </p>
            <p className="mt-0.5 text-xs text-ink-muted">
              {preview.requiresGuestAcceptance
                ? "This is a Marketplace booking, so the change is offered to the guest to accept."
                : "PMS checks availability again when you save."}
            </p>
          </div>
        </div>
      )}

      <ModalFooter>
        <ModalButton tone="secondary" onClick={onBack} disabled={pending}>
          Back to changes
        </ModalButton>
        <ModalButton
          pending={pending}
          disabled={!preview.applicable}
          onClick={onSave}
        >
          {preview.requiresGuestAcceptance
            ? "Send proposal to guest"
            : "Save changes"}
        </ModalButton>
      </ModalFooter>
    </>
  );
}
