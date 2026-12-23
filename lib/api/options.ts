import { request } from "./client";
import type { DateKey } from "./types";

export type Option = {
  value: string;
  label: string;
  description?: string | null;
  requiresNote?: boolean;
  selectable?: boolean;
  permitted?: boolean;
};

export type OptionsResponse = {
  groups: Record<string, unknown>;
  unknownGroups: string[];
  availableGroups: string[];
  date: DateKey;
  timezone: string;
};

export type OptionGroup =
  | "reservation.cancellationReasons"
  | "reservation.paymentMethods"
  | "reservation.sources"
  | "reservation.guestLimits"
  | "frontDesk.paymentMethods"
  | "frontDesk.lateCheckOutReasons"
  | "frontDesk.roomChangeReasons"
  | "frontDesk.extensionReasons"
  | "frontDesk.departureNoteMethods"
  | "frontDesk.departureNoteOutcomes"
  | "inventory.bedTypes"
  | "inventory.extraBedTypes"
  | "inventory.services"
  | "inventory.accommodationRules"
  | "inventory.unitTypes"
  | "inventory.offerRetirementReasons"
  | "inventory.spaceRetirementReasons"
  | "inventory.sellingPauseReasons"
  | "inventory.photoLimits"
  | "inventory.registrationLimits"
  | "maintenance.blockReasons"
  | "settings.checkInTimes"
  | "settings.checkInCutOffTimes"
  | "settings.lateCheckOutUntilTimes"
  | "settings.preparationMinutes"
  | "bookingRules.sameDayCutOffTimes"
  | "bookingRules.minimumStayNights"
  | "bookingRules.advanceWindowDays"
  | "common.phoneCountryCodes"
  | "finance.receiptMethods"
  | "finance.refundBases";

export type Range = { min: number; max: number };

export const optionsApi = {
  all: (propertyId: string) =>
    request<OptionsResponse>("hms/options", { propertyId }),
};

export const optionKeys = {
  all: (propertyId: string) => ["options", propertyId] as const,
};

function toOption(raw: unknown): Option | null {
  if (typeof raw === "string" || typeof raw === "number") {
    return { value: String(raw), label: String(raw) };
  }
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;
  const value = record.value ?? record.key ?? record.code;
  if (value === undefined || value === null) return null;
  return {
    value: String(value),
    label: String(record.label ?? record.name ?? value),
    description:
      typeof record.description === "string" ? record.description : null,
    requiresNote: record.requiresNote === true,
    selectable: record.selectable !== false,
    permitted: record.permitted !== false,
  };
}

export function readOptionList(raw: unknown): Option[] | null {
  if (!Array.isArray(raw)) return null;
  return raw.map(toOption).filter((item): item is Option => item !== null);
}
