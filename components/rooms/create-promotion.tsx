"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ModalButton, modalFieldClasses } from "@/components/ui/modal";
import { SelectMenu } from "@/components/ui/select-menu";
import {
  discountAmount,
  type DiscountMethod,
  type DiscountType,
} from "@/lib/data/property-setup";
import { formatNaira, getVerifiedRate } from "@/lib/data/room-rates";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import { addPromotion } from "@/lib/rooms/setup-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { toDateKey } from "@/lib/utils/dates";
import { wait } from "@/lib/utils/wait";
import { ChoiceCard } from "../maintenance/choice-card";
import { DateField } from "../reservations/new/date-field";
import { BackLink, RoomTypePhoto } from "./room-parts";

const labelClasses = "mb-1.5 block text-xs font-semibold text-ink";
const sectionTitle = "text-lg font-bold text-ink";
const choiceClasses = "h-10 px-3 [&_span]:text-xs";

type CreatePromotionProps = {
  propertyId: string;
  roomTypes: ApprovedRoomType[];
};

export function CreatePromotion({
  propertyId,
  roomTypes,
}: CreatePromotionProps) {
  const id = useId();
  const router = useRouter();
  const promotionsHref = `/properties/${propertyId}/rooms/promotions`;
  const [name, setName] = useState("");
  const [discountType, setDiscountType] = useState<DiscountType>("percentage");
  const [value, setValue] = useState(0);
  const [appliesTo, setAppliesTo] = useState<"all" | "selected">("selected");
  const [roomTypeId, setRoomTypeId] = useState(roomTypes[0]?.id ?? "");
  const [from, setFrom] = useState<Date | null>(null);
  const [until, setUntil] = useState<Date | null>(null);
  const [method, setMethod] = useState<DiscountMethod>("code");
  const [code, setCode] = useState("");
  const [pending, startTransition] = useTransition();

  const previewType =
    roomTypes.find((type) => type.id === roomTypeId) ?? roomTypes[0];
  const rate = previewType ? getVerifiedRate(previewType.id) : 0;
  const discount = discountAmount(rate, discountType, value);
  const formattedValue = value
    ? discountType === "percentage"
      ? `${value}%`
      : formatNaira(value)
    : "";

  const ready =
    name.trim().length > 0 &&
    value > 0 &&
    Boolean(from && until) &&
    (method === "automatic" || code.trim().length > 0);

  const save = () =>
    startTransition(async () => {
      if (!from || !until) return;
      await wait(800);
      const promotionId = addPromotion(propertyId, {
        name: name.trim(),
        discountType,
        value,
        roomTypeIds: appliesTo === "all" ? "all" : [roomTypeId],
        from: toDateKey(from),
        until: toDateKey(until),
        method,
        code: method === "code" ? code.trim().toUpperCase() : "",
      });
      toast({
        title: "Promotion saved",
        description: `${name.trim()} has been created.`,
      });
      router.push(`${promotionsHref}?created=${promotionId}`);
    });

  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      <BackLink href={promotionsHref}>
        Back to Promotions &amp; Discounts
      </BackLink>
      <header className="mt-3">
        <h1 className="text-heading font-bold text-ink">Create promotion</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Set the discount, eligible rooms and booking dates.
        </p>
      </header>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.58fr)]">
        <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
          <h2 className={sectionTitle}>Offer details</h2>
          <div className="mt-3">
            <label htmlFor={`${id}-name`} className={labelClasses}>
              Promotion name
            </label>
            <input
              id={`${id}-name`}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. December Offer"
              className={modalFieldClasses}
            />
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <p className={labelClasses}>Discount type</p>
              <div className="grid grid-cols-2 gap-2">
                <ChoiceCard
                  name={`${id}-type`}
                  checked={discountType === "percentage"}
                  onChange={() => {
                    setDiscountType("percentage");
                    setValue(0);
                  }}
                  title="Percentage"
                  className={choiceClasses}
                />
                <ChoiceCard
                  name={`${id}-type`}
                  checked={discountType === "fixed"}
                  onChange={() => {
                    setDiscountType("fixed");
                    setValue(0);
                  }}
                  title="Fixed amount"
                  className={choiceClasses}
                />
              </div>
            </div>
            <div>
              <label htmlFor={`${id}-value`} className={labelClasses}>
                Discount value
              </label>
              <input
                id={`${id}-value`}
                type="text"
                inputMode="numeric"
                value={formattedValue}
                onChange={(e) => {
                  const digits =
                    Number(e.target.value.replace(/[^0-9]/g, "")) || 0;
                  setValue(
                    discountType === "percentage"
                      ? Math.min(digits, 100)
                      : digits,
                  );
                }}
                onKeyDown={(e) => {
                  if (
                    e.key === "Backspace" &&
                    discountType === "percentage" &&
                    e.currentTarget.selectionStart === formattedValue.length
                  ) {
                    e.preventDefault();
                    setValue(Math.floor(value / 10));
                  }
                }}
                placeholder={discountType === "percentage" ? "0%" : "₦0"}
                className={modalFieldClasses}
              />
            </div>
          </div>

          <div className="mt-5 border-t border-line pt-5">
            <h2 className={sectionTitle}>Eligibility</h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div>
                <p className={labelClasses}>Applies to</p>
                <SelectMenu
                  label="Applies to"
                  value={appliesTo}
                  onChange={(next) => setAppliesTo(next as "all" | "selected")}
                  options={[
                    { value: "all", label: "All room types" },
                    { value: "selected", label: "Selected room types" },
                  ]}
                  className="[&>button]:h-10"
                />
              </div>
              {appliesTo === "selected" ? (
                <div>
                  <p className={labelClasses}>Room types</p>
                  <SelectMenu
                    label="Room types"
                    value={roomTypeId}
                    onChange={setRoomTypeId}
                    options={roomTypes.map((type) => ({
                      value: type.id,
                      label: type.name,
                    }))}
                    className="[&>button]:h-10"
                  />
                </div>
              ) : null}
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <DateField
                label="First booking date"
                value={from}
                onChange={(next) => {
                  setFrom(next);
                  if (until && until < next) setUntil(null);
                }}
                className="sm:w-full"
              />
              <DateField
                label="Last booking date"
                value={until}
                rangeStart={from}
                minDate={from}
                onChange={setUntil}
                className="sm:w-full"
              />
            </div>
            <p className="mt-2 text-[11px] text-ink-muted">
              Guests must make the booking within these dates, Lagos time (WAT).
            </p>
          </div>

          <div className="mt-5 border-t border-line pt-5">
            <h2 className={sectionTitle}>How guests get the discount</h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div className="grid grid-cols-2 gap-2 self-end">
                <ChoiceCard
                  name={`${id}-method`}
                  checked={method === "automatic"}
                  onChange={() => setMethod("automatic")}
                  title="Automatic"
                  className={choiceClasses}
                />
                <ChoiceCard
                  name={`${id}-method`}
                  checked={method === "code"}
                  onChange={() => setMethod("code")}
                  title="Enter a code"
                  className={choiceClasses}
                />
              </div>
              {method === "code" ? (
                <div>
                  <label htmlFor={`${id}-code`} className={labelClasses}>
                    Promotion code
                  </label>
                  <input
                    id={`${id}-code`}
                    type="text"
                    value={code}
                    onChange={(e) =>
                      setCode(
                        e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""),
                      )
                    }
                    placeholder="e.g. DEC10"
                    maxLength={16}
                    className={modalFieldClasses}
                  />
                </div>
              ) : null}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-line pt-5">
            <ModalButton
              tone="secondary"
              onClick={() => router.push(promotionsHref)}
              disabled={pending}
            >
              Cancel
            </ModalButton>
            <ModalButton pending={pending} disabled={!ready} onClick={save}>
              Save promotion
            </ModalButton>
          </div>
        </section>

        {previewType ? (
          <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
            <h2 className={sectionTitle}>Discount preview</h2>
            <div className="mt-3 flex items-center gap-3 border-b border-line pb-4">
              <RoomTypePhoto
                name={previewType.name}
                sizes="56px"
                className="h-9 w-12 shrink-0 rounded-md"
              />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-ink">
                  {previewType.name}
                </p>
                <p className="text-[11px] text-ink-muted">One eligible night</p>
              </div>
            </div>
            <dl className="mt-3 flex flex-col gap-3 text-xs">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-muted">Room rate</dt>
                <dd className="font-semibold text-ink">{formatNaira(rate)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-muted">
                  {discountType === "percentage"
                    ? `${value}% discount`
                    : "Fixed discount"}
                </dt>
                <dd className="font-semibold text-success">
                  −{formatNaira(discount)}
                </dd>
              </div>
            </dl>
            <div className="mt-4 flex items-start justify-between gap-3 rounded-lg bg-success-50 px-3.5 py-3">
              <div>
                <p className="text-xs font-semibold text-ink">
                  Discounted room rate
                </p>
                <p className="mt-0.5 text-[11px] text-ink-muted">
                  Before applicable taxes and fees
                </p>
              </div>
              <p className="text-base font-bold text-success">
                {formatNaira(rate - discount)}
              </p>
            </div>
            <p
              className={cn(
                "mt-5 text-xs font-semibold text-brand-600",
                method === "code" && !code && "text-ink-muted",
              )}
            >
              {method === "automatic"
                ? "Applied automatically to eligible bookings."
                : code
                  ? `Guest enters ${code} at checkout.`
                  : "Guest enters the promotion code at checkout."}
            </p>
          </section>
        ) : null}
      </div>
    </div>
  );
}
