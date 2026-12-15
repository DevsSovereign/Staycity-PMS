"use client";

import { useState, type ReactNode } from "react";
import { ArrowRight, CircleAlert, Info } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  currentStandard,
  datesBetween,
  nightsList,
  nightsWord,
  overrideConflicts,
  overrideScopeOptions,
  rangesLabel,
  scopeChannels,
  scopeLabels,
  scopeOptions,
  scopeShort,
  specialConflicts,
  specialNights,
  specialOn,
  standardMinimum,
  weekdayChips,
  channelTitles,
  type MinimumOverride,
  type MinimumStay,
  type RuleScope,
  type SpecialRate,
  type StandardRate,
} from "@/lib/data/pricing-records";
import { countWord, dayLabel, shiftDay } from "@/lib/data/restriction-records";
import { formatNaira } from "@/lib/data/room-rates";
import {
  excludeSpecialNights,
  saveOverride,
  saveSpecialRate,
  saveStandardMinimum,
  scheduleStandardRate,
  setOverrideDraft,
  type OverrideDraft,
} from "@/lib/rooms/pricing-store";
import { useToday } from "@/lib/rooms/registration-store";
import { useAccount } from "@/lib/settings/settings-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { parseDateKey, toDateKey } from "@/lib/utils/dates";
import { wait } from "@/lib/utils/wait";
import { DateField } from "../reservations/new/date-field";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalFieldClasses,
  modalLabelClasses,
} from "../ui/modal";
import { SelectMenu } from "../ui/select-menu";
import { focusRing } from "../maintenance/maintenance-parts";
import { pricingHrefs } from "./pricing-parts";
import { SummaryRows, linkClasses } from "./type-parts";

type TypeOption = { id: string; name: string };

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
  invalid,
  onChange,
}: {
  id: string;
  value: number | null;
  invalid?: boolean;
  onChange: (value: number | null) => void;
}) {
  return (
    <input
      id={id}
      type="text"
      inputMode="numeric"
      value={value === null ? "" : formatNaira(value)}
      placeholder="₦0"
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

export function EditRateModal({
  propertyId,
  type,
  standards,
  onClose,
}: {
  propertyId: string;
  type: TypeOption;
  standards: StandardRate[];
  onClose: () => void;
}) {
  const router = useRouter();
  const account = useAccount();
  const today = useToday() ?? toDateKey(new Date());
  const current = currentStandard(standards, today)?.amount ?? 0;
  const [amount, setAmount] = useState<number | null>(null);
  const [from, setFrom] = useState<string | null>(shiftDay(today, 1));
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<{ amount?: string; from?: string }>({});
  const [pending, setPending] = useState(false);

  const save = async () => {
    const next: typeof errors = {};
    if (!amount) next.amount = "Enter the new nightly rate.";
    else if (from && amount === currentStandard(standards, from)?.amount)
      next.amount =
        "This matches the standard rate already set for that night.";
    if (!from) next.from = "Choose the first stay night.";
    else if (from < today)
      next.from = "The first stay night can't be in the past.";
    setErrors(next);
    if (next.amount || next.from || !amount || !from) return;
    setPending(true);
    await wait(900);
    const version = scheduleStandardRate(propertyId, today, {
      roomTypeId: type.id,
      amount,
      from,
      reason: reason.trim() || undefined,
      createdBy: account.name,
      createdAt: new Date().toISOString(),
    });
    toast({
      title: from === today ? "Standard rate effective" : "Rate schedule saved",
      description: `${type.name} · ${formatNaira(amount)} from ${dayLabel(from)}.`,
      tone: "success",
    });
    onClose();
    router.push(pricingHrefs(propertyId, type.id).standard(version));
  };

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      size="lg"
      title="Edit standard rate"
      description="Schedule a new standard nightly rate for direct and Marketplace bookings."
    >
      <div className="flex flex-col gap-4 border-t border-line pt-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <ReadOnly label="Room type" value={type.name} />
          <ReadOnly label="Current nightly rate" value={formatNaira(current)} />
          <div>
            <Label required htmlFor="new-rate">
              New nightly rate
            </Label>
            <MoneyInput
              id="new-rate"
              value={amount}
              invalid={Boolean(errors.amount)}
              onChange={(value) => {
                setAmount(value);
                setErrors((prev) => ({ ...prev, amount: undefined }));
              }}
            />
            <FieldError message={errors.amount} />
          </div>
          <div>
            <DateField
              label="Effective first stay night"
              required
              floating
              value={keyDate(from)}
              minDate={parseDateKey(today)}
              onChange={(value) => {
                setFrom(toDateKey(value));
                setErrors((prev) => ({ ...prev, from: undefined }));
              }}
              className="sm:w-full"
            />
            <FieldError message={errors.from} />
          </div>
          <div className="sm:col-span-2">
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
          </div>
        </div>
        <PreviewBox
          title="Schedule preview"
          rows={[
            { label: "Current standard", value: formatNaira(current) },
            {
              label: "New standard",
              value: amount ? formatNaira(amount) : "—",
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
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton pending={pending} onClick={save}>
          Save rate schedule
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

export function StandardMinimumModal({
  propertyId,
  type,
  minimums,
  initialScope = "both",
  onClose,
}: {
  propertyId: string;
  type: TypeOption;
  minimums: MinimumStay[];
  initialScope?: RuleScope;
  onClose: () => void;
}) {
  const account = useAccount();
  const today = useToday() ?? toDateKey(new Date());
  const currentFor = (scope: RuleScope) =>
    standardMinimum(minimums, today, scopeChannels(scope)[0])?.nights ?? 1;
  const [scope, setScope] = useState<RuleScope>(initialScope);
  const [nights, setNights] = useState(String(currentFor(initialScope)));
  const [from, setFrom] = useState<string | null>(today);
  const [errors, setErrors] = useState<{ nights?: string; from?: string }>({});
  const [pending, setPending] = useState(false);
  const count = Number(nights);
  const valid = Number.isInteger(count) && count >= 1 && count <= 30;

  const save = async () => {
    const next: typeof errors = {};
    if (!valid) next.nights = "Enter a whole number of nights from 1 to 30.";
    if (!from) next.from = "Choose when the rule starts.";
    else if (from < today) next.from = "The start date can't be in the past.";
    setErrors(next);
    if (next.nights || next.from || !from) return;
    setPending(true);
    await wait(900);
    saveStandardMinimum(propertyId, {
      roomTypeId: type.id,
      scope,
      nights: count,
      from,
      createdBy: account.name,
      createdAt: new Date().toISOString(),
    });
    toast({
      title: "Minimum stay saved",
      description: `${type.name} · ${nightsWord(count)} for ${scopeLabels[scope]} from ${dayLabel(from)}.`,
      tone: "success",
    });
    onClose();
  };

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      size="lg"
      title="Edit standard minimum stay"
      description="Use an offer-level default and optional explicit channel-specific rule."
    >
      <div className="flex flex-col gap-4 border-t border-line pt-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <ReadOnly label="Room type" value={type.name} />
          <div>
            <Label>Rule scope</Label>
            <SelectMenu
              floating
              label="Rule scope"
              value={scope}
              options={scopeOptions}
              onChange={(value) => {
                setScope(value as RuleScope);
                setNights(String(currentFor(value as RuleScope)));
              }}
              className={selectClasses}
            />
          </div>
          <div>
            <Label required htmlFor="standard-minimum">
              Minimum consecutive nights
            </Label>
            <input
              id="standard-minimum"
              type="number"
              min={1}
              max={30}
              value={nights}
              aria-invalid={Boolean(errors.nights) || undefined}
              onChange={(event) => {
                setNights(event.target.value);
                setErrors((prev) => ({ ...prev, nights: undefined }));
              }}
              className={cn(modalFieldClasses, "aria-invalid:border-danger")}
            />
            <FieldError message={errors.nights} />
          </div>
          <div>
            <DateField
              label="Effective from"
              floating
              value={keyDate(from)}
              minDate={parseDateKey(today)}
              onChange={(value) => {
                setFrom(toDateKey(value));
                setErrors((prev) => ({ ...prev, from: undefined }));
              }}
              className="sm:w-full"
            />
            <FieldError message={errors.from} />
          </div>
        </div>
        <PreviewBox
          title="Rule impact"
          rows={[
            { label: "Scope", value: scopeShort[scope] },
            {
              label: "Default minimum",
              value: valid ? nightsWord(count) : "—",
            },
            { label: "Dated overrides", value: "Take precedence" },
            { label: "Existing terms", value: "Retained" },
          ]}
        />
        <InfoNote title="New booking validation">
          Use the effective rule for the selected offer and arrival date. A
          permitted scoped override may differ.
        </InfoNote>
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton pending={pending} onClick={save}>
          Save minimum stay
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

export function OverrideModal({
  propertyId,
  type,
  minimums,
  overrides,
  initial,
  onClose,
  onSaved,
}: {
  propertyId: string;
  type: TypeOption;
  minimums: MinimumStay[];
  overrides: MinimumOverride[];
  initial?: OverrideDraft;
  onClose: () => void;
  onSaved?: () => void;
}) {
  const router = useRouter();
  const account = useAccount();
  const today = useToday() ?? toDateKey(new Date());
  const [scope, setScope] = useState<RuleScope>(
    initial?.scope ?? "marketplace",
  );
  const [from, setFrom] = useState<string | null>(initial?.from ?? null);
  const [to, setTo] = useState<string | null>(initial?.to ?? null);
  const [nights, setNights] = useState(String(initial?.nights ?? 2));
  const [name, setName] = useState(initial?.name ?? "");
  const [errors, setErrors] = useState<{
    from?: string;
    to?: string;
    nights?: string;
  }>({});
  const [pending, setPending] = useState(false);
  const count = Number(nights);
  const valid = Number.isInteger(count) && count >= 1 && count <= 30;
  const editing = initial?.editing;
  const hrefs = pricingHrefs(propertyId, type.id);
  const channels = scopeChannels(scope);
  const standardText = (() => {
    const date = from ?? today;
    const values = channels.map(
      (channel) => standardMinimum(minimums, date, channel)?.nights ?? 1,
    );
    return values.every((value) => value === values[0])
      ? nightsWord(values[0])
      : channels
          .map((channel, index) => `${channelTitles[channel]} ${values[index]}`)
          .join(" · ");
  })();
  const other =
    scope === "both" ? null : scope === "direct" ? "marketplace" : "direct";

  const save = async () => {
    const next: typeof errors = {};
    if (!from) next.from = "Choose the first arrival date.";
    else if (from < today)
      next.from = "The first arrival date can't be in the past.";
    if (!to) next.to = "Choose the last arrival date.";
    else if (from && to < from)
      next.to = "The last arrival date must be on or after the first.";
    if (!valid) next.nights = "Enter a whole number of nights from 1 to 30.";
    else if (
      from &&
      channels.every(
        (channel) =>
          (standardMinimum(minimums, from, channel)?.nights ?? 1) === count,
      )
    )
      next.nights = `This matches the standard minimum of ${nightsWord(count)}.`;
    setErrors(next);
    if (next.from || next.to || next.nights || !from || !to) return;
    const draft: OverrideDraft = {
      roomTypeId: type.id,
      name: name.trim() || "Dated minimum",
      scope,
      from,
      to,
      nights: count,
      editing,
    };
    setPending(true);
    await wait(900);
    if (overrideConflicts(draft, overrides, editing).length) {
      setOverrideDraft(propertyId, draft);
      onClose();
      router.push(hrefs.overlaps);
      return;
    }
    onSaved?.();
    const reference = saveOverride(propertyId, today, draft, account.name);
    setOverrideDraft(propertyId, null);
    toast({
      title: editing ? "Override updated" : "Override saved",
      description: `${reference} · ${nightsWord(count)} for ${scopeShort[scope]} arrivals ${rangesLabel(datesBetween(from, shiftDay(to, 1)))}.`,
      tone: "success",
    });
    onClose();
    router.push(hrefs.override(reference));
  };

  const failing = valid && count > 1 ? count - 1 : 0;

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      size="lg"
      title={editing ? "Edit dated minimum stay" : "Add dated minimum stay"}
      description="The override is selected by arrival date, not by any crossed stay night."
    >
      <div className="flex flex-col gap-4 border-t border-line pt-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <ReadOnly required label="Room type" value={type.name} />
          <div>
            <Label required>Scope</Label>
            <SelectMenu
              floating
              label="Scope"
              value={scope}
              options={overrideScopeOptions}
              onChange={(value) => setScope(value as RuleScope)}
              className={selectClasses}
            />
          </div>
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
                setErrors((prev) => ({ ...prev, from: undefined }));
              }}
              className="sm:w-full"
            />
            <FieldError message={errors.from} />
          </div>
          <div>
            <DateField
              label="Last affected arrival date"
              required
              floating
              value={keyDate(to)}
              rangeStart={keyDate(from)}
              minDate={keyDate(from) ?? parseDateKey(today)}
              onChange={(value) => {
                setTo(toDateKey(value));
                setErrors((prev) => ({ ...prev, to: undefined }));
              }}
              className="sm:w-full"
            />
            <FieldError message={errors.to} />
          </div>
          <div>
            <Label required htmlFor="override-nights">
              Minimum nights
            </Label>
            <input
              id="override-nights"
              type="number"
              min={1}
              max={30}
              value={nights}
              aria-invalid={Boolean(errors.nights) || undefined}
              onChange={(event) => {
                setNights(event.target.value);
                setErrors((prev) => ({ ...prev, nights: undefined }));
              }}
              className={cn(modalFieldClasses, "aria-invalid:border-danger")}
            />
            <FieldError message={errors.nights} />
          </div>
          <div>
            <Label htmlFor="override-name">Rule name (optional)</Label>
            <input
              id="override-name"
              type="text"
              value={name}
              maxLength={60}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Festive minimum"
              className={modalFieldClasses}
            />
          </div>
        </div>
        <PreviewBox
          title="Rule preview"
          rows={[
            { label: "Standard minimum", value: standardText },
            {
              label: "Override minimum",
              value: valid ? nightsWord(count) : "—",
            },
            { label: "Scope", value: scopeShort[scope] },
            ...(other
              ? [{ label: channelTitles[other], value: "Unchanged" }]
              : []),
          ]}
        />
        <InfoNote title="Arrival-date basis">
          {from && valid ? (
            <>
              {failing
                ? `An arrival on ${dayLabel(from)} with only ${countWord(failing).toLowerCase()} ${failing === 1 ? "night" : "nights"} fails the rule; `
                : `Arrivals from ${dayLabel(from)} need at least one night; `}
              arrival on {dayLabel(shiftDay(from, -1))} uses the standard rule
              unless another applies.
            </>
          ) : (
            "The minimum applies to arrivals on the selected dates. Arrivals outside them use the standard rule unless another applies."
          )}
        </InfoNote>
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton pending={pending} onClick={save}>
          Save override
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

type SpecialStep = "form" | "conflict" | "review";

const tableHead = "bg-canvas text-xs text-ink-muted";

export function SpecialRateModal({
  propertyId,
  types,
  initialTypeId,
  specials,
  standards,
  editing,
  onClose,
}: {
  propertyId: string;
  types: TypeOption[];
  initialTypeId: string;
  specials: SpecialRate[];
  standards: StandardRate[];
  editing?: SpecialRate;
  onClose: () => void;
}) {
  const router = useRouter();
  const account = useAccount();
  const today = useToday() ?? toDateKey(new Date());
  const [typeId, setTypeId] = useState(editing?.roomTypeId ?? initialTypeId);
  const [name, setName] = useState(editing?.name ?? "");
  const [from, setFrom] = useState<string | null>(editing?.from ?? null);
  const [until, setUntil] = useState<string | null>(editing?.until ?? null);
  const [mode, setMode] = useState<"selected" | "every">(
    editing && !editing.weekdays ? "every" : "selected",
  );
  const [weekdays, setWeekdays] = useState<number[]>(
    editing?.weekdays ?? [5, 6],
  );
  const [amount, setAmount] = useState<number | null>(editing?.amount ?? null);
  const [errors, setErrors] = useState<{
    name?: string;
    from?: string;
    until?: string;
    days?: string;
    amount?: string;
  }>({});
  const [step, setStep] = useState<SpecialStep>("form");
  const [pending, setPending] = useState(false);

  const type = types.find((item) => item.id === typeId) ?? types[0];
  const typeSpecials = specials.filter((item) => item.roomTypeId === typeId);
  const typeStandards = standards.filter((item) => item.roomTypeId === typeId);
  const rateName = name.trim() || "Special rate";
  const draft =
    from && until && until > from
      ? {
          from,
          until,
          weekdays: mode === "every" ? null : weekdays,
          excluded: [] as string[],
        }
      : null;
  const nights = draft
    ? specialNights({ ...draft } as SpecialRate).filter((key) => key >= today)
    : [];
  const conflicts = specialConflicts(nights, typeSpecials, editing?.reference);
  const conflictNights = conflicts.flatMap((item) => item.nights);
  const freshNights = nights.filter((night) => !conflictNights.includes(night));
  const first = conflicts[0]?.special;

  const clear = (field: keyof typeof errors) =>
    setErrors((prev) => ({ ...prev, [field]: undefined }));

  const check = () => {
    const next: typeof errors = {};
    if (!name.trim()) next.name = "Enter a rate name.";
    if (!from) next.from = "Choose the first affected night.";
    else if (from < today && from !== editing?.from)
      next.from = "The first affected night can't be in the past.";
    if (!until) next.until = "Choose the first night after the rate.";
    else if (from && until <= from)
      next.until = "Choose a date after the first affected night.";
    if (mode === "selected" && !weekdays.length)
      next.days = "Select at least one weekday.";
    else if (draft && !nights.length && !next.from)
      next.days = "No stay nights in this range match the selected weekdays.";
    if (!amount) next.amount = "Enter the nightly rate.";
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;
    if (conflicts.length) setStep("conflict");
    else void apply();
  };

  const apply = async () => {
    if (!from || !until || !amount) return;
    setPending(true);
    await wait(900);
    const reference = saveSpecialRate(
      propertyId,
      today,
      {
        roomTypeId: typeId,
        name: rateName,
        from,
        until,
        weekdays: mode === "every" ? null : [...weekdays].sort(),
        amount,
        createdBy: editing?.createdBy ?? account.name,
        createdAt: editing?.createdAt ?? new Date().toISOString(),
      },
      editing?.reference,
    );
    if (conflicts.length)
      excludeSpecialNights(
        propertyId,
        today,
        conflicts.map((item) => ({
          reference: item.special.reference,
          nights: item.nights,
        })),
        reference,
      );
    toast({
      title: conflicts.length
        ? "Special rate replaced"
        : editing
          ? "Special rate updated"
          : "Special rate saved",
      description: `${rateName} · ${formatNaira(amount)} per night on ${nightsList(nights)}.`,
      tone: "success",
    });
    onClose();
    router.push(pricingHrefs(propertyId, typeId).special(reference));
  };

  const title = editing ? "Edit special rate" : "Add special rate";

  if (step === "review" && amount) {
    const reviewNights = [
      ...new Set([
        ...nights,
        ...conflicts.flatMap((item) => specialNights(item.special)),
      ]),
    ].sort();
    return (
      <Modal
        onClose={onClose}
        busy={pending}
        size="lg"
        title="Review special-rate replacement"
        description={`${type.name} · Direct and Marketplace`}
      >
        <div className="border-t border-line pt-4">
          <p className="text-[15px] font-bold text-ink">
            Nightly rates after saving
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[440px] text-left text-[13px]">
              <thead>
                <tr className={tableHead}>
                  <th
                    scope="col"
                    className="rounded-l-lg px-3 py-2.5 font-semibold"
                  >
                    Stay night
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Before
                  </th>
                  <th
                    scope="col"
                    className="rounded-r-lg px-3 py-2.5 font-semibold"
                  >
                    After
                  </th>
                </tr>
              </thead>
              <tbody>
                {reviewNights.map((night) => {
                  const special = specialOn(
                    typeSpecials.filter(
                      (item) => item.reference !== editing?.reference,
                    ),
                    night,
                  );
                  const standard =
                    currentStandard(typeStandards, night)?.amount ?? 0;
                  const covered = nights.includes(night);
                  return (
                    <tr key={night} className="border-b border-line">
                      <td className="px-3 py-3 font-semibold text-ink">
                        {dayLabel(night)}
                      </td>
                      <td className="px-3 py-3 text-ink">
                        {special
                          ? `${formatNaira(special.amount)} · ${special.name}`
                          : `${formatNaira(standard)} · Standard rate`}
                      </td>
                      <td className="px-3 py-3 text-ink">
                        {covered
                          ? `${formatNaira(amount)} · ${special ? "Replaced" : "New special"}`
                          : `${formatNaira(special?.amount ?? standard)} · Kept`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-5">
            <InfoNote title="Applies to new eligible bookings">
              <p>
                The existing special is replaced for{" "}
                {nightsList(conflictNights)} only.
                {freshNights.length
                  ? ` The new special also covers ${nightsList(freshNights)}.`
                  : null}
              </p>
              <p>Confirmed bookings and valid holds keep their prices.</p>
            </InfoNote>
          </div>
        </div>
        <ModalFooter>
          <ModalButton
            tone="secondary"
            onClick={() => setStep("conflict")}
            disabled={pending}
          >
            Back
          </ModalButton>
          <ModalButton pending={pending} onClick={apply}>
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
                  `${item.special.name} already covers ${nightsList(item.nights)}.`,
              )
              .join(" ")}{" "}
            The new rate has not been saved.
          </InfoNote>
          <div className="grid gap-4 sm:grid-cols-2">
            <ReadOnly required label="Room type" value={type.name} />
            <ReadOnly label="Rate name" value={rateName} />
          </div>
          <div>
            <p className="text-[15px] font-bold text-ink">Stay dates</p>
            <div className="mt-2 grid gap-4 sm:grid-cols-2">
              <ReadOnly
                required
                label="First affected night"
                value={`${dayLabel(from)} ${from.slice(0, 4)}`}
              />
              <ReadOnly
                required
                label="First night after the rate"
                value={`${dayLabel(until)} ${until.slice(0, 4)}`}
              />
              <ReadOnly
                label="Applicable days"
                value={
                  mode === "every"
                    ? "Every night in range"
                    : `Selected weekdays · ${[1, 2, 3, 4, 5, 6, 0]
                        .filter((day) => weekdays.includes(day))
                        .map(
                          (day) =>
                            weekdayChips.find((chip) => chip.day === day)
                              ?.label,
                        )
                        .join(", ")}`
                }
              />
              <ReadOnly
                required
                label="Nightly rate"
                value={formatNaira(amount)}
              />
            </div>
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
                  <tr key={special.reference} className="border-b border-line">
                    <td className="px-3 py-3 font-semibold text-ink">
                      Existing · {special.name}
                    </td>
                    <td className="px-3 py-3 text-ink">
                      {rangesLabel(specialNights(special))}
                    </td>
                    <td className="px-3 py-3 text-ink">
                      {formatNaira(special.amount)}
                    </td>
                  </tr>
                ))}
                <tr className="border-b border-line">
                  <td className="px-3 py-3 font-semibold text-ink">
                    New · {rateName}
                  </td>
                  <td className="px-3 py-3 text-ink">{rangesLabel(nights)}</td>
                  <td className="px-3 py-3 text-ink">{formatNaira(amount)}</td>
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
                href={pricingHrefs(propertyId, typeId).special(first.reference)}
                className={linkClasses}
              >
                View current special rate
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              A replacement only changes the overlapping future{" "}
              {conflictNights.length === 1 ? "night" : "nights"}. Other nights
              and agreed prices are preserved.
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

  const toggleDay = (day: number) => {
    setWeekdays((current) =>
      current.includes(day)
        ? current.filter((item) => item !== day)
        : [...current, day],
    );
    clear("days");
  };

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
            <ReadOnly required label="Room type" value={type.name} />
          ) : (
            <div>
              <Label required>Room type</Label>
              <SelectMenu
                floating
                label="Room type"
                value={typeId}
                options={types.map((item) => ({
                  value: item.id,
                  label: item.name,
                }))}
                onChange={setTypeId}
                className={selectClasses}
              />
            </div>
          )}
          <div>
            <Label htmlFor="special-name">Rate name</Label>
            <input
              id="special-name"
              type="text"
              value={name}
              maxLength={60}
              aria-invalid={Boolean(errors.name) || undefined}
              onChange={(event) => {
                setName(event.target.value);
                clear("name");
              }}
              placeholder="e.g. Weekend special"
              className={cn(modalFieldClasses, "aria-invalid:border-danger")}
            />
            <FieldError message={errors.name} />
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
                  clear("from");
                  clear("days");
                }}
                className="sm:w-full"
              />
              <FieldError message={errors.from} />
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
                onChange={(value) => {
                  setUntil(toDateKey(value));
                  clear("until");
                  clear("days");
                }}
                className="sm:w-full"
              />
              <FieldError message={errors.until} />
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
                  onChange={() => {
                    setMode(value);
                    clear("days");
                  }}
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
          <FieldError message={errors.days} />
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label required htmlFor="special-amount">
              Nightly rate
            </Label>
            <MoneyInput
              id="special-amount"
              value={amount}
              invalid={Boolean(errors.amount)}
              onChange={(value) => {
                setAmount(value);
                clear("amount");
              }}
            />
            <FieldError message={errors.amount} />
          </div>
          <ReadOnly label="Applies to" value="Direct + Marketplace" />
        </div>
        <InfoNote
          title={
            nights.length && amount
              ? `Rate preview · ${nightsList(nights)} · ${formatNaira(amount)} per night`
              : "Rate preview"
          }
        >
          <p>
            One special rate applies per stay night and replaces the standard
            rate on matching nights.
          </p>
          <p>
            The dates are checked for overlaps when you save. Confirmed bookings
            and valid holds keep their prices.
          </p>
        </InfoNote>
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton pending={pending} onClick={check}>
          {editing ? "Save changes" : "Save special rate"}
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}
