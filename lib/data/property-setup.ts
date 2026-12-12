export type BookingRestrictions = {
  sameDay: boolean;
  cutOff: string;
  earliestDays: number;
  latestDays: number;
};

export const defaultRestrictions: BookingRestrictions = {
  sameDay: true,
  cutOff: "18:00",
  earliestDays: 1,
  latestDays: 180,
};

export const cutOffOptions = Array.from({ length: 12 }, (_, index) => {
  const hour = index + 12;
  return `${String(hour).padStart(2, "0")}:00`;
});

export const earliestOptions = [1, 2, 3, 7, 14];
export const latestOptions = [30, 60, 90, 180, 365];

export function formatCutOff(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  const period = hours >= 12 ? "PM" : "AM";
  const hour = hours % 12 || 12;
  return `${hour}:${String(minutes).padStart(2, "0")} ${period}`;
}

export function formatDaysAhead(days: number) {
  return `${days} ${days === 1 ? "day" : "days"} ahead`;
}

export type DiscountType = "percentage" | "fixed";
export type DiscountMethod = "automatic" | "code";

export type Promotion = {
  id: string;
  name: string;
  discountType: DiscountType;
  value: number;
  roomTypeIds: string[] | "all";
  from: string;
  until: string;
  method: DiscountMethod;
  code: string;
  createdAt: string;
};

export type PromotionStatus = "scheduled" | "active" | "ended";

export const promotionStatusLabels: Record<PromotionStatus, string> = {
  scheduled: "Scheduled",
  active: "Active",
  ended: "Ended",
};

export function promotionStatus(
  promotion: Promotion,
  today: string | null,
): PromotionStatus {
  if (!today || today < promotion.from) return "scheduled";
  if (today > promotion.until) return "ended";
  return "active";
}

export function discountAmount(
  rate: number,
  type: DiscountType,
  value: number,
) {
  if (type === "percentage")
    return Math.round((rate * Math.min(value, 100)) / 100);
  return Math.min(value, rate);
}

export type PropertyCharge = {
  name: string;
  amount: number;
  basis: string;
  roomTypeId: string;
};

const chargesByProperty: Record<string, PropertyCharge[]> = {
  "oceanview-apartments": [
    {
      name: "Cleaning fee",
      amount: 5000,
      basis: "per stay",
      roomTypeId: "standard-room",
    },
  ],
};

export function getApprovedCharges(propertyId: string) {
  return chargesByProperty[propertyId] ?? [];
}

const dayMonth = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});
const fullShort = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
const fullLong = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

function keyToDate(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function formatPromotionDate(key: string) {
  return fullLong.format(keyToDate(key));
}

export function formatBookingDates(from: string, until: string) {
  const start = keyToDate(from);
  const end = keyToDate(until);
  if (start.getFullYear() !== end.getFullYear())
    return `${fullShort.format(start)} – ${fullShort.format(end)}`;
  if (start.getMonth() !== end.getMonth())
    return `${dayMonth.format(start)} – ${fullShort.format(end)}`;
  if (start.getDate() === end.getDate()) return fullShort.format(start);
  return `${start.getDate()}–${fullShort.format(end)}`;
}

export function formatDiscount(type: DiscountType, value: number) {
  return type === "percentage"
    ? `${value}% off`
    : `₦${new Intl.NumberFormat("en-US").format(value)} off`;
}
