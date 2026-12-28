"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type {
  ReportCatalogue,
  ReportPeriodKey,
  ReportPeriodQuery,
} from "@/lib/api/reports";

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

export function useReportPeriod(catalogue: ReportCatalogue) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const raw = params.get("period");
  const from = params.get("from");
  const to = params.get("to");

  const query = useMemo<ReportPeriodQuery>(() => {
    const known = catalogue.periods.find((item) => item.key === raw);
    if (!known) return { period: catalogue.defaultPeriod };
    if (known.requiresDates) {
      if (from && to && datePattern.test(from) && datePattern.test(to)) {
        return { period: known.key, from, to };
      }
      return { period: catalogue.defaultPeriod };
    }
    return { period: known.key };
  }, [catalogue.defaultPeriod, catalogue.periods, from, raw, to]);

  const search = useMemo(() => periodSearch(query), [query]);

  const setPeriod = useCallback(
    (period: ReportPeriodKey, range?: { from: string; to: string }) => {
      const next = new URLSearchParams(params.toString());
      next.set("period", period);
      if (range) {
        next.set("from", range.from);
        next.set("to", range.to);
      } else {
        next.delete("from");
        next.delete("to");
      }
      next.delete("page");
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [params, pathname, router],
  );

  return { query, search, setPeriod };
}

export function periodSearch(query: ReportPeriodQuery) {
  const next = new URLSearchParams();
  if (query.period) next.set("period", query.period);
  if (query.from) next.set("from", query.from);
  if (query.to) next.set("to", query.to);
  const value = next.toString();
  return value ? `?${value}` : "";
}
