"use client";

import { useRef, useState, type ReactNode } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowRight, CircleAlert, Info } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { fieldError } from "@/lib/api/errors";
import { inventoryApi, type Offer } from "@/lib/api/inventory";
import {
  rateKeys,
  ratesApi,
  scheduleStatus,
  type RateSchedule,
} from "@/lib/api/rates";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { parseDateKey, toDateKey } from "@/lib/utils/dates";
import { DateField } from "../reservations/new/date-field";
import { FormAlert } from "../ui/form-alert";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalFieldClasses,
  modalLabelClasses,
} from "../ui/modal";
import { PageSpinner } from "../ui/page-spinner";
import { SelectMenu } from "../ui/select-menu";
import { focusRing } from "../maintenance/maintenance-parts";
import {
  datesBetween,
  dayLabel,
  formatMoney,
  nightsList,
  nightsWord,
  offerName,
  pricingHrefs,
  rangesLabel,
  scheduleNights,
  shiftDay,
  useRefreshPricing,
  useSchedules,
  weekdayChips,
} from "./pricing-parts";
import { SummaryRows, linkClasses } from "./type-parts";

const selectClasses = "[&>button]:h-10";
const readOnlyField = cn(
  modalFieldClasses,
  "flex items-center bg-field text-ink hover:border-line",
);

function Label({
  children,
  required,
  htmlFor,
}: {
  children: string;
  required?: boolean;
  htmlFor?: string;
}) {
  const content = (
    <>
      {children}
      {required ? <span className="text-danger"> *</span> : null}
    </>
  );
  return htmlFor ? (
    <label htmlFor={htmlFor} className={modalLabelClasses}>
      {content}
    </label>
  ) : (
    <p className={modalLabelClasses}>{content}</p>
  );
}

function ReadOnly({
  label,
  value,
  required,
}: {
  label: string;
  value: string;
  required?: boolean;
}) {
  return (
    <div>
      <Label required={required}>{label}</Label>
      <p className={readOnlyField} aria-readonly="true">
        {value}
      </p>
    </div>
  );
}

function FieldError({ message }: { message?: string }) {
  return message ? (
    <p role="alert" className="mt-1 text-xs text-danger">
      {message}
    </p>
  ) : null;
}

function MoneyInput({
  id,
  value,
  currency,
  invalid,
  onChange,
}: {
  id: string;
  value: number | null;
  currency: string;
  invalid?: boolean;
  onChange: (value: number | null) => void;
}) {
  return (
    <input
      id={id}
      type="text"
      inputMode="numeric"
      value={value === null ? "" : formatMoney(value, currency)}
      placeholder={formatMoney(0, currency)}
      aria-invalid={invalid || undefined}
      onChange={(event) => {
        const digits = event.target.value.replace(/\D/g, "").slice(0, 9);
        onChange(digits ? Number(digits) : null);
      }}
      className={cn(modalFieldClasses, "aria-invalid:border-danger")}
    />
  );
}

function InfoNote({
  tone = "info",
  title,
  children,
}: {
  tone?: "info" | "warning";
  title: string;
  children: ReactNode;
}) {
  const Icon = tone === "warning" ? CircleAlert : Info;
  return (
    <div
      role="note"
      className={cn(
        "flex items-start gap-2.5 rounded-lg px-3.5 py-3",
        tone === "warning" ? "bg-[#fef6e7]" : "bg-brand-50",
      )}
    >
      <Icon
        className={cn(
          "mt-0.5 size-4 shrink-0",
          tone === "warning" ? "text-[#b25e09]" : "text-brand-600",
        )}
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <div className="min-w-0">
        <p
          className={cn(
            "text-[13px] font-semibold",
            tone === "warning" ? "text-[#b25e09]" : "text-brand-700",
          )}
        >
          {title}
        </p>
        <div className="mt-0.5 text-xs text-ink-muted">{children}</div>
      </div>
    </div>
  );
}

function PreviewBox({
  title,
  rows,
}: {
  title: string;
  rows: { label: string; value: ReactNode }[];
}) {
  return (
    <div className="rounded-lg border border-line px-3.5 pt-3">
      <p className="text-[13px] font-bold text-ink">{title}</p>
      <SummaryRows rows={rows} className="mt-1" />
    </div>
  );
}

const keyDate = (key: string | null) => (key ? parseDateKey(key) : null);

function createdId(result: unknown) {
  const record = (result ?? {}) as { id?: unknown };
  return typeof record.id === "string" ? record.id : null;
}

export function EditRateModal({
  offer,
  currentRate,
  today,
  onClose,
}: {
  offer: Offer;
  currentRate: number | string | null;
  today: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const { propertyId, routeKey } = useWorkspace();
  const refresh = useRefreshPricing();
  const [amount, setAmount] = useState<number | null>(null);
  const [weekend, setWeekend] = useState<number | null>(null);
  const [from, setFrom] = useState<string | null>(shiftDay(today, 1));
  const [reason, setReason] = useState("");
  const name = offerName(offer);

  const save = useMutation({
    mutationFn: () =>
      ratesApi.createSchedule(propertyId, {
        offerId: offer.id,
        kind: "STANDARD",
        nightlyRate: amount!,
        weekendRate: weekend ?? undefined,
        startDate: from!,
        reason: reason.trim() || undefined,
        replaceOverlapping: true,
      }),
    onSuccess: async (result) => {
      await refresh();
      toast({
        title:
          from === today ? "Standard rate effective" : "Rate schedule saved",
        description: `${name} · ${formatMoney(amount, offer.currency)} from ${dayLabel(from!)}.`,
        tone: "success",
      });
      onClose();
      const id = createdId(result);
      const hrefs = pricingHrefs(routeKey, offer.id);
      router.push(id ? hrefs.standard(id) : hrefs.type);
    },
  });

  return (
    <Modal
      onClose={onClose}
      busy={save.isPending}
      size="lg"
      title="Edit standard rate"
      description="Schedule a new standard nightly rate for direct and Marketplace bookings."
    >
      <div className="flex flex-col gap-4 border-t border-line pt-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <ReadOnly label="Room type" value={name} />
          <ReadOnly
            label="Current nightly rate"
            value={formatMoney(currentRate, offer.currency)}
          />
          <div>
            <Label required htmlFor="new-rate">
              New nightly rate
            </Label>
            <MoneyInput
              id="new-rate"
              value={amount}
              currency={offer.currency}
              invalid={Boolean(fieldError(save.error, "nightlyRate"))}
              onChange={setAmount}
            />
            <FieldError message={fieldError(save.error, "nightlyRate")} />
          </div>
          <div>
            <Label htmlFor="new-weekend-rate">Weekend rate (optional)</Label>
            <MoneyInput
              id="new-weekend-rate"
              value={weekend}
              currency={offer.currency}
              invalid={Boolean(fieldError(save.error, "weekendRate"))}
              onChange={setWeekend}
            />
            <FieldError message={fieldError(save.error, "weekendRate")} />
          </div>
          <div>
            <DateField
              label="Effective first stay night"
              required
              floating
              value={keyDate(from)}
              minDate={parseDateKey(today)}
              onChange={(value) => setFrom(toDateKey(value))}
              className="sm:w-full"
            />
            <FieldError message={fieldError(save.error, "startDate")} />
          </div>
          <div>
            <Label htmlFor="rate-reason">Reason (optional)</Label>
            <input
              id="rate-reason"
              type="text"
              value={reason}
              maxLength={120}
              onChange={(event) => setReason(event.target.value)}
              placeholder="e.g. Seasonal operating costs"
              className={modalFieldClasses}
            />
            <FieldError message={fieldError(save.error, "reason")} />
          </div>
        </div>
        <PreviewBox
          title="Schedule preview"
          rows={[
            {
              label: "Current standard",
              value: formatMoney(currentRate, offer.currency),
            },
            {
              label: "New standard",
              value: amount ? formatMoney(amount, offer.currency) : "—",
            },
            {
              label: "Effective from",
              value: from ? `${dayLabel(from)} ${from.slice(0, 4)}` : "—",
            },
            { label: "Applies to", value: "All booking sources" },
          ]}
        />
        <InfoNote title="Existing prices protected">
          The new rate applies to eligible new bookings from the selected stay
          night. Confirmed and held prices remain unchanged.
        </InfoNote>
        <FormAlert error={save.error} />
      </div>
      <ModalFooter>
        <ModalButton
          tone="secondary"
          onClick={onClose}
          disabled={save.isPending}
        >
          Cancel
        </ModalButton>
        <ModalButton
          pending={save.isPending}
          disabled={!amount || !from}
          onClick={() => save.mutate()}
        >
          Save rate schedule
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

export function StandardMinimumModal({
  offer,
  current,
  onClose,
}: {
  offer: Offer;
  current: number | null;
  onClose: () => void;
}) {
  const { propertyId } = useWorkspace();
  const refresh = useRefreshPricing();
  const [nights, setNights] = useState(String(current ?? 1));
  const count = Number(nights);
  const name = offerName(offer);

  const save = useMutation({
    mutationFn: () =>
      inventoryApi.updateOfferBookingRules(propertyId, offer.id, {
        minStayNights: count,
      }),
    onSuccess: async () => {
      await refresh();
      toast({
        title: "Minimum stay saved",
        description: `${name} · ${nightsWord(count)}.`,
        tone: "success",
      });
      onClose();
    },
  });

  return (
    <Modal
      onClose={onClose}
      busy={save.isPending}
      size="lg"
      title="Edit standard minimum stay"
      description="The default minimum for this room type. Dated overrides take precedence."
    >
      <div className="flex flex-col gap-4 border-t border-line pt-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <ReadOnly label="Room type" value={name} />
          <div>
            <Label required htmlFor="standard-minimum">
              Minimum consecutive nights
            </Label>
            <input
              id="standard-minimum"
              type="number"
              min={1}
              required
              value={nights}
              aria-invalid={
                Boolean(fieldError(save.error, "minStayNights")) || undefined
              }
              onChange={(event) => setNights(event.target.value)}
              className={cn(modalFieldClasses, "aria-invalid:border-danger")}
            />
            <FieldError message={fieldError(save.error, "minStayNights")} />
          </div>
        </div>
        <PreviewBox
          title="Rule impact"
          rows={[
            { label: "Scope", value: "Direct + Marketplace" },
            {
              label: "Default minimum",
              value: count > 0 ? nightsWord(count) : "—",
            },
            { label: "Dated overrides", value: "Take precedence" },
            { label: "Existing terms", value: "Retained" },
          ]}
        />
        <InfoNote title="New booking validation">
          The room type minimum and the property booking rules are both checked
          for every new booking.
        </InfoNote>
        <FormAlert error={save.error} />
      </div>
      <ModalFooter>
        <ModalButton
          tone="secondary"
          onClick={onClose}
          disabled={save.isPending}
        >
          Cancel
        </ModalButton>
        <ModalButton
          pending={save.isPending}
          disabled={!nights}
          onClick={() => save.mutate()}
        >
          Save minimum stay
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

export function OverrideModal({
  offer,
  standardMinimum,
  today,
  onClose,
}: {
  offer: Offer;
  standardMinimum: number | null;
  today: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const { propertyId, routeKey } = useWorkspace();
  const refresh = useRefreshPricing();
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [nights, setNights] = useState("2");
  const [reason, setReason] = useState("");
  const count = Number(nights);
  const name = offerName(offer);

  const save = useMutation({
    mutationFn: () =>
      inventoryApi.addRestriction(propertyId, {
        offerId: offer.id,
        kind: "MIN_STAY",
        startDate: from!,
        endDate: shiftDay(to!, 1),
        nights: count,
        reason: reason.trim(),
      }),
    onSuccess: async (result) => {
      await refresh();
      toast({
        title: "Override saved",
        description: `${nightsWord(count)} for arrivals ${rangesLabel(
          datesBetween(from!, shiftDay(to!, 1)),
        )}.`,
        tone: "success",
      });
      onClose();
      const id = createdId(result);
      const hrefs = pricingHrefs(routeKey, offer.id);
      router.push(id ? hrefs.override(id) : hrefs.type);
    },
  });

  const failing = count > 1 ? count - 1 : 0;

  return (
    <Modal
      onClose={onClose}
      busy={save.isPending}
      size="lg"
      title="Add dated minimum stay"
      description="The override is selected by arrival date, not by any crossed stay night."
    >
      <div className="flex flex-col gap-4 border-t border-line pt-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <ReadOnly required label="Room type" value={name} />
          <ReadOnly label="Scope" value="Direct + Marketplace" />
          <div>
            <DateField
              label="First affected arrival date"
              required
              floating
              value={keyDate(from)}
              minDate={parseDateKey(today)}
              onChange={(value) => {
                const key = toDateKey(value);
                setFrom(key);
                if (to && to < key) setTo(key);
              }}
              className="sm:w-full"
            />
            <FieldError message={fieldError(save.error, "startDate")} />
          </div>
          <div>
            <DateField
              label="Last affected arrival date"
              required
              floating
              value={keyDate(to)}
              rangeStart={keyDate(from)}
              minDate={keyDate(from) ?? parseDateKey(today)}
              onChange={(value) => setTo(toDateKey(value))}
              className="sm:w-full"
            />
            <FieldError message={fieldError(save.error, "endDate")} />
          </div>
          <div>
            <Label required htmlFor="override-nights">
              Minimum nights
            </Label>
            <input
              id="override-nights"
              type="number"
              min={1}
              required
              value={nights}
              aria-invalid={
                Boolean(fieldError(save.error, "nights")) || undefined
              }
              onChange={(event) => setNights(event.target.value)}
              className={cn(modalFieldClasses, "aria-invalid:border-danger")}
            />
            <FieldError message={fieldError(save.error, "nights")} />
          </div>
          <div>
            <Label required htmlFor="override-reason">
              Reason
            </Label>
            <input
              id="override-reason"
              type="text"
              value={reason}
              maxLength={120}
              required
              onChange={(event) => setReason(event.target.value)}
              placeholder="e.g. Festive minimum"
              className={modalFieldClasses}
            />
            <FieldError message={fieldError(save.error, "reason")} />
          </div>
        </div>
        <PreviewBox
          title="Rule preview"
          rows={[
            {
              label: "Standard minimum",
              value: standardMinimum ? nightsWord(standardMinimum) : "—",
            },
            {
              label: "Override minimum",
              value: count > 0 ? nightsWord(count) : "—",
            },
            { label: "Scope", value: "Direct + Marketplace" },
          ]}
        />
        <InfoNote title="Arrival-date basis">
          {from && count > 0 ? (
            <>
              {failing
                ? `An arrival on ${dayLabel(from)} with only ${nightsWord(failing)} fails the rule; `
                : `Arrivals from ${dayLabel(from)} need at least one night; `}
              arrival on {dayLabel(shiftDay(from, -1))} uses the standard rule
              unless another applies.
            </>
          ) : (
            "The minimum applies to arrivals on the selected dates. Arrivals outside them use the standard rule unless another applies."
          )}
        </InfoNote>
        <FormAlert error={save.error} />
      </div>
      <ModalFooter>
        <ModalButton
          tone="secondary"
          onClick={onClose}
          disabled={save.isPending}
        >
          Cancel
        </ModalButton>
        <ModalButton
          pending={save.isPending}
          disabled={!from || !to || !nights || !reason.trim()}
          onClick={() => save.mutate()}
        >
          Save override
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

type SpecialStep = "form" | "conflict" | "review";

const tableHead = "bg-canvas text-xs text-ink-muted";

function liveSpecials(schedules: RateSchedule[], today: string, skip?: string) {
  return schedules.filter(
    (item) =>
      item.kind === "SPECIAL" &&
      item.id !== skip &&
      ["scheduled", "effective"].includes(scheduleStatus(item, today)),
  );
}

function ReviewTable({
  offerId,
  nights,
  amount,
  currency,
}: {
  offerId: string;
  nights: string[];
  amount: number;
  currency: string;
}) {
  const { propertyId } = useWorkspace();
  const first = nights[0];
  const last = shiftDay(nights.at(-1)!, 1);
  const calendar = useQuery({
    queryKey: rateKeys.calendar(propertyId, first, last, offerId),
    queryFn: () => ratesApi.calendar(propertyId, first, last, offerId),
  });
  if (calendar.isPending) return <PageSpinner />;
  if (calendar.error) return <FormAlert error={calendar.error} />;
  const days = new Map(
    (calendar.data.find((row) => row.offerId === offerId)?.days ?? []).map(
      (day) => [day.date, day],
    ),
  );
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full min-w-[440px] text-left text-[13px]">
        <thead>
          <tr className={tableHead}>
            <th scope="col" className="rounded-l-lg px-3 py-2.5 font-semibold">
              Stay night
            </th>
            <th scope="col" className="px-3 py-2.5 font-semibold">
              Before
            </th>
            <th scope="col" className="rounded-r-lg px-3 py-2.5 font-semibold">
              After
            </th>
          </tr>
        </thead>
        <tbody>
          {nights.map((night) => {
            const day = days.get(night);
            const special = day?.source.kind === "SPECIAL_RATE";
            return (
              <tr key={night} className="border-b border-line">
                <td className="px-3 py-3 font-semibold text-ink">
                  {dayLabel(night)}
                </td>
                <td className="px-3 py-3 text-ink">
                  {day
                    ? `${formatMoney(day.baseAmount, currency)} · ${day.source.name ?? (special ? "Special rate" : "Standard rate")}`
                    : "—"}
                </td>
                <td className="px-3 py-3 text-ink">
                  {`${formatMoney(amount, currency)} · ${special ? "Replaced" : "New special"}`}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function SpecialRateModal({
  offers,
  initialOfferId,
  today,
  editing,
  onClose,
}: {
  offers: Offer[];
  initialOfferId: string;
  today: string;
  editing?: RateSchedule;
  onClose: () => void;
}) {
  const router = useRouter();
  const { propertyId, routeKey } = useWorkspace();
  const refresh = useRefreshPricing();
  const [typeId, setTypeId] = useState(editing?.offerId ?? initialOfferId);
  const [name, setName] = useState(editing?.name ?? "");
  const [from, setFrom] = useState<string | null>(
    editing ? (editing.startDate < today ? today : editing.startDate) : null,
  );
  const [until, setUntil] = useState<string | null>(
    editing?.endDate ? shiftDay(editing.endDate, 1) : null,
  );
  const [mode, setMode] = useState<"selected" | "every">(
    editing && !editing.weekdays?.length ? "every" : "selected",
  );
  const [weekdays, setWeekdays] = useState<number[]>(
    editing?.weekdays?.length ? editing.weekdays : [5, 6],
  );
  const [amount, setAmount] = useState<number | null>(
    editing ? Number(editing.nightlyRate) : null,
  );
  const [reason, setReason] = useState("");
  const [step, setStep] = useState<SpecialStep>("form");
  const ended = useRef(false);
  const schedules = useSchedules(typeId);

  const offer = offers.find((item) => item.id === typeId) ?? offers[0];
  const currency = offer?.currency ?? "NGN";
  const typeName = offer ? offerName(offer) : "";
  const rateName = name.trim() || "Special rate";
  const draft =
    from && until && until > from
      ? {
          startDate: from,
          endDate: shiftDay(until, -1),
          weekdays: mode === "every" ? null : weekdays,
        }
      : null;
  const nights = draft
    ? scheduleNights(draft).filter((key) => key >= today)
    : [];
  const conflicts = liveSpecials(schedules.data ?? [], today, editing?.id)
    .map((special) => ({
      special,
      nights: scheduleNights(special).filter((night) => nights.includes(night)),
    }))
    .filter((item) => item.nights.length > 0);
  const conflictNights = conflicts.flatMap((item) => item.nights);
  const freshNights = nights.filter((night) => !conflictNights.includes(night));
  const first = conflicts[0]?.special;

  const apply = useMutation({
    mutationFn: async () => {
      if (editing && !ended.current) {
        await ratesApi.endSchedule(propertyId, editing.id, reason.trim());
        ended.current = true;
      }
      return ratesApi.createSchedule(propertyId, {
        offerId: typeId,
        kind: "SPECIAL",
        name: rateName,
        nightlyRate: amount!,
        startDate: from!,
        endDate: shiftDay(until!, -1),
        weekdays: mode === "every" ? [] : [...weekdays].sort(),
        reason: reason.trim() || undefined,
        replaceOverlapping: conflicts.length > 0,
      });
    },
    onSuccess: async (result) => {
      await refresh();
      toast({
        title: conflicts.length
          ? "Special rate replaced"
          : editing
            ? "Special rate updated"
            : "Special rate saved",
        description: `${rateName} · ${formatMoney(amount, currency)} per night on ${nightsList(nights)}.`,
        tone: "success",
      });
      onClose();
      const id = createdId(result);
      const hrefs = pricingHrefs(routeKey, typeId);
      router.push(id ? hrefs.special(id) : hrefs.type);
    },
    onError: () => setStep("form"),
  });

  const check = () => {
    if (conflicts.length) setStep("conflict");
    else apply.mutate();
  };

  const title = editing ? "Edit special rate" : "Add special rate";
  const pending = apply.isPending;

  if (step === "review" && amount && nights.length) {
    const reviewNights = [...new Set(nights)].sort();
    return (
      <Modal
        onClose={onClose}
        busy={pending}
        size="lg"
        title="Review special-rate replacement"
        description={`${typeName} · Direct and Marketplace`}
      >
        <div className="border-t border-line pt-4">
          <p className="text-[15px] font-bold text-ink">
            Nightly rates after saving
          </p>
          <ReviewTable
            offerId={typeId}
            nights={reviewNights}
            amount={amount}
            currency={currency}
          />
          <div className="mt-5">
            <InfoNote title="Applies to new eligible bookings">
              <p>
                The existing special is replaced for{" "}
                {nightsList(conflictNights)}.
                {freshNights.length
                  ? ` The new special also covers ${nightsList(freshNights)}.`
                  : null}
              </p>
              <p>Confirmed bookings and valid holds keep their prices.</p>
            </InfoNote>
          </div>
          <FormAlert error={apply.error} className="mt-4" />
        </div>
        <ModalFooter>
          <ModalButton
            tone="secondary"
            onClick={() => setStep("conflict")}
            disabled={pending}
          >
            Back
          </ModalButton>
          <ModalButton pending={pending} onClick={() => apply.mutate()}>
            Apply replacement
          </ModalButton>
        </ModalFooter>
      </Modal>
    );
  }

  if (step === "conflict" && first && amount && from && until) {
    return (
      <Modal
        onClose={onClose}
        busy={pending}
        size="lg"
        title={title}
        description="Resolve the overlapping nights before saving."
      >
        <div className="flex flex-col gap-4 border-t border-line pt-4">
          <InfoNote tone="warning" title="Special-rate conflict">
            {conflicts
              .map(
                (item) =>
                  `${item.special.name ?? "A special rate"} already covers ${nightsList(item.nights)}.`,
              )
              .join(" ")}{" "}
            The new rate has not been saved.
          </InfoNote>
          <div className="grid gap-4 sm:grid-cols-2">
            <ReadOnly required label="Room type" value={typeName} />
            <ReadOnly label="Rate name" value={rateName} />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[440px] text-left text-[13px]">
              <thead>
                <tr className={tableHead}>
                  <th
                    scope="col"
                    className="rounded-l-lg px-3 py-2.5 font-semibold"
                  >
                    Rate
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Stay nights
                  </th>
                  <th
                    scope="col"
                    className="rounded-r-lg px-3 py-2.5 font-semibold"
                  >
                    Nightly rate
                  </th>
                </tr>
              </thead>
              <tbody>
                {conflicts.map(({ special }) => (
                  <tr key={special.id} className="border-b border-line">
                    <td className="px-3 py-3 font-semibold text-ink">
                      Existing · {special.name ?? "Special rate"}
                    </td>
                    <td className="px-3 py-3 text-ink">
                      {rangesLabel(scheduleNights(special))}
                    </td>
                    <td className="px-3 py-3 text-ink">
                      {formatMoney(special.nightlyRate, currency)}
                    </td>
                  </tr>
                ))}
                <tr className="border-b border-line">
                  <td className="px-3 py-3 font-semibold text-ink">
                    New · {rateName}
                  </td>
                  <td className="px-3 py-3 text-ink">{rangesLabel(nights)}</td>
                  <td className="px-3 py-3 text-ink">
                    {formatMoney(amount, currency)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[13px] font-semibold text-ink">
                Applies to Direct and Marketplace
              </p>
              <Link
                href={pricingHrefs(routeKey, typeId).special(first.id)}
                className={linkClasses}
              >
                View current special rate
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              Saving ends the overlapping special rate. Agreed prices are
              preserved.
            </p>
          </div>
        </div>
        <ModalFooter>
          <ModalButton tone="secondary" onClick={() => setStep("form")}>
            Back to dates
          </ModalButton>
          <ModalButton onClick={() => setStep("review")}>
            Review replacement
          </ModalButton>
        </ModalFooter>
      </Modal>
    );
  }

  const toggleDay = (day: number) =>
    setWeekdays((current) =>
      current.includes(day)
        ? current.filter((item) => item !== day)
        : [...current, day],
    );

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      size="lg"
      title={title}
      description="Set a shared nightly rate for selected dates and weekdays."
    >
      <div className="flex flex-col gap-4 border-t border-line pt-4">
        <div className="grid gap-4 sm:grid-cols-2">
          {editing ? (
            <ReadOnly required label="Room type" value={typeName} />
          ) : (
            <div>
              <Label required>Room type</Label>
              <SelectMenu
                floating
                label="Room type"
                value={typeId}
                options={offers.map((item) => ({
                  value: item.id,
                  label: offerName(item),
                }))}
                onChange={setTypeId}
                className={selectClasses}
              />
            </div>
          )}
          <div>
            <Label required htmlFor="special-name">
              Rate name
            </Label>
            <input
              id="special-name"
              type="text"
              value={name}
              maxLength={60}
              required
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Weekend special"
              className={modalFieldClasses}
            />
            <FieldError message={fieldError(apply.error, "name")} />
          </div>
        </div>
        <div>
          <p className="text-[15px] font-bold text-ink">Stay dates</p>
          <div className="mt-2 grid gap-4 sm:grid-cols-2">
            <div>
              <DateField
                label="First affected night"
                required
                floating
                value={keyDate(from)}
                minDate={parseDateKey(today)}
                onChange={(value) => {
                  const key = toDateKey(value);
                  setFrom(key);
                  if (until && until <= key) setUntil(shiftDay(key, 1));
                }}
                className="sm:w-full"
              />
              <FieldError message={fieldError(apply.error, "startDate")} />
            </div>
            <div>
              <DateField
                label="First night after the rate"
                required
                floating
                value={keyDate(until)}
                rangeStart={keyDate(from)}
                minDate={
                  from ? parseDateKey(shiftDay(from, 1)) : parseDateKey(today)
                }
                onChange={(value) => setUntil(toDateKey(value))}
                className="sm:w-full"
              />
              <FieldError message={fieldError(apply.error, "endDate")} />
            </div>
          </div>
        </div>
        <fieldset>
          <legend className="text-[15px] font-bold text-ink">
            Applicable days
          </legend>
          <div className="mt-2 flex flex-wrap gap-5">
            {(
              [
                ["selected", "Selected weekdays"],
                ["every", "Every night in range"],
              ] as const
            ).map(([value, label]) => (
              <label
                key={value}
                className={cn(
                  "flex cursor-pointer items-center gap-2 text-[13px]",
                  mode === value ? "font-semibold text-brand-600" : "text-ink",
                )}
              >
                <input
                  type="radio"
                  name="special-days"
                  value={value}
                  checked={mode === value}
                  onChange={() => setMode(value)}
                  className="size-4 accent-brand-500"
                />
                {label}
              </label>
            ))}
          </div>
          {mode === "selected" ? (
            <div
              role="group"
              aria-label="Weekdays"
              className="mt-3 flex flex-wrap gap-2"
            >
              {weekdayChips.map((chip) => {
                const active = weekdays.includes(chip.day);
                return (
                  <button
                    key={chip.day}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleDay(chip.day)}
                    className={cn(
                      "h-7 min-w-[52px] rounded-full px-3 text-xs font-semibold transition-colors",
                      active
                        ? "bg-brand-50 text-brand-600 ring-1 ring-brand-500/30"
                        : "bg-canvas text-ink-muted hover:text-ink",
                      focusRing,
                    )}
                  >
                    {active ? "✓ " : ""}
                    {chip.label}
                  </button>
                );
              })}
            </div>
          ) : null}
          <FieldError message={fieldError(apply.error, "weekdays")} />
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label required htmlFor="special-amount">
              Nightly rate
            </Label>
            <MoneyInput
              id="special-amount"
              value={amount}
              currency={currency}
              invalid={Boolean(fieldError(apply.error, "nightlyRate"))}
              onChange={setAmount}
            />
            <FieldError message={fieldError(apply.error, "nightlyRate")} />
          </div>
          <ReadOnly label="Applies to" value="Direct + Marketplace" />
          {editing ? (
            <div className="sm:col-span-2">
              <Label required htmlFor="special-reason">
                Reason for change
              </Label>
              <input
                id="special-reason"
                type="text"
                value={reason}
                maxLength={120}
                required
                onChange={(event) => setReason(event.target.value)}
                className={modalFieldClasses}
              />
              <FieldError message={fieldError(apply.error, "reason")} />
            </div>
          ) : null}
        </div>
        <InfoNote
          title={
            nights.length && amount
              ? `Rate preview · ${nightsList(nights)} · ${formatMoney(amount, currency)} per night`
              : "Rate preview"
          }
        >
          <p>
            One special rate applies per stay night and replaces the standard
            rate on matching nights.
          </p>
          <p>
            {editing
              ? "Saving ends this special rate and schedules the updated one. Confirmed bookings and valid holds keep their prices."
              : "The dates are checked for overlaps when you save. Confirmed bookings and valid holds keep their prices."}
          </p>
        </InfoNote>
        <FormAlert error={apply.error} />
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton
          pending={pending}
          disabled={
            !name.trim() ||
            !from ||
            !until ||
            !amount ||
            (mode === "selected" && !weekdays.length) ||
            (Boolean(editing) && !reason.trim()) ||
            schedules.isPending
          }
          onClick={check}
        >
          {editing ? "Save changes" : "Save special rate"}
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}
