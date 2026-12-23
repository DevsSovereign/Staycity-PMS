"use client";

import { useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { toDateKey } from "@/lib/utils/dates";
import {
  optionKeys,
  optionsApi,
  readOptionList,
  type OptionGroup,
  type Range,
} from "./options";

const OPTIONS_STALE_MS = 10 * 60_000;

export function useOptionsQuery() {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: optionKeys.all(propertyId),
    queryFn: () => optionsApi.all(propertyId),
    staleTime: OPTIONS_STALE_MS,
    retry: false,
  });
}

export function useOptionGroup(group: OptionGroup) {
  const query = useOptionsQuery();
  const options = readOptionList(query.data?.groups[group]);
  return {
    options: options ?? [],
    available: options !== null,
    pending: query.isPending,
  };
}

export function useOptionLabel(group: OptionGroup) {
  const { options } = useOptionGroup(group);
  return (value: string | null | undefined) =>
    value
      ? (options.find((option) => option.value === value)?.label ?? value)
      : "";
}

export function useOptionRange(group: OptionGroup, key?: string) {
  const query = useOptionsQuery();
  const raw = query.data?.groups[group];
  const source =
    key && raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)[key]
      : raw;
  if (!source || typeof source !== "object" || Array.isArray(source)) {
    return null;
  }
  const record = source as Record<string, unknown>;
  const min = Number(record.min);
  const max = Number(record.max);
  return Number.isFinite(min) && Number.isFinite(max)
    ? ({ min, max } satisfies Range)
    : null;
}

export function useOptionValue(group: OptionGroup, key: string) {
  const query = useOptionsQuery();
  const raw = query.data?.groups[group];
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const value = Number((raw as Record<string, unknown>)[key]);
  return Number.isFinite(value) ? value : null;
}

const subscribe = () => () => {};

export function usePropertyToday() {
  const query = useOptionsQuery();
  const browserToday = useSyncExternalStore(
    subscribe,
    () => toDateKey(new Date()),
    () => null,
  );
  return query.data?.date ?? browserToday;
}
