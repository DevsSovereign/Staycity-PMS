"use client";

import { humanize } from "@/lib/api/labels";
import {
  reservationSources,
  staffBookingSources,
  type ReservationSource,
} from "@/lib/api/reservations";
import { useOptionGroup } from "@/lib/api/use-options";

export function useSourceOptions() {
  const { options, available } = useOptionGroup("reservation.sources");
  if (available && options.length > 0) {
    return options.map((option) => ({
      value: option.value,
      label: option.label,
    }));
  }
  return reservationSources.map((value) => ({
    value,
    label: humanize(value),
  }));
}

export function useStaffSourceOptions() {
  const { options, available } = useOptionGroup("reservation.sources");
  const selectable = options.filter((option) => option.selectable !== false);
  if (available && selectable.length > 0) {
    return selectable.map((option) => ({
      value: option.value as ReservationSource,
      label: option.label,
    }));
  }
  return staffBookingSources.map((value) => ({
    value,
    label: humanize(value),
  }));
}
