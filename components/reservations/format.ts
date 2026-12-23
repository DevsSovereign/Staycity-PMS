import type { OfferOption, ReservationStay } from "@/lib/api/reservations";
import { humanize } from "@/lib/api/labels";
import { daysBetween, formatDate, parseDateKey } from "@/lib/utils/dates";

const moneyFormats = new Map<string, Intl.NumberFormat>();

export function formatMoney(amount: number | null, currency = "NGN") {
  if (amount === null) return "—";
  let format = moneyFormats.get(currency);
  if (!format) {
    format = new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    });
    moneyFormats.set(currency, format);
  }
  return format.format(amount);
}

export function formatKey(key: string | null) {
  return key ? formatDate(parseDateKey(key)) : "—";
}

const timeFormat = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
});

export function formatStamp(value: string | null) {
  if (!value) return { date: "—", time: "" };
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { date: value, time: "" };
  return { date: formatDate(date), time: timeFormat.format(date) };
}

export function nightsBetween(from: string | null, to: string | null) {
  return from && to ? daysBetween(parseDateKey(from), parseDateKey(to)) : 0;
}

export const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

export function stayOfferName(stay: ReservationStay, offers: OfferOption[]) {
  return (
    stay.offerName ??
    offers.find((offer) => offer.id === stay.offerId)?.name ??
    null
  );
}

export function offerSummary(stays: ReservationStay[], offers: OfferOption[]) {
  const names = [
    ...new Set(
      stays
        .map((stay) => stayOfferName(stay, offers))
        .filter((name): name is string => Boolean(name)),
    ),
  ];
  return names.join(", ");
}

export function sourceLabel(
  source: string | null | undefined,
  label?: string | null,
) {
  return label || (source ? humanize(source) : "—");
}

export function splitPhone(phone: string | null, codes: string[] = []) {
  if (!phone) return { countryCode: "", phone: "" };
  const trimmed = phone.replace(/[\s()-]/g, "");
  const code = codes
    .filter((value) => value && trimmed.startsWith(value))
    .sort((x, y) => y.length - x.length)[0];
  if (code) return { countryCode: code, phone: trimmed.slice(code.length) };
  return trimmed.startsWith("+")
    ? { countryCode: "+", phone: trimmed.slice(1) }
    : { countryCode: "", phone: trimmed };
}

export function joinPhone(countryCode: string, phone: string) {
  const number = phone.trim();
  return number ? `${countryCode.trim()}${number}` : "";
}

export function formatTime(value: string | null | undefined) {
  if (!value) return "—";
  const [hours, minutes] = value.split(":").map(Number);
  if (Number.isNaN(hours)) return value;
  return timeFormat.format(new Date(2000, 0, 1, hours, minutes || 0));
}
